---
tur: karar
alan: sistem
guncelleme: 2026-12-06
ozet: "Yayvio çalışma düzeni"
---
# Yayvio çalışma düzeni

6 Aralık 2026: Ayrı new-spawn uygulama planından vazgeçildi. Brand kit, üretim kaynakları, galeri, scriptler ve Product Vault mevcut sponsor çalışma alanına aktarıldı.

1. Aktarım dosya SHA-256 değerleriyle doğrulanır; kaynak klasörün tam yedeği ve Git bundle yerel `.local-backups` altında tutulur.
2. Kullanıcıya görünen isim ve ikonlar Yayvio olarak güncellenir.
3. Sonraki aşamada mevcut arayüz yeniden tasarlanır; yeni backend/mobil uygulama yazılmaz.
4. AI ve ek özellikler ayrı işler olarak planlanır.

Veritabanına ve üretim verisine bu taşıma sırasında yazılmaz. Yedekler, kişisel ekler ve gizli dosyalar Git/Docker kapsamı dışındadır. Vault kontrolü ve marka dosyası kontrolü commit öncesinde çalıştırılır.

Önceki plan: [[Arsiv/01 - Adimlar ve Koruma]].
