# BAKLAVA CRUSH — GÖRSEL STİL REHBERİ

Sürüm 1.0 · 16.11.2026
Bu belge tüm görsel üretimin tek kaynağıdır. CSS, canvas2d ve SVG ile uygulanamayan hiçbir kural önerilmez.

---

## 0. PROJE ÖZETİ

| Öğe | Değer |
|---|---|
| Oyun | Baklava Crush — 500 bölümlük Türk tatlıları temalı match-3 |
| Platform | Tarayıcı + iOS (Capacitor) |
| Teknoloji | Saf HTML/CSS/JS. Tahta: DOM + CSS. Efektler: canvas2d |
| Yasak teknoloji | WebGL, shader, harici render motoru |
| Tema | Osmanlı sarayı: beyaz mermer + altın + gümüş + pastel |
| Tatlı görselleri | Kullanıcının 7 adet gerçek 3D render fotoğrafı (şeffaf PNG) |
| Harita | 10 dünya × 50 bölüm; SVG siluet sahneler; kıvrımlı altın mermer yol |
| Referans ekran | 375×667 px taban; raster asset @2x üretilir |

---

## 1. DEĞİŞMEZ KURALLAR

1. **Tatlı görselleri sabittir.** 7 adet mevcut PNG dışında tatlı üretilmez, AI ile çizilmez, filtre veya renk tonu uygulanmaz. Bu bir değişmez kısıttır.
2. **Tek ışık kaynağı:** sol üstten, 135° ekseni, sıcak beyaz `#fff6d6` (255,246,214). Tüm gradyan, gölge ve parlama bu eksene uyar.
3. **Metal asla düz renk değildir.** Her metal yüzey `--foil-gold` / `--foil-silver` gradyanı ile çizilir ve çift yönlü metal kuralına uyar (bkz. 2.4).
4. **Gölgede saf siyah (`#000`) yasaktır.** Gölge, ortam renginin koyusudur; alpha `.28–.38` (bkz. 2.6).
5. **Sahne sanatında 12 px altı detay çizilmez.** Çizgi kalınlığı en az 2 px.
6. **Hareket bütçesi sabittir:** eşzamanlı dekoratif animasyon ≤ 3, tahta başına efekt ≤ 26, global parçacık ≤ 140 (bkz. 6.3).
7. **Dokunma hedefi minimum 44×44 px.**
8. Bu rehber mevcut CSS değişkenleriyle çakışırsa CSS değişkeni kazanır; `--gold` vb. değerler değiştirilmez.

---

## 2. RENK SİSTEMİ

### 2.1 Temel jetonlar

| Jeton | Değer | Kullanım |
|---|---|---|
| `--gold` | `#c9a227` | Ana metal tonu: kenarlar, aksan çizgileri, harita yolu |
| `--gold-bright` | `#e8c766` | Metal parlama durakları |
| `--gold-deep` | `#8a6812` | Metal gölge durakları, buton basma gölgesi |
| `--gold-soft` | `#f7e9bb` | Altın zemin üstü hafif dolgu, seçili hâl |
| `--silver` | `#b7c0cc` | Gümüş gövde tonu |
| `--silver-bright` | `#eef2f8` | Gümüş parlama durakları, kart gövdesi |
| `--silver-deep` | `#79848f` | Gümüş gölge durakları |
| `--pearl` | `#fcfcfe` | Ana zemin |
| `--pearl-2` | `#f4f6fa` | İkincil zemin, panel |
| `--pearl-3` | `#e9edf4` | Bölücü, çukur yüzey |
| `--ink` | `#2e3440` | Ana metin |
| `--ink-soft` | `#59616f` | İkincil metin |
| `--ink-faint` | `#8a929e` | Pasif / devre dışı metin |

### 2.2 Kullanım oranları

Her ekran bu dağılıma uyar (alan yüzdesi, metin hariç):

| Katman | Pay | Renkler |
|---|---|---|
| Nötr | %60 | `--pearl`, `--pearl-2`, `--pearl-3`, mermer 3 tonu (bkz. 4.2) |
| Pastel | %25 | Dünya ana + ikincil renk (bkz. 2.3) |
| Metal | %15 | `--foil-gold`, `--foil-silver`, `--gold` kenarlar |

Tahta ekranında nötr pay %70'e çıkar; pastel %20, metal %10'a iner (oyun okunabilirliği).

