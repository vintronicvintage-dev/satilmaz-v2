import { sikayetGonder } from "@/app/ozellik-actions";

export default function KullaniciSikayetFormu({ targetUserId, currentUserId }: {targetUserId:string; currentUserId:string|null}) {
  if (!currentUserId || currentUserId===targetUserId) return null;
  return <details className="mt-3">
    <summary className="cursor-pointer text-sm text-red-700 underline">Kullanıcıyı şikâyet et</summary>
    <form action={sikayetGonder} className="mt-2 grid max-w-md gap-2 rounded-xl border bg-white p-3">
      <input type="hidden" name="target_type" value="user"/>
      <input type="hidden" name="target_user_id" value={targetUserId}/>
      <select name="reason" required className="rounded-lg border p-2 text-sm">
        <option value="scam">Dolandırıcılık</option><option value="harassment">Taciz / rahatsız etme</option><option value="spam">Spam</option><option value="misleading">Yanıltıcı davranış</option><option value="other">Diğer</option>
      </select>
      <textarea name="details" maxLength={1000} placeholder="Açıklama (isteğe bağlı)" className="min-h-20 rounded-lg border p-2 text-sm"/>
      <button className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white">Şikâyeti gönder</button>
    </form>
  </details>;
}
