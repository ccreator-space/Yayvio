---
tur: uygulama
alan: marka
guncelleme: 2026-12-06
ozet: "Yayvio giriş, ilk yönetici hesabı ve rehberli onboarding tasarımı"
---
# Giriş ve kurulum deneyimi

Giriş ve ilk yönetici hesabı ortak `Auth` bileşenine taşındı. Onaylı yatay logo ve Optic maskotu, açık mavi yüzey, ürünle aynı tipografi ve birincil buton kullanılır. Mobilde form önceliklidir. Parola görünürlüğü değiştirilebilir; alan etiketleri, otomatik doldurma, hata ve gönderim durumları tanımlıdır. Kimlik doğrulama uçları ve parola kuralları korunur.

Onboarding dört adımlı bir düzendir: takvim, sponsorlar, geçmiş kayıtlar, kontrol. Masaüstünde solda adım menüsü; mobilde kompakt üst sıra vardır. Adım değişince başlığa odaklanılır. Haftalık önizleme kanal, Türkçe format adı ve saati gösterir. TikTok karuseli seçilebilir. Örnek planın mevcut taslağı değiştirmesi ve takvimi temizleme onay ister.

Geçmiş içerik ve finans girişleri ayrı sekmelerdedir. Son kontrol ekranındaki sayılardan ilgili adıma dönülebilir. Bağlı başlangıç kaydı olan sponsor, referanslar kaldırılmadan silinemez. Kaydetme sırasında geri dönüş ve yinelenen gönderim engellenir. Mevcut kurulumu tamamlanmış çalışma alanlarına onboarding yeniden gösterilmez.

Yeni veritabanlarında çalışma alanı varsayılanı Yayvio'dur. Var olan adları değiştiren bir UPDATE yapılmaz. Yeniden açılışta kullanıcı adının korunduğu regresyon testi eklendi. Önceki tamamlanmamış kurulumun eski varsayılan adı yalnızca kurulum formunda genel bir başlangıç adıyla sunulur.

Diğer yüzeyler: profil menüsü, ödeme dağıtım kartı, durum etiketleri ve yükleme/hata ekranları ortak renk ve yüzeylere taşındı. Çalışma alanı yüklenemezse yeniden deneme sunulur.

Doğrulama: ayrı yerel veritabanında giriş, parola göster/gizle, boş takvim doğrulaması, saatli yuva, sponsor, içerik ve tahsilat ekleme, özete dönüş, kurulum tamamlanması ve yeniden yüklemede kalıcılık. Giriş ve onboarding 390 px genişlikte kontrol edildi. Test verileri repoya veya canlı sisteme aktarılmaz.
