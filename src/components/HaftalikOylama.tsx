"use client";

import { useState } from "react";

const secenekler = [
  { id: "kitap", ad: "Kitap ve öğrenme", aciklama: "Kitap, ders notu ve öğrenme araçları." },
  { id: "teknoloji", ad: "Teknoloji ve üretim", aciklama: "Elektronik, bilgisayar ve üretim ekipmanları." },
  { id: "spor", ad: "Spor ve açık hava", aciklama: "Spor malzemeleri ve doğa etkinlikleri." },
  { id: "ev", ad: "Ev ve yaşam", aciklama: "Ev eşyaları ve günlük kullanım ürünleri." },
];

export default function HaftalikOylama() {
  const [secim, setSecim] = useState("");
  const [gonderildi, setGonderildi] = useState(false);

  return (
    <section className="mt-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#2D8A5F]">Topluluk kararı</p>
        <h2 className="mt-2 text-2xl font-extrabold text-[#1C2520]">Gelecek haftanın temasını seç</h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">Bir sonraki hafta Satılmaz&apos;da hangi ürün ve paylaşım türünü öne çıkaralım? Bir seçenek belirle.</p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {secenekler.map((item) => {
          const aktif = secim === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={aktif}
              onClick={() => { setSecim(item.id); setGonderildi(false); }}
              className={`rounded-2xl border p-4 text-left transition ${aktif ? "border-[#2D8A5F] bg-[#E8F5EC] ring-2 ring-[#2D8A5F]/20" : "border-[#D9E5DC] bg-white hover:border-[#74C69D]"}`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="font-bold text-[#174F36]">{item.ad}</span>
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${aktif ? "border-[#17603F] bg-[#17603F] text-white" : "border-gray-300 bg-white"}`}>{aktif ? "✓" : ""}</span>
              </span>
              <span className="mt-2 block text-sm leading-5 text-gray-600">{item.aciklama}</span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        disabled={!secim}
        onClick={() => setGonderildi(true)}
        className="mt-4 min-h-11 rounded-xl bg-[#17603F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#104A31] disabled:cursor-not-allowed disabled:opacity-40"
      >
        Oyumu kullan
      </button>
      {gonderildi && <p role="status" className="mt-3 rounded-xl border border-[#E9D8B8] bg-[#FFF8EA] p-3 text-sm text-[#80551A]">Seçimin bu önizlemede gösterildi. Gerçek oy kaydı henüz etkin değil.</p>}
      <p className="mt-3 text-xs leading-5 text-gray-500">Önizleme: oylar henüz veritabanına kaydedilmez ve sonuçlar gerçek oyları temsil etmez.</p>
    </section>
  );
}
