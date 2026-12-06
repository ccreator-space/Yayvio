---
tur: uygulama
alan: marka
guncelleme: 2026-12-06
ozet: "Ortak sheet tasarımı, sponsorlar, finans ve hesap ekranları"
---
# Editörler ve iş birliği ekranları

İçerik, sponsor, tahsilat, hesap, profil ve haftalık düzen formları ortak `EditorSheet` bileşenini kullanır. Poyraz UI Sheet üzerinden odak sınırlandırma, Escape ile kapanış ve başlangıç odağı sağlanır. Metin alanlarında değişiklik varsa kapanışta uyarı gösterilir; takvim kendi değişiklik kontrolünü korur. Kapanınca odak açan öğeye döner.

Masaüstünde kenarlardan ayrılmış panel, mobilde tam ekran kullanılır. Başlık ve alt durum satırı sabittir; uzun form tek alanda kayar. İçerik formu yayın bilgileri, iş birliği ve bağlantı bölümlerine ayrıldı. Form etiketleri alanlarla ilişkilendirildi.

Sponsor kartlarında tahsilat, bekleyen alacak, yayın ilerlemesi ve platform kredisi bulunur. Sponsor detayının yükleme hatası artık boş kayıt gibi gösterilmez. Finans listesi marka/içerik/açıklama araması ve tahsilat/gider/kredi filtresi sunar. Filtreler yalnızca listeyi etkiler; üst özet tüm çalışma alanını göstermeyi sürdürür. 300 kayıt sınırına ulaşıldığında kapsam belirtilir.

Hesap kartları banka, cüzdan, platform ve nakit simgeleriyle ayrılır. Arşiv filtresi ve hesaba göre hareket filtresinde boş sonuç durumları açıkça gösterilir. Profil ve haftalık düzen satırları aynı form yüzeylerini kullanır; takvimde iç içe kaydırma kaldırıldı.

Veritabanı, API sözleşmeleri ve kayıt tutarları değişmedi. Kontroller ayrı yerel deneme verisinde yapıldı: hesap kaydetme, finans filtreleme, boş sonuç, sheet kapanış uyarısı ve odak dönüşü, 390 px taşma kontrolü, uzun takvim formunun kaydırılması. Konsolda hata görülmedi. Typecheck, derleme ve 29 mevcut test geçti.
