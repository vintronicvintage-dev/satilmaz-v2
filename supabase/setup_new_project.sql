-- SATILMAZ V2: yeni/boş Supabase projesi için tek seferlik kurulum
-- Bu dosya tablo yapısını, RLS politikalarını ve uygulama migration'larını kurar.
-- Kullanıcı/ilan verisi taşımaz. Eski Supabase'e bağlanmaz veya dokunmaz.

create extension if not exists pgcrypto;

-- 1. Uygulamanın temel tabloları (mevcut migration'ların beklediği başlangıç şeması)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  campus_or_district text,
  trust_score integer not null default 0,
  given_count integer not null default 0,
  received_count integer not null default 0,
  active_request_limit integer not null default 2,
  created_at timestamptz not null default now()
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  category text not null,
  condition text not null,
  campus_or_district text,
  story text,
  image_url text,
  images text[] not null default '{}',
  status text not null default 'aktif',
  listing_type text not null default 'paylasim',
  quantity integer not null default 1,
  reserved_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  note text,
  status text not null default 'beklemede',
  delivery_code text,
  code_attempts integer not null default 0,
  reserved_until timestamptz,
  created_at timestamptz not null default now(),
  constraint requests_listing_requester_unique unique (listing_id, requester_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

-- 2. RLS: temel erişim politikaları
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.requests enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Profiller herkese açık" on public.profiles;
create policy "Profiller herkese açık" on public.profiles
for select using (true);

drop policy if exists "Kullanıcı kendi profilini günceller" on public.profiles;
create policy "Kullanıcı kendi profilini günceller" on public.profiles
for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Aktif ilanlar herkese açık" on public.listings;
create policy "Aktif ilanlar herkese açık" on public.listings
for select using (status = 'aktif' or (auth.uid() = owner_id));

drop policy if exists "Giriş yapan ilan ekleyebilir" on public.listings;
create policy "Giriş yapan ilan ekleyebilir" on public.listings
for insert to authenticated with check (auth.uid() = owner_id);

drop policy if exists "İlan sahibi ilanını günceller" on public.listings;
create policy "İlan sahibi ilanını günceller" on public.listings
for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Talepleri sadece ilgili taraflar görür" on public.requests;
create policy "Talepleri sadece ilgili taraflar görür" on public.requests
for select to authenticated using (
  auth.uid() = requester_id or exists (
    select 1 from public.listings l where l.id = requests.listing_id and l.owner_id = auth.uid()
  )
);

drop policy if exists "Giriş yapan talep atabilir" on public.requests;
create policy "Giriş yapan talep atabilir" on public.requests
for insert to authenticated with check (auth.uid() = requester_id);

drop policy if exists "requests_update_owner_or_requester" on public.requests;
create policy "requests_update_owner_or_requester" on public.requests
for update to authenticated using (
  auth.uid() = requester_id or exists (
    select 1 from public.listings l where l.id = requests.listing_id and l.owner_id = auth.uid()
  )
) with check (
  auth.uid() = requester_id or exists (
    select 1 from public.listings l where l.id = requests.listing_id and l.owner_id = auth.uid()
  )
);

drop policy if exists "Mesajları sadece talep tarafları görür" on public.messages;
create policy "Mesajları sadece talep tarafları görür" on public.messages
for select to authenticated using (
  exists (
    select 1 from public.requests r join public.listings l on l.id = r.listing_id
    where r.id = messages.request_id and (r.requester_id = auth.uid() or l.owner_id = auth.uid())
  )
);

drop policy if exists "Talep tarafları mesaj gönderebilir" on public.messages;
create policy "Talep tarafları mesaj gönderebilir" on public.messages
for insert to authenticated with check (
  auth.uid() = sender_id and exists (
    select 1 from public.requests r join public.listings l on l.id = r.listing_id
    where r.id = messages.request_id
      and (r.requester_id = auth.uid() or l.owner_id = auth.uid())
      and r.status in ('beklemede','kabul')
  )
);

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.listings to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.listings to authenticated;
grant select, insert, update on public.requests to authenticated;
grant select, insert on public.messages to authenticated;

-- 3. Proje migration'ları: mevcut uygulama özellikleriyle uyumlu şema ve RPC'ler


-- ===== supabase/migrations/0001_profil_trigger.sql =====
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, campus_or_district)
  values (
    new.id,
    new.raw_user_meta_data ->> 'username',
    new.raw_user_meta_data ->> 'campus_or_district'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();



-- ===== supabase/migrations/0002_teslimat_ve_storage.sql =====
-- Sütunlar
alter table public.profiles
  add column if not exists trust_score integer not null default 0,
  add column if not exists given_count integer not null default 0,
  add column if not exists received_count integer not null default 0;

alter table public.listings
  add column if not exists images text[] not null default '{}';

alter table public.requests
  add column if not exists code_attempts integer not null default 0;

-- Teslimat onayı: tüm güncellemeler tek işlemde, yetki kontrolüyle
drop function if exists public.complete_delivery(uuid, text);
create or replace function public.complete_delivery(p_request_id uuid, p_code text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_req record;
begin
  if v_uid is null then return 'yetkisiz'; end if;

  select r.id, r.status, r.delivery_code, r.requester_id, r.code_attempts,
         l.id as listing_id, l.owner_id, l.status as listing_status
    into v_req
    from public.requests r
    join public.listings l on l.id = r.listing_id
   where r.id = p_request_id
   for update of r;

  if not found then return 'bulunamadi'; end if;
  if v_uid <> v_req.owner_id then return 'yetkisiz'; end if;
  if v_req.status <> 'kabul' or v_req.listing_status <> 'rezerve' then return 'gecersiz_durum'; end if;
  if v_req.code_attempts >= 5 then return 'kilitli'; end if;

  if v_req.delivery_code is distinct from p_code then
    update public.requests set code_attempts = code_attempts + 1 where id = v_req.id;
    return 'kod_hatali';
  end if;

  update public.requests set status = 'tamamlandi' where id = v_req.id;
  update public.listings set status = 'teslim_edildi' where id = v_req.listing_id;
  update public.profiles set given_count = given_count + 1, trust_score = trust_score + 5
   where id = v_req.owner_id;
  update public.profiles set received_count = received_count + 1, trust_score = trust_score + 2
   where id = v_req.requester_id;

  return 'ok';
end;
$$;

revoke all on function public.complete_delivery(uuid, text) from public, anon;
grant execute on function public.complete_delivery(uuid, text) to authenticated;

-- Storage: herkese açık okuma, sadece kendi klasörüne yazma
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-images', 'listing-images', true, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "listing_images_okuma" on storage.objects;
create policy "listing_images_okuma" on storage.objects
  for select using (bucket_id = 'listing-images');

drop policy if exists "listing_images_yukleme" on storage.objects;
create policy "listing_images_yukleme" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "listing_images_silme" on storage.objects;
create policy "listing_images_silme" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );



-- ===== supabase/migrations/0003_sema_duzeltme.sql =====
-- ============================================================================
-- Satılmaz.com (satilmaz-v2) — Tüm Server Action Sorguları İçin Güvenli Şema Düzeltmesi
-- Tekrar tekrar çalıştırılabilir (idempotent).
-- ============================================================================

-- 1) PROFILES: Eksik olabilecek sütunları ve varsayılanları tamamla
alter table public.profiles
  add column if not exists username text,
  add column if not exists campus_or_district text,
  add column if not exists trust_score integer not null default 0,
  add column if not exists given_count integer not null default 0,
  add column if not exists received_count integer not null default 0,
  add column if not exists active_request_limit integer not null default 2,
  add column if not exists created_at timestamptz not null default now();

-- 2) LISTINGS: ilanEkle ve talepKarar aksiyonlarının kullandığı tüm sütunları tamamla
alter table public.listings
  add column if not exists owner_id uuid references public.profiles(id) on delete cascade,
  add column if not exists title text,
  add column if not exists description text,
  add column if not exists category text,
  add column if not exists condition text,
  add column if not exists campus_or_district text,
  add column if not exists story text,
  add column if not exists image_url text,
  add column if not exists images text[] not null default '{}',
  add column if not exists status text not null default 'aktif',
  add column if not exists reserved_until timestamptz,
  add column if not exists created_at timestamptz not null default now();

