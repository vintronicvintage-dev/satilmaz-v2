# Satılmaz Takas Sistemi V1 — Uygulama Sözleşmesi

Bu belge onaylanan ürün davranışını ve mevcut kodla entegrasyon sınırlarını tanımlar. Bu PR yalnızca tasarım/uygulama planıdır; canlı davranışı değiştirmez.

## Onaylanan ürün kuralları
- Takas ilanına bir veya daha fazla ürünle teklif verilebilir.
- Teklif ürünleri kullanıcının mevcut ilanından seçilebilir veya yalnızca bu teklife ait yeni ürün olarak eklenebilir.
- Teklif için yeni eklenen ürün otomatik olarak herkese açık ilana dönüşmez.
- İlan sahibi teklif kalemlerini çıkarabilir, ekleyebilir ve karşı teklif gönderebilir.
- Taraflar sınırsız sayıda karşı teklif gönderebilir.
- Her teklif sürümü değiştirilemez geçmiş kaydıdır.
- Her sürümün cevap süresi 48 saattir; yeni sürümde süre yeniden başlar.
- Para farkı, nakit ödeme veya ücret alanı yoktur.
- Kabul edilen teklifin hedef ilanı ve teklifte kullanılan mevcut ilanları rezerve edilir.
- Takas tamamlandığında ilgili ilanlar yayından kaldırılır; sahiplik devri yapılmaz.
- İlan ve teklif geçmişi silinmez.

## Mevcut entegrasyon noktaları
- `src/components/TalepFormu.tsx`: şu an yalnızca not alanı gönderiyor.
- `src/app/ilan/[id]/actions.ts`: `talepGonder` mevcut `requests` kaydını oluşturuyor; çoklu ürün/sürüm yok.
- `src/app/ilan/[id]/actions.ts`: `talepKarar` mevcut `decide_listing_request` RPC'sini çağırıyor; karşı teklif yok.
- `src/app/ilan/[id]/teslimat-actions.ts`: mevcut teslimat RPC'si yalnızca ilan sahibinin girdiği tek kodu doğruluyor.
- `src/app/taleplerim/page.tsx` ve `src/app/ilan/[id]/page.tsx`: teklif sürümleri ve kalemlerini gösterecek şekilde genişletilmeli.

## Önerilen veri modeli

### trade_offer_versions
- id uuid primary key
- request_id uuid references requests(id)
- version_no integer
- proposer_id uuid references auth.users(id)
- note text
- status text: pending, accepted, rejected, expired, superseded
- expires_at timestamptz
- created_at timestamptz

Aynı talepte yalnızca bir sürüm pending olabilir. Yeni karşı teklif önceki pending sürümü superseded yapar.

### trade_offer_items
- id uuid primary key
- version_id uuid references trade_offer_versions(id)
- source_listing_id uuid null references listings(id)
- title, description, condition text
- images text[]
- created_at timestamptz

`source_listing_id` doluysa ürün mevcut ilandan seçilmiştir. Boşsa yalnızca teklifin anlık görüntüsüdür. Sürüm geçmişi sonradan değişmez.

## Güvenlik ve işlem gereksinimleri
- Kullanıcı yalnızca kendi `source_listing_id` kayıtlarını seçebilir.
- Hedef ilanın sahibi kendi ilanına teklif gönderemez.
- Yeni ürün fotoğrafları yalnızca izin verilen Storage yolu ve dosya türü/boyutu sınırlarıyla kabul edilir.
- Teklif sürümleri RLS ile yalnızca iki tarafça okunabilir.
- Kullanıcılar eski sürümleri değiştiremez veya başka kullanıcı adına teklif oluşturamaz.
- Teklif kabulü, ilan kilitleri ve request durum değişikliği tek PostgreSQL transaction/RPC içinde yapılır.
- Aynı ilan iki aktif takasta rezerve edilemez; satır kilidi ve durum kontrolü gerekir.
- 48 saat sunucu/veritabanı saatine göre hesaplanır; süresi dolan sürüm kabul edilemez.
- Tamamlanmada hedef ilan ve teklifin kaynak ilanları `completed` durumuna alınır; satırlar silinmez.
- Nakit/para farkı için şema veya API alanı eklenmez.

## Açık ürün kararı: teslimat onayı
Mevcut `complete_delivery` RPC'si yalnızca ilan sahibinin teslimat kodunu girmesiyle işlemi tamamlıyor. İki taraflı teslimat onayı önceki taslakta önerilmiş olsa da kullanıcı tarafından ayrıca seçilmiş bir kural değil. Bu nedenle mevcut davranış korunmalı; iki taraflı onay eklenmeden önce ayrıca karar alınmalı.

## Uygulama sırası
1. Migration: iki yeni tablo, indeksler, RLS ve grant'ler.
2. Güvenli RPC'ler: teklif oluşturma, karşı teklif, kabul, ret, süre aşımı ve tamamlanma.
3. Server actions: doğrulama ve sunucu tarafı yetki kontrolleri.
4. Teklif formu: mevcut ilan seçimi + yeni ürün ekleme.
5. Teklif geçmişi ve karşı teklif arayüzü.
6. Taleplerim/ilan detayı ekranları.
7. Teslimat tamamlanınca ilgili ilanları kapatma.
8. Testler: yetkisiz ürün ekleme, eşzamanlı kabul, süre aşımı, çoklu kalem, fotoğraf, ret/iptal, tamamlanma ve RLS.

## Test notu
`package.json` içinde test scripti yok. Uygulama tamamlandığında TypeScript/build ve iki test hesabıyla uçtan uca test eklenmeli. Canlı veritabanına migration uygulanmadan önce migration ve test sonuçları gözden geçirilmeli.
