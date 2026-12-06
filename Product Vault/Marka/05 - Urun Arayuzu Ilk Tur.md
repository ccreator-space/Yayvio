---
tur: uygulama
alan: marka
guncelleme: 2026-12-06
ozet: "Yayvio dashboard ve yayın planı arayüzü"
---
# Ürün arayüzü — ilk tur

Git remote: https://github.com/ccreator-space/Yayvio.git

## Uygulananlar

- Mevcut React + Poyraz UI bileşenleri üzerinde safir/mavi ürün teması, Inter gövde ve Inter Tight başlıklar; dış CDN yerine yerel fontlar.
- Optic maskotlu dashboard, finans kartları, yeni kenar çubuğu ve marka işareti.
- Kullanıcının parlak kapsül buton referansını temel alan mavi ana eylemler ve nötr ikincil eylemler.
- Takvimde yedi günlük sütunlar ve liste görünümü, platform/durum filtreleri, Türkçe arama ve boş yuva anahtarı.
- Planlanan saat, gerçek paylaşım saati, platform, içerik formatı ve sponsor bilgisi ayrı gösterilir. Bilinmeyen kayıt saatleri sonradan değişen şablondan doldurulmaz.
- 390 px mobilde günler alt alta; gezinme altta. Ekran okuyucuları için platform ve gezinme düğmelerine etiketler.
- Sponsor, hesaplar, giriş, onboarding ve formlar ortak yüzey, tipografi ve buton stillerini kullanır; iş akışları korunur.

## Doğrulama

Typecheck, production derlemesi, vault ve brand kontrolleri geçti. 26 test geçti; üç yeni takvim testi aynı yuvaya bağlı birden fazla kaydı, yuvasız/formatı değişmiş kayıtları, filtreleri ve bilinmeyen saatleri kapsar.

Tarayıcıda masaüstü ve 390 × 844 mobil kontrolü, platform/durum/arama filtreleri, boş yuvaları gizleme, liste geçişi, hafta değiştirme ve yuvadan tarih/saat dolu içerik formu açma doğrulandı. Mobilde belge genişliği 390 px; yatay sayfa taşması yok. Console hata kaydı yok.

Demo verisi yalnız `.local-backups/ui-preview` altında. Üretim kayıtlarına yazılmadı. Görseller: `docs/yayvio-dashboard.jpg`, `docs/yayvio-calendar.jpg`. Yerel önizleme: http://localhost:3030.

## Sonraki turlar

Bu ilk tasarım turudur. İçerik detayları, sponsor/finans sayfalarının özel düzenleri ve onboarding adımları ayrı tasarım turlarında geliştirilebilir. AI ve yeni entegrasyonlar bu değişikliğin kapsamında değildir.
