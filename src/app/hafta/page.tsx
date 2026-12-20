import Link from "next/link";
import HaftalikOylama from "@/components/HaftalikOylama";

export default function HaftaPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/" className="text-sm font-semibold text-[#17603F] hover:underline">← Ana sayfaya dön</Link>

      <section className="mt-5 rounded-3xl bg-gradient-to-br from-[#2D8A5F] via-[#1B6B48] to-[#124A35] p-6 text-white sm:p-9">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-100">Satılmaz · Haftalık etkinlik</p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Haftanın Teması</h1>
        <h2 className="mt-5 text-xl font-bold sm:text-2xl">Kullanmadıklarımızı yeniden değerlendirelim</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-50 sm:text-base">Bu hafta evimizde veya çevremizde atıl duran, hâlâ kullanılabilir durumdaki eşyalara yeni bir sahip bulmaya odaklanıyoruz. Ücretsiz paylaşım yapabilir, ihtiyacın olan ürünlerle takas teklif edebilirsin.</p>
        <span className="mt-5 inline-flex rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold">Bu haftanın aktif teması</span>
      </section>

      <HaftalikOylama />

      <section className="mt-8 rounded-2xl border border-[#D9E5DC] bg-[#FAF9F5] p-5">
        <h2 className="font-bold text-[#174F36]">Özel haftalar</h2>
        <p className="mt-1 text-sm leading-6 text-gray-600">Ramazan ve Halloween gibi özel günlerde temalar ayrıca planlanabilir. Bu temalar normal haftalık topluluk oylamasından bağımsız duyurulabilir.</p>
      </section>
    </main>
  );
}
