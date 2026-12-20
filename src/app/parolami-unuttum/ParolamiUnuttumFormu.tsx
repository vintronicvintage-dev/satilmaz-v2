"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ParolamiUnuttumFormu() {
  const [email, setEmail] = useState("");
  const [bekliyor, setBekliyor] = useState(false);
  const [bilgi, setBilgi] = useState("");
  const [hata, setHata] = useState("");

  async function gonder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBilgi("");
    setHata("");
    setBekliyor(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/sifre-yenile`,
      });
      if (error) throw error;
      setBilgi("Bu e-posta adresi için bir hesap varsa parola yenileme bağlantısı gönderildi. Gelen kutunu ve spam klasörünü kontrol et.");
    } catch {
      setHata("Bağlantı gönderilemedi. Biraz sonra tekrar dene.");
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <>
      <form onSubmit={gonder} className="space-y-3">
        <label htmlFor="reset-email" className="block text-sm font-medium text-gray-700">E-posta</label>
        <input
          id="reset-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="ornek@eposta.com"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
        />
        {hata && <p role="alert" className="text-sm text-red-600">{hata}</p>}
        {bilgi && <p role="status" className="text-sm text-emerald-700">{bilgi}</p>}
        <button type="submit" disabled={bekliyor} className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
          {bekliyor ? "Gönderiliyor..." : "Yenileme Bağlantısı Gönder"}
        </button>
      </form>
      <Link href="/giris" className="mt-4 inline-block text-sm font-medium text-emerald-700 hover:underline">
        Giriş sayfasına dön
      </Link>
    </>
  );
}
