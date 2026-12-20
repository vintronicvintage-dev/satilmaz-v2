"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SifreYenileFormu() {
  const [password, setPassword] = useState("");
  const [tekrar, setTekrar] = useState("");
  const [bekliyor, setBekliyor] = useState(false);
  const [bilgi, setBilgi] = useState("");
  const [hata, setHata] = useState("");

  async function kaydet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBilgi("");
    setHata("");

    if (password.length < 8) {
      setHata("Parola en az 8 karakter olmalı.");
      return;
    }
    if (password !== tekrar) {
      setHata("Parolalar eşleşmiyor.");
      return;
    }

    setBekliyor(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setBilgi("Parolan başarıyla güncellendi. Yeni parolanla giriş yapabilirsin.");
      setPassword("");
      setTekrar("");
    } catch {
      setHata("Parola güncellenemedi. Bağlantı geçersiz veya süresi dolmuş olabilir. Yeniden parola sıfırlama bağlantısı iste.");
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <>
      <form onSubmit={kaydet} className="space-y-3">
        <label htmlFor="new-password" className="block text-sm font-medium text-gray-700">Yeni parola</label>
        <input id="new-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600" />
        <label htmlFor="repeat-password" className="block text-sm font-medium text-gray-700">Yeni parola (tekrar)</label>
        <input id="repeat-password" type="password" required minLength={8} autoComplete="new-password" value={tekrar} onChange={(event) => setTekrar(event.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600" />
        {hata && <p role="alert" className="text-sm text-red-600">{hata}</p>}
        {bilgi && <p role="status" className="text-sm text-emerald-700">{bilgi}</p>}
        <button type="submit" disabled={bekliyor} className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
          {bekliyor ? "Kaydediliyor..." : "Parolayı Güncelle"}
        </button>
      </form>
      <Link href="/giris" className="mt-4 inline-block text-sm font-medium text-emerald-700 hover:underline">
        Giriş sayfasına dön
      </Link>
    </>
  );
}
