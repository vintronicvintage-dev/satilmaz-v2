import data from "@/data/istanbul-locations.json";

export type KonumTuru = "mahalle" | "kampus";

export type KonumSecimi = {
  location_type: KonumTuru | "";
  district_id: string;
  neighborhood_id: string;
  university_id: string;
  campus_name: string;
};

export const ISTANBUL_ILCELERI = data.districts;
export const ISTANBUL_UNIVERSITELERI = data.universities;

type KampusOnerisi = { name: string; district: string };

// Common campus names are suggestions. People can still enter another campus.
const KAMPUS_ONERILERI: Record<string, KampusOnerisi[]> = {
  "bogazici-universitesi": [
    { name: "Güney Kampüsü", district: "Beşiktaş" },
    { name: "Kuzey Kampüsü", district: "Beşiktaş" },
    { name: "Hisar Kampüsü", district: "Beşiktaş" },
    { name: "Kandilli Kampüsü", district: "Üsküdar" },
    { name: "Kilyos Sarıtepe Kampüsü", district: "Sarıyer" },
  ],
  "istanbul-teknik-universitesi": [
    { name: "Ayazağa Kampüsü", district: "Sarıyer" },
    { name: "Taşkışla Kampüsü", district: "Şişli" },
    { name: "Gümüşsuyu Kampüsü", district: "Beyoğlu" },
    { name: "Maçka Kampüsü", district: "Şişli" },
    { name: "Tuzla Kampüsü", district: "Tuzla" },
  ],
  "marmara-universitesi": [
    { name: "Göztepe Kampüsü", district: "Kadıköy" },
    { name: "Başıbüyük Kampüsü", district: "Maltepe" },
    { name: "Anadoluhisarı Kampüsü", district: "Beykoz" },
    { name: "Recep Tayyip Erdoğan Külliyesi", district: "Maltepe" },
  ],
  "istanbul-universitesi": [
    { name: "Beyazıt Kampüsü", district: "Fatih" },
    { name: "Vezneciler Kampüsü", district: "Fatih" },
    { name: "Çapa Kampüsü", district: "Fatih" },
    { name: "Cerrahpaşa Kampüsü", district: "Fatih" },
    { name: "Avcılar Kampüsü", district: "Avcılar" },
    { name: "Bakırköy Kampüsü", district: "Bakırköy" },
    { name: "Orman Fakültesi Kampüsü", district: "Sarıyer" },
  ],
  "yildiz-teknik-universitesi": [
    { name: "Davutpaşa Kampüsü", district: "Esenler" },
    { name: "Yıldız Kampüsü", district: "Beşiktaş" },
  ],
  "istanbul-medeniyet-universitesi": [
    { name: "Göztepe Kampüsü", district: "Kadıköy" },
    { name: "Kuzey Yerleşkesi", district: "Üsküdar" },
  ],
  "koc-universitesi": [
    { name: "Rumeli Feneri Kampüsü", district: "Sarıyer" },
    { name: "Anadolu Medeniyetleri Araştırma Merkezi", district: "Beykoz" },
  ],
  "sabanci-universitesi": [{ name: "Tuzla Kampüsü", district: "Tuzla" }],
  "yeditepe-universitesi": [{ name: "26 Ağustos Yerleşkesi", district: "Ataşehir" }],
  "bahcesehir-universitesi": [
    { name: "Beşiktaş Güney Kampüsü", district: "Beşiktaş" },
    { name: "Beşiktaş Kuzey Kampüsü", district: "Beşiktaş" },
    { name: "Galata Kampüsü", district: "Beyoğlu" },
  ],
  "istanbul-bilgi-universitesi": [
    { name: "Santralistanbul Kampüsü", district: "Eyüpsultan" },
    { name: "Kuştepe Kampüsü", district: "Şişli" },
    { name: "Dolapdere Kampüsü", district: "Beyoğlu" },
  ],
  "acibadem-mehmet-ali-aydinlar-universitesi": [
    { name: "Kerem Aydınlar Kampüsü", district: "Kadıköy" },
  ],
  "altinbas-universitesi": [
    { name: "Mahmutbey Kampüsü", district: "Bağcılar" },
    { name: "Gayrettepe Kampüsü", district: "Beşiktaş" },
    { name: "Bakırköy Kampüsü", district: "Bakırköy" },
  ],
  "biruni-universitesi": [{ name: "Topkapı Kampüsü", district: "Zeytinburnu" }],
  "bezm-i-alem-vakif-universitesi": [
    { name: "Vatan Caddesi Yerleşkesi", district: "Fatih" },
    { name: "Dragos Yerleşkesi", district: "Kartal" },
  ],
  "istanbul-okan-universitesi": [{ name: "Tuzla Kampüsü", district: "Tuzla" }],
  "istanbul-gelisim-universitesi": [{ name: "Avcılar Kampüsü", district: "Avcılar" }],
  "istanbul-aydin-universitesi": [{ name: "Florya Yerleşkesi", district: "Küçükçekmece" }],
  "nisantasi-universitesi": [{ name: "Maslak 1453 NeoTech Kampüsü", district: "Sarıyer" }],
  "istinye-universitesi": [
    { name: "Vadi Kampüsü", district: "Sarıyer" },
    { name: "Topkapı Kampüsü", district: "Zeytinburnu" },
  ],
  "kadir-has-universitesi": [{ name: "Cibali Kampüsü", district: "Fatih" }],
  "mef-universitesi": [{ name: "Maslak Kampüsü", district: "Sarıyer" }],
  "uskudar-universitesi": [
    { name: "Altunizade Güney Yerleşkesi", district: "Üsküdar" },
    { name: "Altunizade Kuzey Yerleşkesi", district: "Üsküdar" },
  ],
  "fenerbahce-universitesi": [
    { name: "Ataşehir Kampüsü", district: "Ataşehir" },
    { name: "Ataköy Kampüsü", district: "Bakırköy" },
  ],
  "istanbul-kultur-universitesi": [
    { name: "Ataköy Yerleşkesi", district: "Bakırköy" },
    { name: "Şirinevler Yerleşkesi", district: "Bahçelievler" },
  ],
  "maltepe-universitesi": [{ name: "Marmara Eğitim Köyü", district: "Maltepe" }],
};

