export default function HaftaPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <LinkBack />
      <div className="mt-5 rounded-3xl bg-gradient-to-br from-[#2D8A5F] via-[#1B6B48] to-[#124A35] p-6 text-white sm:p-9">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-100">Satılmaz · Haftalık etkinlik</p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Bu haftanın teması</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-50">Topluluk önerileri ve oylamayla sıradaki haftanın kategorisini birlikte seçelim.</p>
        <span className="mt-5 inline-flex rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold">Örnek görünüm · Oylar henüz kaydedilmiyor</span>
      </div>
      <section className="mt-7">
        <h2 className="text-xl font-bold text-[#1C2520]">Sıradaki etkinlik için öneriler</h2>
        <p className="mt-1 text-sm text-gray-600">Bunlar arayüzü göstermek için hazırlanmış örnek seçeneklerdir.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            ["Teknoloji ve üretim", "Kullanmadığın teknolojik ürünleri yeniden değerlendir.", "⌘"],
            ["Kitap ve öğrenme", "Kitapları, notları ve öğrenme araçlarını paylaş.", "▤"],
            ["Spor ve açık hava", "Spor ekipmanlarına yeni bir sahip bul.", "↗"],
          ].map(([title, description, symbol]) => (
            <article key={title} className="rounded-2xl border border-[#D9E5DC] bg-white p-5 shadow-xs">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5EC] text-2xl text-[#17603F]" aria-hidden="true">{symbol}</span>
              <h3 className="mt-4 font-bold text-[#174F36]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">{description}</p>
              <span className="mt-4 inline-block rounded-lg bg-[#F3F5F1] px-3 py-2 text-xs font-semibold text-gray-500">Oylama yakında</span>
            </article>
          ))}
        </div>
      </section>
      <section className="mt-7 rounded-2xl border border-[#D9E5DC] bg-[#FAF9F5] p-5">
        <h2 className="font-bold text-[#174F36]">Özel gün etkinlikleri</h2>
        <p className="mt-1 text-sm leading-6 text-gray-600">Ramazan, Halloween ve benzeri özel temalar topluluk oylamasından bağımsız olarak Satılmaz yönetimi tarafından planlanabilir.</p>
      </section>
    </main>
  );
}

function LinkBack() {
  return <a href="/" className="text-sm font-semibold text-[#17603F] hover:underline">← Ana sayfaya dön</a>;
}
