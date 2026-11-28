import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import IlanKarti, { type IlanOzet } from "@/components/IlanKarti";
import { KATEGORILER } from "@/lib/ilan";

function KategoriIkon({ deger }: { deger: string }) {
  switch (deger) {
    case "kitap":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      );
    case "elektronik":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M2 20h20" />
        </svg>
      );
    case "ev_esyasi":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3" />
          <path d="M2 11v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H6v-2a2 2 0 0 0-4 0Z" />
          <path d="M4 18v2" />
          <path d="M20 18v2" />
        </svg>
      );
    case "giyim":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
        </svg>
      );
    case "spor_hobi":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <circle cx="5.5" cy="17.5" r="3.5" />
          <circle cx="18.5" cy="17.5" r="3.5" />
          <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h2" />
        </svg>
      );
    case "egitim":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
          <path d="M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
      );
    case "diger":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
          <circle cx="12" cy="12" r="1.5" />
          <circle cx="19" cy="12" r="1.5" />
          <circle cx="5" cy="12" r="1.5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
  }
}

export default async function AnaSayfa({
  searchParams,
}: {
  searchParams: Promise<{
    kategori?: string;
    konum?: string;
    q?: string;
    tur?: string;
    siralama?: string;
  }>;
}) {
  const { kategori, konum, q, tur, siralama } = await searchParams;
  const supabase = await createClient();

  let sorgu = supabase
    .from("listings")
    .select(
      "id, title, category, condition, campus_or_district, listing_type, created_at, images, profiles!listings_owner_id_fkey(username, trust_score)"
    )
    .eq("status", "aktif")
    .order("created_at", { ascending: siralama === "eski" })
    .limit(60);

  if (kategori && KATEGORILER.some((k) => k.deger === kategori)) {
    sorgu = sorgu.eq("category", kategori);
  }
  if (tur === "paylasim" || tur === "takas") {
    sorgu = sorgu.eq("listing_type", tur);
  }
  if (konum?.trim()) {
    const temiz = konum.trim().replace(/[%_,()]/g, "");
    if (temiz) sorgu = sorgu.ilike("campus_or_district", `%${temiz}%`);
  }
  if (q?.trim()) {
    const temizQ = q.trim().replace(/[%_,()]/g, "");
    if (temizQ) sorgu = sorgu.ilike("title", `%${temizQ}%`);
  }

  const { data } = await sorgu;
  const ilanlar = (data ?? []) as unknown as IlanOzet[];

  const filtreUrl = (yeni: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const birlesik = { kategori, konum, q, tur, siralama, ...yeni };
    Object.entries(birlesik).forEach(([anahtar, deger]) => {
      if (deger && deger.trim() !== "") p.set(anahtar, deger);
    });
    const str = p.toString();
    return str ? `/?${str}` : "/";
  };

  const aktifFiltreVar = Boolean(kategori || konum || q || tur);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* SOL PANEL: Filtreler */}
        <aside className="w-full shrink-0 rounded-2xl border border-[#E5E2D9] bg-[#FAF9F5] p-4 shadow-xs lg:w-64">
          <div className="mb-4 flex items-center justify-between border-b border-[#E5E2D9] pb-3">
            <div className="flex items-center gap-2 font-bold text-[#1C2520]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 text-[#1B4332]">
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
              </svg>
              <span>Filtreler</span>
            </div>
            {aktifFiltreVar && (
              <Link
                href="/"
                className="text-xs font-medium text-gray-500 transition hover:text-[#1B4332] hover:underline"
              >
                Temizle
              </Link>
            )}
          </div>

          {/* İlan Türü */}
          <div className="border-b border-[#E5E2D9] pb-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-sm font-bold text-[#1C2520]">İlan Türü</span>
              <span className="text-xs text-gray-400">⌃</span>
            </div>
            <div className="space-y-2 text-sm">
              <Link
                href={filtreUrl({ tur: tur === "paylasim" ? undefined : "paylasim" })}
                className="flex items-center justify-between rounded-lg px-1.5 py-1 transition hover:bg-[#EFECE4]/60"
              >
                <span className="flex items-center gap-2 text-gray-700">
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${
                      tur === "paylasim"
                        ? "border-[#1B4332] bg-[#1B4332] text-white"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    {tur === "paylasim" ? "✓" : ""}
                  </span>
                  <span>🎁 Ücretsiz Paylaşım</span>
                </span>
              </Link>

              <Link
                href={filtreUrl({ tur: tur === "takas" ? undefined : "takas" })}
                className="flex items-center justify-between rounded-lg px-1.5 py-1 transition hover:bg-[#EFECE4]/60"
              >
                <span className="flex items-center gap-2 text-gray-700">
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${
                      tur === "takas"
                        ? "border-[#1B4332] bg-[#1B4332] text-white"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    {tur === "takas" ? "✓" : ""}
                  </span>
                  <span>⇄ Takas</span>
                </span>
              </Link>
            </div>
          </div>

          {/* Kategori */}
          <div className="border-b border-[#E5E2D9] py-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-sm font-bold text-[#1C2520]">Kategori</span>
              <span className="text-xs text-gray-400">⌃</span>
            </div>
            <div className="space-y-1.5 text-sm">
              {KATEGORILER.map((k) => {
                const secili = kategori === k.deger;
                return (
                  <Link
                    key={k.deger}
                    href={filtreUrl({ kategori: secili ? undefined : k.deger })}
                    className="flex items-center justify-between rounded-lg px-1.5 py-1 transition hover:bg-[#EFECE4]/60"
                  >
                    <span className="flex items-center gap-2 text-gray-700">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${
                          secili
                            ? "border-[#1B4332] bg-[#1B4332] text-white"
                            : "border-gray-300 bg-white"
                        }`}
                      >
                        {secili ? "✓" : ""}
                      </span>
                      <span>{k.etiket}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Konum */}
          <div className="pt-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-sm font-bold text-[#1C2520]">Konum</span>
              <span className="text-xs text-gray-400">⌃</span>
            </div>
            <form method="get" className="space-y-2">
              {kategori && <input type="hidden" name="kategori" value={kategori} />}
              {tur && <input type="hidden" name="tur" value={tur} />}
              {q && <input type="hidden" name="q" value={q} />}
              <input
                name="konum"
                defaultValue={konum ?? ""}
                placeholder="Şehir / İlçe / Kampüs"
                className="w-full rounded-xl border border-[#E5E2D9] bg-white px-3 py-2 text-sm outline-none focus:border-[#2D6A4F]"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#1B4332] py-2 text-xs font-semibold text-white transition hover:bg-[#2D6A4F]"
              >
                Konumu Uygula
              </button>
            </form>
          </div>
        </aside>

        {/* SAĞ ANA VİTRİN */}
        <div className="min-w-0 flex-1 space-y-5">
          {/* Üst Arama Çubuğu */}
          <form
            method="get"
            className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
          >
            {kategori && <input type="hidden" name="kategori" value={kategori} />}
            {tur && <input type="hidden" name="tur" value={tur} />}
            <div className="relative flex-1">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                name="q"
                defaultValue={q ?? ""}
                placeholder="Ne arıyorsun? (ör. kitap, laptop, masa...)"
                className="w-full rounded-xl border border-[#E5E2D9] bg-white py-3 pl-10 pr-4 text-sm shadow-2xs outline-none focus:border-[#2D6A4F]"
              />
            </div>

            <div className="relative sm:w-56">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
              >
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <input
                name="konum"
                defaultValue={konum ?? ""}
                placeholder="Tüm Şehirler / Semt"
                className="w-full rounded-xl border border-[#E5E2D9] bg-white py-3 pl-10 pr-4 text-sm shadow-2xs outline-none focus:border-[#2D6A4F]"
              />
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#2D6A4F]"
            >
              Ara
            </button>
          </form>

          {/* Yatay İkonlu Kategori Şeridi */}
          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
            <Link
              href={filtreUrl({ kategori: undefined })}
              className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-center text-xs transition ${
                !kategori
                  ? "border-[#74C69D] bg-[#E8F5EC] font-bold text-[#1B4332] shadow-2xs"
                  : "border-[#E5E2D9] bg-white font-medium text-gray-700 hover:border-[#74C69D]"
              }`}
            >
              <KategoriIkon deger="tumu" />
              <span className="truncate">Tümü</span>
            </Link>

            {KATEGORILER.map((k) => {
              const aktif = kategori === k.deger;
              return (
                <Link
                  key={k.deger}
                  href={filtreUrl({ kategori: aktif ? undefined : k.deger })}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-center text-xs transition ${
                    aktif
                      ? "border-[#74C69D] bg-[#E8F5EC] font-bold text-[#1B4332] shadow-2xs"
                      : "border-[#E5E2D9] bg-white font-medium text-gray-700 hover:border-[#74C69D]"
                  }`}
                >
                  <KategoriIkon deger={k.deger} />
                  <span className="w-full truncate">{k.etiket}</span>
                </Link>
              );
            })}
          </div>

          {/* Başlık ve Sıralama Şeridi */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-baseline gap-2.5">
              <h1 className="text-xl font-bold text-[#1C2520]">
                Yeni Eklenen İlanlar
              </h1>
              <span className="text-sm text-gray-500">
                {ilanlar.length} ilan
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-600">
              <span>Sıralama:</span>
              <div className="inline-flex rounded-xl border border-[#E5E2D9] bg-white p-1">
                <Link
                  href={filtreUrl({ siralama: undefined })}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    siralama !== "eski"
                      ? "bg-[#E8F5EC] text-[#1B4332]"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  En Yeni
                </Link>
                <Link
                  href={filtreUrl({ siralama: "eski" })}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    siralama === "eski"
                      ? "bg-[#E8F5EC] text-[#1B4332]"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  En Eski
                </Link>
              </div>
            </div>
          </div>

          {/* İlan Kartları Vitrini */}
          {ilanlar.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E2D9] bg-white py-16 text-center">
              <p className="text-base font-semibold text-gray-700">
                Şu an bu kriterlere uygun aktif ilan yok.
              </p>
              <p className="mt-1 text-sm text-gray-500">
                İlk ilanı sen ekleyerek toplulukta paylaşımı başlatabilirsin!
              </p>
              <Link
                href="/ilan-ekle"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2D6A4F]"
              >
                + İlan Ver
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {ilanlar.map((ilan) => (
                <IlanKarti key={ilan.id} ilan={ilan} />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