-- 3) REQUESTS: talepGonder, talepKarar ve complete_delivery aksiyonlarının kullandığı sütunları tamamla
alter table public.requests
  add column if not exists listing_id uuid references public.listings(id) on delete cascade,
  add column if not exists requester_id uuid references public.profiles(id) on delete cascade,
  add column if not exists note text,
  add column if not exists status text not null default 'beklemede',
  add column if not exists delivery_code text,
  add column if not exists code_attempts integer not null default 0,
  add column if not exists reserved_until timestamptz,
  add column if not exists created_at timestamptz not null default now();

-- 4) MESSAGES: mesajGonder ve MesajKutusu bileşeninin kullandığı sütunları tamamla
alter table public.messages
  add column if not exists request_id uuid references public.requests(id) on delete cascade,
  add column if not exists sender_id uuid references public.profiles(id) on delete cascade,
  add column if not exists body text,
  add column if not exists created_at timestamptz not null default now();

-- 5) ESKİ / FARKLI İSİMLİ SÜTUNLARDAKİ NOT NULL KISITLARINI KALDIR VE VERİLERİ EŞİTLE
-- (Örn. veritabanında bulunan messages.content, requests.message, listings.image_url vb.
-- yeni Server Action insert sorgularında gönderilmediği için NOT NULL hatası vermesini önler)
do $$
declare
  r record;
begin
  -- Eski sütunlardaki veriyi yeni sütunlara kopyala (varsa)
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'requests' and column_name = 'message'
  ) then
    execute 'update public.requests set note = coalesce(note, message) where note is null and message is not null';
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'messages' and column_name = 'content'
  ) then
    execute 'update public.messages set body = coalesce(body, content) where body is null and content is not null';
  end if;

  -- Server Action INSERT sorgularında zorunlu gönderilmeyen tüm sütunlarda NOT NULL kısıtını kaldır
  for r in
    select table_name, column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name in ('profiles', 'listings', 'requests', 'messages')
      and is_nullable = 'NO'
      and column_default is null
      and not (table_name = 'profiles' and column_name in ('id'))
      and not (table_name = 'listings' and column_name in ('id', 'owner_id', 'title', 'description', 'category', 'condition', 'campus_or_district', 'status'))
      and not (table_name = 'requests' and column_name in ('id', 'listing_id', 'requester_id', 'status'))
      and not (table_name = 'messages' and column_name in ('id', 'request_id', 'sender_id', 'body'))
  loop
    execute format('alter table public.%I alter column %I drop not null', r.table_name, r.column_name);
  end loop;
end $$;

-- 6) PostgREST şema önbelleğini hemen yenile ("Could not find column in schema cache" hatasını önler)
notify pgrst, 'reload schema';



-- ===== supabase/migrations/0004_quantity_and_reservations.sql =====
-- Keep listing quantities in the database and release reservations after 48 hours.
alter table public.listings
  add column if not exists quantity integer not null default 1
  check (quantity between 1 and 99);

