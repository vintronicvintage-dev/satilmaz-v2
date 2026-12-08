export default function Loading() {
  return (
    <main
      aria-label="İlanlar yükleniyor"
      aria-busy="true"
      className="mx-auto w-full max-w-7xl min-w-0 px-3 py-4 sm:px-6 sm:py-6"
    >
      <div className="mb-5 rounded-2xl bg-[#1B6B48] p-5 sm:rounded-3xl sm:p-9">
        <div className="listing-skeleton mb-3 h-3 w-40 rounded bg-white/20" />
        <div className="listing-skeleton h-8 w-4/5 max-w-lg rounded-lg bg-white/20 sm:h-10" />
        <div className="listing-skeleton mt-3 h-4 w-3/5 max-w-md rounded bg-white/20" />
        <div className="mt-5 flex gap-2 rounded-xl bg-white p-2">
          <div className="listing-skeleton h-12 flex-1 rounded-lg" />
          <div className="listing-skeleton h-12 w-24 rounded-lg" />
        </div>
      </div>

      <div className="mb-6 flex max-w-full gap-2 overflow-hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="listing-skeleton h-24 w-24 shrink-0 rounded-2xl sm:w-32" />
        ))}
      </div>

      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="listing-skeleton h-7 w-48 rounded" />
        <div className="listing-skeleton h-9 w-32 rounded-xl" />
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-[#E5E2D9] bg-white sm:rounded-2xl">
            <div className="listing-skeleton aspect-[4/3] w-full" />
            <div className="space-y-3 p-3">
              <div className="listing-skeleton h-4 w-4/5 rounded" />
              <div className="listing-skeleton h-3 w-2/3 rounded" />
              <div className="listing-skeleton h-px w-full rounded" />
              <div className="listing-skeleton h-5 w-1/2 rounded" />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-5 text-center text-xs text-gray-500">İlanlar getiriliyor…</p>
    </main>
  );
}
