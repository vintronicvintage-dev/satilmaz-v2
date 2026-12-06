"use client";

import { useActionState } from "react";
import type { TakasState } from "@/app/ilan/[id]/takas-actions";

type OwnListing = { id: string; title: string; category: string };

export default function TakasTeklifFormu({
  ownListings,
  listingId,
  requestId,
  action,
  buttonLabel = "Takas teklifini gönder",
}: {
  ownListings: OwnListing[];
  listingId?: string;
  requestId?: string;
  action: (prev: TakasState, formData: FormData) => Promise<TakasState>;
  buttonLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="mt-3 space-y-3 rounded-xl border border-[#D9E5DC] bg-white p-3">
      {listingId && <input type="hidden" name="listing_id" value={listingId} />}
      {requestId && <input type="hidden" name="request_id" value={requestId} />}
      <div>
        <p className="text-sm font-semibold text-[#1C2520]">Teklifine ekleyeceğin ilanlar</p>
        <p className="text-xs text-gray-500">Yalnızca kendi aktif ilanların seçilebilir. En fazla 10 ürün.</p>
        {ownListings.length ? (
          <div className="mt-2 max-h-44 space-y-2 overflow-y-auto">
            {ownListings.map((item) => (
              <label key={item.id} className="flex items-center gap-2 rounded-lg border border-[#E5E2D9] p-2 text-sm">
                <input type="checkbox" name="source_listing_ids" value={item.id} />
                <span className="min-w-0 flex-1 truncate">{item.title}</span>
                <span className="text-xs text-gray-500">{item.category}</span>
              </label>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-gray-500">Aktif ilanından ürün seçebilirsin veya aşağıdan yalnızca bu teklife özel ürün ekleyebilirsin.</p>
        )}
      </div>
      <div className="space-y-2 border-t border-[#E5E2D9] pt-3">
        <p className="text-xs font-semibold text-gray-700">Teklife özel yeni ürün (isteğe bağlı)</p>
        <input name="new_item_title" maxLength={100} placeholder="Ürün adı" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        <textarea name="new_item_description" maxLength={500} rows={2} placeholder="Kısa açıklama" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
      </div>
      <textarea name="note" maxLength={500} rows={2} placeholder="Teklif notu (isteğe bağlı)" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
      {state.hata && <p role="alert" className="text-xs text-red-700">{state.hata}</p>}
      {state.bilgi && <p role="status" className="text-xs text-emerald-700">{state.bilgi}</p>}
      <button disabled={pending} className="w-full rounded-lg bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
        {pending ? "Gönderiliyor..." : buttonLabel}
      </button>
      <p className="text-[11px] text-gray-500">Para farkı veya nakit ödeme yoktur. Her teklif sürümü 48 saat geçerlidir.</p>
    </form>
  );
}
