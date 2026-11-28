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
