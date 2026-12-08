import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sikayetDurumuGuncelle } from "@/app/ozellik-actions";

const reasonLabels: Record<string, string> = {
  spam: "Spam",
  scam: "Dolandırıcılık",
  prohibited: "Yasaklı ürün",
  harassment: "Taciz / rahatsız etme",
  misleading: "Yanıltıcı içerik",
  other: "Diğer",
};

export default async function Moderasyon() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");
  if (user.app_metadata?.role !== "moderator") redirect("/");

  const { data } = await supabase
    .from("reports")
    .select("id,target_type,listing_id,target_user_id,reason,details,status,moderator_note,created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <main className="mx-auto max-w-5xl space-y-4 px-4 py-6">
      <h1 className="text-2xl font-bold text-[#1C2520]">Moderasyon paneli</h1>
      <p className="text-sm text-gray-600">
        Şikâyetleri incele, durumlarını güncelle ve karar notu bırak.
      </p>
      {(data ?? []).length === 0 ? (
        <p className="rounded-2xl border border-[#E5E2D9] bg-white p-6 text-sm text-gray-600">
          Bekleyen şikâyet yok.
        </p>
      ) : (
        <div className="space-y-3">
          {(data ?? []).map((r) => (
            <article
              key={r.id}
              className="space-y-3 rounded-2xl border border-[#E5E2D9] bg-white p-4"
            >
              <div className="flex flex-wrap justify-between gap-2">
                <strong>
                  {r.target_type === "listing" ? "İlan şikâyeti" : "Kullanıcı şikâyeti"}
                </strong>
                <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs">
                  {r.status}
                </span>
              </div>
              <p className="text-sm">
                Neden: <b>{reasonLabels[r.reason] ?? r.reason}</b>
              </p>
              <p className="text-sm text-gray-700">{r.details || "Açıklama yok."}</p>
              {r.listing_id && (
                <Link
                  className="inline-block text-sm font-medium text-[#1B4332] underline"
                  href={`/ilan/${r.listing_id}`}
                >
                  İlanı aç
                </Link>
              )}
              <form
                action={sikayetDurumuGuncelle}
                className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]"
              >
                <input type="hidden" name="report_id" value={r.id} />
                <select
                  name="status"
                  defaultValue={r.status}
                  className="rounded-xl border border-[#E5E2D9] p-2 text-sm"
                >
                  <option value="reviewing">İnceleniyor</option>
                  <option value="resolved">Çözüldü</option>
                  <option value="dismissed">Reddedildi</option>
                </select>
                <input
                  name="moderator_note"
                  defaultValue={r.moderator_note}
                  placeholder="Moderatör notu"
                  className="rounded-xl border border-[#E5E2D9] p-2 text-sm"
                />
                <button className="rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2D6A4F]">
                  Kaydet
                </button>
              </form>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
