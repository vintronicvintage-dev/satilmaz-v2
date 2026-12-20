-- Satilmaz v2 security hardening
-- Applied to the new Supabase project only.
-- Removes destructive API-role privileges and narrows profile visibility.

REVOKE TRUNCATE ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

REVOKE SELECT ON TABLE public.profiles FROM anon, authenticated;
REVOKE SELECT (
  id, username, campus_or_district, trust_score, given_count, received_count,
  active_request_limit, created_at, location_type, district_id,
  neighborhood_id, university_id, campus_name
) ON TABLE public.profiles FROM anon, authenticated;
GRANT SELECT (
  id, username, campus_or_district, district_id, trust_score,
  given_count, received_count
) ON TABLE public.profiles TO anon, authenticated;

-- Trigger-only: not an RPC.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Maintenance is no longer callable by anonymous visitors.
REVOKE EXECUTE ON FUNCTION public.expire_stale_reservations() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.expire_stale_reservations() TO authenticated;
