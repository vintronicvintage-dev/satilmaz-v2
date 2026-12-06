"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type TakasState = { hata?: string; bilgi?: string };

function kalemleriOku(formData: FormData) {
  const ids = [...new Set(formData.getAll("source_listing_ids").map(String))];
  if (ids.length > 10) return { hata: "Bir teklifte en fazla 10 ürün olabilir." } as const;
  const items: Array<Record<string, string>> = ids.map((id) => ({ source_listing_id: id }));
  const title = String(formData.get("new_item_title") ?? "").trim();
  const description = String(formData.get("new_item_description") ?? "").trim();
  if (title || description) {
    if (title.length < 2 || title.length > 100 || description.length > 500) {
      return { hata: "Yeni ürünün başlığı 2-100, açıklaması en fazla 500 karakter olmalı." } as const;
    }
    items.push({ title, description, condition: "belirtilmedi" });
  }
  if (items.length < 1) return { hata: "Teklife en az bir ürün eklemelisin." } as const;
  if (items.length > 10) return { hata: "Bir teklifte en fazla 10 ürün olabilir." } as const;
  return { items } as const;
}

export async function takasTeklifiGonder(
  _prev: TakasState,
  formData: FormData
): Promise<TakasState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { hata: "Teklif göndermek için giriş yapmalısın." };

  const listingId = String(formData.get("listing_id") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const parsed = kalemleriOku(formData);
  if ("hata" in parsed) return { hata: parsed.hata };

  const { data, error } = await supabase.rpc("create_trade_offer", {
    p_listing_id: listingId,
    p_note: note.slice(0, 500),
    p_items: parsed.items,
  });
  if (error) return { hata: "Takas teklifi şu anda oluşturulamadı. Veritabanı güncellemesi gerekli olabilir." };
  const messages: Record<string, string> = {
    yetkisiz: "Oturumunu yenileyip tekrar dene.",
    bulunamadi: "İlan bulunamadı.",
    kendi_ilanin: "Kendi ilanına teklif gönderemezsin.",
    takas_kapali: "Bu ilan şu anda takas teklifi almıyor.",
    zaten_var: "Bu ilana zaten teklif göndermişsin.",
    gecersiz_kalem: "Teklif ürünlerini kontrol et.",
    limit: "Aktif talep sınırına ulaştın. Önce mevcut taleplerinin sonuçlanmasını bekle.",
  };
  if (data !== "ok") return { hata: messages[String(data)] ?? "Teklif gönderilemedi." };
  revalidatePath(`/ilan/${listingId}`);
  revalidatePath("/taleplerim");
  return { bilgi: "Takas teklifin 48 saatlik yanıt süresiyle gönderildi." };
}

export async function takasKarsiTeklifGonder(
  _prev: TakasState,
  formData: FormData
): Promise<TakasState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { hata: "Karşı teklif göndermek için giriş yapmalısın." };

  const requestId = String(formData.get("request_id") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const parsed = kalemleriOku(formData);
  if ("hata" in parsed) return { hata: parsed.hata };

  const { data, error } = await supabase.rpc("create_trade_counteroffer", {
    p_request_id: requestId,
    p_note: note.slice(0, 500),
    p_items: parsed.items,
  });
  if (error) return { hata: "Karşı teklif şu anda gönderilemedi. Veritabanı güncellemesi gerekli olabilir." };
  const messages: Record<string, string> = {
    yetkisiz: "Bu teklifin tarafı değilsin.",
    bulunamadi: "Talep bulunamadı.",
    gecersiz_durum: "Bu talep artık karşı teklif alamıyor.",
    gecersiz_kalem: "Teklif ürünlerini kontrol et.",
    sira_sende_degil: "Son teklifi sen gönderdin. Karşı tarafın yanıtını beklemelisin.",
    suresi_doldu: "Son teklifin yanıt süresi dolmuş. Yeni teklif başlatılamaz; yeni bir talep oluşturulmalı.",
  };
  if (data !== "ok") return { hata: messages[String(data)] ?? "Karşı teklif gönderilemedi." };
  revalidatePath("/", "layout");
  revalidatePath("/taleplerim");
  return { bilgi: "Yeni teklif sürümü gönderildi. Önceki sürüm geçmişte saklandı." };
}
