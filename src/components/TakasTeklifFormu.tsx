"use client";

import { useState } from "react";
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
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [newItemTitle, setNewItemTitle] = useState("");
  const selectedCount = selectedIds.length + (newItemTitle.trim().length >= 2 ? 1 : 0);

  function toggleListing(id: string, checked: boolean) {
    setSelectedIds((current) =>
      checked
        ? current.length + (newItemTitle.trim().length >= 2 ? 1 : 0) < 10
          ? [...current, id]
          : current
        : current.filter((item) => item !== id)
    );
  }

  return (
    <form action={formAction} className="mt-3 space-y-3 rounded-xl border border-[#D9E5DC] bg-white p-3">
      {listingId && <input type="hidden" name="listing_id" value={listingId} />}
      {requestId && <input type="hidden" name="request_id" value={requestId} />}

      <div className="rounded-xl bg-[#F1F8F2] p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-[#174F36]">Takas görev zinciri</p>
          <span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-[#2D6A4F]">Ücretsiz · Nakit yok</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            { number: "1", label: "Ürününü seç", active: true },
            { number: "2", label: "Teklif gönder", active: false },
            { number: "3", label: "Teslimatı tamamla", active: false },
          ].map((step) => (
            <div key={step.number} className="min-w-0">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${step.active ? "bg-[#1B6B48] text-white" : "bg-white text-[#62806B]"}`}>{step.number}</span>
              <p className={`mt-1 text-[10px] font-semibold leading-4 ${step.active ? "text-[#174F36]" : "text-gray-500"}`}>{step.label}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between text-xs">
          <span className="font-semibold text-[#174F36]">Teklif setin</span>
          <span className="font-bold tabular-nums text-[#174F36]">{selectedCount} / 10 ürün</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white">
          <div className="h-full rounded-full bg-[#40916C] transition-all" style={{ width: `${Math.min(100, selectedCount * 10)}%` }} />
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-[#1C2520]">Teklifine ekleyeceğin ilanlar</p>
        <p className="text-xs text-gray-500">Kendi aktif ilanlarından seç. Bir teklifte en fazla 10 ürün olabilir.</p>
        {ownListings.length ? (
          <div className="mt-2 max-h-44 space-y-2 overflow-y-auto">
            {ownListings.map((item) => (
              <label key={item.id} className="flex items-center gap-2 rounded-lg border border-[#E5E2D9] p-2 text-sm">
                <input
                  type="checkbox"
                  name="source_listing_ids"
                  value={item.id}
                  checked={selectedIds.includes(item.id)}
                  disabled={!selectedIds.includes(item.id) && selectedCount >= 10}
                  onChange={(event) => toggleListing(item.id, event.target.checked)}
                />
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
        <p className="text-xs font-semibold text-gray-700">Teklife özel yeni ürün</p>
        <input
          name="new_item_title"
          maxLength={100}
          value={newItemTitle}
          onChange={(event) => setNewItemTitle(event.target.value)}
          placeholder="Ürün adı"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
        />
        <textarea name="new_item_description" maxLength={500} rows={2} placeholder="Kısa açıklama" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
      </div>
      <textarea name="note" maxLength={500} rows={2} placeholder="Teklif notu (isteğe bağlı)" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
      {state.hata && <p role="alert" className="text-xs text-red-700">{state.hata}</p>}
      {state.bilgi && <p role="status" className="text-xs text-emerald-700">{state.bilgi}</p>}
      <button disabled={pending || selectedCount < 1 || selectedCount > 10} className="w-full rounded-lg bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
        {pending ? "Gönderiliyor..." : buttonLabel}
      </button>
      <p className="text-[11px] leading-4 text-gray-500">Her iki taraf da teklifi kabul edip teslimatı doğruladığında takas tamamlanır. Para farkı veya nakit ödeme yoktur; teklifler 48 saat geçerlidir.</p>
    </form>
  );
}
