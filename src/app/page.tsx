import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import IlanKarti, { type IlanOzet } from "@/components/IlanKarti";
import { KATEGORILER } from "@/lib/ilan";
import KonumFiltreFormu from "@/components/KonumFiltreFormu";
import { ISTANBUL_UNIVERSITELERI, ilceAdi, mahalleAdi, type KonumTuru } from "@/lib/location";
import ToplulukEtkiPaneli from "@/components/ToplulukEtkiPaneli";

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
    location_type?: string;
    district_id?: string;
    neighborhood_id?: string;
    university_id?: string;
    campus_name?: string;
    q?: string;
    tur?: string;
    siralama?: string;
    sayfa?: string;
  }>;
}) {
  const { kategori, konum, location_type, district_id, neighborhood_id, university_id, campus_name, q, tur, siralama, sayfa } = await searchParams;
  const sayfaNo = Math.max(1, Number.parseInt(sayfa ?? "1", 10) || 1);
  const sayfaBoyutu = 16;
  const supabase = await createClient();

  let sorgu = supabase
    .from("listings")
    .select(
      "id, title, category, condition, campus_or_district, district_id, listing_type, quantity, created_at, images, profiles!listings_owner_id_fkey(username, trust_score)",
      { count: "estimated" }
    )
    .eq("status", "aktif")
    .order("created_at", { ascending: siralama === "eski" })
    .range((sayfaNo - 1) * sayfaBoyutu, sayfaNo * sayfaBoyutu - 1);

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
  if (district_id && ilceAdi(district_id)) {
    sorgu = sorgu.eq("district_id", Number(district_id));
  }
  if (location_type === "mahalle" && neighborhood_id && mahalleAdi(district_id, neighborhood_id)) {
    sorgu = sorgu.eq("neighborhood_id", Number(neighborhood_id));
  }
  if (location_type === "kampus" && university_id && ISTANBUL_UNIVERSITELERI.some((item) => item.id === university_id)) {
    sorgu = sorgu.eq("university_id", university_id);
    const temizKampus = campus_name?.trim().replace(/[%_,()]/g, "");
    if (temizKampus) sorgu = sorgu.ilike("campus_name", `%${temizKampus}%`);
  }
  if (q?.trim()) {
    const temizQ = q.trim().replace(/[%_,()]/g, "");
    if (temizQ) sorgu = sorgu.ilike("title", `%${temizQ}%`);
  }

  // Run expiry maintenance alongside the listing query so it does not delay
  // the first visible results.
  const [sonuc] = await Promise.all([
    sorgu,
    supabase.rpc("expire_stale_reservations"),
  ]);
  let { data, count, error } = sonuc;
  if (error) {
    // 0004/0005 migration'ları henüz uygulanmadıysa mevcut sütunlarla yedek sorgu çalıştır
    let yedek = supabase
      .from("listings")
      .select(
        "id, title, category, condition, campus_or_district, listing_type, created_at, images, profiles!listings_owner_id_fkey(username, trust_score)",
        { count: "exact" }
      )
      .eq("status", "aktif")
      .order("created_at", { ascending: siralama === "eski" })
      .range((sayfaNo - 1) * sayfaBoyutu, sayfaNo * sayfaBoyutu - 1);

    if (kategori && KATEGORILER.some((k) => k.deger === kategori)) {
      yedek = yedek.eq("category", kategori);
    }
    if (tur === "paylasim" || tur === "takas") {
      yedek = yedek.eq("listing_type", tur);
    }
    const konumArama =
      konum?.trim() ||
      mahalleAdi(district_id, neighborhood_id) ||
      ilceAdi(district_id) ||
      campus_name?.trim() ||
      "";
    if (konumArama) {
      const temiz = konumArama.replace(/[%_,()]/g, "");
      if (temiz) yedek = yedek.ilike("campus_or_district", `%${temiz}%`);
    }
    if (q?.trim()) {
      const temizQ = q.trim().replace(/[%_,()]/g, "");
      if (temizQ) yedek = yedek.ilike("title", `%${temizQ}%`);
    }
    const yedekSonuc = await yedek;
    data = yedekSonuc.data as typeof data;
    count = yedekSonuc.count;
    error = yedekSonuc.error;
  }
  const ilanlar = (data ?? []) as unknown as IlanOzet[];
  const toplamSayfa = Math.max(1, Math.ceil((count ?? 0) / sayfaBoyutu));

  const filtreUrl = (yeni: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const filtreDegisiyor = ["kategori", "konum", "location_type", "district_id", "neighborhood_id", "university_id", "campus_name", "q", "tur", "siralama"].some((k) =>
      Object.prototype.hasOwnProperty.call(yeni, k)
    );
    const birlesik = {
      kategori,
      konum,
      location_type,
      district_id,
      neighborhood_id,
      university_id,
      campus_name,
      q,
      tur,
      siralama,
      sayfa: filtreDegisiyor ? "1" : String(sayfaNo),
      ...yeni,
    };
    Object.entries(birlesik).forEach(([anahtar, deger]) => {
      if (deger && deger.trim() !== "") p.set(anahtar, deger);
    });
    const str = p.toString();
    return str ? `/?${str}` : "/";
  };

  const aktifFiltreVar = Boolean(kategori || konum || location_type || district_id || neighborhood_id || university_id || campus_name || q || tur);
  const konumBaslangic = {
    location_type: (location_type === "mahalle" || location_type === "kampus" ? location_type : "") as KonumTuru | "",
    district_id: district_id ?? "",
    neighborhood_id: neighborhood_id ?? "",
    university_id: university_id ?? "",
    campus_name: campus_name ?? "",
  };

  return (
    <main className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6">
      <section className="relative mb-4 overflow-hidden rounded-2xl bg-gradient-to-br from-[#2D8A5F] via-[#1B6B48] to-[#124A35] px-4 py-5 text-white shadow-sm sm:mb-6 sm:rounded-3xl sm:px-8 sm:py-9">
        <div aria-hidden="true" className="absolute -right-12 -top-20 h-64 w-64 rounded-full border-[34px] border-white/10 sm:right-8 sm:top-[-7rem]" />
        <div className="relative max-w-3xl">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-100">Paylaş, takas et, yeniden değerlendir</p>
          <h1 className="max-w-2xl text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">İyi eşyalar yeni sahiplerini bekliyor.</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-emerald-50 sm:text-base">Aradığını bul, kullanmadığını toplulukla paylaş.</p>
          <form method="get" className="mt-4 grid gap-2 rounded-xl bg-white p-2 shadow-md md:grid-cols-[minmax(0,1fr)_auto] sm:mt-5 sm:rounded-2xl">
            {kategori && <input type="hidden" name="kategori" value={kategori} />}
            {tur && <input type="hidden" name="tur" value={tur} />}
            {location_type && <input type="hidden" name="location_type" value={location_type} />}
            {district_id && <input type="hidden" name="district_id" value={district_id} />}
            {neighborhood_id && <input type="hidden" name="neighborhood_id" value={neighborhood_id} />}
            {university_id && <input type="hidden" name="university_id" value={university_id} />}
            {campus_name && <input type="hidden" name="campus_name" value={campus_name} />}
            <label className="flex min-w-0 items-center gap-2 rounded-xl border border-[#E5E2D9] px-3 text-[#1C2520] focus-within:border-[#2D8A5F] focus-within:ring-2 focus-within:ring-[#2D8A5F]/20">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 shrink-0 text-[#2D6A4F]"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
              <input name="q" defaultValue={q ?? ""} placeholder="Ne arıyorsun?" aria-label="İlanlarda ara" className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-gray-500" />
            </label>
            <button type="submit" className="min-h-12 rounded-xl bg-[#17603F] px-6 text-sm font-bold text-white transition hover:bg-[#104A31] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17603F]">İlan ara</button>
          </form>
        </div>
      </section>

      <ToplulukEtkiPaneli />

      {/* Topluluk kısayolları */}
      <section aria-label="Topluluk kısayolları" className="mb-5 grid grid-cols-3 gap-2.5 sm:mb-6 sm:gap-3">
        <Link href="/hafta" className="group flex min-h-28 flex-col justify-between rounded-2xl border border-[#D9E5DC] bg-white p-3 shadow-xs transition hover:-translate-y-0.5 hover:border-[#74C69D] hover:shadow-sm sm:min-h-32 sm:p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-xl text-[#17603F]" aria-hidden="true">✦</span>
          <span><span className="block text-sm font-bold text-[#174F36] sm:text-base">Hafta</span><span className="mt-0.5 hidden text-xs text-gray-500 sm:block">Tema ve topluluk oylaması</span></span>
        </Link>
        <Link href="/?tur=takas" className="group flex min-h-28 flex-col justify-between rounded-2xl border border-[#D9E5DC] bg-white p-3 shadow-xs transition hover:-translate-y-0.5 hover:border-[#74C69D] hover:shadow-sm sm:min-h-32 sm:p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-xl text-[#17603F]" aria-hidden="true">⇄</span>
          <span><span className="block text-sm font-bold text-[#174F36] sm:text-base">Ücretsiz &amp; Takas</span><span className="mt-0.5 hidden text-xs text-gray-500 sm:block">Ücretsiz ürünler ve takas ilanları</span></span>
        </Link>
        <Link href="/kampanyalar" className="group flex min-h-28 flex-col justify-between rounded-2xl border border-[#D9E5DC] bg-white p-3 shadow-xs transition hover:-translate-y-0.5 hover:border-[#74C69D] hover:shadow-sm sm:min-h-32 sm:p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF4DF] text-xl text-[#9A6417]" aria-hidden="true">♡</span>
          <span><span className="block text-sm font-bold text-[#174F36] sm:text-base">Ücretsiz &amp; Takas</span><span className="mt-0.5 hidden text-xs text-gray-500 sm:block">Topluluk etkisi ve istatistikler</span></span>
        </Link>
      </section>

      <details className="mb-5 rounded-2xl border border-[#D9E5DC] bg-white p-4 shadow-xs lg:hidden">
        <summary className="cursor-pointer list-none font-bold text-[#174F36] marker:hidden">Filtreler <span className="float-right text-sm font-medium text-gray-500">Aç / Kapat</span></summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold text-[#1C2520]">İlan türü</p>
            <div className="flex flex-wrap gap-2">
              <Link href={filtreUrl({ tur: tur === "paylasim" ? undefined : "paylasim" })} className={`rounded-full border px-3 py-2 text-sm ${tur === "paylasim" ? "border-[#17603F] bg-[#E7F4EA] font-semibold text-[#174F36]" : "border-[#E5E2D9] text-gray-700"}`}>🎁 Ücretsiz</Link>
              <Link href={filtreUrl({ tur: tur === "takas" ? undefined : "takas" })} className={`rounded-full border px-3 py-2 text-sm ${tur === "takas" ? "border-[#17603F] bg-[#E7F4EA] font-semibold text-[#174F36]" : "border-[#E5E2D9] text-gray-700"}`}>⇄ Takas</Link>
            </div>
          </div>
          {aktifFiltreVar && <Link href="/" className="self-end text-sm font-semibold text-[#17603F] underline">Filtreleri temizle</Link>}
        </div>
        <div className="border-t border-[#E5E2D9] pt-4">
          <p className="mb-2.5 text-sm font-bold text-[#1C2520]">Konuma göre ara</p>
          <KonumFiltreFormu initial={konumBaslangic} kategori={kategori} tur={tur} q={q} siralama={siralama} />
        </div>
      </details>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* SOL PANEL: Filtreler */}
        <aside className="hidden w-full shrink-0 rounded-2xl border border-[#E5E2D9] bg-[#FAF9F5] p-4 shadow-xs lg:block lg:w-64">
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
            <KonumFiltreFormu initial={konumBaslangic} kategori={kategori} tur={tur} q={q} siralama={siralama} />
          </div>
        </aside>

        {/* SAĞ ANA VİTRİN */}
        <div className="min-w-0 flex-1 space-y-5">
          {/* Yatay İkonlu Kategori Şeridi */}
          <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-8">
            <Link
              href={filtreUrl({ kategori: undefined })}
              className={`flex min-w-[82px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-center text-xs transition sm:min-w-0 sm:shrink ${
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
                  className={`flex min-w-[82px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-center text-xs transition sm:min-w-0 sm:shrink ${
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
                {count ?? 0} ilan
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
          {error ? (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
              İlanlar şu anda yüklenemedi. Lütfen biraz sonra tekrar dene.
            </div>
          ) : ilanlar.length === 0 ? (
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
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {ilanlar.map((ilan) => (
                <IlanKarti key={ilan.id} ilan={ilan} />
              ))}
            </div>
          )}
          {!error && toplamSayfa > 1 && (
            <nav aria-label="İlan sayfaları" className="flex items-center justify-center gap-3 pt-4">
              {sayfaNo > 1 ? (
                <Link href={filtreUrl({ sayfa: String(sayfaNo - 1) })} className="rounded-lg border px-4 py-2 text-sm">Önceki</Link>
              ) : <span className="rounded-lg border px-4 py-2 text-sm text-gray-400">Önceki</span>}
              <span className="text-sm text-gray-600">{sayfaNo} / {toplamSayfa}</span>
              {sayfaNo < toplamSayfa ? (
                <Link href={filtreUrl({ sayfa: String(sayfaNo + 1) })} className="rounded-lg border px-4 py-2 text-sm">Sonraki</Link>
              ) : <span className="rounded-lg border px-4 py-2 text-sm text-gray-400">Sonraki</span>}
            </nav>
          )}
        </div>
      </div>
    </main>
  );
}
