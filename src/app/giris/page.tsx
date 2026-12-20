"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { girisYap, kayitOl, type FormState } from "./actions";
import KonumSecici from "@/components/KonumSecici";
import { konumEtiketi, type KonumSecimi } from "@/lib/location";

const baslangic: FormState = {};

export default function GirisSayfasi() {
  const [mod, setMod] = useState<"giris" | "kayit">("giris");
  const [girisDurum, girisAksiyon, girisBekliyor] = useActionState(girisYap, baslangic);
  const [kayitDurum, kayitAksiyon, kayitBekliyor] = useActionState(kayitOl, baslangic);
  const [kayitKonumu, setKayitKonumu] = useState<KonumSecimi>({
    location_type: "mahalle",
    district_id: "",
    neighborhood_id: "",
    university_id: "",
    campus_name: "",
  });

  const durum = mod === "giris" ? girisDurum : kayitDurum;
  const bekliyor = mod === "giris" ? girisBekliyor : kayitBekliyor;

  const girdi =
    "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600";

  return (
    <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <h1 className="mb-1 text-2xl font-bold text-emerald-700">Satılmaz.com</h1>
        <p className="mb-5 text-sm text-gray-600">Ücretsiz paylaşım ve takas topluluğu.</p>

        <div className="mb-4 grid grid-cols-2 rounded-lg bg-gray-100 p-1 text-sm">
          <button
            type="button"
            onClick={() => setMod("giris")}
            className={`rounded-md py-2 ${mod === "giris" ? "bg-white font-semibold shadow" : ""}`}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            onClick={() => setMod("kayit")}
            className={`rounded-md py-2 ${mod === "kayit" ? "bg-white font-semibold shadow" : ""}`}
          >
            Kayıt Ol
          </button>
        </div>

        <form action={mod === "giris" ? girisAksiyon : kayitAksiyon} className="space-y-3">
          {mod === "kayit" && (
            <>
              <input name="username" placeholder="Kullanıcı adı" required className={girdi} autoComplete="username" />
              <input type="hidden" name="campus_or_district" value={konumEtiketi(kayitKonumu)} />
              <KonumSecici initial={kayitKonumu} onChange={setKayitKonumu} />
            </>
          )}
          <input name="email" type="email" placeholder="E-posta" required className={girdi} autoComplete="email" />
          <input
            name="password"
            type="password"
            placeholder="Şifre (en az 8 karakter)"
            required
            minLength={8}
            className={girdi}
            autoComplete={mod === "giris" ? "current-password" : "new-password"}
          />

          {durum.hata && <p className="text-sm text-red-600">{durum.hata}</p>}
          {durum.bilgi && <p className="text-sm text-emerald-700">{durum.bilgi}</p>}

          <button
            type="submit"
            disabled={bekliyor}
            className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {bekliyor ? "Bekleyin..." : mod === "giris" ? "Giriş Yap" : "Kayıt Ol"}
          </button>
        </form>
        {mod === "giris" && (
          <div className="mt-3 text-right">
            <Link href="/parolami-unuttum" className="text-sm font-medium text-emerald-700 hover:underline">
              Parolamı Unuttum
            </Link>
          </div>
        )}
        <p className="mt-4 text-xs text-gray-500">
          E-posta adresin hiçbir yerde herkese açık gösterilmez.
        </p>
      </div>
    </main>
  );
}
