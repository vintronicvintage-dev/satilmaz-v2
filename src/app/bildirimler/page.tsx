import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { bildirimOkundu, tumBildirimleriOkundu } from "@/app/ozellik-actions";

export default async function Bildirimler() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");
  const { data } = await supabase.from("notifications").select("id,type,title,body,href,read_at,created_at")
    .eq("user_id",user.id).order("created_at",{ascending:false}).limit(100);
  const items = data ?? [];
  const unread = items.filter(x => !x.read_at).length;
  return <main className="mx-auto max-w-3xl space-y-4 px-4 py-6">
    <div className="flex items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Bildirimler</h1><p className="text-sm text-gray-500">{unread} okunmamış bildirim</p></div>
      {unread>0 && <form action={tumBildirimleriOkundu}><button className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white">Tümünü okundu işaretle</button></form>}</div>
    {items.length===0 ? <p className="rounded-xl border p-6 text-sm text-gray-600">Henüz bildirimin yok.</p> :
      <div className="space-y-2">{items.map(n=><article key={n.id} className={`rounded-xl border p-4 ${n.read_at ? "bg-white" : "border-emerald-300 bg-emerald-50"}`}>
        <div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{n.title}</p><p className="mt-1 text-sm text-gray-600">{n.body}</p><p className="mt-2 text-xs text-gray-400">{new Date(n.created_at).toLocaleString("tr-TR")}</p></div>
          {!n.read_at && <form action={bildirimOkundu}><input type="hidden" name="notification_id" value={n.id}/><button className="text-xs text-emerald-800 underline">Okundu</button></form>}</div>
        <Link href={n.href} className="mt-2 inline-block text-sm font-medium text-emerald-700 underline">İlgili içeriği aç</Link>
      </article>)}</div>}
  </main>;
}