create or replace function public.decide_listing_request(
  p_request_id uuid,
  p_decision text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req record;
  v_code text;
begin
  if auth.uid() is null then return 'yetkisiz'; end if;
  if p_decision not in ('kabul', 'reddedildi') then return 'gecersiz_karar'; end if;

  select r.id, r.status as request_status, r.listing_id,
         l.owner_id, l.status as listing_status
    into v_req
    from public.requests r
    join public.listings l on l.id = r.listing_id
   where r.id = p_request_id
   for update of r, l;

  if not found then return 'bulunamadi'; end if;
  if auth.uid() <> v_req.owner_id then return 'yetkisiz'; end if;
  if v_req.request_status <> 'beklemede' then return 'gecersiz_durum'; end if;

  if p_decision = 'reddedildi' then
    update public.requests set status = 'reddedildi' where id = v_req.id;
    return 'ok';
  end if;

  if v_req.listing_status <> 'aktif' then return 'gecersiz_durum'; end if;
  v_code := lpad((floor(random() * 9000 + 1000))::text, 4, '0');
  update public.requests
     set status = 'kabul', delivery_code = v_code,
         reserved_until = now() + interval '48 hours'
   where id = v_req.id;
  update public.listings
     set status = 'rezerve', reserved_until = now() + interval '48 hours'
   where id = v_req.listing_id;
  update public.requests
     set status = 'reddedildi'
   where listing_id = v_req.listing_id and status = 'beklemede' and id <> v_req.id;
  return 'ok';
end;
$$;

revoke all on function public.decide_listing_request(uuid, text) from public, anon;
grant execute on function public.decide_listing_request(uuid, text) to authenticated;

create or replace function public.withdraw_listing(p_listing_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_listing public.listings%rowtype;
begin
  if auth.uid() is null then return 'yetkisiz'; end if;
  select * into v_listing from public.listings
   where id = p_listing_id for update;
  if not found then return 'bulunamadi'; end if;
  if v_listing.owner_id <> auth.uid() then return 'yetkisiz'; end if;
  if v_listing.status <> 'aktif' then return 'gecersiz_durum'; end if;
  update public.listings set status = 'kaldirildi' where id = p_listing_id;
  update public.requests set status = 'reddedildi'
   where listing_id = p_listing_id and status = 'beklemede';
  return 'ok';
end;
$$;
revoke all on function public.withdraw_listing(uuid) from public, anon;
grant execute on function public.withdraw_listing(uuid) to authenticated;

create or replace function public.expire_stale_reservations()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  with expired as (
    update public.listings
       set status = 'aktif', reserved_until = null
     where status = 'rezerve' and reserved_until <= now()
     returning id
  )
  update public.requests r
     set status = 'suresi_doldu', delivery_code = null
    from expired e
   where r.listing_id = e.id and r.status = 'kabul';
end;
$$;

revoke all on function public.expire_stale_reservations() from public;
grant execute on function public.expire_stale_reservations() to anon, authenticated;

-- If pg_cron is enabled on this Supabase project, sweep reservations every 5 minutes.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'expire-stale-listing-reservations',
      '*/5 * * * *',
      'select public.expire_stale_reservations()'
    );
  end if;
exception when others then
  raise notice 'pg_cron schedule was not created; the app will expire reservations on page requests.';
end;
$$;



-- ===== supabase/migrations/0005_istanbul_locations.sql =====
-- Structured Istanbul location fields for profiles and listings.
-- Keep campus_or_district as a readable compatibility field.
alter table public.profiles
  add column if not exists location_type text,
  add column if not exists district_id integer,
  add column if not exists neighborhood_id integer,
  add column if not exists university_id text,
  add column if not exists campus_name text;

alter table public.listings
  add column if not exists location_type text,
  add column if not exists district_id integer,
  add column if not exists neighborhood_id integer,
  add column if not exists university_id text,
  add column if not exists campus_name text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_location_selection_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_location_selection_check check (
        location_type is null
        or (
          location_type = 'mahalle'
          and district_id is not null
          and neighborhood_id is not null
          and university_id is null
          and campus_name is null
        )
        or (
          location_type = 'kampus'
          and district_id is null
          and neighborhood_id is null
          and university_id is not null
          and campus_name is not null
          and length(trim(campus_name)) between 1 and 100
        )
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'listings_location_selection_check'
      and conrelid = 'public.listings'::regclass
  ) then
    alter table public.listings
      add constraint listings_location_selection_check check (
        location_type is null
        or (
          location_type = 'mahalle'
          and district_id is not null
          and neighborhood_id is not null
          and university_id is null
          and campus_name is null
        )
        or (
          location_type = 'kampus'
          and district_id is null
          and neighborhood_id is null
          and university_id is not null
          and campus_name is not null
          and length(trim(campus_name)) between 1 and 100
        )
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'listings_non_book_quantity_one_check'
      and conrelid = 'public.listings'::regclass
  ) then
    alter table public.listings
      add constraint listings_non_book_quantity_one_check
      check (category = 'kitap' or quantity = 1);
  end if;
end $$;

-- New signups store structured location alongside the legacy display string.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    username,
    campus_or_district,
    location_type,
    district_id,
    neighborhood_id,
    university_id,
    campus_name
  )
  values (
    new.id,
    new.raw_user_meta_data ->> 'username',
    new.raw_user_meta_data ->> 'campus_or_district',
    new.raw_user_meta_data ->> 'location_type',
    nullif(new.raw_user_meta_data ->> 'district_id', '')::integer,
    nullif(new.raw_user_meta_data ->> 'neighborhood_id', '')::integer,
    nullif(new.raw_user_meta_data ->> 'university_id', ''),
    nullif(trim(new.raw_user_meta_data ->> 'campus_name'), '')
  );
  return new;
