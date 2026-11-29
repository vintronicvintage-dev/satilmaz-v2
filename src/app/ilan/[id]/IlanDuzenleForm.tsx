"use client";

import { useState } from "react";
import KonumSecici from "@/components/KonumSecici";
import { konumEtiketi, type KonumSecimi } from "@/lib/location";
import { ilanGuncelle } from "./actions";

export default function IlanDuzenleForm({
  listingId,
  title: initialTitle,
  description: initialDescription,
  category,
  quantity,
  initialLocation,
}: {
  listingId: string;
  title: string;
  description: string;
  category: string;
  quantity: number;
  initialLocation: Partial<KonumSecimi>;
}) {
  const [location, setLocation] = useState<KonumSecimi>({
    location_type: initialLocation.location_type ?? "mahalle",
    district_id: initialLocation.district_id ?? "",
    neighborhood_id: initialLocation.neighborhood_id ?? "",
    university_id: initialLocation.university_id ?? "",
    campus_name: initialLocation.campus_name ?? "",
  });

  return (
    <form action={ilanGuncelle} className="mt-3 space-y-3">
      <input type="hidden" name="listing_id" value={listingId} />
      <input type="hidden" name="campus_or_district" value={konumEtiketi(location)} />
      <label className="block text-xs font-medium">
        Başlık
        <input name="title" required minLength={3} maxLength={100} defaultValue={initialTitle} className="mt-1 w-full rounded-lg border p-2 text-sm" />
      </label>
      <label className="block text-xs font-medium">
        Açıklama
        <textarea name="description" required minLength={10} maxLength={500} defaultValue={initialDescription} className="mt-1 w-full rounded-lg border p-2 text-sm" rows={4} />
      </label>
      {category === "kitap" && (
        <label className="block text-xs font-medium">
          Adet
          <input name="quantity" type="number" min={1} max={99} required defaultValue={quantity} className="mt-1 w-full rounded-lg border p-2 text-sm" />
        </label>
      )}
      <KonumSecici initial={location} onChange={setLocation} />
      <button className="w-full rounded-lg bg-[#1B4332] px-3 py-2 text-sm font-semibold text-white">Kaydet</button>
    </form>
  );
}
