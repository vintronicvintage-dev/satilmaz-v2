"use client";

import Image from "next/image";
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
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl sm:rounded-2xl border border-[#E5E2D9] bg-[#F0EEE9] shadow-xs">
        <Image
          src={aktifGorsel}
          alt={baslik}
          fill
          preload
          quality={75}
          sizes="(max-width: 640px) 94vw, (max-width: 1024px) 48vw, 40vw"
          className="object-cover"
        />
        <span className={`absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-xs ${turRozetRenk}`}>
          <span>{takasMi ? "⇄" : "🎁"}</span>
          <span>{turEtiket}</span>
        </span>
        {toplam > 1 && (
          <>
            <button type="button" onClick={onceki} aria-label="Önceki fotoğraf" className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow transition hover:bg-white">‹</button>
            <button type="button" onClick={sonraki} aria-label="Sonraki fotoğraf" className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow transition hover:bg-white">›</button>
          </>
        )}
        <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
          {aktifIndeks + 1} / {toplam}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {gorseller.map((g, idx) => (
          <button
            key={`${g}-${idx}`}
            type="button"
            onClick={() => setAktifIndeks(idx)}
            aria-label={`${idx + 1}. fotoğrafı göster`}
            aria-pressed={idx === aktifIndeks}
            className={`relative aspect-square overflow-hidden rounded-xl border-2 bg-white transition ${idx === aktifIndeks ? "border-[#1B4332] ring-2 ring-[#1B4332]/20" : "border-[#E5E2D9] opacity-80 hover:opacity-100"}`}
          >
            <Image
              src={g}
              alt=""
              fill
              quality={45}
              loading={idx === 0 ? "eager" : "lazy"}
              sizes="(max-width: 640px) 18vw, 9vw"
              className="object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