end;
$$;

notify pgrst, 'reload schema';



-- ===== supabase/migrations/0006_takas_ve_atomik_talep.sql =====
-- Takas V1 + atomic request creation + source-listing completion
-- Apply only after testing against a Supabase development branch.
create table if not exists public.trade_offer_versions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  version_no integer not null check (version_no > 0),
  proposer_id uuid not null references auth.users(id),
  note text,
  status text not null check (status in ('pending','accepted','rejected','expired','superseded')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (request_id, version_no)
);

create unique index if not exists trade_offer_one_pending_per_request
  on public.trade_offer_versions(request_id) where status = 'pending';
create index if not exists trade_offer_versions_request_created
  on public.trade_offer_versions(request_id, created_at desc);

create table if not exists public.trade_offer_items (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.trade_offer_versions(id) on delete cascade,
  source_listing_id uuid references public.listings(id) on delete restrict,
  title text not null check (char_length(title) between 2 and 100),
  description text not null default '' check (char_length(description) <= 500),
  condition text not null default 'belirtilmedi',
  images text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists trade_offer_items_version on public.trade_offer_items(version_id);
create index if not exists trade_offer_items_source on public.trade_offer_items(source_listing_id) where source_listing_id is not null;

alter table public.trade_offer_versions enable row level security;
alter table public.trade_offer_items enable row level security;

drop policy if exists trade_offer_versions_party_read on public.trade_offer_versions;
create policy trade_offer_versions_party_read on public.trade_offer_versions
for select to authenticated using (
  exists (
    select 1 from public.requests r join public.listings l on l.id = r.listing_id
    where r.id = request_id and (r.requester_id = auth.uid() or l.owner_id = auth.uid())
  )
);

drop policy if exists trade_offer_items_party_read on public.trade_offer_items;
create policy trade_offer_items_party_read on public.trade_offer_items
for select to authenticated using (
  exists (
    select 1 from public.trade_offer_versions v
    join public.requests r on r.id = v.request_id
    join public.listings l on l.id = r.listing_id
    where v.id = version_id and (r.requester_id = auth.uid() or l.owner_id = auth.uid())
  )
);

revoke all on public.trade_offer_versions, public.trade_offer_items from anon, authenticated;
grant select on public.trade_offer_versions, public.trade_offer_items to authenticated;

-- Prevent editing/deleting offer snapshots after they have been written.
create or replace function public.reject_trade_item_mutation()
returns trigger language plpgsql set search_path = public as $$
begin
  raise exception 'Takas teklif kalemleri değiştirilemez; yeni sürüm oluşturun.';
end; $$;
drop trigger if exists trade_offer_items_immutable on public.trade_offer_items;
create trigger trade_offer_items_immutable
before update or delete on public.trade_offer_items
for each row execute function public.reject_trade_item_mutation();

create or replace function public.create_listing_request(p_listing_id uuid, p_note text default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_status text;
  v_limit integer;
  v_count integer;
begin
  if v_uid is null then return 'yetkisiz'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));
  select owner_id, status into v_owner, v_status
    from public.listings where id = p_listing_id for update;
  if not found then return 'bulunamadi'; end if;
  if v_owner = v_uid then return 'kendi_ilanin'; end if;
  if v_status <> 'aktif' then return 'aktif_degil'; end if;
  if exists(select 1 from public.requests where listing_id=p_listing_id and requester_id=v_uid) then
    return 'zaten_var';
  end if;
  select coalesce(active_request_limit,2) into v_limit from public.profiles where id=v_uid;
  select count(*) into v_count from public.requests
   where requester_id=v_uid and status in ('beklemede','kabul');
  if v_count >= coalesce(v_limit,2) then return 'limit'; end if;
  insert into public.requests(listing_id, requester_id, note, status)
  values(p_listing_id,v_uid,nullif(left(coalesce(p_note,''),300),''),'beklemede');
  return 'ok';
exception when unique_violation then return 'zaten_var';
end; $$;
revoke all on function public.create_listing_request(uuid,text) from public, anon;
grant execute on function public.create_listing_request(uuid,text) to authenticated;

create or replace function public.create_trade_offer(
  p_listing_id uuid, p_note text, p_items jsonb
) returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_type text;
  v_status text;
  v_request_id uuid;
  v_version_id uuid;
  v_item jsonb;
  v_version_no integer := 1;
  v_count integer := 0;
  v_source uuid;
  v_title text;
  v_limit integer;
  v_active_count integer;
begin
  if v_uid is null then return 'yetkisiz'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 10 then
    return 'gecersiz_kalem';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));
  select owner_id, listing_type, status into v_owner,v_type,v_status
    from public.listings where id=p_listing_id for update;
  if not found then return 'bulunamadi'; end if;
  if v_owner=v_uid then return 'kendi_ilanin'; end if;
  if v_type <> 'takas' or v_status <> 'aktif' then return 'takas_kapali'; end if;
  if exists(select 1 from public.requests where listing_id=p_listing_id and requester_id=v_uid) then return 'zaten_var'; end if;
  select coalesce(active_request_limit,2) into v_limit from public.profiles where id=v_uid;
  select count(*) into v_active_count from public.requests
   where requester_id=v_uid and status in ('beklemede','kabul');
  if v_active_count >= coalesce(v_limit,2) then return 'limit'; end if;
  insert into public.requests(listing_id,requester_id,note,status)
  values(p_listing_id,v_uid,nullif(left(coalesce(p_note,''),300),''),'beklemede')
  returning id into v_request_id;
  insert into public.trade_offer_versions(request_id,version_no,proposer_id,note,status,expires_at)
  values(v_request_id,1,v_uid,nullif(left(coalesce(p_note,''),500),''),'pending',now()+interval '48 hours')
  returning id into v_version_id;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_count := v_count + 1;
    v_source := nullif(v_item->>'source_listing_id','')::uuid;
    if v_source is not null then
      select title into v_title from public.listings
       where id=v_source and owner_id=v_uid and status='aktif' for update;
      if not found then raise exception 'Kaynak ilan sana ait değil veya aktif değil.'; end if;
      insert into public.trade_offer_items(version_id,source_listing_id,title,description,condition,images)
      select v_version_id,id,title,description,condition,images from public.listings where id=v_source;
    else
      insert into public.trade_offer_items(version_id,title,description,condition,images)
      values(v_version_id,left(coalesce(v_item->>'title',''),100),
        left(coalesce(v_item->>'description',''),500),
        left(coalesce(v_item->>'condition','belirtilmedi'),40),
        '{}'::text[]);
    end if;
  end loop;
  return 'ok';
