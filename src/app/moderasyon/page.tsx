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

const statusLabels: Record<string, string> = {
  pending: "Bekliyor",
  reviewing: "İnceleniyor",
  resolved: "Çözüldü",
  dismissed: "Reddedildi",
};

type SearchParams = Promise<{ durum?: string }>;

export default async function Moderasyon({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const status = ["pending", "reviewing", "resolved", "dismissed"].includes(params.durum ?? "")
    ? params.durum
    : "pending";

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");
  if (user.app_metadata?.role !== "moderator") redirect("/");

  let query = supabase
    .from("reports")
    .select("id,reporter_id,target_type,listing_id,target_user_id,reason,details,status,moderator_note,created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (status !== "all") query = query.eq("status", status);
  const { data, error } = await query;

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">Yönetim</p>
        <h1 className="mt-1 text-2xl font-bold text-[#1C2520]">Moderasyon paneli</h1>
        <p className="mt-1 text-sm text-gray-600">Şikâyetleri incele, durumlarını güncelle ve karar notu bırak.</p>
      </header>

      <nav aria-label="Şikâyet filtreleri" className="flex flex-wrap gap-2">
        {[
          ["pending", "Bekleyenler"],
          ["reviewing", "İnceleniyor"],
          ["resolved", "Çözüldü"],
          ["dismissed", "Reddedildi"],
          ["all", "Tümü"],
        ].map(([value, label]) => (
          <Link key={value} href={value === "all" ? "/moderasyon?durum=all" : `/moderasyon?durum=${value}`}
            aria-current={status === value ? "page" : undefined}
            className={`rounded-full border px-3 py-2 text-sm font-medium ${status === value ? "border-[#1B4332] bg-[#E8F5EC] text-[#1B4332]" : "border-[#E5E2D9] bg-white text-gray-600"}`}>
            {label}
          </Link>
        ))}
      </nav>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Şikâyetler yüklenemedi. Lütfen yeniden dene.</p>
      ) : (data ?? []).length === 0 ? (
        <p className="rounded-2xl border border-[#E5E2D9] bg-white p-6 text-sm text-gray-600">Bu filtrede şikâyet yok.</p>
      ) : (
        <div className="space-y-3">
          {(data ?? []).map((r) => (
            <article key={r.id} className="space-y-3 rounded-2xl border border-[#E5E2D9] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{r.target_type === "listing" ? "İlan şikâyeti" : "Kullanıcı şikâyeti"}</strong>
                <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs">{statusLabels[r.status] ?? r.status}</span>
              </div>
              <p className="text-xs text-gray-500">
                {new Date(r.created_at).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}
                {" · "}Şikâyet eden: <span className="font-mono">{r.reporter_id.slice(0, 8)}</span>
              </p>
              <p className="text-sm">Neden: <b>{reasonLabels[r.reason] ?? r.reason}</b></p>
              <p className="whitespace-pre-wrap break-words text-sm text-gray-700">{r.details || "Açıklama yok."}</p>
              {r.listing_id && (
                <Link className="inline-block text-sm font-medium text-[#1B4332] underline" href={`/ilan/${r.listing_id}`}>İlanı aç</Link>
              )}
              {r.target_user_id && (
                <p className="text-xs text-gray-500">Şikâyet edilen kullanıcı: <span className="font-mono">{r.target_user_id}</span></p>
              )}
              <form action={sikayetDurumuGuncelle} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
                <input type="hidden" name="report_id" value={r.id} />
                <select name="status" defaultValue={r.status} className="rounded-xl border border-[#E5E2D9] p-2 text-sm">
                  <option value="reviewing">İnceleniyor</option>
                  <option value="resolved">Çözüldü</option>
                  <option value="dismissed">Reddedildi</option>
                </select>
                <input name="moderator_note" defaultValue={r.moderator_note} maxLength={1000} placeholder="Moderatör notu"
                  className="min-w-0 rounded-xl border border-[#E5E2D9] p-2 text-sm" />
                <button className="rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2D6A4F]">Kaydet</button>
              </form>
            </article>
          ))}
        </div>
      )}
      <p className="text-xs text-gray-500">Güvenlik için bu sayfa yalnızca sunucu tarafından moderator rolü doğrulanan hesaplara açıktır.</p>
    </main>
  );
}
