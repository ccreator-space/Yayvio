# Yayvio çalışma alanı

Yayvio, mevcut Spawn uygulamasının devamıdır. React/Vite/Poyraz UI, Hono ve SQLite mimarisi korunur. Ayrı .NET/React Native uygulaması planı iptal edildi. Güncel kararlar `Product Vault/Harita.md` içinde tutulur.

Öncelik mevcut uygulamanın tasarımını yenilemektir. AI ve ek özellikler sonraki aşamalardadır. Taslakları uygulanmış özellik gibi sunma.

Mevcut veriler, veritabanı yolları, volume adları, oturumlar ve depolama anahtarları marka değişimi nedeniyle değiştirilmez. Üretim verileri, banka/posta dökümleri, `.local-backups` ve sırlar Git'e girmez.

Marka kaynakları `assets/brand/v1`, üretim kayıtları `Product Vault/Asset_Pipeline`, galeri `brand-review` altındadır. Görsel üretimi için kullanıcının Higgsfield CLI tercihi geçerlidir. Kaynak, prompt ve QA kaydını koru.

Commit öncesinde `pnpm vault:check`, `pnpm brand:check` ve `git diff --check` çalıştır. Uygulama değişikliklerinde uygun typecheck, build ve testleri tamamla.
