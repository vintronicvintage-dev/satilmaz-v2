import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Satılmaz.com — Eşya paylaş, takas et, iyiye dönüştür",
  description: "Ücretsiz paylaşım ve takas topluluğu.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const commitSha = process.env.VERCEL_GIT_COMMIT_SHA ?? "local";
  const version = commitSha === "local" ? "yerel" : commitSha.slice(0, 7);
  const buildDate = new Date().toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Europe/Istanbul",
  });

  return (
    <html lang="tr">
      <body className="flex min-h-screen flex-col bg-[#F6F5F0] text-[#1C2520] antialiased">
        <Navbar />
        <div className="flex-1">{children}</div>
        <footer className="mt-auto border-t border-[#1C2520]/10 px-4 py-4 text-center text-xs text-[#68736C]">
          <p>
            Satılmaz.com · Sürüm: <span className="font-mono font-medium text-[#1C2520]">{version}</span>
            {" · "}Yayın tarihi: {buildDate}
          </p>
        </footer>
      </body>
    </html>
  );
}
