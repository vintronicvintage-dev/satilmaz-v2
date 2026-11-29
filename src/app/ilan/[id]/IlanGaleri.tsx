"use client";

import { useState } from "react";

export default function IlanGaleri({
  gorseller,
  baslik,
  turEtiket,
  turRozetRenk,
  takasMi,
}: {
  gorseller: string[];
  baslik: string;
  turEtiket: string;
  turRozetRenk: string;
  takasMi: boolean;
}) {
  const [aktifIndeks, setAktifIndeks] = useState(0);
  const toplam = gorseller.length;
  const aktifGorsel = gorseller[aktifIndeks] ?? gorseller[0];

  function onceki() {
    setAktifIndeks((i) => (i - 1 + toplam) % toplam);
  }

  function sonraki() {
    setAktifIndeks((i) => (i + 1) % toplam);
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#E5E2D9] bg-[#F0EEE9] shadow-xs">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={aktifGorsel}
          alt={baslik}
          className="h-full w-full object-cover"
        />

        {/* Sol üst: İlan türü rozeti */}
        <span
          className={` absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-xs ${turRozetRenk}`}
        >
          <span>{takasMi ? "⇄" : "🎁"}</span>
          <span>{turEtiket}</span>
        </span>

        {/* Sol / Sağ ok butonları */}
        {toplam > 1 && (
          <>
            <button
              type="button"
              onClick={onceki}
              aria-label="Önceki fotoğraf"
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow transition hover:bg-white"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={sonraki}
              aria-label="Sonraki fotoğraf"
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow transition hover:bg-white"
            >
              ›
            </button>
          </>
        )}

        {/* Sol alt: Fotoğraf sayacı */}
        <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
          {aktifIndeks + 1} / {toplam}
        </span>
      </div>

      {/* Küçük önizleme kareleri */}
      <div className="grid grid-cols-5 gap-2">
        {gorseller.map((g, idx) => (
          <button
            key={`${g}-${idx}`}
            type="button"
            onClick={() => setAktifIndeks(idx)}
            className={`aspect-square overflow-hidden rounded-xl border-2 bg-white transition ${
              idx === aktifIndeks
                ? "border-[#1B4332] ring-2 ring-[#1B4332]/20"
                : "border-[#E5E2D9] opacity-80 hover:opacity-100"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={g} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
