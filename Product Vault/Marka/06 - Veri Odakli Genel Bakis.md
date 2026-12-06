---
tur: uygulama
alan: marka
guncelleme: 2026-12-06
ozet: "Kompakt sidebar, özgün ikonlar ve grafiklerle genel bakış"
---
# Veri odaklı genel bakış

Kullanıcı sidebar'daki ayrık maskot/yazı birleşimini, çalışma alanı alt satırını, fazla üst boşluğu ve genel bakıştaki tanıtım alanını kaldırmamızı istedi.

- Sidebar doğrudan onaylı `horizontal-color.svg` kullanır. Dar ekran işareti `mark-color.svg`; demo veya çalışma alanı yazısı bulunmaz.
- Beş gezinme hedefi için iki tonlu özgün SVG ikonlar `src/NavIcon.tsx` içinde çizildi. İlkelerin uygulanması kodla; raster görsel üretimi yapılmadı.
- Genel bakış: finans kartları, 6 aylık brüt tahsilat/gider, haftalık planlı/yayımlanmış içerikler, kanal dağılımı ve mevcut içerik/sponsor listeleri.
- Finans tüm çalışma alanına aittir; yayın grafikleri seçili profilin haftasını gösterir. Boş yuvalar ve iptal edilmiş içerikler yayın sayısına dahil edilmez.
- Aylık finans verisi 300 kayıtla sınırlı işlem listesinden değil, doğrudan veritabanından gruplanır. Platform kredileri, gelecek tarihli kayıtlar ve dönem dışı hareketler bu grafiğe dahil edilmez.
- TRY/USD tutarları ayrı tutulur; yalnız gösterim seçili referans kuruyla çevrilir. Kur yoksa sadece seçili para birimi gösterilir. Dönem toplamı kaynak tutarlar toplandıktan sonra bir kez yuvarlanır; aylık gösterimlerin yuvarlama farkları biriktirilmez.
- Grafiğin aylık tutarları erişilebilir bir tabloyla açılabilir. Yerel demo kayıtları gerçek kullanıcı verilerinden ayrıdır.
- README'den marka kiti, tasarım çalışma notları ve eski lisans ifadesi çıkarıldı; ürün özellikleri ve kurulum anlatımı kaldı.

Doğrulama: 29 test, typecheck ve production derlemesi. Tarayıcıda aylık tablo, TL/USD gösterimi ve 390 px sayfa taşma kontrolü. Veritabanı şeması değişmedi.
