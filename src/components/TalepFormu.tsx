"use client";

import { useActionState } from "react";
import { talepGonder, type TalepState } from "@/app/ilan/[id]/actions";
import { takasTeklifiGonder } from "@/app/ilan/[id]/takas-actions";
import TakasTeklifFormu from "@/components/TakasTeklifFormu";

const baslangic: TalepState = {};

export default function TalepFormu({
  listingId,
  ilanTuru,
  ownListings = [],
}: {
  listingId: string;
  ilanTuru?: string | null;
  ownListings?: { id: string; title: string; category: string }[];
}) {
  const takasMi = ilanTuru === "takas";
  if (takasMi) {
    return <TakasTeklifFormu listingId={listingId} ownListings={ownListings} action={takasTeklifiGonder} buttonLabel="Takas teklifini gönder" />;
  }
  return <PaylasimTalepFormu listingId={listingId} />;
}

function PaylasimTalepFormu({ listingId }: { listingId: string }) {
  const [durum, aksiyon, bekliyor] = useActionState(talepGonder, baslangic);
  return (
    <form action={aksiyon} className="space-y-2.5">
      <input type="hidden" name="listing_id" value={listingId} />
      <textarea name="note" rows={2} maxLength={300} placeholder="İlan sahibine kısa bir talep notu yaz (opsiyonel)..." className="w-full rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-2 text-xs text-[#1C2520] outline-none transition focus:border-[#2D6A4F] focus:bg-white" />
      {durum.hata && <p className="text-xs font-medium text-red-600">{durum.hata}</p>}
      {durum.bilgi && <p className="text-xs font-medium text-[#1B4332]">{durum.bilgi}</p>}
      <button type="submit" disabled={bekliyor} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#2D6A4F] disabled:opacity-60">
        <span>💬</span><span>{bekliyor ? "Gönderiliyor..." : "Talep & Mesaj Gönder"}</span>
      </button>
    </form>
  );
}
