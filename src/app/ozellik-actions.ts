"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function favoriDegistir(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");
  const listingId = String(formData.get("listing_id") ?? "");
  const next = String(formData.get("next") ?? "/");
  if (!listingId) redirect("/");
  const { data: existing } = await supabase
    .from("favorites")
    .select("listing_id")
    .eq("user_id", user.id)
    .eq("listing_id", listingId)
    .maybeSingle();
  if (existing) {
    await supabase
      .from("favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("listing_id", listingId);
  } else {
    await supabase
      .from("favorites")
      .insert({ user_id: user.id, listing_id: listingId });
  }
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  revalidatePath("/favorilerim");
  revalidatePath(safeNext);
  redirect(safeNext);
}

export async function bildirimOkundu(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");
  const id = String(formData.get("notification_id") ?? "");
  if (id) {
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id);
  }
  revalidatePath("/bildirimler");
}

export async function tumBildirimleriOkundu() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  revalidatePath("/bildirimler");
}

export async function sikayetGonder(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");
  const targetType = String(formData.get("target_type") ?? "");
  const listingId = String(formData.get("listing_id") ?? "") || null;
  const targetUserId = String(formData.get("target_user_id") ?? "") || null;
  const reason = String(formData.get("reason") ?? "");
  const details = String(formData.get("details") ?? "").trim();
  if (
    !["listing", "user"].includes(targetType) ||
    !["spam", "scam", "prohibited", "harassment", "misleading", "other"].includes(reason) ||
    details.length > 1000
  ) {
    redirect("/");
  }
  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    target_type: targetType,
    listing_id: listingId,
    target_user_id: targetUserId,
    reason,
    details,
  });
  if (error) redirect((listingId ? "/ilan/" + listingId : "/") + "?sikayet=tekrar");
  revalidatePath("/moderasyon");
  redirect((listingId ? "/ilan/" + listingId : "/") + "?sikayet=gonderildi");
}

export async function sikayetDurumuGuncelle(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "moderator") redirect("/");
  const id = String(formData.get("report_id") ?? "");
  const status = String(formData.get("status") ?? "");
  const note = String(formData.get("moderator_note") ?? "").trim();
  if (!id || !["reviewing", "resolved", "dismissed"].includes(status) || note.length > 1000) {
    redirect("/moderasyon");
  }
  await supabase
    .from("reports")
    .update({
      status,
      moderator_id: user.id,
      moderator_note: note,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  revalidatePath("/moderasyon");
  redirect("/moderasyon");
}
