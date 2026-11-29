"use client";

import { useActionState, useState } from "react";
import { ilanEkle, type IlanFormState } from "./actions";
import {
  KATEGORILER,
  DURUMLAR,
  YER_TUTUCU_GORSEL,
  ilanTuruBilgisi,
} from "@/lib/ilan";
import FotoYukleyici from "@/components/FotoYukleyici";
import KonumSecici from "@/components/KonumSecici";
import { konumEtiketi, type KonumSecimi } from "@/lib/location";

const baslangic: IlanFormState = {};
const girdi =
  "w-full rounded-xl border border-[#E5E2D9] bg-white px-3.5 py-2.5 text-sm text-[#1C2520] outline-none transition focus:border-[#2D6A4F]";
const etiket = "mb-1.5 block text-sm font-semibold text-[#1C2520]";

export default function IlanForm({
  varsayilanKonum,
  userId,
  username,
}: {
  varsayilanKonum: Partial<KonumSecimi> & { campus_or_district?: string | null };
  userId: string;
  username: string;
}) {
  const [durum, aksiyon, bekliyor] = useActionState(ilanEkle, baslangic);
  const [ilanTuru, setIlanTuru] = useState<"paylasim" | "takas">("paylasim");
  const [baslik, setBaslik] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [kategori, setKategori] = useState("kitap");
  const [konum, setKonum] = useState<KonumSecimi>({
    location_type: varsayilanKonum.location_type ?? "mahalle",
    district_id: varsayilanKonum.district_id ? String(varsayilanKonum.district_id) : "",
    neighborhood_id: varsayilanKonum.neighborhood_id ? String(varsayilanKonum.neighborhood_id) : "",
    university_id: varsayilanKonum.university_id ?? "",
    campus_name: varsayilanKonum.campus_name ?? "",
  });
  const [adet, setAdet] = useState(1);
  const [fotolar, setFotolar] = useState<string[]>([]);

  const turBilgi = ilanTuruBilgisi(ilanTuru);
  const onizlemeGorsel = fotolar[0] ?? YER_TUTUCU_GORSEL;
  const basHarf = (username || "K").charAt(0).toUpperCase();

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* SOL SÜTUN: Adım Göstergesi ve Hatırlatma */}
      <aside className="space-y-4 lg:col-span-3">
        <div className="rounded-2xl border border-[#E5E2D9] bg-[#FAF9F5] p-4">
          <ol className="space-y-4">
            <li className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B4332] text-xs font-bold text-white">
                1
              </span>
              <div>
                <p className="text-sm font-bold text-[#1B4332]">Temel Bilgiler</p>
                <p className="text-xs text-gray-500">İlan türü, başlık, açıklama</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D5D1C5] bg-white text-xs font-bold text-gray-700">
                2
              </span>
              <div>
                <p className="text-sm font-bold text-[#1C2520]">Kategori &amp; Konum</p>
                <p className="text-xs text-gray-500">Uygun kategori ve teslimat</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D5D1C5] bg-white text-xs font-bold text-gray-700">
                3
              </span>
              <div>
                <p className="text-sm font-bold text-[#1C2520]">Fotoğraflar</p>
                <p className="text-xs text-gray-500">Eşyanın görselleri</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D5D1C5] bg-white text-xs font-bold text-gray-700">
                4
              </span>
              <div>
                <p className="text-sm font-bold text-[#1C2520]">Gözden Geçir</p>
                <p className="text-xs text-gray-500">Yayınlamadan önce kontrol</p>
              </div>
            </li>
          </ol>
        </div>

        <div className="rounded-2xl border border-[#C7E5D2] bg-[#EBF7EE] p-4 text-xs text-[#1B4332]">
          <p className="mb-2.5 flex items-center gap-1.5 text-sm font-bold">
            <span>🌱</span>
            <span>Hatırlatma</span>
          </p>
          <ul className="space-y-2 text-gray-700">
            <li className="flex items-start gap-2">
              <span className="font-bold text-[#2D6A4F]">✓</span>
              <span>Para ile satış yapılamaz.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-[#2D6A4F]">✓</span>
              <span>Gerçek ve güncel fotoğraf kullanın.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-[#2D6A4F]">✓</span>
              <span>Açıklamanızı net ve dürüst yazın.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-[#2D6A4F]">✓</span>
              <span>Topluluk kurallarına uyun.</span>
            </li>
          </ul>
        </div>
      </aside>

      {/* ORTA SÜTUN: İlan Formu */}
      <div className="rounded-2xl border border-[#E5E2D9] bg-white p-5 shadow-xs sm:p-7 lg:col-span-6">
        <h1 className="text-2xl font-bold text-[#1C2520]">Yeni İlan Oluştur</h1>
        <p className="mt-1 mb-6 text-sm text-gray-600">
          Eşyanı paylaş, takas et veya ihtiyaç sahibi birine ulaştır.
        </p>

        <form action={aksiyon} className="space-y-6">
          <input type="hidden" name="listing_type" value={ilanTuru} />
          <input type="hidden" name="quantity" value={kategori === "kitap" ? adet : 1} />
          <input type="hidden" name="campus_or_district" value={konumEtiketi(konum)} />

          {/* 1. İlan Türü */}
          <div>
            <h2 className="mb-3 text-base font-bold text-[#1C2520]">
              1. İlan Türü
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setIlanTuru("paylasim")}
                className={`flex items-start justify-between rounded-2xl border-2 p-4 text-left transition ${
                  ilanTuru === "paylasim"
                    ? "border-[#2D6A4F] bg-[#EBF7EE]/60"
                    : "border-[#E5E2D9] bg-white hover:border-gray-300"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EC] text-lg text-[#1B4332]">
                    🎁
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#1C2520]">
                      Ücretsiz Paylaşım
                    </p>
                    <p className="mt-0.5 text-xs text-gray-600">
                      Eşyayı herhangi bir ücret almadan veriyorum.
                    </p>
                  </div>
                </div>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                    ilanTuru === "paylasim"
                      ? "border-[#1B4332] bg-[#1B4332] text-white"
                      : "border-gray-300"
                  }`}
                >
                  {ilanTuru === "paylasim" ? "✓" : ""}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIlanTuru("takas")}
                className={`flex items-start justify-between rounded-2xl border-2 p-4 text-left transition ${
                  ilanTuru === "takas"
                    ? "border-[#2D6A4F] bg-[#EBF7EE]/60"
                    : "border-[#E5E2D9] bg-white hover:border-gray-300"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFEAFB] text-lg text-[#4C2889]">
                    ⇄
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#1C2520]">Takas</p>
                    <p className="mt-0.5 text-xs text-gray-600">
                      Bu eşyayı başka bir eşya ile takas etmek istiyorum.
                    </p>
                  </div>
                </div>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                    ilanTuru === "takas"
                      ? "border-[#1B4332] bg-[#1B4332] text-white"
                      : "border-gray-300"
                  }`}
                >
                  {ilanTuru === "takas" ? "✓" : ""}
                </span>
              </button>
            </div>
          </div>

          {/* 2. Temel Bilgiler */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[#1C2520]">
              2. Temel Bilgiler
            </h2>

            <div>
              <label className={etiket} htmlFor="title">
                İlan Başlığı <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="title"
                  name="title"
                  required
                  maxLength={100}
                  value={baslik}
                  onChange={(e) => setBaslik(e.target.value)}
                  placeholder="Ör. Üniversite ders kitapları"
                  className={`${girdi} pr-16`}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {baslik.length} / 100
                </span>
              </div>
            </div>

            <div>
              <label className={etiket} htmlFor="description">
                Açıklama <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <textarea
                  id="description"
                  name="description"
                  required
                  rows={4}
                  maxLength={500}
                  value={aciklama}
                  onChange={(e) => setAciklama(e.target.value)}
                  placeholder="Eşyanın durumu, özellikleri ve kimin işine yarayabileceği hakkında bilgi ver..."
                  className={girdi}
                />
                <span className="mt-1 block text-right text-xs text-gray-400">
                  {aciklama.length} / 500
                </span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className={etiket} htmlFor="condition">
                  Ürün Durumu
                </label>
                <select id="condition" name="condition" required className={girdi}>
                  {DURUMLAR.map((k) => (
                    <option key={k.deger} value={k.deger}>
                      ✨ {k.etiket}
                    </option>
                  ))}
                </select>
              </div>

              {kategori === "kitap" && <div>
                <label className={etiket} htmlFor="quantity">Adet</label>
                <div className="flex items-center justify-between rounded-xl border border-[#E5E2D9] bg-white px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => setAdet((a) => Math.max(1, a - 1))}
                    aria-label="Adedi azalt"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-base font-bold text-gray-600 hover:bg-gray-100"
                  >
                    −
                  </button>
                  <output id="quantity" className="text-sm font-semibold">{adet}</output>
                  <button
                    type="button"
                    onClick={() => setAdet((a) => Math.min(99, a + 1))}
                    aria-label="Adedi artır"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-base font-bold text-gray-600 hover:bg-gray-100"
                  >
                    +
                  </button>
                </div>
              </div>}
            </div>

            <div>
              <label className={etiket} htmlFor="story">
                Eşyanın hikayesi (opsiyonel)
              </label>
              <textarea
                id="story"
                name="story"
                rows={2}
                placeholder="Neden veriyorsun? Eşyanın kısa hikayesi..."
                className={girdi}
              />
            </div>
          </div>

          {/* 3. Kategori & Konum */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[#1C2520]">
              3. Kategori &amp; Konum
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={etiket} htmlFor="category">
                  Kategori <span className="text-red-500">*</span>
                </label>
                <select id="category" name="category" required value={kategori} onChange={(event) => setKategori(event.target.value)} className={girdi}>
                  {KATEGORILER.map((k) => (
                    <option key={k.deger} value={k.deger}>
                      {k.etiket}
                    </option>
                  ))}
                </select>
              </div>

            </div>
            <KonumSecici initial={konum} onChange={setKonum} />
          </div>

          {/* 4. Fotoğraflar */}
          <div>
            <h2 className="mb-1 text-base font-bold text-[#1C2520]">
              4. Fotoğraflar
            </h2>
            <FotoYukleyici userId={userId} onChange={setFotolar} />
          </div>

          {durum.hata && (
            <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-600">
              {durum.hata}
            </p>
          )}

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="reset"
              onClick={() => {
                setBaslik("");
                setAciklama("");
              }}
              className="rounded-xl border border-[#E5E2D9] bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Temizle
            </button>
            <button
              type="submit"
              disabled={bekliyor}
              className="flex-1 rounded-xl bg-[#1B4332] py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#2D6A4F] disabled:opacity-60"
            >
              {bekliyor ? "Kaydediliyor..." : "➢ İlanı Yayınla"}
            </button>
          </div>
        </form>
      </div>

      {/* SAĞ SÜTUN: Canlı İlan Önizlemesi & İpuçları */}
      <aside className="space-y-4 lg:col-span-3">
        <div className="rounded-2xl border border-[#E5E2D9] bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-sm font-bold text-[#1C2520]">
              <span>👁️</span>
              <span>İlan Önizlemesi</span>
            </p>
            <span className="text-xs text-gray-400">ⓘ</span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E5E2D9] bg-white">
            <div className="relative aspect-[4/3] w-full bg-[#F0EEE9]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={onizlemeGorsel}
                alt="Önizleme"
                className="h-full w-full object-cover"
              />
              <span
                className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold shadow-xs ${turBilgi.rozetRenk}`}
              >
                {turBilgi.etiket}
              </span>
            </div>

            <div className="space-y-2 p-3.5">
              <p className="line-clamp-1 text-base font-bold text-[#1C2520]">
                {baslik.trim() || "İlan başlığı burada görünecek"}
              </p>
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span className="truncate">
                  📍 {konumEtiketi(konum) || varsayilanKonum.campus_or_district || "İstanbul’da konum seç"}
                </span>
                <span>🕒 Az önce</span>
              </div>
              <div className="flex items-center gap-2 border-t border-[#F0EEE9] pt-2 text-xs">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E8F5EC] font-bold text-[#1B4332]">
                  {basHarf}
                </span>
                <span className="font-semibold text-gray-800">{username}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#C7E5D2] bg-[#EBF7EE] p-4 text-xs text-[#1B4332]">
          <p className="mb-2.5 flex items-center gap-1.5 text-sm font-bold">
            <span>💡</span>
            <span>Daha iyi bir ilan için ipuçları</span>
          </p>
          <ul className="space-y-2 text-gray-700">
            <li className="flex items-start gap-2">
              <span className="font-bold text-[#2D6A4F]">✓</span>
              <span>Eşyanın genel ve detay fotoğraflarını ekleyin.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-[#2D6A4F]">✓</span>
              <span>Durumunu dürüstçe belirtin.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-[#2D6A4F]">✓</span>
              <span>
                Açıklamada önemli detaylara yer verin (marka, model, içerik vb.).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-[#2D6A4F]">✓</span>
              <span>
                Teslimat şeklini (elden, kampüs, semt vb.) açıklayın.
              </span>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
