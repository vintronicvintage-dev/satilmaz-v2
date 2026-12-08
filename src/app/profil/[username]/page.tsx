import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import IlanKarti, { type IlanOzet } from "@/components/IlanKarti";
import { ilceAdi } from "@/lib/location";
import KullaniciSikayetFormu from "@/components/KullaniciSikayetFormu";

export default async function ProfilSayfasi({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // E-posta / telefon gibi kişisel veriler seçilmez
  const { data: yeniProfil, error: profilHata } = await supabase
    .from("profiles")
    .select("id, username, campus_or_district, district_id, trust_score, given_count, received_count")
    .eq("username", decodeURIComponent(username))
    .maybeSingle();

  const profil = (
    profilHata
      ? (
          await supabase
            .from("profiles")
            .select("id, username, campus_or_district, trust_score, given_count, received_count")
            .eq("username", decodeURIComponent(username))
            .maybeSingle()
        ).data
      : yeniProfil
  ) as typeof yeniProfil;

  if (!profil) notFound();

  const { data: yeniIlanlar, error: ilanlarHata } = await supabase
    .from("listings")
    .select(
      "id, title, category, condition, campus_or_district, district_id, listing_type, quantity, created_at, images, status, profiles!listings_owner_id_fkey(username, trust_score)"
    )
    .eq("owner_id", profil.id)
    .in("status", ["aktif", "teslim_edildi"])
    .order("created_at", { ascending: false })
    .limit(60);

  const data = ilanlarHata
    ? (
        await supabase
          .from("listings")
          .select(
            "id, title, category, condition, campus_or_district, listing_type, created_at, images, status, profiles!listings_owner_id_fkey(username, trust_score)"
          )
          .eq("owner_id", profil.id)
          .in("status", ["aktif", "teslim_edildi"])
          .order("created_at", { ascending: false })
          .limit(60)
      ).data
    : yeniIlanlar;

  const hepsi = (data ?? []) as unknown as (IlanOzet & { status: string })[];
  const aktif = hepsi.filter((i) => i.status === "aktif");
  const tamamlanan = hepsi.filter((i) => i.status === "teslim_edildi");

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:py-8">
      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold">{profil.username}</h1>
          <KullaniciSikayetFormu targetUserId={profil.id} currentUserId={user?.id ?? null} />
        </div>
        <p className="text-sm text-gray-600">📍 {ilceAdi(profil.district_id) || profil.campus_or_district}</p>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-emerald-50 p-3">
            <p className="text-2xl font-bold text-emerald-700">{profil.trust_score ?? 0}</p>
            <p className="text-xs text-gray-600">Güven puanı</p>
          </div>
          <div className="rounded-xl bg-gray-50 p-3">
            <p className="text-2xl font-bold">{profil.given_count ?? 0}</p>
            <p className="text-xs text-gray-600">Verdiği</p>
          </div>
          <div className="rounded-xl bg-gray-50 p-3">
            <p className="text-2xl font-bold">{profil.received_count ?? 0}</p>
            <p className="text-xs text-gray-600">Aldığı</p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Aktif ilanlar</h2>
        {aktif.length === 0 ? (
          <p className="text-sm text-gray-500">Aktif ilan yok.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {aktif.map((i) => (
              <IlanKarti key={i.id} ilan={i} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Tamamlanan paylaşımlar</h2>
        {tamamlanan.length === 0 ? (
          <p className="text-sm text-gray-500">Henüz tamamlanan paylaşım yok.</p>
        ) : (
          <div className="grid gap-4 opacity-80 sm:grid-cols-2 lg:grid-cols-3">
            {tamamlanan.map((i) => (
              <IlanKarti key={i.id} ilan={i} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
