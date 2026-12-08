import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { bildirimOkundu, tumBildirimleriOkundu } from "@/app/ozellik-actions";

export default async function Bildirimler() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const { data } = await supabase
    .from("notifications")
    .select("id,type,title,body,href,read_at,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  const items = data ?? [];
  const unread = items.filter((x) => !x.read_at).length;

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1C2520]">Bildirimler</h1>
          <p className="text-sm text-gray-500">{unread} okunmamış bildirim</p>
        </div>
        {unread > 0 && (
          <form action={tumBildirimleriOkundu}>
            <button className="rounded-xl bg-[#1B4332] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#2D6A4F]">
              Tümünü okundu işaretle
            </button>
          </form>
        )}
      </div>
      {items.length === 0 ? (
        <p className="rounded-2xl border border-[#E5E2D9] bg-white p-6 text-sm text-gray-600">
          Henüz bildirimin yok.
        </p>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <article
              key={n.id}
              className={`rounded-2xl border p-4 ${
                n.read_at
                  ? "border-[#E5E2D9] bg-white"
                  : "border-[#95D5B2] bg-[#EBF7EE]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-[#1C2520]">{n.title}</p>
                  <p className="mt-1 text-sm text-gray-600">{n.body}</p>
                  <p className="mt-2 text-xs text-gray-400">
                    {new Date(n.created_at).toLocaleString("tr-TR")}
                  </p>
                </div>
                {!n.read_at && (
                  <form action={bildirimOkundu}>
                    <input type="hidden" name="notification_id" value={n.id} />
                    <button className="shrink-0 text-xs font-medium text-[#1B4332] underline">
                      Okundu
                    </button>
                  </form>
                )}
              </div>
              <Link
                href={n.href}
                className="mt-2 inline-block text-sm font-medium text-[#1B4332] underline"
              >
                İlgili içeriği aç
              </Link>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
