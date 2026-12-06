# Satılmaz Takas Sistemi V1 — Uygulama Sözleşmesi

Bu belge, onaylanan ürün davranışını ve mevcut kodla entegrasyon sınırlarını tanımlar. Bu PR yalnızca tasarım/uygulama planıdır; canlı davranışı değiştirmez.

## Onaylanan ürün kuralları

- Takas ilanına bir veya daha fazla ürünle teklif verilebilir.
- Teklif ürünleri iki kaynaktan gelebilir: kullanıcının mevcut ilanı veya yalnızca bu teklife ait yeni ürün kaydı.
- Teklif için yeni eklenen ürün otomatik olarak herkese açık ilana dönüşmez.
- İlan sahibi teklifteki kalemleri çıkarabilir, yeni kalem ekleyebilir ve karşı teklif gönderebilir.
- Taraflar sınırsız sayıda karşı teklif gönderebilir.
- Her teklif sürümü değiştirilemez bir geçmiş kaydıdır.
- Her sürümün karşı tarafa yanıt için 48 saati vardır. Yeni sürüm oluşturulunca süre yeniden başlar.
- Para farkı, nakit ödeme veya ücret alanı yoktur.
- Kabul edilen teklifin hedef ilanı ve teklifte kullanılan mevcut ilanları rezervasyona alınır.
- Takas tamamlandığında ilgili ilanlar yayından kaldırılır; sahiplik devri yapılmaz.
- İlan ve teklif geçmişi silinmez.

## Mevcut uygulamada tespit edilen entegrasyon noktaları

- `src/components/TalepFormu.tsx`: şu an yalnızca not alanı gönderiyor; takas kalem seçicisi yok.
- `src/app/ilan/[id]/actions.ts`: `talepGonder` mevcut `requests` kaydını oluşturuyor; çoklu ürün ve sürüm mantığı yok.
- `src/app/ilan/[id]/actions.ts`: `talepKarar` mevcut `decide_listing_request` RPC'sini çağırıyor; karşı teklif akışı yok.
- `src/app/ilan/[id]/teslimat-actions.ts`: mevcut teslimat RPC'si yalnızca ilan sahibinin girdiği tek kodu doğruluyor.
- `src/app/taleplerim/page.tsx` ve `src/app/ilan/[id]/page.tsx`: gelen/giden teklif sürümlerini ve ürün kalemlerini gösterecek şekilde genişletilmeli.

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

Aynı talepte yalnızca bir sürüm pending olabilir. Yeni karşı teklif, önceki pending sürümü superseded yapar.

### trade_offer_items
- id uuid primary key
- version_id uuid references trade_offer_versions(id)
- source_listing_id uuid null references listings(id)
- title text
- description text
- condition text
- images text[]
- created_at timestamptz

`source_listing_id` doluysa ürün mevcut ilandan seçilmiştir. Boşsa ürün yalnızca teklifin anlık görüntüsüdür. Her iki durumda da ürünün başlık/açıklama/durum/fotoğrafları sürümde saklanır; teklif geçmişi sonradan değişmez.

## Güvenlik ve işlem gereksinimleri

- Teklif gönderen yalnızca kendi `source_listing_id` kayıtlarını seçebilir.
- Hedef ilanın sahibi kendi ilanına teklif gönderemez.
- Yeni ürün fotoğrafları yalnızca izin verilen Storage yolu ve dosya türü/boyutu sınırlarıyla kabul edilir.
- Ürün kalemleri ve teklif sürümleri RLS ile yalnızca iki tarafça okunabilir.
- Kullanıcılar eski sürümleri değiştiremez veya başka kullanıcı adına teklif oluşturamaz.
- Teklif kabulü, ilan kilitleri ve request durum değişikliği tek PostgreSQL transaction/RPC içinde yapılır.
- Aynı mevcut ilan iki aktif takasta rezerve edilemez; yarış durumları satır kilidi ve durum kontrolüyle engellenir.
- 48 saatlik süre sunucu/veritabanı saatine göre hesaplanır. Süresi dolan sürüm kabul edilemez.
- Tamamlanma anında hedef ilan ve teklifin kaynak ilanları `completed` durumuna alınır; satırlar silinmez.
- Nakit/para farkı için şema veya API alanı eklenmez.

## Açık entegrasyon konusu: teslimat onayı

Mevcut `complete_delivery` RPC'si yalnızca ilan sahibinin teslimat kodunu girmesiyle işlemi tamamlıyor. İki taraflı teslimat onayı, önceki taslakta önerilmiş olsa da kullanıcı tarafından ayrıca seçilmiş bir ürün kuralı değil. Bu nedenle uygulamada mevcut teslimat davranışı korunmalı; iki taraflı onay eklenmeden önce ürün kararı alınmalı.

## Uygulama sırası

1. Migration oluştur: iki yeni tablo, indeksler, RLS ve gerekli grant'ler.
2. Güvenli RPC'ler: teklif oluşturma, karşı teklif, kabul, ret, süre aşımı ve tamamlanma.
3. Server actions: form girdilerini doğrula; yetki ve sahiplik kontrollerini RPC/veritabanında tekrar yap.
4. Teklif formu: mevcut ilan seçimi + yeni ürün ekleme.
5. Teklif geçmişi: tarafların sürümleri karşılaştırması ve karşı teklif düzenlemesi.
6. Taleplerim/ilan detayı: gelen-giden teklif ve durum ekranları.
7. Teslimat tamamlanınca ilgili ilanları kapat.
8. Testler: yetkisiz ürün ekleme, eşzamanlı kabul, süresi dolmuş teklif, birden çok kalem, yeni ürün fotoğrafları, iptal/ret, tamamlanma ve RLS.

## Test notu

Mevcut package.json içinde test scripti bulunmuyor. Kod değişiklikleri tamamlandığında en az TypeScript/build ve gerçek iki test hesabıyla uçtan uca test eklenmeli. Canlı veritabanına migration uygulanmadan önce migration dosyası ve test sonuçları gözden geçirilmeli.