exception when unique_violation then return 'zaten_var';
end; $$;
revoke all on function public.create_trade_offer(uuid,text,jsonb) from public, anon;
grant execute on function public.create_trade_offer(uuid,text,jsonb) to authenticated;

create or replace function public.create_trade_counteroffer(
  p_request_id uuid, p_note text, p_items jsonb
) returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_requester uuid;
  v_listing_status text;
  v_req_status text;
  v_version_no integer;
  v_version_id uuid;
  v_item jsonb;
  v_source uuid;
  v_title text;
  v_pending_proposer uuid;
  v_pending_expires timestamptz;
begin
  if v_uid is null then return 'yetkisiz'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 10 then return 'gecersiz_kalem'; end if;
  select r.requester_id,r.status,l.owner_id,l.status into v_requester,v_req_status,v_owner,v_listing_status
    from public.requests r join public.listings l on l.id=r.listing_id
    where r.id=p_request_id for update of r,l;
  if not found then return 'bulunamadi'; end if;
  if v_uid <> v_owner and v_uid <> v_requester then return 'yetkisiz'; end if;
  if v_req_status <> 'beklemede' or v_listing_status <> 'aktif' then return 'gecersiz_durum'; end if;
  select proposer_id, expires_at into v_pending_proposer, v_pending_expires
   from public.trade_offer_versions where request_id=p_request_id and status='pending'
   order by version_no desc limit 1 for update;
  if not found then return 'gecersiz_durum'; end if;
  if v_pending_expires <= now() then return 'suresi_doldu'; end if;
  if v_pending_proposer = v_uid then return 'sira_sende_degil'; end if;
  update public.trade_offer_versions set status='superseded'
   where request_id=p_request_id and status='pending';
  select coalesce(max(version_no),0)+1 into v_version_no from public.trade_offer_versions where request_id=p_request_id;
  insert into public.trade_offer_versions(request_id,version_no,proposer_id,note,status,expires_at)
  values(p_request_id,v_version_no,v_uid,nullif(left(coalesce(p_note,''),500),''),'pending',now()+interval '48 hours')
  returning id into v_version_id;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_source := nullif(v_item->>'source_listing_id','')::uuid;
    if v_source is not null then
      select title into v_title from public.listings where id=v_source and owner_id=v_uid and status='aktif' for update;
      if not found then raise exception 'Kaynak ilan sana ait değil veya aktif değil.'; end if;
      insert into public.trade_offer_items(version_id,source_listing_id,title,description,condition,images)
      select v_version_id,id,title,description,condition,images from public.listings where id=v_source;
    else
      insert into public.trade_offer_items(version_id,title,description,condition,images)
      values(v_version_id,left(coalesce(v_item->>'title',''),100),left(coalesce(v_item->>'description',''),500),left(coalesce(v_item->>'condition','belirtilmedi'),40),'{}'::text[]);
    end if;
  end loop;
  return 'ok';
end; $$;
revoke all on function public.create_trade_counteroffer(uuid,text,jsonb) from public, anon;
grant execute on function public.create_trade_counteroffer(uuid,text,jsonb) to authenticated;