### 2.3 Dünya paletleri

Her dünya iki aksan tanımlar: `--world-accent`, `--world-accent-2`.
Sahne zemini = `--pearl` + dünya aksanının %12–16 opaklık katmanı.
Aksan kuralları: doygunluk ≤ %55, açıklık %55–75 (pastel aralık). 5. dünya üç aksanlı tek istisnadır.

| # | Dünya | Bölüm | `--world-accent` | `--world-accent-2` | Sahneler |
|---|---|---|---|---|---|
| 1 | Saray Bahçesi | 1–50 | `#6fbfb0` turkuaz | `#8fae7a` yeşil | Mermer havuz, gül, servis |
| 2 | Baklava Avlusu | 51–100 | `#9db85e` fıstık yeşili | `#d9a441` bal | Fıstık bahçesi, şerbet çeşmesi |
| 3 | Künefe Bahçesi | 101–150 | `#d97e3f` kızıl-turuncu | `#f3e4c8` krem | Kadayıf katmanları, peynir |
| 4 | Şerbetli Tatlılar Çarşısı | 151–200 | `#d99a8f` gül kurusu | `#c9822e` kehribar | Tulumba, revani, lokma tezgâhları |
| 5 | Lokum ve Helva Sarayı | 201–250 | `#e8b4c8` pembe | `#b4a4d4` lila (+ `#a4c8ae` yeşil) | Lokum vitrinleri, helva kütlükleri |
| 6 | Sultan Sofrası | 251–300 | `#c9a227` altın | `#7c2a35` bordo | Altın tabaklar, ziyafet sofrası |
| 7 | İstanbul Sarayları | 301–350 | `#2c4a6e` lacivert | `#5fb8c9` turkuaz | Boğaz, yalı, köprü |
| 8 | Şekerleme Diyarı | 351–400 | `#f2b8c6` pembe | `#a8ddd0` mint | Şeker kuleleri |
| 9 | Harem Bahçeleri | 401–450 | `#c9374a` lale kırmızısı | `#45b5bf` turkuaz | Lale tarhları, çini duvar |
| 10 | Büyük Sultan Sarayı | 451–500 | `#c9a227` altın | `#f2ecdc` fildişi | Ulu kubbe, final töreni |

### 2.4 Metal kuralları

- Her metal yüzey **çift yönlüdür**: gövde + kenar iki farklı metal taşır.
- Varsayılan eşleşme: gümüş gövde (`--foil-silver`) + altın kenar/aksan (`--gold`).
- Ters eşleşme (altın gövde + gümüş aksan) yalnızca birincil aksiyon butonu ve ödül ikonlarında.
- Altın kenar kalınlığı: UI `1px`, harita yolu `2px`, kutlama çerçevesi `3px`.
- Metal, ekranın en fazla %15'ini kaplar (bkz. 2.2). Metal dolgu asla düz renk değildir.

### 2.5 Yasaklar

- Düz tek renk metal dolgu (`#c9a227` veya `#b7c0cc` gradyansız yüzey).
- Doygunluk > %80 olan rengin ekranın %2'sinden büyük alan kaplaması.
- `#000` gölge ve `#000` metin. `#fff` yalnızca specular ve iç highlight olarak kullanılır.
- Neon renkler: doygunluk ≥ %85 renk yalnızca ≤ 16 px çaplı vurgu noktasında.
- Tek yüzeyde 2'den fazla parlama noktası (bkz. 4.4).
- Yeni tatlı üretimi, AI tatlı çizimi, mevcut PNG'ye filtre.

### 2.6 Gölge rengi kuralı

- Formül: gölge rengi = zeminle aynı hue, doygunluk −15 puan, açıklık %30, alpha `.28–.38`.
- Nötr zemin varsayılanı: `rgba(90,102,120,.32)` (`#5a6678`).
- Dünya sahnesinde gölge, dünya aksanının koyusundan alınır. Örnek: 7. dünya → `rgba(44,74,110,.35)`.
- Uygulama: `box-shadow: 0 6px 16px rgba(90,102,120,.32)` (bkz. 4.5).

---

## 3. SİLÜET KURALLARI (SVG SAHNELER)

### 3.1 Katman ve opaklık

Sahne en fazla 4 derinlik katmanı içerir. Katmanlar arkadan öne:

