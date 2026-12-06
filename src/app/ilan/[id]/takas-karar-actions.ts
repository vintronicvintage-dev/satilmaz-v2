"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function takasTeklifKarar(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const versionId = String(formData.get("version_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!versionId || !["accepted", "rejected"].includes(decision)) return;
  const { data, error } = await supabase.rpc("decide_trade_offer", {
    p_version_id: versionId,
    p_decision: decision,
  });
  if (error || data !== "ok") return;
  revalidatePath("/", "layout");
  revalidatePath("/taleplerim");
}
