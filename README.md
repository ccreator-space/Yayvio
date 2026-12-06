<div align="center">
  <img src="public/logo.png" alt="Yayvio" width="104" />
  <h1>Yayvio</h1>
  <p><strong>İçerik takvimin, sponsor anlaşmaların ve ödemelerin tek çalışma alanında.</strong></p>
  <p>Self-hosted · React · Poyraz UI · Hono · SQLite</p>
</div>

![Yayvio içerik takvimi](docs/yayvio-calendar.jpg)

*Yerel demo çalışma alanından görünüm.*

## İçerik üretirken asıl sorun içerik üretmek değil

YouTube, Instagram, TikTok, LinkedIn ve X için düzenli paylaşım yaparken planlar takvimde, sponsor konuşmaları mesajlarda, ödeme durumu ise banka hareketlerinde kalıyor. Bir süre sonra basit soruların cevabı zorlaşıyor:

- Bu hafta hangi içerikler yayımlanacak?
- Hangi sponsor için kaç içerik tamamlandı?
- Ne kadar ücret kararlaştırıldı, ne kadarı tahsil edildi?
- Hangi ödeme hâlâ bekleniyor?

Yayvio bu süreci içerik planından tahsilata kadar tek yerde yönetir.

## Planla, yayımla, tahsil et

| Alan | Yayvio ile yapabileceklerin |
| --- | --- |
| İçerik takvimi | Gün bazlı hafta ve liste görünümünde planla; platform, yayın durumu ve metinle filtrele; boş yuvaları isteğe göre göster |
| Sponsor yönetimi | Marka profili, web sitesi, logo, notlar ve ilgili yayınları tek sayfada tut |
| Güvenli kaldırma | Sponsor veya içeriği görünümden kaldırırken geçmiş içerik ve finans kayıtlarını koru |
| Anlaşmalar | İçerik başına ücreti TL veya USD olarak kaydet |
| Finans | Tahsilatı videoya bağla; ödeme durumunu, platform kredisini, gideri ve yalnızca yayımlanmış içeriklerden doğan alacağı izle |
| Döviz | Doviz.dev üzerinden gelen TCMB referans kuruyla toplamları TL veya USD görüntüle |
| İlk kurulum | İkonlu onboarding ile takvimini, sponsorlarını ve geçmiş kayıtlarını birkaç adımda içeri al |

## İlk açılış sana göre şekillenir

Yeni kurulumlar boş başlar. Onboarding sırasında:

1. Çalışma alanına bir ad verirsin.
2. YouTube, Instagram, TikTok, LinkedIn ve X için haftalık yayın yuvalarını yerleştirirsin.
3. Sponsorlarını logo, bağlantı ve notlarıyla eklersin.
4. İstersen geçmiş içeriklerini ve finans hareketlerini içeri alırsın.

Kurulum tek bir veritabanı işlemiyle tamamlanır. Bir adım başarısız olursa yarım kayıt oluşmaz.

## Mimari

```mermaid
flowchart LR
    B[React + Poyraz UI] -->|JSON API| A[Hono]
    A --> DB[(SQLite)]
    A --> FX[Doviz.dev]
    DB --> BK[Çevrimiçi yedekler]
    C[Caddy / Traefik] --> A
```

- **Arayüz:** React 19, TypeScript, Vite ve Poyraz UI
- **API:** Hono ve Node.js
- **Veri:** Better SQLite3, WAL modu ve sürümlü şema geçişleri
- **Kimlik doğrulama:** Scrypt parola karması ve HTTP-only oturum çerezi
- **Dağıtım:** Tek Docker imajı; Dokploy veya Docker Compose
- **Kalıcılık:** Uygulama imajından ayrı `/app/data` volume’u

## Hızlı başlangıç

Node.js 22+ ve pnpm 11 gerekir.

```sh
pnpm install
pnpm dev
```

Arayüz `http://localhost:5173`, API `http://localhost:3001` adresinde açılır. Yerel geliştirme ortamında ilk yönetici hesabını tarayıcıdan oluşturabilir, ardından onboarding akışını tamamlayabilirsin.

Tek porttan production derlemesini çalıştırmak için:

```sh
pnpm build
pnpm start
```

## Hesaplar ve net kazanç

Sponsor ücretini kararlaştırmak, platformdan ödeme almak ve parayı bankaya çekmek farklı aşamalardır. Yayvio her aşamayı aynı içerikle ilişkilendirir.

