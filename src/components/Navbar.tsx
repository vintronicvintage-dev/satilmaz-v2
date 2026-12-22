import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { cikisYap } from "@/app/giris/actions";

export default async function Navbar() {
  const supabase = await createClient();
  // Verify the session token locally where possible; the navbar only
  // needs the user ID, not a fresh Auth user record.
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string"
    ? claimsData.claims.sub
    : null;

  let username: string | null = null;
  if (userId) {
    const { data } = await supabase
      .from("profiles")
      .select("username")
      .eq("id", userId)
      .maybeSingle();
    username = data?.username ?? null;
  }
  const user = userId ? { id: userId } : null;

  const gorunenAd = username ?? "kullanıcı";
  const basHarf = gorunenAd.charAt(0).toUpperCase();

  return (
    <nav className="sticky top-0 z-30 border-b border-[#163829] bg-[#1B4332] text-white shadow-sm">
      <div className="mx-auto flex w-full max-w-7xl min-w-0 items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6">
        {/* Sol: Logo ve Slogan */}
        <Link href="/" className="flex min-w-0 shrink items-center gap-2 sm:gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 bg-[#2D6A4F] text-emerald-200 shadow-inner">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-6"
              aria-hidden="true"
            >
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
          </div>
          <div>
            <span className="block whitespace-nowrap text-base font-bold leading-none tracking-tight text-white sm:text-xl">
              Satılmaz.com
            </span>
            <span className="mt-1 hidden text-[11px] text-emerald-100/80 sm:block">
              Eşya paylaş, takas et, iyiye dönüştür
            </span>
          </div>
        </Link>

        {/* Orta: Navigasyon Bağlantıları */}
        {user && (
          <div className="hidden items-center gap-1 md:flex">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-xl bg-[#2D6A4F]/80 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#2D6A4F]"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
              </svg>
              İlanlar
            </Link>
            <Link
              href="/?tur=takas"
              className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-emerald-100 transition hover:bg-[#2D6A4F]/60 hover:text-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path d="M7 10h14l-4-4" />
                <path d="M17 14H3l4 4" />
              </svg>
              Takas
            </Link>
            <Link
              href="/taleplerim"
              className="relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-emerald-100 transition hover:bg-[#2D6A4F]/60 hover:text-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              Mesajlar &amp; Taleplerim
            </Link>
            <Link
              href="/favorilerim"
              className="rounded-xl px-3 py-2 text-sm font-medium text-emerald-100 transition hover:bg-[#2D6A4F]/60 hover:text-white"
            >
              Favoriler
            </Link>
            <Link
              href="/bildirimler"
              className="rounded-xl px-3 py-2 text-sm font-medium text-emerald-100 transition hover:bg-[#2D6A4F]/60 hover:text-white"
            >
              Bildirimler
            </Link>
            {user.app_metadata?.role === "moderator" && (
              <Link
                href="/moderasyon"
                className="rounded-xl px-3 py-2 text-sm font-medium text-emerald-100 transition hover:bg-[#2D6A4F]/60 hover:text-white"
              >
                Moderasyon
              </Link>
            )}
            <Link
              href={username ? `/profil/${username}` : "/taleplerim"}
              className="hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-emerald-100 transition hover:bg-[#2D6A4F]/60 hover:text-white lg:flex"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              Topluluk
            </Link>
          </div>
        )}

        {/* Sağ: Profil, Çıkış ve + İlan Ver */}
        {user ? (
          <div className="flex shrink-0 items-center gap-1 sm:gap-2.5 md:gap-3 text-sm">
            <Link
              href="/bildirimler"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-emerald-100 transition hover:bg-[#2D6A4F] md:hidden"
              title="Bildirimler"
              aria-label="Bildirimler"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
            </Link>
            <Link
              href="/favorilerim"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-emerald-100 transition hover:bg-[#2D6A4F] md:hidden"
              title="Favorilerim"
              aria-label="Favorilerim"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
              </svg>
            </Link>
            <Link
              href="/taleplerim"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-emerald-100 transition hover:bg-[#2D6A4F] md:hidden"
              title="Mesajlar & Taleplerim"
              aria-label="Mesajlar ve Taleplerim"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </Link>

            <Link
              href={username ? `/profil/${username}` : "/taleplerim"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#245540] p-1 text-sm font-medium text-white transition hover:bg-[#2D6A4F] sm:h-auto sm:w-auto sm:gap-2 sm:py-1 sm:pl-1 sm:pr-3"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-200 text-xs font-bold text-[#1B4332]">
                {basHarf}
              </span>
              <span className="hidden max-w-[110px] truncate sm:inline">
                {gorunenAd}
              </span>
            </Link>

            <Link
              href="/ilan-ekle"
              className="flex h-9 shrink-0 items-center justify-center gap-1 rounded-xl bg-[#40916C] px-2 py-2 text-sm font-semibold leading-none text-white shadow-sm transition hover:bg-[#52B788] sm:gap-1.5 sm:px-3.5 whitespace-nowrap"
            >
              <span className="text-base leading-none">+</span>
              <span className="sm:hidden">İlan</span><span className="hidden sm:inline">İlan Ver</span>
            </Link>

            <form action={cikisYap}>
              <button
                type="submit"
                title="Çıkış Yap"
                aria-label="Çıkış Yap"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-700/80 bg-[#163829]/60 px-2 py-2 text-xs font-medium text-emerald-100 transition hover:bg-[#245540] hover:text-white sm:h-auto sm:w-auto sm:px-2.5"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 sm:hidden" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>
                <span className="hidden sm:inline">Çıkış</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm">
            <Link
              href="/giris"
              className="rounded-xl bg-[#40916C] px-4 py-2 font-semibold text-white transition hover:bg-[#52B788]"
            >
              Giriş Yap / Kayıt Ol
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
