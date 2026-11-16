# Görsel Eleştiri — Doğrulanmış

`qwen3-vl-30b` üç ekran görüntüsünü inceledi ve 30 bulgu üretti.
Her bulgu **kodla karşılaştırılarak** doğrulandı. Sonuç: 12 bulgu
tekrardı, 15 tanesi yanlış (halüsinasyon), 3 tanesi gerçekti.

---

## ✅ Gerçek bulgular (düzeltildi)

| # | Bulgu | Kanıt | Düzeltme |
|---|---|---|---|
| 1 | **Çift kat jöle tatlıyı örtüyor** — karo beyaz blok gibi görünüyor | `jelly-2` alfa **0.62** + 3px tam beyaz kenar | alfa **0.34**, kenar 2.5px ve %95 opak |
| 2 | **Boş hücreler grafik kâğıdı gibi** — ring tahtada 32 hücre belirgin | `.hole` 1px altın kenar + 3 katmanlı gölge | kenar kaldırıldı, tek yumuşak radyal dolgu |
| 3 | **Mobilde kubbe tepesi kırpılıyor** | sahne 190px yüksekliğinde `xMidYMid slice` | 206px (≤400px), 224px (≤640px) |

Önce/sonra: `art/review/board-desktop.png` → `art/review/board-fixed.png`

---

## ❌ Yanlış bulgular (kodla çürütüldü)

| İddia | Gerçek |
|---|---|
| "Gölgeler `#000`" | `rgba(0,0,0,...)` yalnızca **1 yerde** var (`style.css:1005`, malzeme gölgesi). Diğer tüm gölgeler zaten renkli (`rgba(90,102,120,…)`, `rgba(40,80,20,…)`, `rgba(60,45,10,…)`) |
| "Metal düz renk, gradyan yok" | `--foil-gold` ve `--foil-silver` **135° 6 duraklı** gradyan, tanım gereği doğru |
| "Gradyan açısı 135° değil" | `linear-gradient(135deg, …)` — zaten 135° |
| "Başlıklar `--foil-gold` ile" | `.world-banner h2` → `var(--gold-deep)` düz renk + beyaz text-shadow |
| "Buton 50×50, 44 olmalı" | Mobilde 54px, 400px altında 48px — VISION'ın **44px minimum** kuralını karşılıyor (daha büyük olması ihlal değil) |
| "Sahne 3 katman, 4 olmalı" | `map.js` `heroSvg`: gökyüzü + tepeler + ana yapı + servi + zemin = **5 katman** |
| "Kubbe oranı yanlış" | `dome()` fonksiyonu `h/r` oranını parametre olarak alıyor; çağrılarda 0.62–0.70 (VISION aralığında) |
| "Dekoratif animasyon 3'ten fazla" | Aynı ekranda eşzamanlı: bulut kayması + fener titreşimi = **2** (VISION sınırı 3) |
| "Kart kenarında altın yok" | `.world` → `1px solid rgba(201,162,39,.38)` var |
| Aynı 9 bulgu her görüntü için tekrar | Kopyala-yapıştır; görüntüye özgü değil |

---

## 📌 Model değerlendirmesi

`qwen3-vl-30b` **yapısal okuma** yapabildi (hangi öğe nerede, katman sayısı,
boyut tahmini) ama **CSS değerlerini göremediği için** var olan kuralları
"ihlal" olarak raporladı. Ayrıca aynı bulguyu üç görüntüye kopyaladı.

**Bu pipeline için çıkarım:** görsel eleştiri modeli, "şu değer yanlış"
demek yerine yalnızca **"şu bölge tuhaf görünüyor"** seviyesinde
kullanılmalı. Kesin değer denetimi kod tarafında (CSS grep + tarayıcı
`getComputedStyle`) yapılmalı.

Pratik kural: eleştirinin her maddesi **kodla doğrulanmadan uygulanmaz.**

---

## 🔧 Sonraki tur için aday iyileştirmeler

Gerçek görüntü incelemesinden çıkan, henüz uygulanmamış 4 madde:

1. **Harita sahnesi çok soluk** — `hero-svg` opaklıkları 0.85–0.97 arası ama
   arka plan `--pearl` (#fcfcfe) ile neredeyse aynı. Kubbe konturu
   `--silver-deep` ile 1.5px çizilirse okunurluk artar.
2. **Mobil harita kartı çok uzun** — 50 düğüm × 74px = 3700px kaydırma.
   Dünya başına 2 sütunlu sarmal (serpentine) düzen düşünülebilir.
3. **Tahta jöle ikonu** hedef panelinde (`◆`) ile karodaki jöle görsel dili
   farklı. Ortak bir damla/jel silüeti kullanılabilir.
4. **Dünya kapısı** (`⛩` emoji) ile diğer metalik ikonlar arasında stil
   uyumsuzluğu var; SVG'ye çevrilebilir.
