"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { konumFormdanOku, konumSeciminiDogrula } from "@/lib/location";

export type FormState = { hata?: string; bilgi?: string };

export async function girisYap(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { hata: "E-posta ve şifre zorunludur." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) return { hata: "E-posta veya şifre hatalı." };

  revalidatePath("/", "layout");
  redirect("/");
}

export async function kayitOl(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const username = String(formData.get("username") ?? "").trim();
  const konum = konumSeciminiDogrula(konumFormdanOku(formData));

  if (!email || !password || !username) {
    return { hata: "Tüm alanları doldurmalısın." };
  }
  if (!konum) return { hata: "İstanbul’da geçerli ilçe ve semt veya üniversite/kampüs seç." };
  if (password.length < 8) {
    return { hata: "Şifre en az 8 karakter olmalı." };
  }
  if (!/^[a-zA-Z0-9_çğıİöşüÇĞIÖŞÜ]{3,20}$/.test(username)) {
    return {
      hata: "Kullanıcı adı 3-20 karakter olmalı; harf, rakam ve _ içerebilir.",
    };
  }

  const supabase = await createClient();

  const { data: mevcut } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (mevcut) return { hata: "Bu kullanıcı adı zaten alınmış." };

  // Profil satırı, veritabanındaki handle_new_user trigger'ı ile oluşturulur.
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username,
        campus_or_district: konum.campus_or_district,
        location_type: konum.location_type,
        district_id: konum.district_id,
        neighborhood_id: konum.neighborhood_id,
        university_id: konum.university_id,
        campus_name: konum.campus_name,
      },
    },
  });

  if (error) return { hata: "Kayıt başarısız: " + error.message };

  if (!data.session) {
    return {
      bilgi:
        "Kayıt alındı. E-postana gelen doğrulama bağlantısına tıkladıktan sonra giriş yapabilirsin.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function cikisYap() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/giris");
}