export function kampusOnerileri(universiteId: string): KampusOnerisi[] {
  return KAMPUS_ONERILERI[universiteId] ?? [];
}

export function ilceAdi(ilceId: string | number | null | undefined) {
  if (ilceId == null || ilceId === "") return "";
  return ISTANBUL_ILCELERI.find((ilce) => ilce.id === Number(ilceId))?.name ?? "";
}

export function mahalleAdi(
  ilceId: string | number | null | undefined,
  mahalleId: string | number | null | undefined
) {
  if (ilceId == null || mahalleId == null || ilceId === "" || mahalleId === "") return "";
  const ilce = ISTANBUL_ILCELERI.find((item) => item.id === Number(ilceId));
  return ilce?.neighborhoods.find((item) => item.id === Number(mahalleId))?.name ?? "";
}

export function universiteAdi(universiteId: string | null | undefined) {
  if (!universiteId) return "";
  return ISTANBUL_UNIVERSITELERI.find((item) => item.id === universiteId)?.name ?? "";
}

export function konumEtiketi(konum: KonumSecimi) {
  if (!konum.location_type) return "";
  if (konum.location_type === "mahalle") {
    const ilce = ilceAdi(konum.district_id);
    if (!ilce) return "";
    const mahalle = mahalleAdi(konum.district_id, konum.neighborhood_id);
    return mahalle ? `İstanbul / ${ilce} / ${mahalle}` : `İstanbul / ${ilce}`;
  }
  const universite = universiteAdi(konum.university_id);
  if (!universite) return "";
  if (!konum.campus_name.trim()) return `İstanbul / ${universite}`;
  return `İstanbul / ${universite} / ${konum.campus_name.trim()}`;
}

export function konumSeciminiDogrula(konum: KonumSecimi) {
  if (konum.location_type !== "mahalle" && konum.location_type !== "kampus") return null;
  if (!konum.location_type) return null;

  if (konum.location_type === "mahalle") {
    const ilce = ISTANBUL_ILCELERI.find((item) => item.id === Number(konum.district_id));
    if (!ilce) return null;
    const mahalle = ilce.neighborhoods.find((item) => item.id === Number(konum.neighborhood_id));
    if (!mahalle) return null;
    return {
      location_type: konum.location_type,
      district_id: ilce.id,
      neighborhood_id: mahalle.id,
      university_id: null,
      campus_name: null,
      campus_or_district: `İstanbul / ${ilce.name} / ${mahalle.name}`,
    };
  }

  const universite = ISTANBUL_UNIVERSITELERI.find((item) => item.id === konum.university_id);
  const kampus = konum.campus_name.trim();
  if (!universite || !kampus || kampus.length > 100) return null;
  return {
    location_type: konum.location_type,
    district_id: null,
    neighborhood_id: null,
    university_id: universite.id,
    campus_name: kampus,
    campus_or_district: `İstanbul / ${universite.name} / ${kampus}`,
  };
}

export function konumFormdanOku(formData: FormData): KonumSecimi {
  return {
    location_type: String(formData.get("location_type") ?? "") as KonumTuru | "",
    district_id: String(formData.get("district_id") ?? ""),
    neighborhood_id: String(formData.get("neighborhood_id") ?? ""),
    university_id: String(formData.get("university_id") ?? ""),
    campus_name: String(formData.get("campus_name") ?? ""),
  };
}
