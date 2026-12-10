---
tur: karar
alan: urun
guncelleme: 2026-12-10
ozet: "Yazışma geçmişi, taslaklar ve Mailpipe aktarım alanı"
---
# Yazışmalar

Yayvio'da tüm profillerin ortak kullanacağı ayrı bir yazışma alanı. Mevcut sponsor, takvim ve finans işlevleri korunur; yeni alan boş başlar.

## Düzen

Masaüstünde solda arama, durum filtreleri ve konuşma listesi; sağda seçili konuşmanın başlığı, takip bilgisi, özeti ve mesaj geçmişi. Mobilde liste ve detay ayrı görünür; detaydan geri dönüş bulunur. Oluşturma/düzenleme mevcut sağ panel tasarımını kullanır.

Gelen/gönderilmiş mesaj, taslak ve iç not görsel ve veri olarak ayrılır. Konu, kişi, firma, sponsor, sonraki adım ve takip tarihi elle düzenlenebilir. Taslak kaydetme e-posta göndermez. Takip filtresi bir bildirim servisi değildir.

Uzun konuşmalarda masaüstü yazışma listesi ekranın üstüne sabitlenir; arama ve filtreler görünür kalırken liste kendi içinde kayar. Gelen mesajlar yeşil, gönderilenler mavi, taslaklar mor etiket ve kenarlık taşır; yön ikonları ve metin etiketleri renk ayrımını destekler.

Özet ve notlar GFM Markdown olarak gösterilir: başlıklar 12–16 px, listeler, tablolar, alıntılar ve kod blokları desteklenir. Ham HTML çalıştırılmaz, uzak görseller yüklenmez. Mesaj gövdeleri düz metin kalır; kayıtlı metinler dönüştürülmez.

## Veri

Şema 9 yalnızca mail_threads ve mail_messages tablolarını ekler. Yazışmalar arşivlenebilir; mesajlar geri getirilebilir şekilde kaldırılır. İçerik düz metin gösterilir. İşlemler mevcut oturumla yetkilendirilir.

Mailpipe yerel klasörü inceleme sırasında boş, verilen GitHub deposu mevcut oturumda erişilemezdi. Bu nedenle gerçek kaynak şemasıyla entegrasyon tamamlandı sayılmaz. Tanımlanan sürüm 1 JSON sözleşmesi ile elle içe/dışa aktarma uygulanır; adaptör sonraki adımda bu sözleşmeyi kullanabilir. Sözleşme ve örnek: `docs/mailpipe.md`.

Tekrar aktarım aynı kaynak kimliklerini atlar; mevcut kullanıcı düzenlemelerini değiştirmez. Markdown ve panoya kopyalama konuşmayı AI araçlarına kullanıcı denetiminde taşır.
