import Link from "next/link";
import ToplulukEtkiPaneli from "@/components/ToplulukEtkiPaneli";

export default function KampanyalarPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/" className="text-sm font-semibold text-[#17603F] hover:underline">← Ana sayfaya dön</Link>
      <div className="mt-5 rounded-3xl border border-[#D9E5DC] bg-gradient-to-br from-[#F1F8F2] to-white p-6 sm:p-9">
        <span className="inline-flex rounded-full bg-[#E2F1E5] px-3 py-1.5 text-xs font-bold text-[#245D3D]">TOPLULUK ETKİSİ</span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#174F36] sm:text-4xl">Ücretsiz &amp; Takas İstatistikleri</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-600">Satılmaz&apos;da kullanılabilir eşyalar yeniden dolaşıma giriyor. Ücretsiz verilen ürünleri ve tamamlanan takasları gerçek teslimat kayıtlarından takip ediyoruz.</p>
      </div>

      <div className="mt-6">
        <ToplulukEtkiPaneli />
      </div>

      <section className="mt-7 rounded-2xl border border-[#D9E5DC] bg-white p-5">
        <h2 className="text-lg font-bold text-[#174F36]">Bu sayılar ne anlatıyor?</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <article className="rounded-xl bg-[#F4F8F3] p-4">
            <span className="text-2xl" aria-hidden="true">🎁</span>
            <h3 className="mt-2 font-bold text-[#174F36]">Ücretsiz paylaşım</h3>
            <p className="mt-1 text-sm leading-6 text-gray-600">Bir ürün ihtiyaç sahibine ulaşıp teslimat onaylandığında tamamlanmış paylaşım sayılır.</p>
          </article>
          <article className="rounded-xl bg-[#F4F8F3] p-4">
            <span className="text-2xl" aria-hidden="true">⇄</span>
            <h3 className="mt-2 font-bold text-[#174F36]">Takas</h3>
            <p className="mt-1 text-sm leading-6 text-gray-600">Taraflar takası kabul edip teslimatı doğruladığında tamamlanmış takas olarak sayılır.</p>
          </article>
        </div>
      </section>
    </main>
  );
}
