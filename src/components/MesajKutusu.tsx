import { createClient } from "@/lib/supabase/server";
import { mesajGonder } from "@/app/ilan/[id]/actions";

export default async function MesajKutusu({
  requestId,
  userId,
  aktif,
}: {
  requestId: string;
  userId: string;
  aktif: boolean;
}) {
  const supabase = await createClient();
  const { data: mesajlar } = await supabase
    .from("messages")
    .select("id, sender_id, body, created_at")
    .eq("request_id", requestId)
    .order("created_at", { ascending: true })
    .limit(200);

  return (
    <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
      <p className="mb-2 text-xs font-semibold text-gray-600">Mesajlar</p>
      <div className="mb-3 max-h-60 space-y-2 overflow-y-auto">
        {(mesajlar ?? []).length === 0 && (
          <p className="text-xs text-gray-500">Henüz mesaj yok.</p>
        )}
        {(mesajlar ?? []).map((m) => {
          const benim = m.sender_id === userId;
          return (
            <div
              key={m.id}
              className={`flex ${benim ? "justify-end" : "justify-start"}`}
            >
              <p
                className={`max-w-[80%] whitespace-pre-line rounded-lg px-3 py-1.5 text-sm ${
                  benim ? "bg-emerald-600 text-white" : "bg-white border border-gray-200"
                }`}
              >
                {m.body}
              </p>
            </div>
          );
        })}
      </div>
      {aktif ? (
        <form action={mesajGonder} className="flex gap-2">
          <input type="hidden" name="request_id" value={requestId} />
          <input
            name="body"
            required
            maxLength={1000}
            placeholder="Mesajını yaz..."
            className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white"
          >
            Gönder
          </button>
        </form>
      ) : (
        <p className="text-xs text-gray-500">Bu talep için mesajlaşma kapalı.</p>
      )}
    </div>
  );
}
