import { favoriDegistir, sikayetGonder } from "@/app/ozellik-actions";

export default function IlanToplulukIslemleri({
  listingId, ownerId, isFavorite, currentUserId
}: { listingId:string; ownerId:string; isFavorite:boolean; currentUserId:string|null }) {
  if (!currentUserId) return <a href="/giris" className="text-sm text-emerald-700 underline">Favorilere eklemek veya şikâyet etmek için giriş yap</a>;
  if (currentUserId === ownerId) return null;
  return <div className="flex flex-wrap items-center gap-2">
    <form action={favoriDegistir}>
      <input type="hidden" name="listing_id" value={listingId}/>
      <input type="hidden" name="next" value={`/ilan/${listingId}`}/>
      <button className="rounded-xl border border-emerald-700 px-3 py-2 text-sm font-semibold text-emerald-800">{isFavorite ? "♥ Favorilerden çıkar" : "♡ Favorilere ekle"}</button>
    </form>
    <details className="relative">
      <summary className="cursor-pointer list-none rounded-xl border px-3 py-2 text-sm">Şikâyet et</summary>
      <form action={sikayetGonder} className="absolute right-0 z-20 mt-2 grid w-72 gap-2 rounded-xl border bg-white p-3 shadow-xl">
        <input type="hidden" name="target_type" value="listing"/>
        <input type="hidden" name="listing_id" value={listingId}/>
        <label className="text-xs font-semibold">Şikâyet nedeni</label>
        <select name="reason" required className="rounded-lg border p-2 text-sm">
          <option value="spam">Spam</option><option value="scam">Dolandırıcılık</option><option value="prohibited">Yasaklı ürün</option><option value="harassment">Taciz / rahatsız etme</option><option value="misleading">Yanıltıcı içerik</option><option value="other">Diğer</option>
        </select>
        <textarea name="details" maxLength={1000} placeholder="Açıklama (isteğe bağlı)" className="min-h-20 rounded-lg border p-2 text-sm"/>
        <button className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white">Şikâyeti gönder</button>
      </form>
    </details>
  </div>;
}
