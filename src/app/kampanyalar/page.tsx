export default function KampanyalarPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/" className="text-sm font-semibold text-[#17603F] hover:underline">← Ana sayfaya dön</Link>
      <div className="mt-5 rounded-3xl border border-[#E9D8B8] bg-gradient-to-br from-[#FFF8EA] to-white p-6 sm:p-9">
        <span className="inline-flex rounded-full bg-[#F7E8C9] px-3 py-1.5 text-xs font-bold text-[#80551A]">PİLOT · GÖSTERİM AMAÇLI</span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#174F36] sm:text-4xl">Ortak kampanyalar</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-600">Topluluk olarak desteklemek istediğimiz fikirleri burada keşfedebiliriz. Bu deneme alanında gerçek bağış, para toplama veya ödeme işlemi yapılmaz.</p>
      </div>
      <section className="mt-7">
        <h2 className="text-xl font-bold text-[#1C2520]">Örnek kampanya fikri</h2>
        <article className="mt-3 overflow-hidden rounded-2xl border border-[#D9E5DC] bg-white shadow-xs">
          <div className="bg-[#E8F5EC] p-6">
            <span className="text-3xl" aria-hidden="true">📚</span>
            <h3 className="mt-3 text-xl font-bold text-[#174F36]">Bir okul için kitap paylaşımı</h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-700">Kullanılabilir durumdaki kitapları bir araya getirerek ihtiyaç duyan bir okulun kütüphanesine ulaştırma fikri.</p>
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <div><p className="text-xs text-gray-500">Durum</p><p className="mt-1 font-semibold text-[#80551A]">Örnek fikir · İnceleme bekliyor</p></div>
            <div><p className="text-xs text-gray-500">Destek türü</p><p className="mt-1 font-semibold text-[#174F36]">İlgi ve fikir bildirimi</p></div>
          </div>
        </article>
      </section>
      <p className="mt-5 rounded-xl border border-[#E9D8B8] bg-[#FFF8EA] p-4 text-sm leading-6 text-[#6F4B18]">Not: Gerçek kampanyalar ancak doğrulama, yasal gereklilikler ve şeffaf raporlama süreçleri hazır olduğunda açılacaktır.</p>
    </main>
  );
}
