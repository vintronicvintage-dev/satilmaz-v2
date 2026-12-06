"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { konumFormdanOku, konumSeciminiDogrula } from "@/lib/location";

export type TalepState = { hata?: string; bilgi?: string };

export async function ilanGuncelle(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const id = String(formData.get("listing_id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const konum = konumSeciminiDogrula(konumFormdanOku(formData));
  if (title.length < 3 || title.length > 100 || description.length < 10 || description.length > 500 || !konum) {
    redirect(`/ilan/${id}?hata=Alanları+kontrol+et`);
  }

  const { data: existing } = await supabase
    .from("listings")
    .select("category")
    .eq("id", id)
    .eq("owner_id", user.id)
    .eq("status", "aktif")
    .maybeSingle();
  if (!existing) redirect(`/ilan/${id}?hata=İlan+güncellenemedi`);

  const quantity = existing.category === "kitap" ? Number(formData.get("quantity") ?? 1) : 1;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    redirect(`/ilan/${id}?hata=Adet+1-99+arasında+olmalı`);
  }

  let { data: updated, error } = await supabase.from("listings").update({
    title,
    description,
    campus_or_district: konum.campus_or_district,
    location_type: konum.location_type,
    district_id: konum.district_id,
    neighborhood_id: konum.neighborhood_id,
    university_id: konum.university_id,
    campus_name: konum.campus_name,
    quantity,
  }).eq("id", id).eq("owner_id", user.id).eq("status", "aktif").select("id").maybeSingle();
  if (error) {
    const yedek = await supabase.from("listings").update({
      title,
      description,
      campus_or_district: konum.campus_or_district,
    }).eq("id", id).eq("owner_id", user.id).eq("status", "aktif").select("id").maybeSingle();
    updated = yedek.data;
    error = yedek.error;
  }
  if (error || !updated) redirect(`/ilan/${id}?hata=İlan+güncellenemedi`);
  revalidatePath("/");
  revalidatePath(`/ilan/${id}`);
  redirect(`/ilan/${id}?guncellendi=1`);
}

export async function ilanGeriCek(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const id = String(formData.get("listing_id") ?? "");
  const { data: result, error } = await supabase.rpc("withdraw_listing", { p_listing_id: id });
  if (error) {
    const { data: guncel, error: uErr } = await supabase
      .from("listings")
      .update({ status: "kaldirildi" })
      .eq("id", id)
      .eq("owner_id", user.id)
      .eq("status", "aktif")
      .select("id")
      .maybeSingle();
    if (uErr || !guncel) redirect(`/ilan/${id}?hata=İlan+geri+çekilemedi`);
    await supabase
      .from("requests")
      .update({ status: "reddedildi" })
      .eq("listing_id", id)
      .eq("status", "beklemede");
  } else if (result !== "ok") {
    redirect(`/ilan/${id}?hata=İlan+geri+çekilemedi`);
  }
  revalidatePath("/");
  revalidatePath("/taleplerim");
  redirect(`/ilan/${id}`);
}

export async function talepGonder(
  _prev: TalepState,
  formData: FormData
): Promise<TalepState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");
  const listingId = String(formData.get("listing_id") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!listingId) return { hata: "İlan bilgisi eksik." };
  if (note.length > 300) return { hata: "Not en fazla 300 karakter olabilir." };
  const { data, error } = await supabase.rpc("create_listing_request", { p_listing_id: listingId, p_note: note });
  if (error) return { hata: "Talep güvenli biçimde kaydedilemedi. Veritabanı güncellemesi gerekli olabilir." };
  const mesajlar: Record<string, string> = { yetkisiz: "Oturumunu yenileyip tekrar dene.", bulunamadi: "İlan bulunamadı.", kendi_ilanin: "Kendi ilanına talep gönderemezsin.", aktif_degil: "Bu ilan artık talep almıyor.", zaten_var: "Bu ilana zaten talep gönderdin.", limit: "Aktif talep sınırına ulaştın. Önce mevcut taleplerinin sonuçlanmasını bekle." };
  if (data !== "ok") return { hata: mesajlar[String(data)] ?? "Talep gönderilemedi." };
  revalidatePath("/ilan/" + listingId);
  revalidatePath("/taleplerim");
  return { bilgi: "Talebin ilan sahibine iletildi." };
}
export async function talepKarar(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const request_id = String(formData.get("request_id") ?? "");
  const karar = String(formData.get("karar") ?? "");
  if (!["kabul", "reddedildi"].includes(karar)) return;

  const { data: talep } = await supabase
    .from("requests")
    .select("id, status, listing_id, listings!inner(id, owner_id, status)")
    .eq("id", request_id)
    .maybeSingle();
  if (!talep) return;

  const { data: result, error } = await supabase.rpc("decide_listing_request", {
    p_request_id: request_id,
    p_decision: karar,
  });
  if (error || result !== "ok") return;

  revalidatePath(`/ilan/${talep.listing_id}`);
  revalidatePath("/taleplerim");
  revalidatePath("/");
}

export async function mesajGonder(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const request_id = String(formData.get("request_id") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!body || body.length > 1000) return;

  const { data: talep } = await supabase
    .from("requests")
    .select("id, status, requester_id, listing_id, listings!inner(owner_id)")
    .eq("id", request_id)
    .maybeSingle();
  if (!talep) return;

  const sahip = (talep.listings as unknown as { owner_id: string }).owner_id;
  const taraf = user.id === sahip || user.id === talep.requester_id;
  if (!taraf) return;
  if (!["beklemede", "kabul"].includes(talep.status)) return;

  await supabase
    .from("messages")
    .insert({ request_id, sender_id: user.id, body });

  revalidatePath(`/ilan/${talep.listing_id}`);
  revalidatePath("/taleplerim");
}
