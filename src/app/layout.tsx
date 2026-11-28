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
  return (
    <html lang="tr">
      <body className="min-h-screen bg-[#F6F5F0] text-[#1C2520] antialiased">
        <Navbar />
        {children}
      </body>
    </html>
  );
}