| Katman | İçerik | Opaklık |
|---|---|---|
| 1 | Arka gökyüzü (gradyan zemin) | 1.0 |
| 2 | Uzak tepeler / uzak siluet | 0.75 |
| 3 | Ana yapı (kubbe, minare, revak, köşk) | 0.5 |
| 4 | Ön plan bitki çerçevesi | 0.3 |

- Opaklık arkadan öne azalır: pastel suluboya derinlik; hafif ön plan oyun alanını kapatmaz.
- viewBox: sahne `1600×900` (16:9), harita panoraması `2100×900` (21:9).
- Yalnızca `fill` kullanılır; stroke gerekiyorsa ≥ 2 px.
- Sahne başına ≤ 120 path, dosya boyutu ≤ 60 KB.

### 3.2 Geometri oranları

| Öğe | Kural | İdeal |
|---|---|---|
| Osmanlı kubbesi | Tepe yüksekliği = taban yarıçapı × 1.15–1.35 | 1.25 |
| Kubbe alemi (tepe süsü) | Yükseklik 12–18 px, taban genişliği ≤ 6 px | — |
| Minare gövdesi | Yükseklik / çap = 18–22 | 20 |
| Minare şerefesi | Genişlik = gövde çapı × 1.6–1.8 | 1.7 |
| Minare külahı | Yükseklik = gövde çapı × 2–2.5 | 2.2 |
| Sivri kemer | Tepe noktası = kenar (ayak) yüksekliği × 1.4; yay merkezi açıklığın %20'si kadar içeri kaydırılır | — |

### 3.3 Bitki formları

- Yaprak asla düz üçgen değildir. Her yaprak 2 kübik bezier (`C`) ile çizilir.
- Yaprak uzunluğu L; genişlik `0.35–0.5 × L`; kontrol noktaları L'nin %40'ı mesafede dışa taşar.
- Ağaç tacı: 3–7 yaprak kümesinden oluşur; tek küme ≤ 5 yaprak.

### 3.4 Detay eşiği

- SVG sahnede en kısa kenarı 12 px'ten küçük hiçbir ayrıntı çizilmez (pencere, korkuluk dişi, saçak).
- Küçük öğeler ya atılır ya da tek sade forma indirilir (örn. pencere ızgarası tek dikdörtgen).
- Çizgi / şerit kalınlığı ≥ 2 px.

---

## 4. IŞIK VE MALZEME

### 4.1 Işık kaynağı

- Tek kaynak: sol üst; eksen 135° (CSS `linear-gradient(135deg, …)` yönü ile aynı).
- Renk: `#fff6d6` (255,246,214), sıcak.
- Tüm gradyanlar 135°; tüm specular/parlamalar sol üst kadrandadır. İkinci ışık kaynağı yok.

### 4.2 Mermer

| Ton | Değer | Pay |
|---|---|---|
| Açık | `#fdf8ec` | %50 |
| Orta | `#efe4cb` | %30 |
| Gölge | `#d9c8a6` | %20 |

- Damar: ≤ 4 adet/yüzey, kalınlık 1–2 px, renk `#cbb890`, opaklık `.30`, kıvrımlı bezier.
- Mermer yüzeyde specular yok; parlaklık yalnız kenar highlight (1 px, `#fff`, opaklık `.4`).

### 4.3 Altın ve gümüş

- Altın = `--foil-gold`, gümüş = `--foil-silver`; açı daima 135°.
- Durak konumları kilitlidir (6 durak, 4 benzersiz ton, 5 geçiş):
  `0% #fff6d6 · 22% #e8c766 · 45% #c9a227 · 62% #8a6812 · 82% #e8c766 · 100% #fff6d6`
- Gümüş aynı yapıyı `#ffffff / #e7ecf3 / #b7c0cc / #79848f / #dfe6ef / #ffffff` ile izler.
- Durak konumu veya açı değiştirilmez; yalnızca yüzey boyutu değişir.

### 4.4 Cam / şeker malzemesi

- İç ışıma: merkezden `rgba(255,255,255,.60)`, yarıçap yüzeyin %45'i, kenara doğru söner.
- Specular: 1 adet, sol üst kadran, çap yüzey genişliğinin %15–20'si, `#fff`, opaklık `.85`.
- Toplam parlama sayısı ≤ 2 (iç ışıma + 1 specular). 3. parlama yasak.

