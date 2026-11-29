export const KATEGORILER = [
  { deger: "kitap", etiket: "Kitap & Kırtasiye" },
  { deger: "elektronik", etiket: "Elektronik" },
  { deger: "ev_esyasi", etiket: "Ev & Yaşam" },
  { deger: "giyim", etiket: "Giyim" },
  { deger: "spor_hobi", etiket: "Spor & Hobi" },
  { deger: "egitim", etiket: "Eğitim" },
  { deger: "diger", etiket: "Diğer" },
] as const;

export const DURUMLAR = [
  { deger: "calisir", etiket: "İyi (Çalışır)", renk: "bg-[#E8F5EC] text-[#1B4332]" },
  { deger: "kusurlu", etiket: "Kusurlu", renk: "bg-amber-100 text-amber-800" },
  { deger: "tamirlik", etiket: "Tamirlik", renk: "bg-red-100 text-red-800" },
] as const;

export const ILAN_TURLERI = [
  {
    deger: "paylasim",
    etiket: "Ücretsiz Paylaşım",
    kisaEtiket: "Ücretsiz",
    aciklama: "Eşyayı herhangi bir ücret almadan veriyorum.",
    rozetRenk: "bg-[#E8F5EC] text-[#1B4332]",
  },
  {
    deger: "takas",
    etiket: "Takas",
    kisaEtiket: "Takas",
    aciklama: "Bu eşyayı başka bir eşya ile takas etmek istiyorum.",
    rozetRenk: "bg-[#EFEAFB] text-[#4C2889]",
  },
] as const;

export const ILAN_DURUM_ETIKET: Record<string, { etiket: string; renk: string }> = {
  aktif: { etiket: "Aktif", renk: "bg-[#E8F5EC] text-[#1B4332]" },
  rezerve: { etiket: "Rezerve", renk: "bg-amber-100 text-amber-800" },
  teslim_edildi: { etiket: "Teslim edildi", renk: "bg-gray-200 text-gray-700" },
  kaldirildi: { etiket: "Geri çekildi", renk: "bg-gray-200 text-gray-700" },
};

export const TALEP_ETIKET: Record<string, string> = {
  beklemede: "Beklemede",
  kabul: "Kabul edildi",
  reddedildi: "Reddedildi",
  tamamlandi: "Tamamlandı",
  suresi_doldu: "Süresi doldu",
};

export const kategoriEtiketi = (d: string) =>
  KATEGORILER.find((k) => k.deger === d)?.etiket ?? d;

export const durumBilgisi = (d: string) =>
  DURUMLAR.find((k) => k.deger === d) ?? {
    deger: d,
    etiket: d,
    renk: "bg-gray-100 text-gray-800",
  };

export const ilanTuruBilgisi = (tur?: string | null) =>
  ILAN_TURLERI.find((t) => t.deger === tur) ?? ILAN_TURLERI[0];

export const YER_TUTUCU_GORSEL = "/yer-tutucu.svg";

export const ilkGorsel = (images?: string[] | null) =>
  images && images.length > 0 ? images[0] : YER_TUTUCU_GORSEL;

export function zamanOnce(tarih?: string | null): string {
  if (!tarih) return "Az önce";
  const farkSn = Math.max(0, Math.floor((Date.now() - new Date(tarih).getTime()) / 1000));
  if (farkSn < 60) return "Az önce";
  const dk = Math.floor(farkSn / 60);
  if (dk < 60) return `${dk} dk önce`;
  const sa = Math.floor(dk / 60);
  if (sa < 24) return `${sa} sa önce`;
  const gun = Math.floor(sa / 24);
  if (gun < 30) return `${gun} gün önce`;
  const ay = Math.floor(gun / 30);
  return `${ay} ay önce`;
}

export const TESLIMAT_MESAJLARI: Record<string, string> = {
  kod_hatali: "Teslimat kodu hatalı.",
  kilitli: "Çok fazla hatalı deneme yapıldı; bu talep için onay kilitlendi.",
  yetkisiz: "Bu işlem için yetkin yok.",
  gecersiz_durum: "Bu talep teslimat onayına uygun değil.",
  bulunamadi: "Talep bulunamadı.",
};
