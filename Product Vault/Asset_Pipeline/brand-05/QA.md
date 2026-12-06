---
tur: inceleme
alan: asset
guncelleme: 2026-12-06
ozet: "Gradyan ve şeffaf ikon düzeltmelerinin kontrolü"
---
# Kontrol

Renkli gradyan SVG/PNG, 32 px favicon ve şeffaf 512 px tam karakter görsel olarak incelendi. Gözler koyu yüz üzerinde okunuyor, karakterin ayakları dahil. Damalı arka plan yalnızca galeri CSS'idir; çıktı dosyalarında yoktur.

Kontroller: siyah/beyaz/tek mavi dosyalarının SHA-256 değerleri önceki sürümle eşit; karakter ikonlarının piksel verisi aynı ölçüdeki tam maskot PNG'siyle birebir eşit; alpha köşeleri sıfır. Renkli işaret vektör gradyan içerir, raster gömme içermez. Normal boyut/manifest/ICO kontrolleri de çalıştırılır.

İlk mağaza ikonunun opak ve ayaksız tasarımı eski commitlerde ve brand-04 kaynağında korunur. Güncel paket yalnızca yeni arka plansız karakteri ana ikon olarak sunar.
