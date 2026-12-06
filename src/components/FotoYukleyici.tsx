"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const MAKS = 3;
const MAKS_MB = 5;
const IZINLI = ["image/jpeg", "image/png", "image/webp"];

export default function FotoYukleyici({
  userId,
  onChange,
}: {
  userId: string;
  onChange?: (urller: string[]) => void;
}) {
  const [urller, setUrller] = useState<string[]>([]);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  function guncelle(yeniListe: string[]) {
    setUrller(yeniListe);
    onChange?.(yeniListe);
  }

  function storageYolu(url: string) {
    const marker = `/storage/v1/object/public/listing-images/${userId}/`;
    const index = url.indexOf(marker);
    return index < 0 ? null : url.slice(index + marker.length);
  }

  async function dosyaSec(e: React.ChangeEvent<HTMLInputElement>) {
    const dosyalar = Array.from(e.target.files ?? []);
    e.target.value = "";
    setHata(null);
    if (!dosyalar.length) return;
    if (urller.length + dosyalar.length > MAKS) {
      setHata(`En fazla ${MAKS} fotoğraf yükleyebilirsin.`);
      return;
    }
    for (const d of dosyalar) {
      if (!IZINLI.includes(d.type)) {
        setHata("Sadece JPG, PNG veya WebP yüklenebilir.");
        return;
      }
      if (d.size > MAKS_MB * 1024 * 1024) {
        setHata(`Her fotoğraf en fazla ${MAKS_MB} MB olmalı.`);
        return;
      }
    }

    setYukleniyor(true);
    const supabase = createClient();
    const yeni: string[] = [];
    const yeniYollar: string[] = [];
    let yuklemeBasarili = true;

    for (const d of dosyalar) {
      const uzanti = d.type === "image/png" ? "png" : d.type === "image/webp" ? "webp" : "jpg";
      const yol = `${userId}/${crypto.randomUUID()}.${uzanti}`;
      const { error } = await supabase.storage.from("listing-images").upload(yol, d, { contentType: d.type });
      if (error) {
        yuklemeBasarili = false;
        setHata("Fotoğraf yüklenemedi. Yüklenen geçici dosyalar temizleniyor.");
        break;
      }
      yeniYollar.push(yol);
      const { data } = supabase.storage.from("listing-images").getPublicUrl(yol);
      yeni.push(data.publicUrl);
    }

    if (!yuklemeBasarili && yeniYollar.length) {
      const { error } = await supabase.storage.from("listing-images").remove(yeniYollar);
      if (error) setHata("Yükleme tamamlanamadı; bazı geçici dosyalar depoda kalmış olabilir.");
    } else if (yuklemeBasarili) {
      guncelle([...urller, ...yeni]);
    }
    setYukleniyor(false);
  }

  async function fotografiKaldir(url: string) {
    setHata(null);
    const yol = storageYolu(url);
    if (!yol) {
      setHata("Bu fotoğrafın depolama konumu doğrulanamadı; silme işlemi yapılmadı.");
      return;
    }
    const { error } = await createClient().storage.from("listing-images").remove([yol]);
    if (error) {
      setHata("Fotoğraf depodan silinemedi. Lütfen tekrar dene.");
      return;
    }
    guncelle(urller.filter((x) => x !== url));
  }

  return (
    <div>
      <p className="mb-3 text-xs text-gray-500">En fazla {MAKS} fotoğraf ekleyebilirsiniz. (JPG, PNG, WebP – Maks. {MAKS_MB} MB)</p>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {urller.map((u) => (
          <div key={u} className="relative aspect-square overflow-hidden rounded-xl border border-[#E5E2D9] bg-gray-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="Yüklenen fotoğraf" className="h-full w-full object-cover" />
            <button type="button" onClick={() => void fotografiKaldir(u)} disabled={yukleniyor} className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-xs font-bold text-gray-700 shadow hover:bg-white disabled:opacity-50" aria-label="Fotoğrafı kaldır">✕</button>
            <input type="hidden" name="images" value={u} />
          </div>
        ))}
        {urller.length < MAKS && (
          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#D5D1C5] bg-[#FAF9F5] p-2 text-center text-xs font-medium text-gray-600 transition hover:border-[#2D6A4F] hover:bg-[#E8F5EC]/40">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6 text-[#2D6A4F]"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" /></svg>
            <span>{yukleniyor ? "Yükleniyor..." : "Fotoğraf Ekle"}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={dosyaSec} disabled={yukleniyor} className="hidden" />
          </label>
        )}
      </div>
      {hata && <p role="alert" className="mt-2 text-sm text-red-600">{hata}</p>}
    </div>
  );
}
