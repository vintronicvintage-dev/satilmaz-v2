"use client";

import { useMemo, useState } from "react";
import { useActionState } from "react";
import type { TakasState } from "@/app/ilan/[id]/takas-actions";

type OwnListing = { id: string; title: string; category: string };

const kategoriIkonlari: Record<string, string> = {
  kitap: "📚",
  elektronik: "💻",
  ev_esyasi: "🏠",
  giyim: "👕",
  spor_hobi: "⚽",
  egitim: "🎓",
  diger: "📦",
};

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
  const [newItemDescription, setNewItemDescription] = useState("");
  const [note, setNote] = useState("");
  const [showCustomItem, setShowCustomItem] = useState(false);
  const selectedItems = useMemo(
    () => ownListings.filter((item) => selectedIds.includes(item.id)),
    [ownListings, selectedIds]
  );
  const customReady = showCustomItem && newItemTitle.trim().length >= 2;
  const selectedCount = selectedIds.length + (customReady ? 1 : 0);
  const progress = Math.min(100, (selectedCount / 3) * 100);

  function toggleListing(id: string, checked: boolean) {
    setSelectedIds((current) => {
      if (checked) return current.length + (showCustomItem && newItemTitle.trim().length >= 2 ? 1 : 0) < 10 ? [...current, id] : current;
      return current.filter((item) => item !== id);
    });
  }

  return (
    <form action={formAction} className="mt-3 overflow-hidden rounded-2xl border border-[#BFDCC8] bg-white shadow-sm">
      {listingId && <input type="hidden" name="listing_id" value={listingId} />}
      {requestId && <input type="hidden" name="request_id" value={requestId} />}

      <div className="relative overflow-hidden bg-gradient-to-br from-[#174F36] via-[#1B6B48] to-[#2D8A5F] px-4 py-4 text-white sm:px-5">
        <div aria-hidden="true" className="absolute -right-8 -top-10 h-32 w-32 rounded-full border-[18px] border-white/10" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-100">Satılmaz takas masası</p>
            <h3 className="mt-1 text-lg font-extrabold">Teklifini oluştur</h3>
            <p className="mt-1 max-w-xs text-xs leading-5 text-emerald-50">Envanterinden ürün seç, teklifini hazırla ve karşı tarafa gönder.</p>
          </div>
          <span className="shrink-0 rounded-xl border border-white/20 bg-white/10 px-2.5 py-2 text-center">
            <span className="block text-lg font-black tabular-nums">{selectedCount}<span className="text-xs font-semibold text-emerald-100">/10</span></span>
            <span className="block text-[9px] font-bold uppercase tracking-wide text-emerald-100">Ürün</span>
          </span>
        </div>

        <div className="relative mt-4 grid grid-cols-3 gap-2">
          {[
            { title: "Seç", done: selectedCount > 0, active: selectedCount === 0 },
            { title: "Düzenle", done: selectedCount > 0 && (note.trim().length > 0 || selectedCount >= 2), active: selectedCount > 0 },
            { title: "Gönder", done: false, active: false },
          ].map((step, index) => (
            <div key={step.title} className="flex items-center gap-1.5">
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${step.done ? "bg-white text-[#17603F]" : step.active ? "bg-[#B7E4C7] text-[#174F36]" : "border border-white/30 bg-white/10 text-white"}`}>
                {step.done ? "✓" : index + 1}
              </span>
              <span className="text-[10px] font-semibold text-white/90">{step.title}</span>
              {index < 2 && <span className="ml-auto h-px flex-1 bg-white/25" />}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4 p-3 sm:p-4">
        <section>
          <div className="mb-2 flex items-end justify-between gap-2">
            <div>
              <h4 className="text-sm font-extrabold text-[#174F36]">1. Takas çantana ürün ekle</h4>
              <p className="mt-0.5 text-[11px] text-gray-500">Kartlara dokunarak ürünlerini seçebilirsin.</p>
            </div>
            <span className="text-[10px] font-semibold text-gray-500">En fazla 10 ürün</span>
          </div>

          {ownListings.length ? (
            <div className="grid grid-cols-2 gap-2">
              {ownListings.map((item) => {
                const active = selectedIds.includes(item.id);
                return (
                  <label key={item.id} className={`group relative flex min-h-[92px] cursor-pointer flex-col justify-between rounded-xl border p-3 transition-all duration-150 ${active ? "border-[#2D8A5F] bg-[#EAF6ED] ring-2 ring-[#74C69D]/30" : "border-[#E5E2D9] bg-[#FAFAF7] hover:border-[#9BC9AA] hover:bg-[#F4F8F3]"}`}>
                    <input
                      type="checkbox"
                      name="source_listing_ids"
                      value={item.id}
                      checked={active}
                      disabled={!active && selectedCount >= 10}
                      onChange={(event) => toggleListing(item.id, event.target.checked)}
                      className="sr-only"
                    />
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-xl" aria-hidden="true">{kategoriIkonlari[item.category] ?? "📦"}</span>
                      <span className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold ${active ? "border-[#17603F] bg-[#17603F] text-white" : "border-gray-300 bg-white text-transparent"}`}>✓</span>
                    </span>
                    <span className={`mt-2 line-clamp-2 text-xs font-bold leading-4 ${active ? "text-[#174F36]" : "text-gray-700"}`}>{item.title}</span>
                    <span className="mt-1 text-[10px] text-gray-500">{item.category.replaceAll("_", " ")}</span>
                  </label>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#BFDCC8] bg-[#F4F8F3] p-4 text-center">
              <span className="text-2xl" aria-hidden="true">🎒</span>
              <p className="mt-1 text-xs font-semibold text-[#174F36]">Envanterin şimdilik boş</p>
              <p className="mt-1 text-[11px] text-gray-500">Bu teklif için yeni bir ürün ekleyebilirsin.</p>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#D9E5DC] bg-[#F5F9F5] p-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold text-[#174F36]">Takas çantan</h4>
            <span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-[#2D6A4F]">{selectedCount} ürün seçildi</span>
          </div>
          {selectedCount ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selectedItems.map((item) => (
                <span key={item.id} className="inline-flex max-w-full items-center gap-1 rounded-lg border border-[#C7E5D2] bg-white px-2 py-1 text-[10px] font-semibold text-[#174F36]">
                  <span>{kategoriIkonlari[item.category] ?? "📦"}</span><span className="max-w-32 truncate">{item.title}</span>
                  <button type="button" aria-label={`${item.title} ürününü çıkar`} onClick={() => toggleListing(item.id, false)} className="ml-1 rounded-full px-1 text-gray-500 hover:bg-red-50 hover:text-red-700">×</button>
                </span>
              ))}
              {customReady && <span className="inline-flex items-center gap-1 rounded-lg border border-[#C7E5D2] bg-white px-2 py-1 text-[10px] font-semibold text-[#174F36]">📦 <span className="max-w-32 truncate">{newItemTitle}</span></span>}
            </div>
          ) : (
            <p className="mt-2 text-[11px] text-gray-500">Henüz ürün seçmedin. Yukarıdaki kartlardan birini seç.</p>
          )}
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-gradient-to-r from-[#75B798] to-[#2D8A5F] transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1 text-right text-[9px] text-gray-500">İlk 3 ürünle teklif çantanı doldur</p>
        </section>

        <section className="border-t border-[#E5E2D9] pt-3">
          <button type="button" onClick={() => setShowCustomItem((value) => !value)} className="flex w-full items-center justify-between rounded-xl border border-dashed border-[#9BC9AA] bg-white px-3 py-2.5 text-left text-xs font-bold text-[#17603F] transition hover:bg-[#F4F8F3]">
            <span>＋ Envanterimde olmayan bir ürün ekle</span>
            <span className="text-base">{showCustomItem ? "−" : "+"}</span>
          </button>
          {showCustomItem && (
            <div className="mt-2 space-y-2 rounded-xl bg-[#FAF9F5] p-3">
              <label className="block text-[11px] font-semibold text-gray-700">Ürün adı
                <input name="new_item_title" maxLength={100} value={newItemTitle} onChange={(event) => setNewItemTitle(event.target.value)} placeholder="Örn. Masa lambası" className="mt-1 w-full rounded-lg border border-[#E5E2D9] bg-white px-3 py-2 text-xs outline-none focus:border-[#2D8A5F]" />
              </label>
              <label className="block text-[11px] font-semibold text-gray-700">Kısa açıklama
                <textarea name="new_item_description" maxLength={500} rows={2} value={newItemDescription} onChange={(event) => setNewItemDescription(event.target.value)} placeholder="Durumu ve özellikleri" className="mt-1 w-full rounded-lg border border-[#E5E2D9] bg-white px-3 py-2 text-xs outline-none focus:border-[#2D8A5F]" />
              </label>
            </div>
          )}
        </section>

        <section>
          <label className="block text-xs font-bold text-[#174F36]">Teklifine kısa bir not ekle <span className="font-normal text-gray-400">(isteğe bağlı)</span>
            <textarea name="note" maxLength={500} rows={2} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Bu ürünleri neden takas etmek istiyorsun?" className="mt-1.5 w-full rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-2.5 text-xs outline-none transition focus:border-[#2D8A5F] focus:bg-white" />
          </label>
        </section>

        {state.hata && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">{state.hata}</p>}
        {state.bilgi && <p role="status" className="rounded-xl border border-[#BFDCC8] bg-[#EAF6ED] p-2.5 text-xs text-[#174F36]">{state.bilgi}</p>}

        <button disabled={pending || selectedCount < 1 || selectedCount > 10 || (newItemTitle.trim().length > 0 && !customReady)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1B6B48] to-[#2D8A5F] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50">
          <span aria-hidden="true">⇄</span>
          <span>{pending ? "Teklif hazırlanıyor..." : buttonLabel}</span>
        </button>
        <p className="text-center text-[10px] leading-4 text-gray-500">Nakit ödeme yok. Teklif 48 saat geçerlidir. İki taraf teslimatı doğruladığında takas tamamlanır.</p>
      </div>
    </form>
  );
}
