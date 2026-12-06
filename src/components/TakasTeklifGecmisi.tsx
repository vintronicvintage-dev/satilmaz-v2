import { takasTeklifKarar } from "@/app/ilan/[id]/takas-karar-actions";

type OfferVersion = {
  id: string;
  version_no: number;
  proposer_id: string;
  note: string | null;
  status: string;
  expires_at: string;
  created_at: string;
  items: { id: string; title: string; description: string; source_listing_id: string | null }[];
};

const statusLabels: Record<string, string> = {
  pending: "Yanıt bekliyor",
  accepted: "Kabul edildi",
  rejected: "Reddedildi",
  expired: "Süresi doldu",
  superseded: "Yeni teklifle değiştirildi",
};

export default function TakasTeklifGecmisi({
  versions,
  userId,
}: {
  versions: OfferVersion[];
  userId: string;
}) {
  if (!versions.length) return null;
  return (
    <div className="mt-3 space-y-3">
      <h3 className="text-sm font-bold text-[#1C2520]">Takas teklif geçmişi</h3>
      {versions.map((version) => {
        const benimTeklifim = version.proposer_id === userId;
        return (
          <article key={version.id} className="rounded-xl border border-[#E5E2D9] bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold">Teklif #{version.version_no} {benimTeklifim ? "(Senin teklifin)" : ""}</p>
              <span className="rounded-full bg-gray-100 px-2 py-1 text-[11px]">{statusLabels[version.status] ?? version.status}</span>
            </div>
            {version.note && <p className="mt-2 text-xs text-gray-600">{version.note}</p>}
            <ul className="mt-2 space-y-1">
              {version.items.map((item) => (
                <li key={item.id} className="rounded-lg bg-[#FAF9F5] px-2.5 py-2">
                  <p className="text-xs font-semibold">{item.title}</p>
                  {item.description && <p className="text-xs text-gray-500">{item.description}</p>}
                  {item.source_listing_id && <p className="text-[10px] text-gray-400">Mevcut ilandan</p>}
                </li>
              ))}
            </ul>
            {version.status === "pending" && !benimTeklifim && (
              <form action={takasTeklifKarar} className="mt-3 flex gap-2">
                <input type="hidden" name="version_id" value={version.id} />
                <button name="decision" value="accepted" className="rounded-lg bg-[#1B4332] px-3 py-2 text-xs font-semibold text-white">Teklifi kabul et</button>
                <button name="decision" value="rejected" className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700">Reddet</button>
              </form>
            )}
            {version.status === "pending" && <p className="mt-2 text-[11px] text-gray-500">Yanıt son zamanı: {new Date(version.expires_at).toLocaleString("tr-TR")}</p>}
          </article>
        );
      })}
    </div>
  );
}
