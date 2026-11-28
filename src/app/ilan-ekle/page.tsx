import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import IlanForm from "./IlanForm";

export default async function IlanEklePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const { data: profil } = await supabase
    .from("profiles")
    .select("username, campus_or_district")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Breadcrumb */}
      <nav className="mb-5 flex items-center gap-2 text-xs text-gray-500">
        <Link href="/" className="hover:text-[#1B4332] hover:underline">
          🏠 İlanlar
        </Link>
        <span>›</span>
        <span className="font-medium text-gray-800">İlan Oluştur</span>
      </nav>

      <IlanForm
        varsayilanKonum={profil?.campus_or_district ?? ""}
        userId={user.id}
        username={profil?.username ?? "kullanıcı"}
      />
    </main>
  );
}