create or replace function public.decide_trade_offer(p_version_id uuid,p_decision text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_request_id uuid;
  v_requester uuid;
  v_owner uuid;
  v_listing_id uuid;
  v_listing_status text;
  v_proposer uuid;
  v_expires timestamptz;
  v_source record;
  v_code text;
begin
  if v_uid is null then return 'yetkisiz'; end if;
  if p_decision not in ('accepted','rejected') then return 'gecersiz_karar'; end if;
  select v.request_id,v.proposer_id,v.expires_at,r.requester_id,l.owner_id,l.id,l.status
   into v_request_id,v_proposer,v_expires,v_requester,v_owner,v_listing_id,v_listing_status
   from public.trade_offer_versions v join public.requests r on r.id=v.request_id
   join public.listings l on l.id=r.listing_id
   where v.id=p_version_id for update of v,r,l;
  if not found then return 'bulunamadi'; end if;
  if v_uid <> v_requester and v_uid <> v_owner then return 'yetkisiz'; end if;
  if v_uid = v_proposer then return 'kendi_teklifin'; end if;
  if v_expires <= now() then
    update public.trade_offer_versions set status='expired' where id=p_version_id and status='pending';
    return 'suresi_doldu';
  end if;
  if v_listing_status <> 'aktif' then return 'gecersiz_durum'; end if;
  if p_decision='rejected' then
    update public.trade_offer_versions set status='rejected' where id=p_version_id and status='pending';
    return 'ok';
  end if;
  if not exists(select 1 from public.trade_offer_versions where id=p_version_id and status='pending') then return 'gecersiz_durum'; end if;
  for v_source in select distinct source_listing_id from public.trade_offer_items
    where version_id=p_version_id and source_listing_id is not null
  loop
    perform 1 from public.listings where id=v_source.source_listing_id and owner_id=v_proposer and status='aktif' for update;
    if not found then return 'kaynak_ilan_aktif_degil'; end if;
  end loop;
  v_code := lpad((floor(random()*9000+1000))::text,4,'0');
  update public.trade_offer_versions set status='accepted' where id=p_version_id;
  update public.requests set status='kabul',delivery_code=v_code,reserved_until=now()+interval '48 hours' where id=v_request_id;
  update public.listings set status='rezerve',reserved_until=now()+interval '48 hours' where id=v_listing_id;
  update public.listings l set status='rezerve',reserved_until=now()+interval '48 hours'
   where l.id in (select source_listing_id from public.trade_offer_items where version_id=p_version_id and source_listing_id is not null);
  update public.trade_offer_versions set status='superseded'
   where request_id=v_request_id and id<>p_version_id and status='pending';
  update public.requests set status='reddedildi' where listing_id=v_listing_id and id<>v_request_id and status='beklemede';
  return 'ok';
end; $$;
revoke all on function public.decide_trade_offer(uuid,text) from public, anon;
grant execute on function public.decide_trade_offer(uuid,text) to authenticated;

-- Keep existing one-code delivery behavior; additionally close source listings in accepted offer.
create or replace function public.close_trade_source_listings_after_delivery()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status='tamamlandi' and old.status is distinct from new.status then
    update public.listings l set status='teslim_edildi',reserved_until=null
     where l.id in (
       select distinct i.source_listing_id
       from public.trade_offer_versions v
       join public.trade_offer_items i on i.version_id=v.id
       where v.request_id=new.id and v.status='accepted' and i.source_listing_id is not null
     ) and l.status='rezerve';
  end if;
  return new;
end; $$;
drop trigger if exists close_trade_sources_after_delivery on public.requests;
create trigger close_trade_sources_after_delivery
after update of status on public.requests
for each row execute function public.close_trade_source_listings_after_delivery();

notify pgrst, 'reload schema';



-- ===== supabase/migrations/0007_takas_ve_rls_iyilestirme.sql =====
-- 0007: Takas reddetme/süre dolumu düzeltmesi, trigger yetki sıkılaştırması, RLS initplan & FK indeksleri

revoke all on function public.close_trade_source_listings_after_delivery() from public, anon, authenticated;

create or replace function public.decide_trade_offer(p_version_id uuid, p_decision text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_request_id uuid;
  v_requester uuid;
  v_owner uuid;
  v_listing_id uuid;
  v_listing_status text;
  v_proposer uuid;
  v_expires timestamptz;
  v_source record;
  v_code text;
begin
  if v_uid is null then return 'yetkisiz'; end if;
  if p_decision not in ('accepted','rejected') then return 'gecersiz_karar'; end if;
  select v.request_id,v.proposer_id,v.expires_at,r.requester_id,l.owner_id,l.id,l.status
   into v_request_id,v_proposer,v_expires,v_requester,v_owner,v_listing_id,v_listing_status
   from public.trade_offer_versions v join public.requests r on r.id=v.request_id
   join public.listings l on l.id=r.listing_id
   where v.id=p_version_id for update of v,r,l;
  if not found then return 'bulunamadi'; end if;
  if v_uid <> v_requester and v_uid <> v_owner then return 'yetkisiz'; end if;
  if v_uid = v_proposer then return 'kendi_teklifin'; end if;
  if v_expires <= now() then
    update public.trade_offer_versions set status='expired' where id=p_version_id and status='pending';
    update public.requests set status='suresi_doldu' where id=v_request_id and status='beklemede';
    return 'suresi_doldu';
  end if;
  if v_listing_status <> 'aktif' then return 'gecersiz_durum'; end if;
  if p_decision='rejected' then
    update public.trade_offer_versions set status='rejected' where id=p_version_id and status='pending';
    update public.requests set status='reddedildi' where id=v_request_id and status='beklemede';
    return 'ok';
  end if;
  if not exists(select 1 from public.trade_offer_versions where id=p_version_id and status='pending') then return 'gecersiz_durum'; end if;
  for v_source in select distinct source_listing_id from public.trade_offer_items
    where version_id=p_version_id and source_listing_id is not null
  loop
    perform 1 from public.listings where id=v_source.source_listing_id and owner_id=v_proposer and status='aktif' for update;
    if not found then return 'kaynak_ilan_aktif_degil'; end if;
  end loop;
  v_code := lpad((floor(random()*9000+1000))::text,4,'0');
  update public.trade_offer_versions set status='accepted' where id=p_version_id;
  update public.requests set status='kabul',delivery_code=v_code,reserved_until=now()+interval '48 hours' where id=v_request_id;
  update public.listings set status='rezerve',reserved_until=now()+interval '48 hours' where id=v_listing_id;
  update public.listings l set status='rezerve',reserved_until=now()+interval '48 hours'
   where l.id in (select source_listing_id from public.trade_offer_items where version_id=p_version_id and source_listing_id is not null);
  update public.trade_offer_versions set status='superseded'
   where request_id=v_request_id and id<>p_version_id and status='pending';
  update public.requests set status='reddedildi' where listing_id=v_listing_id and id<>v_request_id and status='beklemede';
  return 'ok';
end; $$;
revoke all on function public.decide_trade_offer(uuid,text) from public, anon;
grant execute on function public.decide_trade_offer(uuid,text) to authenticated;

alter policy "Giriş yapan ilan ekleyebilir" on public.listings
  to authenticated
  with check ((select auth.uid()) = owner_id);

alter policy "Giriş yapan talep atabilir" on public.requests
  to authenticated
  with check ((select auth.uid()) = requester_id);

alter policy "Talepleri sadece ilgili taraflar görür" on public.requests
  to authenticated
  using (
    (select auth.uid()) = requester_id
    or exists (
      select 1 from public.listings l
      where l.id = requests.listing_id and l.owner_id = (select auth.uid())
    )
  );

alter policy "requests_update_owner_or_requester" on public.requests
  to authenticated
  using (
    (select auth.uid()) = requester_id
    or exists (
      select 1 from public.listings l
      where l.id = requests.listing_id and l.owner_id = (select auth.uid())
    )
  )
  with check (
    (select auth.uid()) = requester_id
    or exists (
      select 1 from public.listings l
      where l.id = requests.listing_id and l.owner_id = (select auth.uid())
    )
  );

alter policy "Mesajları sadece talep tarafları görür" on public.messages
  to authenticated
  using (
    exists (
      select 1
      from public.requests r
      join public.listings l on l.id = r.listing_id
      where r.id = messages.request_id
        and (r.requester_id = (select auth.uid()) or l.owner_id = (select auth.uid()))
    )
  );

alter policy trade_offer_versions_party_read on public.trade_offer_versions
  to authenticated
  using (
    exists (
      select 1 from public.requests r join public.listings l on l.id = r.listing_id
      where r.id = request_id
        and (r.requester_id = (select auth.uid()) or l.owner_id = (select auth.uid()))
    )
  );

alter policy trade_offer_items_party_read on public.trade_offer_items
  to authenticated
  using (
    exists (
      select 1 from public.trade_offer_versions v
      join public.requests r on r.id = v.request_id
      join public.listings l on l.id = r.listing_id
      where v.id = version_id
        and (r.requester_id = (select auth.uid()) or l.owner_id = (select auth.uid()))
    )
  );

create index if not exists listings_owner_id_idx on public.listings(owner_id);
create index if not exists requests_requester_id_idx on public.requests(requester_id);
create index if not exists messages_request_id_idx on public.messages(request_id);
create index if not exists messages_sender_id_idx on public.messages(sender_id);
create index if not exists trade_offer_versions_proposer_id_idx on public.trade_offer_versions(proposer_id);

notify pgrst, 'reload schema';



-- ===== supabase/migrations/0008_favorites_notifications_moderation.sql =====
-- 0008: Favorites, in-app notifications and moderation reports.
-- Moderator authorization is based only on trusted app_metadata, never user-editable user_metadata.

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create index if not exists favorites_user_created_idx on public.favorites(user_id, created_at desc);
create index if not exists favorites_listing_id_idx on public.favorites(listing_id);
alter table public.favorites enable row level security;
drop policy if exists favorites_select_own on public.favorites;
create policy favorites_select_own on public.favorites for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists favorites_insert_own on public.favorites;
create policy favorites_insert_own on public.favorites for insert to authenticated with check (
  (select auth.uid()) = user_id and exists (
    select 1 from public.listings l where l.id = listing_id and l.status = 'aktif'
  )
);
drop policy if exists favorites_delete_own on public.favorites;
create policy favorites_delete_own on public.favorites for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, delete on public.favorites to authenticated;
revoke all on public.favorites from anon;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  type text not null check (type in ('request_new','message_new','request_accepted','request_rejected','trade_offer_new','trade_offer_update')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 300),
  href text not null default '/taleplerim' check (href like '/%'),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_created_idx on public.notifications(user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications(user_id) where read_at is null;
create index if not exists notifications_actor_id_idx on public.notifications(actor_id) where actor_id is not null;
alter table public.notifications enable row level security;
drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('listing','user')),
  listing_id uuid references public.listings(id) on delete cascade,
  target_user_id uuid references auth.users(id) on delete cascade,
  reason text not null check (reason in ('spam','scam','prohibited','harassment','misleading','other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'pending' check (status in ('pending','reviewing','resolved','dismissed')),
  moderator_id uuid references auth.users(id) on delete set null,
  moderator_note text not null default '' check (char_length(moderator_note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reports_target_check check (
    (target_type = 'listing' and listing_id is not null and target_user_id is null)
    or (target_type = 'user' and target_user_id is not null and listing_id is null)
  ),
  constraint reports_not_self check (target_user_id is null or target_user_id <> reporter_id)
);
create index if not exists reports_status_created_idx on public.reports(status, created_at desc);
create index if not exists reports_reporter_created_idx on public.reports(reporter_id, created_at desc);
create index if not exists reports_listing_id_idx on public.reports(listing_id) where listing_id is not null;
create index if not exists reports_target_user_id_idx on public.reports(target_user_id) where target_user_id is not null;
create index if not exists reports_moderator_id_idx on public.reports(moderator_id) where moderator_id is not null;
alter table public.reports enable row level security;
drop policy if exists reports_insert_own on public.reports;
create policy reports_insert_own on public.reports for insert to authenticated with check ((select auth.uid()) = reporter_id);
drop policy if exists reports_read_own_or_moderator on public.reports;
create policy reports_read_own_or_moderator on public.reports for select to authenticated using (
  (select auth.uid()) = reporter_id or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'moderator'
);
drop policy if exists reports_update_moderator on public.reports;
create policy reports_update_moderator on public.reports for update to authenticated
using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'moderator')
with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'moderator');
grant insert, select, update on public.reports to authenticated;
revoke all on public.reports from anon;

-- Prevent duplicate reports from the same account against the same target while pending.
create unique index if not exists reports_one_pending_listing_per_reporter
  on public.reports(reporter_id, listing_id) where status in ('pending','reviewing') and target_type='listing';
create unique index if not exists reports_one_pending_user_per_reporter
  on public.reports(reporter_id, target_user_id) where status in ('pending','reviewing') and target_type='user';

create or replace function public.notify_user(
  p_user_id uuid, p_actor_id uuid, p_type text, p_title text, p_body text, p_href text
) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_user_id is null or p_user_id = p_actor_id then return; end if;
  insert into public.notifications(user_id,actor_id,type,title,body,href)
  values(p_user_id,p_actor_id,p_type,left(p_title,120),left(coalesce(p_body,''),300),
    case when p_href like '/%' then p_href else '/taleplerim' end);
end;
$$;
revoke all on function public.notify_user(uuid,uuid,text,text,text,text) from public, anon, authenticated;

create or replace function public.notify_new_request() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_title text;
begin
  select owner_id,title into v_owner,v_title from public.listings where id=new.listing_id;
  perform public.notify_user(v_owner,new.requester_id,'request_new','Yeni talep',coalesce(v_title,'İlanınız') || ' için yeni talep geldi.','/ilan/'||new.listing_id::text);
  return new;
end; $$;
revoke all on function public.notify_new_request() from public, anon, authenticated;
drop trigger if exists notifications_new_request on public.requests;
create trigger notifications_new_request after insert on public.requests
for each row execute function public.notify_new_request();

create or replace function public.notify_new_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_requester uuid; v_listing uuid; v_title text; v_recipient uuid;
begin
  select l.owner_id,r.requester_id,l.id,l.title into v_owner,v_requester,v_listing,v_title
  from public.requests r join public.listings l on l.id=r.listing_id where r.id=new.request_id;
  v_recipient := case when new.sender_id=v_owner then v_requester else v_owner end;
  perform public.notify_user(v_recipient,new.sender_id,'message_new','Yeni mesaj',coalesce(v_title,'İlan') || ' hakkında yeni mesajınız var.','/ilan/'||v_listing::text);
  return new;
end; $$;
revoke all on function public.notify_new_message() from public, anon, authenticated;
drop trigger if exists notifications_new_message on public.messages;
create trigger notifications_new_message after insert on public.messages
for each row execute function public.notify_new_message();

create or replace function public.notify_request_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_title text; v_type text; v_heading text; v_body text;
begin
  if new.status is not distinct from old.status then return new; end if;
  select owner_id,title into v_owner,v_title from public.listings where id=new.listing_id;
  if new.status='kabul' then
    v_type := 'request_accepted'; v_heading := 'Talebin kabul edildi'; v_body := coalesce(v_title,'İlan') || ' talebin kabul edildi.';
  elsif new.status='reddedildi' then
    v_type := 'request_rejected'; v_heading := 'Talebin reddedildi'; v_body := coalesce(v_title,'İlan') || ' talebin reddedildi.';
  else return new;
  end if;
  perform public.notify_user(new.requester_id,v_owner,v_type,v_heading,v_body,'/taleplerim');
  return new;
end; $$;
revoke all on function public.notify_request_status() from public, anon, authenticated;
drop trigger if exists notifications_request_status on public.requests;
create trigger notifications_request_status after update of status on public.requests
for each row execute function public.notify_request_status();

create or replace function public.notify_trade_offer() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_requester uuid; v_owner uuid; v_listing uuid; v_title text; v_recipient uuid;
begin
  select r.requester_id,l.owner_id,l.id,l.title into v_requester,v_owner,v_listing,v_title
  from public.requests r join public.listings l on l.id=r.listing_id where r.id=new.request_id;
  v_recipient := case when new.proposer_id=v_owner then v_requester else v_owner end;
  perform public.notify_user(v_recipient,new.proposer_id,'trade_offer_new','Yeni takas teklifi',
    coalesce(v_title,'İlan') || ' için yeni takas teklifi geldi.','/ilan/'||v_listing::text);
  return new;
end; $$;
revoke all on function public.notify_trade_offer() from public, anon, authenticated;
drop trigger if exists notifications_new_trade_offer on public.trade_offer_versions;
create trigger notifications_new_trade_offer after insert on public.trade_offer_versions
for each row execute function public.notify_trade_offer();

create or replace function public.notify_trade_offer_decision() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_requester uuid; v_owner uuid; v_listing uuid; v_title text; v_actor uuid; v_heading text;
begin
  if new.status is not distinct from old.status or new.status not in ('accepted','rejected','expired') then return new; end if;
  select r.requester_id,l.owner_id,l.id,l.title into v_requester,v_owner,v_listing,v_title
  from public.requests r join public.listings l on l.id=r.listing_id where r.id=new.request_id;
  -- Teklifin sonucunu teklifi gonderen kisiye (new.proposer_id) bildir
  v_actor := case when new.proposer_id=v_owner then v_requester else v_owner end;
  v_heading := case new.status when 'accepted' then 'Takas teklifin kabul edildi' when 'rejected' then 'Takas teklifin reddedildi' else 'Takas teklifinin süresi doldu' end;
  perform public.notify_user(new.proposer_id,v_actor,'trade_offer_update',v_heading,
    coalesce(v_title,'İlan') || ' için takas teklifinin durumu güncellendi.','/ilan/'||v_listing::text);
  return new;
end; $$;
revoke all on function public.notify_trade_offer_decision() from public, anon, authenticated;
drop trigger if exists notifications_trade_offer_decision on public.trade_offer_versions;
create trigger notifications_trade_offer_decision after update of status on public.trade_offer_versions
for each row execute function public.notify_trade_offer_decision();

notify pgrst, 'reload schema';