- Banka, ödeme cüzdanı ve creator paneli bakiyelerini ayrı hesaplarda izle.
- Brüt tahsilatı kaydet; transfer ücretini ve hedef hesaba ulaşan tutarı birlikte gör.
- Hesap için stopaj oranı ve başlangıç tarihi belirle. Gelen tutardan stopaj otomatik hesaplanır; banka ekstresindeki gerçek kesintiyle düzeltilebilir.
- Hesaplar arası transferler geliri tekrar artırmaz. Kişisel çekimler işletme giderinden ayrı gösterilir.
- Ekstre bakiyesini kayıtlarla karşılaştır, farkı açıklamalı bir düzeltme hareketiyle kapat.
- Eski hesapları arşivle; geçmiş hareket ve bakiyeleri görüntülemeye devam et.

Sponsor sayfasındaki **Tahsil edilen** brüt ödemeleri gösterir. **Hesaplar** ekranı paranı nerede tuttuğunu ve kesintiler sonrası bakiyeyi gösterir. Platform kullanım kredileri nakit bakiye sayılmaz.

## Takvimini güncelle

**İçerik takvimi → Takvimi düzenle** ekranında yayın günü, platform, format, yuva adı ve sıralamayı değiştir. Yeni düzenin başlayacağı haftayı seç. Kayıtlı içerikler kendi tarihlerinde kalır; geçmiş haftalar önceki düzeni göstermeye devam eder.

## Docker Compose ile self-host

```sh
cp .env.example .env
mkdir -p data
docker compose build app
docker compose run --rm app node dist/server/create-admin.js sen@ornek.com
docker compose up -d
```

`.env` dosyasında `APP_DOMAIN` değerini kendi alan adınla değiştir. Caddy HTTPS sertifikasını otomatik yönetir ve yalnızca 80/443 portlarını dışarı açar.

Veriler `./data` dizininde kalır. Uygulama imajını yenilemek SQLite dosyasını değiştirmez.

## Dokploy kurulumu

Yeni bir Application oluştur ve şu ayarları kullan:

| Ayar | Değer |
| --- | --- |
| Kaynak | Bu depo, `main` dalı |
| Build Type | Dockerfile |
| Environment | `NODE_ENV=production`, `PORT=3001`, `DATA_DIR=/app/data`, `APP_ORIGIN=https://alan-adin` |
| Volume | Adlandırılmış volume → `/app/data` |
| Domain | Konteyner portu `3001`, HTTPS açık |
| Replica | `1` |

İlk dağıtımda veritabanını volume içinde oluştur. Ardından konteyner terminalinde yönetici hesabını ekle:

```sh
node /app/dist/server/create-admin.js sen@ornek.com
```

Parola terminalde gizli istenir. İlk girişten sonra onboarding ekranı açılır.

## Güncelleme ve yedek

Docker Compose kurulumu için:

```sh
sh scripts/update.sh
```

Elle yedek almak için:

```sh
docker compose exec -T app node dist/server/backup.js
```

Yedekler `data/backups/` altında tutulur ve oluşturulurken SQLite bütünlük kontrolünden geçer. Üretimde bu klasörü düzenli olarak sunucu dışına da kopyala.

## Veri güvenliği

- SQLite WAL modu ve foreign key denetimi aktiftir.
- Şema yükseltmeleri transaction içinde çalışır.
- Mevcut veritabanı bulunamazsa production sunucusu boş bir sistemle sessizce başlamaz.
- Onboarding daha önce tamamlanmış bir çalışma alanında yeniden çalıştırılamaz.
- Aynı SQLite dosyasını birden fazla uygulama replikasına bağlamamak gerekir.

## Geliştirme kontrolleri

```sh
pnpm typecheck
pnpm test
pnpm build
```

Testler ilk kurulum, onboarding, haftalık takvim, finans hesapları, şema geçişleri ve veritabanı yeniden açıldığında kayıtların korunmasını kapsar.

## Lisans

Bu proje henüz bir açık kaynak lisansı yayımlamıyor. Kullanım koşulları için depo sahibiyle iletişime geçebilirsin.

### Mevcut kurulumdan yükseltme

