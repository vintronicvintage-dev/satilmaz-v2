import Image from "next/image";
import Link from "next/link";
import { ilkGorsel, ilanTuruBilgisi, zamanOnce } from "@/lib/ilan";
import { ilceAdi } from "@/lib/location";

export type IlanOzet = {
  id: string;
  title: string;
  category: string;
  condition: string;
  campus_or_district: string;
  district_id?: number | null;
  listing_type?: string | null;
  quantity?: number | null;
  created_at?: string | null;
  images: string[] | null;
  profiles: { username: string; trust_score: number | null } | null;
};

export default function IlanKarti({ ilan, priority = false }: { ilan: IlanOzet; priority?: boolean }) {
  const tur = ilanTuruBilgisi(ilan.listing_type);
  const kullanici = ilan.profiles?.username;
  const basHarf = (kullanici ?? "K").charAt(0).toUpperCase();
  const gorunenKonum = ilceAdi(ilan.district_id) || ilan.campus_or_district;

  return (
    <div className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#E5E2D9] bg-white shadow-xs transition duration-200 hover:shadow-md sm:rounded-2xl sm:hover:-translate-y-0.5">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F0EEE9]">
        <Link href={`/ilan/${ilan.id}`} className="block h-full w-full">
          <Image
            src={ilkGorsel(ilan.images)}
            alt={ilan.title}
            fill
            quality={70}
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            sizes="(max-width: 640px) 46vw, (max-width: 1280px) 30vw, 25vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        </Link>
        <span
          className={`pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-semibold shadow-xs sm:px-3 sm:text-xs ${tur.rozetRenk}`}
        >
          {tur.deger === "takas" ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-3.5 w-3.5">
              <path d="M7 10h14l-4-4" />
              <path d="M17 14H3l4 4" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
              <rect x="3" y="8" width="18" height="4" rx="1" />
              <path d="M12 8v13" />
              <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
              <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
            </svg>
          )}
          {tur.kisaEtiket}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between space-y-2 p-2.5 sm:space-y-2.5 sm:p-3.5">
        <div>
          <Link href={`/ilan/${ilan.id}`}>
            <h3 className="line-clamp-1 text-sm font-bold text-[#1C2520] sm:text-[15px] transition group-hover:text-[#1B4332]">
              {ilan.title}
            </h3>
          </Link>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-gray-500">
            <span className="flex items-center gap-1 truncate">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 shrink-0 text-gray-400">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span className="truncate">{gorunenKonum}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 text-gray-400">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              {zamanOnce(ilan.created_at)}
            </span>
          </div>
          {ilan.category === "kitap" && ilan.quantity && ilan.quantity > 1 && (
            <p className="mt-1 text-xs font-medium text-gray-600">Adet: {ilan.quantity}</p>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-[#F0EEE9] pt-2.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E8F5EC] text-[11px] font-bold text-[#1B4332]">
              {basHarf}
            </span>
            {kullanici ? (
              <Link href={`/profil/${kullanici}`} className="truncate font-semibold text-gray-800 hover:text-[#1B4332] hover:underline">
                {kullanici}
              </Link>
            ) : (
              <span className="truncate font-semibold text-gray-700">kullanıcı</span>
            )}
          </div>
          <span className="shrink-0 font-medium text-gray-500">⭐ {ilan.profiles?.trust_score ?? 0}</span>
        </div>
      </div>
    </div>
  );
}
