import { createClient } from "@/lib/supabase/server";

type Ay = {
  month: string;
  free_shares: number;
  completed_trades: number;
};

type EtkiIstatistikleri = {
  members: number;
  active_users_30d: number;
  free_shares: number;
  completed_trades: number;
  completed_actions: number;
  monthly: Ay[];
};

const bosVeri: EtkiIstatistikleri = {
  members: 0,
  active_users_30d: 0,
  free_shares: 0,
  completed_trades: 0,
  completed_actions: 0,
  monthly: [],
};

function ayEtiketi(ay: string) {
  const [yil, numara] = ay.split("-").map(Number);
  return new Intl.DateTimeFormat("tr-TR", { month: "short" }).format(new Date(yil, numara - 1, 1));
}

export default async function ToplulukEtkiPaneli() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_community_impact_stats");
  const stats = !error && data ? (data as EtkiIstatistikleri) : bosVeri;
  const aylikEnYuksek = Math.max(
    1,
    ...stats.monthly.map((ay) => ay.free_shares + ay.completed_trades)
  );

  return (
    <section aria-labelledby="topluluk-etkisi-baslik" className="mb-5 overflow-hidden rounded-2xl border border-[#D9E5DC] bg-white shadow-xs sm:mb-6 sm:rounded-3xl">
      <div className="border-b border-[#E5E2D9] bg-[#F4F8F3] px-4 py-4 sm:px-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2D6A4F]">Satılmaz · Sosyal fayda</p>
        <h2 id="topluluk-etkisi-baslik" className="mt-1 text-xl font-extrabold text-[#174F36] sm:text-2xl">Birlikte yeniden değerlendiriyoruz</h2>
        <p className="mt-1 text-sm text-gray-600">Ücretsiz paylaşımlar ve tamamlanan takaslarla oluşan topluluk etkisi.</p>
      </div>

      <div className="grid grid-cols-2 gap-px bg-[#E5E2D9] sm:grid-cols-4">
        {[
          { label: "Toplam üye", value: stats.members, icon: "👥" },
          { label: "Son 30 günde giriş yapan", value: stats.active_users_30d, icon: "🌱" },
          { label: "Tamamlanan ücretsiz paylaşım", value: stats.free_shares, icon: "🎁" },
          { label: "Tamamlanan takas", value: stats.completed_trades, icon: "⇄" },
        ].map((item) => (
          <div key={item.label} className="bg-white px-3 py-4 sm:px-4">
            <span aria-hidden="true" className="text-lg">{item.icon}</span>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#174F36]">{item.value.toLocaleString("tr-TR")}</p>
            <p className="mt-0.5 text-xs font-medium leading-4 text-gray-500">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="font-bold text-[#1C2520]">Son 6 ayın topluluk hareketi</h3>
            <p className="mt-0.5 text-xs text-gray-500">Tamamlanan ücretsiz paylaşımlar ve takaslar</p>
          </div>
          <p className="text-sm font-bold text-[#174F36]">{stats.completed_actions.toLocaleString("tr-TR")} toplam işlem</p>
        </div>
        <div className="mt-4 grid grid-cols-6 items-end gap-2" role="img" aria-label="Son altı ayda tamamlanan ücretsiz paylaşım ve takas sayıları">
          {stats.monthly.map((ay) => {
            const freeHeight = (ay.free_shares / aylikEnYuksek) * 100;
            const tradeHeight = (ay.completed_trades / aylikEnYuksek) * 100;
            return (
              <div key={ay.month} className="flex min-w-0 flex-col items-center gap-2">
                <span className="text-[10px] font-semibold tabular-nums text-gray-500">{(ay.free_shares + ay.completed_trades).toLocaleString("tr-TR")}</span>
                <div className="flex h-24 w-full items-end justify-center gap-1 rounded-lg bg-[#F5F7F3] px-1 pb-1">
                  <span title={`Ücretsiz paylaşım: ${ay.free_shares}`} className="w-2/5 rounded-t-sm bg-[#75B798]" style={{ height: `${Math.max(ay.free_shares ? 5 : 0, freeHeight)}%` }} />
                  <span title={`Takas: ${ay.completed_trades}`} className="w-2/5 rounded-t-sm bg-[#2D6A4F]" style={{ height: `${Math.max(ay.completed_trades ? 5 : 0, tradeHeight)}%` }} />
                </div>
                <span className="text-[10px] font-medium capitalize text-gray-500">{ayEtiketi(ay.month)}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-600">
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#75B798]" /> Ücretsiz paylaşım</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#2D6A4F]" /> Takas</span>
        </div>
        <p className="mt-4 rounded-xl bg-[#F4F8F3] px-3 py-2.5 text-xs leading-5 text-[#42634E]">Yalnızca teslimatı iki tarafça tamamlanmış işlemler sayılır. Para bağışı veya ödeme bu istatistiklere dahil değildir.</p>
      </div>
    </section>
  );
}
