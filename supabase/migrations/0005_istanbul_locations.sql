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
