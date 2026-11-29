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
