# Satılmaz Performans ve Optimizasyon Denetimi

Denetim tarihi: 6 Aralık 2026

## Kapsam ve yöntem
Kaynak kodu GitHub üzerinden, canlı Supabase şeması/policies/indexes/function grants ve mevcut `pg_stat_statements` verileri salt okunur sorgularla incelendi. Bu rapor gerçek yük testi veya Lighthouse ölçümü değildir. Canlı ortamda veri değiştirilmedi.

## Yapılan düşük riskli iyileştirmeler
- `src/components/IlanKarti.tsx`: ham `img` yerine Next.js `Image` kullanıldı. Responsive `sizes` ve `fill` eklendi. Böylece kart görselleri uygun boyutta optimize edilerek sunulabilir.
- `src/app/ilan/[id]/IlanGaleri.tsx`: ana görsel ve küçük önizlemeler Next.js `Image` bileşenine geçirildi. Ana görsel için `preload`, görsel boyutları için `sizes` eklendi.
- `next.config.ts` zaten Supabase Storage görsellerine izin veriyor; yeni bir domain veya gizli anahtar eklenmedi.

## Veritabanı bulguları
- `listings`, `requests`, `messages`, `profiles` tablolarında RLS etkin.
- `listings` için yalnızca birincil anahtar indeksi mevcut. Ana sayfa sorgusu `status = aktif` filtreleyip `created_at` ile sıralıyor. Büyüme halinde `(status, created_at desc)` kısmi indeksi adaydır.
- `requests` tablosunda `(listing_id, requester_id)` benzersiz indeksi var. Bu hem tekrar talep kontrolünü hem listing_id ile başlayan aramaları destekler. Talep sahibinin geçmiş talepleri için `(requester_id, created_at desc)` indeksi ileride değerlendirilebilir.
- `messages` için `request_id` ve `created_at` odaklı indeks, mesaj geçmişi büyürse değerlendirilebilir.
- Canlı tabloların tahmini satır sayıları çok düşük: listings 4, requests 6, messages 22, profiles 4. İndeks eklemek şu an ölçülebilir bir fayda sağlamayabilir; gereksiz indeks yazma maliyeti ve bakım getirir.
- `pg_stat_statements` içinde ana sayfa ilan sorgusu 27 çağrıda ortalama yaklaşık 0,56 ms; başka bir ilan sorgusu 51 çağrıda yaklaşık 0,16 ms görünüyordu. Bu ölçümler çok küçük veri hacminde ve kısa bir istatistik penceresinde; gerçek kullanıcı yükünü temsil etmez.
- Başlık ve konum araması `ILIKE '%...%'` kullanıyor. `pg_trgm` etkin değil. Arama yavaşlaması ölçülürse `pg_trgm` ve GIN trigram indeksleri değerlendirilmeli; şimdiden etkinleştirilmedi.

## Öncelikli teknik borç / sonraki optimizasyonlar

### 1. Rezervasyon süresi temizliği
Ana sayfa ve ilan detayında `expire_stale_reservations` çağrısı yapılıyor. Bu, her ziyaretçi isteğine veritabanı yazma işi ekliyor. Ancak veritabanında `pg_cron` etkin değil. Bu çağrıyı kaldırmak rezervasyonların süresinde açılmamasına yol açabilir. Önce Supabase Cron veya güvenli bir zamanlanmış görev kurulmalı; ardından sayfa yüklemelerindeki çağrılar kaldırılmalı.

### 2. Ana sayfa toplam sayımı
Ana sayfa `count: exact` ile toplam ilan sayısını hesaplıyor. Veri büyüdüğünde her sayfada tam sayım maliyetli olabilir. Sayfa sayısı gereksinimi korunarak tahmini sayım, ayrı sayaç veya “daha fazla yükle” modeli gerçek trafik ölçümüne göre değerlendirilmeli.

### 3. Arama
Başlık ve serbest konum metni için başında joker bulunan `ILIKE` sorguları büyük tabloda indeks kullanamayabilir. Önce `pg_trgm` ile gerçek sorgu planı karşılaştırılmalı. Konum alanları için mümkün olduğunca mevcut `district_id`, `neighborhood_id`, `university_id` eşitlik filtreleri tercih edilmeli.

### 4. Middleware oturum kontrolü
Middleware eşleşen dinamik isteklerde `auth.getUser()` çağırıyor. Bu güvenlik için anlamlı, ancak her sayfa isteğine ek ağ turu getirebilir. Korunan rotalar ve Server Action yetki kontrolleri korunarak matcher kapsamı daraltılabilir mi diye ayrı test yapılmalı. Güvenlik kontrolü ölçüm olmadan kaldırılmamalı.

### 5. Görsel depolama
Next.js görsel optimizasyonu eklendi. Yükleme tarafında 5 MB sınırı var; istemci tarafı boyut kontrolü tek başına yeterli değil. Storage bucket limitleri ve görsel dönüştürme/thumbnail üretimi ayrıca kontrol edilmeli. Orijinal dosyalar saklanırken liste kartları için küçük görsel türevi üretmek bant genişliğini azaltabilir.

## Güvenlik notu
RLS etkin olsa da `FORCE ROW LEVEL SECURITY` kapalı. Bu tek başına açık değildir; tablo sahibi/bypass yetkili roller RLS'yi aşabilir. Uygulama istemci erişimi ve SECURITY DEFINER fonksiyonları ayrı değerlendirilmelidir. `expire_stale_reservations` fonksiyonu yalnızca postgres ve service_role için EXECUTE yetkisine sahip; kullanıcı oturumlarına açılmamış. Diğer iki RPC authenticated ve service_role erişimine açık; fonksiyonların içindeki `auth.uid()` yetki kontrolleri korunmalı.

## Test ve yayın durumu
- Bu değişiklikler için henüz `next build`, lint, Lighthouse veya gerçek cihaz testi çalıştırılmadı.
- Next.js Image değişikliği, yapılandırılmış Supabase Storage alan adlarına bağlıdır; gerçek görsellerle doğrulanmalı.
- Bu dal canlı veritabanına migration uygulamaz.
- SQL indeksleri veya cron ayarı canlıda değiştirilmedi.
- PR birleştirilmeden önce build ve görsel yükleme testi zorunlu.
