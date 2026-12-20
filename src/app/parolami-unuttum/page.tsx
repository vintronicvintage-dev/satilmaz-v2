import ParolamiUnuttumFormu from "./ParolamiUnuttumFormu";

export default function ParolamiUnuttumSayfasi() {
  return (
    <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <h1 className="mb-2 text-2xl font-bold text-emerald-700">Parolamı Unuttum</h1>
        <p className="mb-5 text-sm text-gray-600">
          Hesabına bağlı e-posta adresini gir. Parolanı yenilemen için sana bir bağlantı göndereceğiz.
        </p>
        <ParolamiUnuttumFormu />
      </div>
    </main>
  );
}
