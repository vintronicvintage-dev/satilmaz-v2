-- Optimize auth.uid() evaluation in RLS policies.
-- Authorization semantics remain unchanged; auth.uid() is evaluated once per statement.

ALTER POLICY "Aktif ilanlar herkese açık"
ON public.listings
USING (status = 'aktif' OR (SELECT auth.uid()) = owner_id);

ALTER POLICY "İlan sahibi ilanını günceller"
ON public.listings
USING ((SELECT auth.uid()) = owner_id)
WITH CHECK ((SELECT auth.uid()) = owner_id);

ALTER POLICY "Talep tarafları mesaj gönderebilir"
ON public.messages
WITH CHECK (
  sender_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1
    FROM public.requests r
    JOIN public.listings l ON l.id = r.listing_id
    WHERE r.id = messages.request_id
      AND (r.requester_id = (SELECT auth.uid()) OR l.owner_id = (SELECT auth.uid()))
      AND r.status IN ('beklemede', 'kabul')
  )
);

ALTER POLICY "Kullanıcı kendi profilini günceller"
ON public.profiles
USING ((SELECT auth.uid()) = id)
WITH CHECK ((SELECT auth.uid()) = id);
