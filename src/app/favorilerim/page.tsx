import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import IlanKarti, { type IlanOzet } from "@/components/IlanKarti";
import { favoriDegistir } from "@/app/ozellik-actions";

type FavoriIlan = IlanOzet & { status?: string | null };

export default async function Favorilerim() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const { data } = await supabase
    .from("favorites")
    .select(
      "listing_id, listings(id,title,category,condition,campus_or_district,district_id,listing_type,quantity,created_at,images,profiles!listings_owner_id_fkey(username,trust_score),status)"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const rows: IlanOzet[] = [];
  for (const r of data ?? []) {
    const raw = r.listings as unknown as FavoriIlan | FavoriIlan[] | null;
    const item = Array.isArray(raw) ? raw[0] : raw;
    if (item && item.status === "aktif") {
      rows.push(item);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#1C2520]">Favorilerim</h1>
        <Link className="text-sm font-medium text-[#1B4332] underline" href="/">
          İlanlara dön
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-[#E5E2D9] bg-white p-6 text-sm text-gray-600">
          Henüz favori ilan eklemedin.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map((ilan) => (
            <div key={ilan.id} className="space-y-2">
              <IlanKarti ilan={ilan} />
              <form action={favoriDegistir}>
                <input type="hidden" name="listing_id" value={ilan.id} />
                <input type="hidden" name="next" value="/favorilerim" />
                <button className="w-full rounded-xl border border-[#E5E2D9] bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50">
                  Favorilerden çıkar
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
