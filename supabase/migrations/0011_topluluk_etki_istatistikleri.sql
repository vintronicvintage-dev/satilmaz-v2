-- 0011: Public-safe aggregate community impact statistics.
-- Exposes counts only; no personal or transaction-level data is returned.

create or replace function public.get_community_impact_stats()
returns jsonb
language sql
stable
security definer
set search_path = public, auth
as $$
  with monthly as (
    select
      date_trunc('month', m.month_start)::date as month_start,
      count(r.id) filter (where l.listing_type = 'paylasim')::integer as free_shares,
      count(r.id) filter (where l.listing_type = 'takas')::integer as completed_trades
    from generate_series(
      date_trunc('month', now()) - interval '5 months',
      date_trunc('month', now()),
      interval '1 month'
    ) as m(month_start)
    left join public.requests r
      on r.status = 'tamamlandi'
     and r.created_at >= m.month_start
     and r.created_at < m.month_start + interval '1 month'
    left join public.listings l on l.id = r.listing_id
    group by m.month_start
    order by m.month_start
  ),
  totals as (
    select
      count(*) filter (where l.listing_type = 'paylasim')::integer as free_shares,
      count(*) filter (where l.listing_type = 'takas')::integer as completed_trades
    from public.requests r
    join public.listings l on l.id = r.listing_id
    where r.status = 'tamamlandi'
  )
  select jsonb_build_object(
    'members', (select count(*)::integer from public.profiles),
    'active_users_30d', (select count(*)::integer from auth.users where last_sign_in_at >= now() - interval '30 days'),
    'free_shares', totals.free_shares,
    'completed_trades', totals.completed_trades,
    'completed_actions', totals.free_shares + totals.completed_trades,
    'monthly', coalesce(
      (select jsonb_agg(jsonb_build_object(
        'month', to_char(month_start, 'YYYY-MM'),
        'free_shares', free_shares,
        'completed_trades', completed_trades
      ) order by month_start) from monthly),
      '[]'::jsonb
    )
  )
  from totals;
$$;

revoke all on function public.get_community_impact_stats() from public;
grant execute on function public.get_community_impact_stats() to anon, authenticated;

notify pgrst, 'reload schema';
