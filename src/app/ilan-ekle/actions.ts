"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type IlanFormState = { hata?: string };

const KATEGORILER = [
  "kitap",
  "ev_esyasi",
  "elektronik",
  "giyim",
  "spor_hobi",
  "egitim",
  "diger",
];
const DURUMLAR = ["calisir", "kusurlu", "tamirlik"];

export async function ilanEkle(
  _prev: IlanFormState,
  formData: FormData
): Promise<IlanFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const condition = String(formData.get("condition") ?? "");
  const campus_or_district = String(formData.get("campus_or_district") ?? "").trim();
  const story = String(formData.get("story") ?? "").trim() || null;
  const rawType = String(formData.get("listing_type") ?? "paylasim");
  const listing_type = rawType === "takas" ? "takas" : "paylasim";
  const images = formData.getAll("images").map(String);

  if (title.length < 3 || title.length > 100)
    return { hata: "Başlık 3-100 karakter olmalı." };
  if (description.length < 10)
    return { hata: "Açıklama en az 10 karakter olmalı." };
  if (!KATEGORILER.includes(category)) return { hata: "Geçersiz kategori." };
  if (!DURUMLAR.includes(condition)) return { hata: "Geçersiz durum." };
  if (!campus_or_district) return { hata: "Kampüs / semt zorunludur." };

  // Sadece kendi klasörümüze yüklenmiş Storage adreslerini kabul et
  const onek = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listing-images/${user.id}/`;
  if (images.length > 3 || images.some((u) => !u.startsWith(onek)))
    return { hata: "Geçersiz fotoğraf listesi." };

  const { data, error } = await supabase
    .from("listings")
    .insert({
      owner_id: user.id,
      title,
      description,
      category,
      condition,
      campus_or_district,
      story,
      listing_type,
      images,
      status: "aktif",
    })
    .select("id")
    .single();

  if (error || !data)
    return { hata: "İlan kaydedilemedi: " + (error?.message ?? "") };

  revalidatePath("/");
  redirect(`/ilan/${data.id}`);
}
