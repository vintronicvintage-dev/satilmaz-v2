"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TESLIMAT_MESAJLARI } from "@/lib/ilan";

export type TeslimatState = { hata?: string; bilgi?: string };

export async function teslimatiOnayla(
  _prev: TeslimatState,
  formData: FormData
): Promise<TeslimatState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const request_id = String(formData.get("request_id") ?? "");
  const code = String(formData.get("code") ?? "").trim();
  if (!/^\d{4}$/.test(code)) return { hata: "Teslimat kodu 4 haneli olmalı." };

  // Yalnızca ilanın sahibi teslimatı onaylayabilir
  const { data: talep } = await supabase
    .from("requests")
    .select("id, listings!inner(owner_id)")
    .eq("id", request_id)
    .maybeSingle();
  if (!talep) return { hata: TESLIMAT_MESAJLARI.bulunamadi };
  const sahipId = (talep.listings as unknown as { owner_id: string }).owner_id;
  if (sahipId !== user.id) return { hata: TESLIMAT_MESAJLARI.yetkisiz };

  const { data, error } = await supabase.rpc("complete_delivery", {
    p_request_id: request_id,
    p_code: code,
  });
  if (error) return { hata: "İşlem başarısız oldu. Lütfen tekrar dene." };
  if (data !== "ok")
    return { hata: TESLIMAT_MESAJLARI[String(data)] ?? "İşlem başarısız oldu." };

  revalidatePath("/", "layout");
  return { bilgi: "Teslimat onaylandı. Teşekkürler!" };
}
