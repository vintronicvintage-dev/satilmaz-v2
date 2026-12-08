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
