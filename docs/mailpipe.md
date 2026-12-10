# Mailpipe → Yayvio yazışma aktarımı

Yayvio'nun **Yazışmalar** alanı konuşma geçmişini, yanıt taslaklarını, özetleri ve takip tarihlerini saklar. Kayıtlar çalışma alanındaki tüm profiller için ortaktır. Sponsor bağlantısı isteğe bağlıdır; sponsorun finans verilerini değiştirmez.

Mailpipe ajanı bir JSON dosyası üretebilir; kullanıcı **İçe aktar → JSON dosyası seç** yoluyla içeriği kaydeder. Aynı pencereden örnek dosya indirilebilir. Bu sürüm Gmail'e bağlanmaz ve e-posta göndermez. Mailpipe deposundaki bir adaptör veya otomatik senkronizasyon henüz uygulanmış değildir.

## Aktarım sözleşmesi (sürüm 1)

```json
{
  "version": 1,
  "threads": [{
    "thread": {
      "external_id": "gmail:thread-123",
      "subject": "Video iş birliği",
      "contact_name": "Marka yetkilisi",
      "contact_email": "contact@example.com",
      "company": "Örnek marka",
      "status": "needs_reply",
      "priority": "normal",
      "follow_up_on": "2026-12-14",
      "next_action": "Yayın tarihi için yanıt hazırla",
      "summary": "Konuşmanın özeti",
      "notes": "İç notlar",
      "source_url": "https://mail.google.com/"
    },
    "messages": [{
      "external_id": "gmail:message-456",
      "kind": "incoming",
      "author": "contact@example.com",
      "recipient": "creator@example.com",
      "body": "E-posta metni",
      "occurred_at": "2026-12-10T15:00:00+03:00"
    }, {
      "external_id": "mailpipe:draft-789",
      "kind": "draft",
      "recipient": "contact@example.com",
      "body": "Hazırlanan yanıt"
    }]
  }]
}
```

- `thread.external_id` ve her mesajın `external_id` alanı kaynağında kalıcı olmalı. Konuşma başlığı kimlik yerine kullanılmamalı.
- `status`: `needs_reply`, `waiting`, `scheduled`, `closed`.
- `kind`: `incoming`, `outgoing`, `draft`, `note`. Taslaklar gönderilmiş sayılmaz. Gelen/gönderilmiş mesajların `occurred_at` alanı zorunlu, ISO 8601 ve saat dilimli olmalı. UI Türkiye saatini gösterir.
- `priority`: `normal` veya `high`. `follow_up_on`: `YYYY-MM-DD` veya boş.
- `sponsor_id`: varsa Yayvio'daki mevcut sponsor kimliği. Yeni sponsor otomatik oluşturulmaz.
- Dosya başına en fazla 2 MB, 100 yazışma, yazışma başına 200 mesaj; mesaj metni 100.000 karakter.
- Aktarım eklemelidir: aynı kaynak kimliği tekrar geldiğinde mevcut kayıt atlanır; kullanıcının düzenlediği özet, takip bilgisi ve mesajların üzerine yazılmaz. Taslak revizyonunu mevcut kayıtta düzenleyin veya farklı bir kaynak kimliğiyle ayrı sürüm olarak aktarın.
- Dosyada geçersiz kayıt varsa aktarım tümüyle geri alınır; yarım kayıt kalmaz.
- HTML düz metin olarak saklanıp gösterilir; script veya uzak resim çalıştırılmaz.

## Kullanıcı akışı

1. Yeni yazışma aç; kişi, firma ve isteğe bağlı sponsorunu ekle.
2. Gelen/gönderilmiş mailleri tarihleriyle kaydet. İç not ve taslak yanıt ekle.
3. Sonraki adımı ve takip tarihini belirle. **Takibi gelen** filtresi bugün veya geçmiş tarihli açık görüşmeleri gösterir; bildirim göndermez.
4. Taslağı kopyala; e-postayı kendi posta uygulamandan gönder. Sonra mesaj türünü **Gönderilmiş e-posta** yapıp gönderim tarihini kaydet.
5. **Bağlamı kopyala** veya **Markdown** ile konuşmayı bir AI sohbetine taşımak için hazırla. Kaldırılan mesajlar bu çıktıya dahil edilmez.
6. Biten konuşmayı tamamlandı olarak işaretle veya arşivle. Arşivden ve kaldırılan mesajlar listesinden geri getirilebilir.

**Dışa aktar** tüm yazışmaları, arşiv durumlarını ve kaldırılmış mesajları içeren JSON üretir. Dosya özel yazışmaları içerir; herkese açık Git depolarına konulmamalı. Aynı çalışma alanına yeniden yüklenmesi mükerrer mesaj oluşturmaz.

## API ve erişim

Mevcut Yayvio oturumuyla erişilir; anonim endpoint veya kalıcı erişim anahtarı eklenmez. Mutasyonlarda mevcut origin denetimi geçerlidir.

- `GET/POST /api/correspondence`
- `GET/PATCH /api/correspondence/:id`
- `PATCH /api/correspondence/:id/archive` — `{ "archived": true }`
- `POST /api/correspondence/:id/messages`
- `PATCH /api/correspondence/:id/messages/:messageId`
- `PATCH /api/correspondence/:id/messages/:messageId/visibility` — `{ "hidden": true }`
- `GET /api/correspondence/export`
- `POST /api/correspondence/import`

Yeni iki SQLite tablosu şema 9 ile eklenir; mevcut sponsor, içerik, ödeme, hesap, profil ve oturum kayıtları korunur. Üretime örnek yazışma eklenmez.
