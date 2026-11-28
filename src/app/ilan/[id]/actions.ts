"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type TalepState = { hata?: string; bilgi?: string };

export async function talepGonder(
  _prev: TalepState,
  formData: FormData
): Promise<TalepState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const listing_id = String(formData.get("listing_id") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (note.length > 300) return { hata: "Not en fazla 300 karakter olabilir." };

  const { data: ilan } = await supabase
    .from("listings")
    .select("id, owner_id, status")
    .eq("id", listing_id)
    .maybeSingle();
  if (!ilan) return { hata: "İlan bulunamadı." };
  if (ilan.owner_id === user.id)
    return { hata: "Kendi ilanına talep gönderemezsin." };
  if (ilan.status !== "aktif")
    return { hata: "Bu ilan artık talep almıyor." };

  // Aynı ilana ikinci talep engeli
  const { data: mevcut } = await supabase
    .from("requests")
    .select("id")
    .eq("listing_id", listing_id)
    .eq("requester_id", user.id)
    .maybeSingle();
  if (mevcut) return { hata: "Bu ilana zaten talep gönderdin." };

  // Aktif talep kotası
  const { data: profil } = await supabase
    .from("profiles")
    .select("active_request_limit")
    .eq("id", user.id)
    .maybeSingle();
  const limit = profil?.active_request_limit ?? 2;

  const { count } = await supabase
    .from("requests")
    .select("id", { count: "exact", head: true })
    .eq("requester_id", user.id)
    .in("status", ["beklemede", "kabul"]);
  if ((count ?? 0) >= limit)
    return {
      hata: `Aynı anda en fazla ${limit} aktif talebin olabilir. Mevcut taleplerin sonuçlanınca yenisini gönderebilirsin.`,
    };

  const { error } = await supabase.from("requests").insert({
    listing_id,
    requester_id: user.id,
    note: note || null,
    status: "beklemede",
  });
  if (error) return { hata: "Talep gönderilemedi: " + error.message };

  revalidatePath(`/ilan/${listing_id}`);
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

  const ilan = talep.listings as unknown as {
    id: string;
    owner_id: string;
    status: string;
  };
  if (ilan.owner_id !== user.id) return; // sadece ilan sahibi
  if (talep.status !== "beklemede") return;

  if (karar === "reddedildi") {
    await supabase
      .from("requests")
      .update({ status: "reddedildi" })
      .eq("id", request_id);
  } else {
    if (ilan.status !== "aktif") return;

    // 4 haneli teslimat kodu + 48 saatlik rezervasyon
    const delivery_code = String(Math.floor(1000 + Math.random() * 9000));
    const reserved_until = new Date(
      Date.now() + 48 * 60 * 60 * 1000
    ).toISOString();

    await supabase
      .from("requests")
      .update({ status: "kabul", delivery_code })
      .eq("id", request_id);

    await supabase
      .from("listings")
      .update({ status: "rezerve", reserved_until })
      .eq("id", ilan.id);

    // Diğer bekleyen talepler otomatik reddedilir
    await supabase
      .from("requests")
      .update({ status: "reddedildi" })
      .eq("listing_id", ilan.id)
      .eq("status", "beklemede")
      .neq("id", request_id);
  }

  revalidatePath(`/ilan/${ilan.id}`);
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