### 4.5 Gölge (tüm yüzeyler)

- Offset `(0, 6px)`, blur `12–18 px`, opaklık `.28–.38`, renk kuralı 2.6.
- Standart: `box-shadow: 0 6px 16px rgba(90,102,120,.32)`.
- Tatlı PNG'lerine yalnızca `filter: drop-shadow(0 6px 14px rgba(90,102,120,.30))` uygulanır; başka filtre yok.

---

## 5. TİPOGRAFİ VE UI

### 5.1 Tip ölçeği

| Rol | Font | Boyut / satır | Ağırlık | Renk |
|---|---|---|---|---|
| H1 başlık | Palatino Linotype, Book Antiqua, serif | 28 / 1.2 | 700 | `--foil-gold` gradyan metin |
| H2 başlık | aynı | 22 / 1.25 | 700 | aynı |
| H3 başlık | aynı | 18 / 1.3 | 700 | aynı |
| Gövde | Trebuchet MS, Segoe UI, sans-serif | 16 / 1.5 | 400 | `--ink` |
| İkincil metin | aynı | 14 / 1.4 | 400 | `--ink-soft` |
| Etiket / caption | aynı | 13 / 1.4 | 600 | `--ink-soft` |

- En küçük metin 12 px. Başlık letter-spacing `0.5px`.
- Gradyan başlık uygulaması:
  `background: var(--foil-gold); -webkit-background-clip: text; color: transparent; filter: drop-shadow(0 1px 0 rgba(255,255,255,.9));`
  (1 px beyaz alt kenar = beyaz gölge.)

### 5.2 Dokunma hedefleri

- Minimum 44×44 px (iOS HIG); önerilen 48×48 px.
- Hedefler arası boşluk ≥ 8 px. Jeton hücresi ≥ 44×44 px.

### 5.3 Buton

- Gövde: `--foil-gold`, radius `12px`, min yükseklik `48px`, yatay padding `24px`.
- İç üst highlight: `inset 0 1px 0 rgba(255,255,255,.55)`.
- Basma gölgesi: `0 6px 0 #8a6812` (sert, `--gold-deep`).
- Dış gölge: `0 12px 18px rgba(90,102,120,.32)`.
- Tam CSS: `box-shadow: inset 0 1px 0 rgba(255,255,255,.55), 0 6px 0 #8a6812, 0 12px 18px rgba(90,102,120,.32);`
- Metin: `--ink`, ağırlık 700, 16 px.
- `:active` → `transform: translateY(6px)`; basma gölgesi `0 0 0 #8a6812`; geçiş 120 ms (mikro, bkz. 6.1).

### 5.4 Kart

- Gövde: `--foil-silver`; kenar: `1px solid var(--gold)`.
- İç çerçeve: `inset 0 0 0 3px rgba(255,255,255,.85)`.
- Radius `12px`, padding `16px`, dış gölge standart (bkz. 4.5).

### 5.5 Köşe yarıçapı ölçeği

`8px` chip · `12px` buton/kart · `20px` panel/modal · `999px` hap.

---

## 6. HAREKET (ANİMASYON) KURALLARI

### 6.1 Süre ölçeği

| Ölçek | Süre | Kullanım |
|---|---|---|
| Mikro | 120 ms | Buton basışı, seçim işareti, hover |
| Kısa | 220 ms | Jeton seçimi, panel aç/kapa, ipucu |
| Orta | 380 ms | Jeton düşüşü, eşleşme kaybolma, kart geçişi |
| Kutlama | 700 ms | Bölüm sonu, kombo, ödül |

Bu dört değer dışında süre kullanılmaz.

### 6.2 Yumuşatma

- Tek eğri: `cubic-bezier(.22,.9,.3,1.15)` — hafif taşma, %8–12 overshoot.
- `linear` ve `ease` kullanılmaz.

### 6.3 Eşzamanlılık bütçeleri (mobil ısınma sınırı)

| Tür | Sınır |
|---|---|
| Dekoratif / sürekli animasyon (sahne, UI süsü) | Ekranda aynı anda ≤ 3 |
| Tahta mekanik efekti (düşüş, patlama) | Tahta başına ≤ 26 |
| Parçacık | Global ≤ 140 |

- Parçacık ömrü 380–700 ms, boyut 4–12 px (12 px eşiği yalnızca sahne sanatı için geçerlidir).

