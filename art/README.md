# Görsel Üretim Pipeline'ı

Bu klasör, oyunun görsel dilinin nasıl tanımlandığını, prompt'ların nasıl
üretildiğini ve çıktıların nasıl denetlendiğini belgeler.

```
VISION.md  →  art/prompts.json  →  art/gen/  →  art/review/CRITIQUE.md
 (kural)       (prompt paketi)     (görseller)    (denetim)
```

---

## 1. Stil rehberi — `VISION.md`

Model: **glm-5.3**. Çıktı 344 satır, 9 bölüm:

| Bölüm | İçerik |
|---|---|
| 1 | Değişmez kurallar (tatlı üretilmez, tek ışık 135°, metal çift yönlü…) |
| 2 | Renk sistemi — jetonlar, **kullanım oranları %60 nötr / %25 pastel / %15 metal**, dünya paletleri, yasaklar |
| 3 | Silüet kuralları — 4 katman, opaklık merdiveni, kubbe 1.15–1.35, minare 18–22 |
| 4 | Işık ve malzeme — mermer 3 ton, altın 5 duraklı folyo, gölge .28–.38 |
| 5 | Tipografi ve UI — 44×44 dokunma hedefi, kart = gümüş+altın |
| 6 | Hareket — 120/220/380/700 ms, parçacık ≤ 140 |
| 7 | **Prompt şablonu** — sabit sıralı slotlar + yasak kelime listesi |
| 8 | Kalite kontrol listesi |

---

## 2. Prompt paketi — `art/prompts.json`

13 varlık, her biri VISION §7 şablonuna uygun:

| Kimlik | Kullanım | Oran |
|---|---|---|
| `map-panorama` | Harita arka planı | 21:9 |
| `world-01-bahce` … `world-10-ulusaray` | 10 dünya fonu | 16:9 |
| `ornament-corner` | UI köşe işlemesi | 1:1 |
| `texture-marble` | Mermer doku | 1:1 |

Her prompt **6 sabit blok** içerir: SUBJECT → COMPOSITION → LIGHTING →
PALETTE → STYLE → NEGATIVE. Işık ve negatif blok asla değişmez.

Örnek (`world-02-baklava`):
> pistachio grove courtyard with a marble syrup fountain in the right third,
> … single warm key light from top-left at 135°, color (255,246,214) …
> palette #9db85e #d9a441 #fdf8ec #efe4cb #c9a227 …
> **no text, no watermark, no logo, no sweet, no dessert, no food close-up** …

> ⚠️ Tatlı görselleri kullanıcının 7 gerçek render'ıdır; prompt'a tatlı
> kelimesi yalnızca **negatif** olarak girer.

---

## 3. Görsel üretim — `art/gen/`

Hedef modeller: `google/gemini-nano-banana-2.1`, `bytedance-seed/seedream-5-5`.

**Durum (bu oturum):** Görsel üretimi hâlâ yapılamıyor. Denenen tüm yollar
aynı hatayı verdi:

| Yol | Sonuç |
|---|---|
| `opencode/grok-imagine-image-2.0` | `Invalid credential` |
| `openrouter/google/gemini-nano-banana-2.1` | `Missing Authentication header` |
| `openrouter/bytedance-seed/seedream-5-5` | `Missing Authentication header` |
| `openrouter/minimax/minimax-h3-image` | `Missing Authentication header` |
| `openrouter/black-forest-labs/flux-3-image` | `Missing Authentication header` |
| `openrouter/tencent/hy-world-2.1-panorama` (varsayılan) | `Missing Authentication header` |

Anonim `image.pollinations.ai` uç noktası ise promptu yok sayıp ilgisiz ve
filigranlı görseller döndürdü; kullanılmadı.

**Sonuç:** `assets/map/world-01…04.jpg` kullanıcının kendi ürettiği hazır
dosyalardır (git `1c05ea0`). `world-05…10` için görsel yok; harita bu
dünyalarda SVG siluetiyle çalışır (zarif geri düşüş, oyun bozulmaz).

Alternatif olarak deterministik SVG→PNG bir üreteç denendi (`@resvg/resvg-js`),
ancak çıktı mevcut kartpostal kalitesinin altında kaldığı için geri alındı;
bağımlılık ve script kaldırıldı.

Üretim komutu (yetki geldiğinde):
```
art/prompts.json içindeki her varlık için:
  experimental_image_generate({ prompt, model, path: art/gen/<id>.png })
```
Seri tutarlılığı için her çağrıda önceki dünyanın fonunu `images` referansı
olarak vermek gerekir.

---

## 4. Denetim — `art/review/CRITIQUE.md`

Model: **qwen3-vl-30b**, 3 ekran görüntüsü (harita masaüstü/mobil, tahta).

### Sonuç: 30 bulgu → **3 gerçek**, 15 yanlış, 12 tekrar

Düzeltilen gerçek kusurlar:

| # | Kusur | Öncesi | Sonrası |
|---|---|---|---|
| 1 | Çift kat jöle tatlıyı örtüyordu | alfa 0.62 + 3px tam beyaz kenar | alfa 0.34 + 2.5px %95 |
| 2 | Boş hücreler grafik kâğıdı gibiydi | 1px altın kenar + 3 gölge | kenarsız tek radyal dolgu |
| 3 | Mobilde kubbe kırpılıyordu | sahne 190px | 206px / 224px |

**Eleştiri modelinin sınırı:** CSS değerlerini göremediği için var olan
kuralları "ihlal" olarak raporluyor (gölge rengi, gradyan açısı, buton
boyutu). Bu yüzden **her bulgu kodla doğrulanmadan uygulanmaz.**
Doğrulama yöntemi: `Select-String` ile CSS grep + tarayıcıda `getComputedStyle`.

---

## 5. Teknik taraf — `PERF.md`

Model: **glm-5.3**, 742 satır, 11 bölüm.

Kapsam: performans bütçesi, sprite LOD, DOM karo optimizasyonu, canvas efekt
havuzu, 500 düğümlü harita sanallaştırması, animasyon bütçesi, bellek/sızıntı,
yükleme stratejisi, ölçüm planı, P0/P1/P2 öncelik tablosu.

**Shader yerine:** proje WebGL kullanmıyor, bu yüzden shader istekleri
CSS/canvas teknikleriyle karşılandı (LOD, ring buffer, composite-only animasyon).

### Uygulanan P0 maddeler

| Madde | Kazanç | Doğrulama |
|---|---|---|
| **Sprite LOD** — DPR'a göre 128/176/220 px | sprite ~%33 küçük | DPR 1.07 → 128px, 74 KB, 0 bozuk |
| **Efekt döngüsü** — sekme gizlenince rAF durur | arka planda CPU ≈ 0 | `visibilitychange` bağlandı |
| **Jöle/boş hücre** — görsel gürültü azaltıldı | okunabilirlik | ekran görüntüsü |

Kalan P0/P1 maddeleri (karo geri dönüşüm havuzu, harita sanallaştırma,
WebP dönüşümü) `PERF.md` §10'da sıralı; her biri bağımsız uygulanabilir.
