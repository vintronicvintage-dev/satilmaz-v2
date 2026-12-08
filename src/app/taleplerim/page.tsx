import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ILAN_DURUM_ETIKET, ilanTuruBilgisi, TALEP_ETIKET } from "@/lib/ilan";
import TeslimatFormu from "@/components/TeslimatFormu";

type IlanRow = {
  id: string;
  title: string;
  status: string;
  listing_type: string | null;
  requests: { id: string; status: string }[] | null;
};

type TalepRow = {
  id: string;
  status: string;
  note: string | null;
  delivery_code: string | null;
  listing_id: string;
  listings: { title: string; status: string; listing_type: string | null } | null;
};

export default async function Taleplerim() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  await supabase.rpc("expire_stale_reservations");

  const { data: ilanData } = await supabase
    .from("listings")
    .select("id, title, status, listing_type, requests(id, status)")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const { data: talepData } = await supabase
    .from("requests")
    .select("id, status, note, delivery_code, listing_id, listings(title, status, listing_type)")
    .eq("requester_id", user.id)
    .order("created_at", { ascending: false });

  const ilanlarim = (ilanData ?? []) as unknown as IlanRow[];
  const taleplerim = (talepData ?? []) as unknown as TalepRow[];

  return (
    <main className="mx-auto max-w-3xl space-y-10 px-4 py-6 sm:py-8">
      <section>
        <h1 className="mb-3 text-xl font-bold">İlanlarım</h1>
        {ilanlarim.length === 0 && (
          <p className="text-sm text-gray-500">Henüz ilan eklemedin.</p>
        )}
        <div className="space-y-3">
          {ilanlarim.map((i) => {
            const talepler = i.requests ?? [];
            const bekleyen = talepler.filter((t) => t.status === "beklemede").length;
            const kabul = talepler.find((t) => t.status === "kabul");
            const durum = ILAN_DURUM_ETIKET[i.status];
            const tur = ilanTuruBilgisi(i.listing_type);
            return (
              <div key={i.id} className="rounded-2xl border border-gray-200 bg-white p-4">
                <Link href={`/ilan/${i.id}`} className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{i.title}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${tur.rozetRenk}`}>
                        {tur.kisaEtiket}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">Toplam talep: {talepler.length}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {durum && (
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${durum.renk}`}>
                        {durum.etiket}
                      </span>
                    )}
                    {bekleyen > 0 && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                        {bekleyen} bekleyen talep
                      </span>
                    )}
                  </div>
                </Link>
                {i.status === "rezerve" && kabul && (
                  <>
                    <p className="mt-3 text-xs text-gray-600">
                      Alıcıdan teslimat kodunu isteyip teslimde gir.
                    </p>
                    <TeslimatFormu requestId={kabul.id} />
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Gönderdiğim Talepler</h2>
        {taleplerim.length === 0 && (
          <p className="text-sm text-gray-500">Henüz talep göndermedin.</p>
        )}
        <div className="space-y-3">
          {taleplerim.map((t) => (
            <div key={t.id} className="rounded-2xl border border-gray-200 bg-white p-4">
              <Link href={`/ilan/${t.listing_id}`} className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{t.listings?.title ?? "İlan"}</p>
                  {t.note && <p className="text-xs text-gray-500">“{t.note}”</p>}
                </div>
                <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs">
                  {TALEP_ETIKET[t.status] ?? t.status}
                </span>
              </Link>
              {t.status === "kabul" && t.delivery_code && (
                <p className="mt-3 rounded bg-emerald-50 p-2 text-sm text-emerald-800">
                  Teslimat kodun:{" "}
                  <span className="font-mono text-lg font-bold">{t.delivery_code}</span>{" "}
                  - Eşyayı teslim alırken ilan sahibine bu kodu söyle
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
