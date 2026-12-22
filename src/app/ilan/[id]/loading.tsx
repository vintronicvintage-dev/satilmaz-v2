export default function Loading() {
  return (
    <main
      aria-label="İlan ayrıntıları yükleniyor"
      aria-busy="true"
      className="mx-auto w-full max-w-7xl min-w-0 px-3 py-4 sm:px-6 sm:py-6"
    >
      <div className="mb-5 h-4 w-48 animate-pulse rounded bg-[#E5E2D9]" />
      <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-12 lg:items-start">
        <section className="min-w-0 space-y-3 lg:col-span-5">
          <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-[#E5E2D9] sm:rounded-2xl" />
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="aspect-square animate-pulse rounded-lg bg-[#E5E2D9]" />
            ))}
          </div>
        </section>
        <section className="space-y-4 lg:col-span-4">
          <div className="h-7 w-4/5 animate-pulse rounded bg-[#E5E2D9]" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-[#E5E2D9]" />
          <div className="h-24 animate-pulse rounded-xl bg-[#E5E2D9]" />
          <div className="h-36 animate-pulse rounded-2xl bg-[#E5E2D9]" />
        </section>
        <aside className="space-y-4 lg:col-span-3">
          <div className="h-64 animate-pulse rounded-2xl bg-[#E5E2D9]" />
          <div className="h-32 animate-pulse rounded-2xl bg-[#E5E2D9]" />
        </aside>
      </div>
      <p className="mt-5 text-center text-xs text-gray-500">İlan hazırlanıyor…</p>
    </main>
  );
}