Güncellemeden önce `node dist/server/backup.js` ile yedek al. Uygulama açılışında SQLite şeması mevcut tabloları koruyarak yükseltilir. Hesaplar otomatik bakiye ile doldurulmaz; eski tahsilatlar, hesapla eşleştirilene kadar sponsor raporlarında kalır.

Sunucu yöneticileri, kaynakları doğrulanmış toplu mutabakat dosyalarını önce `node dist/server/reconcile.js manifest.json --check`, ardından aynı komutu `--check` olmadan çalıştırarak uygulayabilir. Komut işlem öncesi yedek alır; beklenen kayıt sayıları veya bakiye kontrolü tutmazsa değişiklikleri geri alır. Aynı dosyanın ikinci kez uygulanması tekrar kayıt oluşturmaz. Kişisel ekstreleri ve mutabakat dosyalarını Git deposunun dışında tut.


### Birden fazla içerik profili

Kişisel hesabını, projelerini ve klon hesaplarını **Header’daki profil menüsü → Yeni profil ekle** bölümünde ayrı profillere ayır. Her profilin kendi haftalık düzeni ve tarihli içerikleri vardır. Profil görseli yükleyebilir, sosyal hesap adlarını, dillerini ve bağlantılarını ekleyebilirsin.

Aynı içeriği aynı anda paylaşan Türkçe ve İngilizce hesaplar tek profilde ortak takvimi kullanabilir. Aynı platformdaki hesaplar için bir yayın kaydı tutulur. Yayın durumu da ortaktır; ayrı gün veya ayrı durum takibi gerekiyorsa farklı profiller oluştur.

Sponsorlar, tahsilatlar ve hesap bakiyeleri çalışma alanında ortaktır. Sponsorlu bir içeriği istediğin profile bağlayabilir, ücretini bir kez takip edebilirsin. Profil seçimi sosyal medyada otomatik paylaşım yapmaz; yayın planını düzenler.

Mevcut kurulumlar güncellendiğinde içerikler ve geçmiş takvim düzenleri **Ana profil** altında korunur. Yeni profiller boş takvimle başlar; **Takvimi düzenle** ile kendi yayın günlerini belirleyebilirsin. Profil görselleri SQLite veritabanında saklanır ve veritabanı yedeğine dahildir.

### Yayın saatleri ve pasif planlar

Her profilin **Takvimi düzenle** ekranında gün, platform ve yayın saati belirlenebilir. Aynı güne sabah ve akşam için ayrı yayın yuvaları eklenebilir. Saatler Türkiye saatidir (`Europe/Istanbul`, UTC+3).

Bir yuvadan içerik oluşturulduğunda planlanan saat forma gelir. Yayınlanan içerikte gerçek tarih ve saat ayrıca kaydedilir; haftalık planın değişmesi kayıtlı içeriğin saatini değiştirmez. Saat bilinmiyorsa alan boş bırakılabilir.

Henüz başlamayan projeler için **Haftalık plan aktif** seçeneği kapatılabilir. Günler ve saatler saklanır, boş yuvalar gizlenir; kayıtlı içerikler görünmeye devam eder. Plan aynı ekrandan yeniden etkinleştirilebilir.

## Marka ve tasarım çalışması

Yayvio, Spawn’ın devamıdır. Mevcut React, Hono ve SQLite uygulaması üzerinde geliştirilir; içerik, sponsor ve finans kayıtları aynı veri yapısıyla çalışır.

- [Marka kiti](assets/brand/v1/README.md) · [İndirilebilir paket](exports/yayvio-brand-v1.zip)
- [Ürün kararları ve tasarım vault’u](Product%20Vault/Harita.md)
- `pnpm brand:preview`: marka galerisini `http://localhost:3020/brand-review/` adresinde açar.
- `pnpm vault:check` ve `pnpm brand:check`: not bağlantılarını ve görsel dosyalarını doğrular.
- `pnpm brand:build`: kaynaklardan görselleri üretir ve uygulamadaki ikonları günceller.

Öncelik takvim, onboarding ve uygulama arayüzünün yenilenmesidir. AI, e-posta entegrasyonları ve diğer yeni özellikler sonraki aşamalar için değerlendirilir.

## Lisans

Uygulama kodu [MIT lisansı](LICENSE) ile sunulur. Fontların kendi lisansları ilgili dosyalarla birlikte bulunur. Yayvio adı ve logo kimliği için [marka kullanım notuna](BRAND.md) bakabilirsiniz.
