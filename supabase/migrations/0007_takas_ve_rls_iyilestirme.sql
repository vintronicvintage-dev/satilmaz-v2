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
