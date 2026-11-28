"use client";

import { useActionState } from "react";
import {
  teslimatiOnayla,
  type TeslimatState,
} from "@/app/ilan/[id]/teslimat-actions";

const baslangic: TeslimatState = {};

export default function TeslimatFormu({ requestId }: { requestId: string }) {
  const [durum, aksiyon, bekliyor] = useActionState(teslimatiOnayla, baslangic);

  return (
    <form action={aksiyon} className="mt-3 space-y-2 rounded-lg bg-emerald-50 p-3">
      <input type="hidden" name="request_id" value={requestId} />
      <label className="block text-xs font-medium text-emerald-900">
        Teslimat kodu (4 hane)
      </label>
      <div className="flex gap-2">
        <input
          name="code"
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          required
          placeholder="0000"
          className="w-24 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-center font-mono text-lg tracking-widest"
        />
        <button
          type="submit"
          disabled={bekliyor}
          className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {bekliyor ? "Doğrulanıyor..." : "Teslimatı Onayla (Tamamla)"}
        </button>
      </div>
      {durum.hata && <p className="text-sm text-red-600">{durum.hata}</p>}
      {durum.bilgi && <p className="text-sm text-emerald-700">{durum.bilgi}</p>}
    </form>
  );
}
