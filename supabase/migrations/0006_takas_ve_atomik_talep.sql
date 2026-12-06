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
