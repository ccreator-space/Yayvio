# Yayvio · Optic / v1.1

Yayvio'nun logo, maskot ve ikon dosyaları. Logo yazısı, kullanıcının paylaştığı kalın ve kompakt Boardly referansının yönünde **Inter Tight 900** ile hazırlanmıştır. Maskot **Signal / 02 Optic** yönüdür.

![Yayvio dosya seti](preview.png)

## Dosyayı seç

| Kullanım | Dosya |
| --- | --- |
| Optic gradyan işaret | `logo/mark-color.svg` |
| Tamamen siyah işaret | `logo/mark-black.svg` |
| Beyaz işaret | `logo/mark-white.svg` |
| Tek mavi işaret | `logo/mark-blue.svg` |
| İkon solda, yazı sağda | `logo/horizontal-color.svg` |
| Beyaz ikon üstte, yazı altta ortalı | `logo/stacked-white.svg` |
| Aynı yerleşim mavi zemin üzerinde | `social/white-stacked-on-blue.png` |
| Yalnızca yazı | `logo/wordmark-black.svg` |
| Şeffaf maskot | `mascot/optic-neutral-2048.png` |
| Web için maskot | `mascot/optic-neutral.webp` |
| Şeffaf tam karakter ikonu | `app/icon-store-1024.png` |
| 512 px şeffaf karakter ikonu | `app/icon-store-512.png` |
| Düz alternatif uygulama ikonu | `app/icon-flat-1024.png` |
| Mağaza kapak grafiği | `app/feature-graphic-1024x500.png` |
| Web ikonları | `app/icon-web-192.png`, `app/icon-web-512.png` |
| Tarayıcı ikonu | `app/favicon.svg`, `app/favicon.ico` |
| Sosyal paylaşım kapağı | `social/cover-1200x630.png` |
| Renk ve tipografi değerleri | `tokens.json` |

`mark`, `horizontal`, `stacked` ve `wordmark` dosyalarının renkli, siyah, beyaz ve tek mavi sürümleri SVG + PNG olarak bulunur. Beyaz dosyalarda zemin şeffaftır; koyu/mavi zeminde kullanılır. Siyah/beyaz işaretlerde gözler şeffaf boşluklardır.

## Kullanım

SVG'lerde metinler çizgiye çevrilmiştir; font yüklemeden kullanılabilir. Düzenlenebilir harf kaynağı, build scripti ve font dosyaları repoda bulunur. Normal işaret için 32 px, micro işaret için 16 px altına inmeyin. Yatay logo en az 160 px, dikey logo en az 120 px genişlikte kullanılmalı. İşaretin çevresinde kendi 256 birimlik çiziminde en az 24 birim boşluk bırakın.

Logoyu esnetmeyin veya farklı harflerle yeniden yazmayın. Renkli işaret cam derinliğini SVG gradyanlarıyla taşır; siyah ve tek mavi sürümler düz kalır. Maskotun mavi cam yansımaları render'a işlenmiştir; arka plan değişince fiziksel olarak yeniden hesaplanmaz.

Karakter ikonları 1024 ve 512 px kare tuvalde gerçek alpha kanallıdır; gövde, çıkıntı ve ayaklar eksiksizdir. Renkli zemin veya önceden yuvarlatılmış dış kutu içermezler. Bunlar arka plansız marka kaynaklarıdır. [Apple ikon yapılandırması](https://developer.apple.com/documentation/Xcode/configuring-your-app-icon) ve [Google Play teslim gereksinimleri](https://support.google.com/googleplay/android-developer/answer/9866151?hl=en) doğrultusunda gerekebilecek opak mağaza çıktısı veya katmanlı platform entegrasyonu uygulama aşamasında bu kaynaktan hazırlanır.

## Yeniden üretim ve lisanslar

Repo kökünde `pnpm install --frozen-lockfile`, ardından `pnpm brand:build`, `pnpm vault:check` ve `pnpm brand:check`. Kaynak 3D görseller Higgsfield ile üretildi; iş kimlikleri ve promptlar Product Vault içinde. Düz işaret ve yazılı sürümler vektör olarak çizildi. `manifest.json` dosya boyutlarını, ölçüleri ve SHA-256 özetlerini içerir.

Inter Tight ve Inter dosyaları `typography/` içinde, SIL Open Font License metinleriyle birlikte bulunur. Font lisansları fontlar içindir; Yayvio marka varlıkları için ayrıca bir açık kaynak lisansı verilmemiştir.
