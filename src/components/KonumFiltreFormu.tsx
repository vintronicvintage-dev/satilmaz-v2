import KonumSecici from "@/components/KonumSecici";
import type { KonumSecimi } from "@/lib/location";

export default function KonumFiltreFormu({
  initial,
  kategori,
  tur,
  q,
  siralama,
}: {
  initial: Partial<KonumSecimi>;
  kategori?: string;
  tur?: string;
  q?: string;
  siralama?: string;
}) {
  return (
    <form method="get" className="space-y-3">
      {kategori && <input type="hidden" name="kategori" value={kategori} />}
      {tur && <input type="hidden" name="tur" value={tur} />}
      {q && <input type="hidden" name="q" value={q} />}
      {siralama && <input type="hidden" name="siralama" value={siralama} />}
      <KonumSecici initial={initial} required={false} allowEmpty />
      <button
        type="submit"
        className="w-full rounded-xl bg-[#1B4332] py-2.5 text-xs font-semibold text-white transition hover:bg-[#2D6A4F]"
      >
        Konumu Uygula
      </button>
    </form>
  );
}
