import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  durumBilgisi,
  ILAN_DURUM_ETIKET,
  ilanTuruBilgisi,
  kategoriEtiketi,
  TALEP_ETIKET,
  YER_TUTUCU_GORSEL,
  zamanOnce,
} from "@/lib/ilan";
import TalepFormu from "@/components/TalepFormu";
import TakasTeklifFormu from "@/components/TakasTeklifFormu";
import TakasTeklifGecmisi from "@/components/TakasTeklifGecmisi";
import { takasKarsiTeklifGonder } from "./takas-actions";
import MesajKutusu from "@/components/MesajKutusu";
import TeslimatFormu from "@/components/TeslimatFormu";
import IlanKarti, { type IlanOzet } from "@/components/IlanKarti";
import IlanGaleri from "./IlanGaleri";
import IlanDuzenleForm from "./IlanDuzenleForm";
import { ilanGeriCek, talepKarar } from "./actions";
import { ilceAdi } from "@/lib/location";
import IlanToplulukIslemleri from "@/components/IlanToplulukIslemleri";

type GelenTalep = {
  id: string;
  note: string | null;
  status: string;
  requester_id: string;
  profiles: { username: string; trust_score: number | null } | null;
};

export default async function IlanDetay({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ hata?: string; guncellendi?: string; sikayet?: string }>;
}) {
  const { id } = await params;
  const { hata, guncellendi, sikayet } = await searchParams;
  const supabase = await createClient();
  // The detail page must not wait for reservation maintenance.
  // Fetch only the data needed to render the listing and viewer state.
  const [claimsResult, ilanResult] = await Promise.all([
    supabase.auth.getClaims(),
    supabase
      .from("listings")
      .select(
        "id, owner_id, title, description, category, condition, campus_or_district, location_type, district_id, neighborhood_id, university_id, campus_name, listing_type, quantity, created_at, story, images, status, profiles!listings_owner_id_fkey(username, campus_or_district, district_id, trust_score, given_count, received_count)"
      )
      .eq("id", id)
      .maybeSingle(),
  ]);
  const claims = claimsResult.data?.claims;
  const userId = typeof claims?.sub === "string" ? claims.sub : null;
  const user = userId ? { id: userId } : null;
  const { data: yeniIlan, error: ilanHata } = ilanResult;

  const ilan = (
    ilanHata
      ? (
          await supabase
            .from("listings")
            .select(
              "id, owner_id, title, description, category, condition, campus_or_district, listing_type, created_at, story, images, status, profiles!listings_owner_id_fkey(username, campus_or_district, trust_score, given_count, received_count)"
            )
            .eq("id", id)
            .maybeSingle()
        ).data
      : yeniIlan
  ) as typeof yeniIlan;

  if (!ilan) notFound();

  const sahip = ilan.profiles as unknown as {
    username: string;
    campus_or_district: string;
    district_id: number | null;
    trust_score: number | null;
    given_count: number | null;
    received_count: number | null;
  } | null;
  const durum = durumBilgisi(ilan.condition);
  const ilanDurum = ILAN_DURUM_ETIKET[ilan.status];
  const tur = ilanTuruBilgisi(ilan.listing_type);
  const sahibiMi = !!user && user.id === ilan.owner_id;
  // Detay sayfasının birbirinden bağımsız verilerini aynı anda al.
  // Böylece her sorgunun öncekinin bitmesini beklemesi gerekmez.
  const [kendiIlanlarResult, gelenTaleplerResult, benimTalebimResult, benzerResult, favoriteResult] = await Promise.all([
    user
      ? supabase
          .from("listings")
          .select("id, title, category")
          .eq("owner_id", user.id)
          .eq("status", "aktif")
          .neq("id", id)
          .order("created_at", { ascending: false })
          .limit(30)
      : Promise.resolve({ data: [] }),
    sahibiMi
      ? supabase
          .from("requests")
          .select("id, note, status, requester_id, profiles!requests_requester_id_fkey(username, trust_score)")
          .eq("listing_id", id)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
    user && !sahibiMi
      ? supabase
          .from("requests")
          .select("id, note, status, delivery_code")
          .eq("listing_id", id)
          .eq("requester_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("listings")
      .select("id, title, category, condition, campus_or_district, district_id, listing_type, quantity, created_at, images, profiles!listings_owner_id_fkey(username, trust_score)")
      .eq("status", "aktif")
      .neq("id", id)
      .order("created_at", { ascending: false })
      .limit(4),
    user && !sahibiMi
      ? supabase
          .from("favorites")
          .select("listing_id")
          .eq("user_id", user.id)
          .eq("listing_id", id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const kendiAktifIlanlar = kendiIlanlarResult.data ?? [];
  const gelenTalepler = (gelenTaleplerResult.data ?? []) as unknown as GelenTalep[];
  const benimTalebim = benimTalebimResult.data;
  const benzerHata = benzerResult.error;
  const yeniBenzer = benzerResult.data;
  const isFavorite = Boolean(favoriteResult.data);

  const benzerData = benzerHata
    ? (
        await supabase
          .from("listings")
          .select(
            "id, title, category, condition, campus_or_district, listing_type, created_at, images, profiles!listings_owner_id_fkey(username, trust_score)"
          )
          .eq("status", "aktif")
          .neq("id", id)
          .order("created_at", { ascending: false })
          .limit(4)
      ).data
    : yeniBenzer;
  const benzerIlanlar = (benzerData ?? []) as unknown as IlanOzet[];

  const takasTalepIds = [...gelenTalepler.map((t) => t.id), ...(benimTalebim ? [benimTalebim.id] : [])];
  const { data: takasSurumleri } = user && ilan.listing_type === "takas" && takasTalepIds.length
    ? await supabase.from("trade_offer_versions").select("id, request_id, version_no, proposer_id, note, status, expires_at, created_at, trade_offer_items(id, title, description, source_listing_id)").in("request_id", takasTalepIds).order("created_at", { ascending: true })
    : { data: [] };
  const surumlerByTalep = new Map<string, Array<{ id: string; version_no: number; proposer_id: string; note: string | null; status: string; expires_at: string; created_at: string; trade_offer_items: { id: string; title: string; description: string; source_listing_id: string | null }[] | null }>>();
  for (const surum of takasSurumleri ?? []) {
    const list = surumlerByTalep.get(surum.request_id) ?? [];
    list.push(surum as unknown as (typeof list)[number]);
    surumlerByTalep.set(surum.request_id, list);
  }

  const gorseller: string[] = ilan.images?.length
    ? ilan.images
    : [YER_TUTUCU_GORSEL];
  const sahipBasHarf = (sahip?.username ?? "K").charAt(0).toUpperCase();
  const ilanIlce = ilceAdi(ilan.district_id);

  return (
    <main className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6">
      {/* Breadcrumb */}
      <nav className="mb-5 flex flex-wrap items-center gap-2 text-xs text-gray-500">
        <Link href="/" className="hover:text-[#1B4332] hover:underline">
          🏠 İlanlar
        </Link>
        <span>›</span>
        <Link
          href={`/?kategori=${ilan.category}`}
          className="hover:text-[#1B4332] hover:underline"
        >
          {kategoriEtiketi(ilan.category)}
        </Link>
        <span>›</span>
        <span className="truncate font-medium text-gray-800">{ilan.title}</span>
      </nav>

      {/* ÜST 3 SÜTUNLU DETAY ALANI */}
      <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-12 lg:items-start">
        {/* SOL SÜTUN: Fotoğraf Galerisi */}
        <div className="lg:col-span-5">
          <IlanGaleri
            gorseller={gorseller}
            baslik={ilan.title}
            turEtiket={tur.etiket}
            turRozetRenk={tur.rozetRenk}
            takasMi={tur.deger === "takas"}
          />
        </div>

        {/* ORTA SÜTUN: Başlık, Açıklama, Özellik Tablosu ve Satılmaz İlkesi */}
        <div className="space-y-5 lg:col-span-4">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-xl font-bold leading-snug text-[#1C2520] sm:text-2xl">
              {ilan.title}
            </h1>
          </div>

          <IlanToplulukIslemleri
            listingId={id}
            ownerId={ilan.owner_id}
            currentUserId={user?.id ?? null}
            isFavorite={isFavorite}
          />
          {sikayet === "gonderildi" && (
            <p role="status" className="rounded-xl bg-[#E8F5EC] px-3 py-2 text-xs font-medium text-[#1B4332]">
              Şikâyetin moderasyon ekibine iletildi.
            </p>
          )}
          {sikayet === "tekrar" && (
            <p role="alert" className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              Bu ilan için incelemede olan bir şikâyetin zaten mevcut.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              📍 {ilan.campus_or_district}
            </span>
            <span className="flex items-center gap-1">
              🕒 {zamanOnce(ilan.created_at)}
            </span>
            {ilan.status !== "aktif" && ilanDurum && (
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${ilanDurum.renk}`}
              >
                {ilanDurum.etiket}
              </span>
            )}
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8F5EC] px-3 py-1.5 text-xs font-semibold text-[#1B4332]">
              <span>📖</span>
              <span>{kategoriEtiketi(ilan.category)}</span>
            </span>
          </div>

          <div className="space-y-3">
            <p className="whitespace-pre-line text-sm leading-relaxed text-gray-800">
              {ilan.description}
            </p>
            {ilan.story && (
              <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3.5 text-xs text-gray-700">
                <p className="mb-1 font-bold text-[#1C2520]">Eşyanın Hikayesi</p>
                <p className="whitespace-pre-line">{ilan.story}</p>
              </div>
            )}
          </div>

          {/* Özellik Tablosu */}
          <div className="divide-y divide-[#E5E2D9] rounded-2xl border border-[#E5E2D9] bg-white px-4 text-sm">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-gray-500">▸ Durum</span>
              <span className="font-medium text-[#1C2520]">{durum.etiket}</span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-gray-500">▸ İlan Türü</span>
              <span className="font-medium text-[#1C2520]">{tur.etiket}</span>
            </div>
            {ilan.category === "kitap" && (
              <div className="flex items-center justify-between py-2.5">
                <span className="text-gray-500">▸ Adet</span>
                <span className="font-medium text-[#1C2520]">{ilan.quantity ?? 1}</span>
              </div>
            )}
            <div className="flex items-center justify-between py-2.5">
              <span className="text-gray-500">▸ Teslimat</span>
              <span className="font-medium text-[#1C2520]">
                Yüz yüze ({ilan.campus_or_district} ve çevresi)
              </span>
            </div>
          </div>

          {/* Satılmaz İlkesi Kutusu */}
          <div className="flex items-start gap-3 rounded-2xl border border-[#C7E5D2] bg-[#EBF7EE] p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D8F3DC] text-lg text-[#1B4332]">
              🌱
            </div>
            <div>
              <p className="text-sm font-bold text-[#1B4332]">Satılmaz İlkesi</p>
              <p className="mt-0.5 text-xs leading-relaxed text-gray-700">
                Bu platformda para ile satış yapılmaz. Eşyalar ücretsiz paylaşılır
                veya parasız olarak takas edilir.
              </p>
            </div>
          </div>
        </div>

        {/* SAĞ SÜTUN: İlan Sahibi, Talep/Teslimat Alanı ve Güvenli Kullanım */}
        <aside className="space-y-4 lg:col-span-3">
          {/* İlan Sahibi Kartı */}
          <div className="rounded-2xl border border-[#E5E2D9] bg-white p-5 shadow-xs">
            <p className="mb-3 text-sm font-bold text-[#1C2520]">İlan Sahibi</p>

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E8F5EC] text-lg font-bold text-[#1B4332]">
                {sahipBasHarf}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {sahip ? (
                    <Link
                      href={`/profil/${sahip.username}`}
                      className="truncate text-base font-bold text-[#1C2520] hover:text-[#1B4332] hover:underline"
                    >
                      {sahip.username}
                    </Link>
                  ) : (
                    <span className="text-base font-bold text-[#1C2520]">
                      kullanıcı
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  {ilceAdi(sahip?.district_id) || ilanIlce || ilan.campus_or_district}
                </p>
              </div>
            </div>

            <div className="my-4 grid grid-cols-3 divide-x divide-[#E5E2D9] border-y border-[#E5E2D9] py-3 text-center">
              <div>
                <p className="text-base font-bold text-[#1C2520]">
                  {sahip?.given_count ?? 0}
                </p>
                <p className="text-[11px] text-gray-500">Paylaşım</p>
              </div>
              <div>
                <p className="text-base font-bold text-[#1C2520]">
                  {sahip?.received_count ?? 0}
                </p>
                <p className="text-[11px] text-gray-500">Takas</p>
              </div>
              <div>
                <p className="text-base font-bold text-[#1C2520]">
                  ⭐ {sahip?.trust_score ?? 0}
                </p>
                <p className="text-[11px] text-gray-500">Güven Puanı</p>
              </div>
            </div>

            {/* Talep / Durum Alanı */}
            <div className="space-y-2.5">
              {sahibiMi && ilan.status === "aktif" && (
                <>
                  {hata && <p role="alert" className="text-sm text-red-700">{decodeURIComponent(hata.replaceAll("+", " "))}</p>}
                  {guncellendi && <p role="status" className="text-sm text-emerald-700">İlan güncellendi.</p>}
                  <details className="rounded-xl border border-[#E5E2D9] bg-white p-3">
                    <summary className="cursor-pointer text-sm font-semibold">İlanı düzenle</summary>
                    <IlanDuzenleForm
                      listingId={ilan.id}
                      title={ilan.title}
                      description={ilan.description}
                      category={ilan.category}
                      quantity={ilan.quantity ?? 1}
                      initialLocation={{
                        location_type: ilan.location_type === "kampus" ? "kampus" : "mahalle",
                        district_id: ilan.district_id ? String(ilan.district_id) : "",
                        neighborhood_id: ilan.neighborhood_id ? String(ilan.neighborhood_id) : "",
                        university_id: ilan.university_id ?? "",
                        campus_name: ilan.campus_name ?? "",
                      }}
                    />
                  </details>
                  <form action={ilanGeriCek}>
                    <input type="hidden" name="listing_id" value={ilan.id} />
                    <button className="w-full rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-700">İlanı geri çek</button>
                  </form>
                </>
              )}
              {!user && (
                <Link
                  href="/giris"
                  className="block w-full rounded-xl bg-[#1B4332] py-2.5 text-center text-sm font-semibold text-white transition hover:bg-[#2D6A4F]"
                >
                  💬 Talep Göndermek İçin Giriş Yap
                </Link>
              )}

              {user && !sahibiMi && benimTalebim && (() => {
                const benimSurumler = surumlerByTalep.get(benimTalebim.id) ?? [];
                const bekleyenSurum = [...benimSurumler].reverse().find((v) => v.status === "pending");
                const karsiTeklifSirasiBende =
                  ilan.listing_type === "takas" &&
                  benimTalebim.status === "beklemede" &&
                  ilan.status === "aktif" &&
                  Boolean(bekleyenSurum && bekleyenSurum.proposer_id !== user.id);
                return (
                  <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-3 text-xs">
                    <p className="font-bold text-[#1C2520]">
                      Talebin: {TALEP_ETIKET[benimTalebim.status] ?? benimTalebim.status}
                    </p>
                    {benimTalebim.note && (
                      <p className="mt-1 text-gray-600">“{benimTalebim.note}”</p>
                    )}
                    {ilan.listing_type === "takas" && (
                      <TakasTeklifGecmisi
                        versions={benimSurumler.map((v) => ({ ...v, items: v.trade_offer_items ?? [] }))}
                        userId={user.id}
                      />
                    )}
                    {ilan.listing_type === "takas" &&
                      benimTalebim.status === "beklemede" &&
                      bekleyenSurum &&
                      bekleyenSurum.proposer_id === user.id && (
                        <p className="mt-2 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">
                          Son teklifi sen gönderdin. Karşı tarafın yanıtı bekleniyor.
                        </p>
                      )}
                    {karsiTeklifSirasiBende && (
                      <TakasTeklifFormu
                        requestId={benimTalebim.id}
                        ownListings={kendiAktifIlanlar}
                        action={takasKarsiTeklifGonder}
                        buttonLabel="Karşı teklif gönder"
                      />
                    )}
                    {benimTalebim.status === "kabul" && benimTalebim.delivery_code && (
                      <p className="mt-2 rounded-lg bg-[#E8F5EC] p-2.5 text-[#1B4332]">
                        Teslimat kodun:{" "}
                        <span className="font-mono text-base font-bold">
                          {benimTalebim.delivery_code}
                        </span>{" "}
                        - Eşyayı teslim alırken ilan sahibine bu kodu söyle
                      </p>
                    )}
                  </div>
                );
              })()}

              {user && !sahibiMi && !benimTalebim && ilan.status === "aktif" && (
                <TalepFormu listingId={ilan.id} ilanTuru={ilan.listing_type} ownListings={kendiAktifIlanlar} />
              )}

              {user && !sahibiMi && !benimTalebim && ilan.status !== "aktif" && (
                <p className="rounded-xl bg-[#FAF9F5] p-3 text-center text-xs text-gray-600">
                  Bu ilan şu an talep almıyor.
                </p>
              )}

              {sahip && (
                <Link
                  href={`/profil/${sahip.username}`}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] py-2.5 text-xs font-semibold text-gray-700 transition hover:bg-[#EFECE4]"
                >
                  <span>👤</span>
                  <span>Profili Görüntüle</span>
                </Link>
              )}
            </div>
          </div>

          {/* Güvenli Kullanım Kartı */}
          <div className="rounded-2xl border border-[#C7E5D2] bg-[#EBF7EE] p-4 text-xs text-[#1B4332]">
            <p className="mb-2.5 flex items-center gap-1.5 text-sm font-bold">
              <span>🛡️</span>
              <span>Güvenli Kullanım</span>
            </p>
            <ul className="space-y-2 text-gray-700">
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#2D6A4F]">✓</span>
                <span>Sadece ücretsiz paylaşım ve takas</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#2D6A4F]">✓</span>
                <span>Gerçek kişilerle iletişim</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#2D6A4F]">✓</span>
                <span>4 haneli teslimat kodu ile güvenli onay</span>
              </li>
            </ul>
          </div>

        </aside>
      </div>

      {/* TALEP SAHİBİ: Mesajlaşma */}
      {user && !sahibiMi && benimTalebim && (
        <section className="mt-6 rounded-2xl border border-[#E5E2D9] bg-white p-3 shadow-xs sm:mt-8 sm:p-5">
          <h2 className="mb-2 text-lg font-bold text-[#1C2520]">
            İlan Sahibiyle Mesajlaş
          </h2>
          <MesajKutusu
            requestId={benimTalebim.id}
            userId={user.id}
            aktif={["beklemede", "kabul"].includes(benimTalebim.status)}
          />
        </section>
      )}

      {/* İLAN SAHİBİ: Gelen Talepler & 4 Haneli Kod Doğrulama */}
      {sahibiMi && (
        <section className="mt-8 rounded-2xl border border-[#E5E2D9] bg-white p-5 shadow-xs">
          <h2 className="mb-3 text-lg font-bold text-[#1C2520]">
            Gelen Talepler ({gelenTalepler.length})
          </h2>
          {gelenTalepler.length === 0 && (
            <p className="text-sm text-gray-500">Henüz bu ilana gelen talep yok.</p>
          )}
          <div className="space-y-4">
            {gelenTalepler.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl border border-[#E5E2D9] bg-[#FAF9F5] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm">
                    {t.profiles ? (
                      <Link
                        href={`/profil/${t.profiles.username}`}
                        className="font-bold text-[#1B4332] hover:underline"
                      >
                        {t.profiles.username}
                      </Link>
                    ) : (
                      <span className="font-bold">kullanıcı</span>
                    )}{" "}
                    · ⭐ {t.profiles?.trust_score ?? 0}
                  </p>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-gray-700 border border-[#E5E2D9]">
                    {TALEP_ETIKET[t.status] ?? t.status}
                  </span>
                </div>
                {t.note && (
                  <p className="mt-2 text-sm text-gray-700">“{t.note}”</p>
                )}
                {ilan.listing_type === "takas" && (() => {
                  const talepSurumleri = surumlerByTalep.get(t.id) ?? [];
                  const bekleyenSurum = [...talepSurumleri].reverse().find((v) => v.status === "pending");
                  const karsiTeklifAcik =
                    t.status === "beklemede" &&
                    ilan.status === "aktif" &&
                    Boolean(bekleyenSurum && bekleyenSurum.proposer_id !== user!.id);
                  return (
                    <>
                      <TakasTeklifGecmisi
                        versions={talepSurumleri.map((v) => ({ ...v, items: v.trade_offer_items ?? [] }))}
                        userId={user!.id}
                      />
                      {t.status === "beklemede" &&
                        bekleyenSurum &&
                        bekleyenSurum.proposer_id === user!.id && (
                          <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
                            Son karşı teklifi sen gönderdin. Karşı tarafın yanıtı bekleniyor.
                          </p>
                        )}
                      {karsiTeklifAcik && (
                        <TakasTeklifFormu
                          requestId={t.id}
                          ownListings={kendiAktifIlanlar}
                          action={takasKarsiTeklifGonder}
                          buttonLabel="Karşı teklif gönder"
                        />
                      )}
                    </>
                  );
                })()}

                {(ilan.listing_type !== "takas" || (surumlerByTalep.get(t.id)?.length ?? 0) === 0) &&
                  t.status === "beklemede" &&
                  ilan.status === "aktif" && (
                  <form action={talepKarar} className="mt-3 flex gap-2">
                    <input type="hidden" name="request_id" value={t.id} />
                    <button
                      name="karar"
                      value="kabul"
                      className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#2D6A4F]"
                    >
                      Kabul Et
                    </button>
                    <button
                      name="karar"
                      value="reddedildi"
                      className="rounded-xl border border-[#E5E2D9] bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      Reddet
                    </button>
                  </form>
                )}

                {/* Yalnızca İlan Sahibi 4 Haneli Teslimat Kodunu Girip Onaylar */}
                {t.status === "kabul" && ilan.status === "rezerve" && (
                  <TeslimatFormu requestId={t.id} />
                )}

                {["beklemede", "kabul"].includes(t.status) && (
                  <MesajKutusu requestId={t.id} userId={user!.id} aktif />
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* BENZER İLANLAR */}
      {benzerIlanlar.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold text-[#1C2520]">Benzer İlanlar</h2>
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {benzerIlanlar.map((b) => (
              <IlanKarti key={b.id} ilan={b} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
