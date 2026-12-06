---
tur: taslak
alan: mimari
guncelleme: 2026-12-06
ozet: "Referans mimari ve hedef sınırlar"
---
# Referans mimari ve hedef sınırlar

## İncelenen gerçek kaynak

`/Users/poyrazavsever/Projects/tudi-daily` güncel ürün kodunu taşıyor. Referans alınanlar: ADR-002, ADR-003, `src-mobile/apps/tudi-app/package.json`, ortak paketler, `.githooks/pre-commit`, `scripts/vault.mjs` ve vault bakım rehberi. README eski ürün anlatımı içeriyor; mimari için kod ve ADR esas alındı.

Kaynakta .NET 10 modular monolith; React Native native host + React Native Web/Rspack; ayrı Astro website; contracts, api-client, core, platform ve design-system paketleri var. Git hook staged vault değişikliklerini kontrol ediyor. CI dosyası şu anda yalnız manuel tetikleniyor; otomatik CI var diye varsayılmadı.

## Kullanıcının seçtiği yön

Backend .NET; ürün istemcisi ortak React Native web + iOS + Android. Web sitesi ayrı `src-website`. Marka tamamlanınca teknik scaffold başlayacak.

## Önerilen topoloji

```
src-backend/      API + modüler iş alanları + arka plan işleri
src-mobile/       ortak React Native ürün uygulaması
  packages/       contracts, api-client, core, platform, design-system
src-website/      pazarlama, fiyatlar, yardım; Astro adayı
Product Vault/    ürün, marka, kararlar, asset kaynakları
```

Tek backend deploy'u ile başla. Modüller: Identity/Workspace, Content/Calendar, AI Studio, Sponsorships/Inbox, Finance, Billing. Tenant sınırları tüm sorgularda test edilir. Çok kullanıcılı ticari sürüm için PostgreSQL önerisi; nihai seçim mimari aşamasında kaydedilir. Uygulama içi sırlar platform adaptöründe, AI ve posta tokenları backend'de tutulur.

Masaüstü yoğun takvim görünümü platforma özel web bileşeni gerektirebilir. İş kuralları, sözleşmeler ve tasarım tokenları ortak tutulur; her pikseli zorunlu ortaklaştırma hedefi yoktur. Poyraz UI web bileşenleri RN'e doğrudan taşınmış sayılmaz.

## Veri geçişi — sonraki aşama

Spawn şema 8 veri kaynağıdır. Önce salt okunur export ve izole import; eski ID → yeni ID eşleme; tekrar çalıştırılabilir geçiş. Profil, yayın zamanı, sponsor ücretleri, tahsilat eşlemeleri, platform kredisi, transfer ücretleri ve stopaj ayrı korunur. USD ve TRY toplamları, hesap bakiyeleri ve kayıt sayıları karşılaştırılmadan canlı kesim yapılmaz. Eski uygulama seçime kadar yayında kalır.
