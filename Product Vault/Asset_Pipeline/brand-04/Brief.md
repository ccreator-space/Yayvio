---
tur: uretim
alan: asset
guncelleme: 2026-12-06
ozet: "Onaylanan Yayvio Optic kimliğinin dosya seti"
---
# Yayvio Optic dosya seti — v1

Kullanıcı Signal / 02 Optic karakteriyle devam etmeyi, siyah/beyaz/renkli düz logo, yazılı sürümler, üstte beyaz ikon altta ortalı yazı ve mağaza görsellerini istedi. Yazılı isim ayrıca Yayvio olarak onaylandı.

İki Higgsfield üretimi: ana maskot ve mağaza ikonu. Maskotun ilk çıktısında gerçek alpha yerine dama deseni bulundu; Higgsfield Image Background Remover ile gerçek alpha üretildi. Kaynaklar saklanır, ilk RGB dosya teslim edilen şeffaf dosya değildir.

Vektör işaret, seçilen siluet ve dalga gözlerden geometrik olarak çizildi. Cam yansımaları düz işarete taşınmadı. Yazı Inter Tight 900, harfler path olarak dışa aktarılır. SVG'ler font kurulumu gerektirmez.

- Kaynak promptlar: `mascot-prompt.txt`, `store-prompt.txt`.
- Kaynaklar: `mascot-source.png`, `mascot-alpha.png`, `store-source.png`.
- Dışa aktarma: `scripts/build-brand.mjs`.
- Teslim klasörü: `assets/brand/v1`.
- Kullanım kararı: [[Marka/03 - Yayvio Optic Kimligi]].
- İnceleme: [[Asset_Pipeline/brand-04/QA]].
