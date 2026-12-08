export default function Loading() {
  return (
    <main className="flex min-h-[45vh] flex-col items-center justify-center gap-3 px-4 text-center" role="status" aria-live="polite">
      <span className="h-9 w-9 animate-spin rounded-full border-4 border-[#D8E8DD] border-t-[#1B6B48]" aria-hidden="true" />
      <p className="text-sm font-medium text-[#426052]">Sayfa yükleniyor…</p>
    </main>
  );
}