### 6.4 Sürekli animasyonlar

- Döngü süresi 1.6–2.6 sn.
- Nabız: `scale 1.00 → 1.03`. Işıltı: `opacity .90 → 1.00`.
- `prefers-reduced-motion: reduce` → sürekli animasyonlar ve parçacıklar tamamen kapalı; süreli geçişler ≤ 120 ms; kutlama statik kareye iner.

---

## 7. GÖRSEL ÜRETİM PROMPT ŞABLONU (IMAGE AI)

Yalnızca sahne fonu, harita silueti, UI süsü ve doku (mermer) üretilir. Tatlı asla prompt'a girmez (bkz. 1/1).

### 7.1 Şablon (İngilizce, sabit sıra)

```
[SUBJECT], [COMPOSITION], single warm key light from top-left at 135°,
color (255,246,214), soft ambient shadows, palette [PALETTE HEX],
soft painterly mobile game background, ottoman palace architecture,
white marble, gold and silver accents, pastel colors, clean readable silhouettes,
no text, no watermark, no logo, no sweet, no dessert, no food close-up,
no harsh shadows, no neon, not oversaturated, no plastic 3d render look
```

| Slot | Kural |
|---|---|
| SUBJECT | Yapı, bitki, sahne; tatlı yok |
| COMPOSITION | Kadraj ve yerleşim (örn. "wide establishing shot, fountain right third") |
| LIGHTING | Sabit blok; değiştirilmez |
| PALETTE HEX | En fazla 5 hex; 2.1 ve 2.3 jetonlarından |
| STYLE | Sabit blok; değiştirilmez |
| NEGATIVE | Sabit yasak listesi; değiştirilmez |

### 7.2 Yasak kelimeler (negative)

`text`, `watermark`, `logo`, `sweet`, `dessert`, `food close-up`, `harsh shadows`, `neon`, `oversaturated`, `3d render plastic`

### 7.3 Çözünürlük ve oran

| Amaç | Oran | @1x | @2x |
|---|---|---|---|
| Harita panoraması | 21:9 | 2100×900 | 4200×1800 |
| Dünya fonu | 16:9 | 1600×900 | 3200×1800 |
| UI süs | 1:1 | 512×512 | 1024×1024 |

### 7.4 Örnek (Dünya 2 — Baklava Avlusu)

```
pistachio grove courtyard with marble syrup fountain and arched arcade,
wide establishing shot, fountain right third, arcade framing the left edge,
single warm key light from top-left at 135°, color (255,246,214),
soft ambient shadows, palette #9db85e #d9a441 #fdf8ec #efe4cb #c9a227,
soft painterly mobile game background, ottoman palace architecture,
white marble, gold and silver accents, pastel colors, clean readable silhouettes,
no text, no watermark, no logo, no sweet, no dessert, no food close-up,
no harsh shadows, no neon, not oversaturated, no plastic 3d render look
```

---

## 8. KALİTE KONTROL LİSTESİ

Her ekran / asset teslim edilmeden önce doldurulur. Tüm cevaplar "Evet" olmalıdır.

| # | Kontrol | Evet/Hayır |
|---|---|---|
| 1 | Tatlı görselleri 7 sabit PNG; yeni tatlı ya da filtre yok | ☐ |
| 2 | Tüm gradyanlar 135°; ışık tek ve sol üstten `#fff6d6` | ☐ |
| 3 | Her metal yüzey gradyanlı ve çift metalli; düz metal dolgu yok | ☐ |
| 4 | Gölge `rgba(90,102,120,.28–.38)` türevi; `#000` yok; offset (0,6px), blur 12–18 px | ☐ |
| 5 | Sahne ≤ 4 katman; opaklık 1.0 / 0.75 / 0.5 / 0.3 | ☐ |
| 6 | Kubbe 1.15–1.35, minare 18–22, kemer ×1.4 oranlarında | ☐ |
| 7 | 12 px altı sahne detayı yok; çizgi ≥ 2 px | ☐ |
| 8 | Dokunma hedefleri ≥ 44×44 px | ☐ |
| 9 | Dekoratif animasyon ≤ 3, tahta efekti ≤ 26, parçacık ≤ 140 | ☐ |
| 10 | `prefers-reduced-motion`'da sürekli animasyon ve parçacık kapalı | ☐ |
