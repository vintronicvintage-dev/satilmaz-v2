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
