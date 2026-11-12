# Baklava Crush — Tasarım Dokümanı

> Sarayın Büyülü Lezzetleri · 500 bölümlük Türk tatlıları temalı match-3
> Bu doküman oyunun mekaniğini, seviye tasarımını, denge algoritmalarını,
> joker mimarisini, **ödüllü reklam ekonomisini**, **beyaz–altın–gümüş görsel
> kimliğini** ve **efekt/ses kataloğunu** açıklar. Uygulama `js/` altındadır;
> burada anlatılan her kural orada koddur.

---

## 1. Vizyon

Geleneksel Türk tatlılarının 3D render görselleriyle oynanan, saray estetiğinde
bir match-3 oyunu. Beş bölge, 500 bölüm, dört hedef türü, altı joker, can ve
saray altını ekonomisi. Ton: sıcak, şen, "afiyet olsun" diyen bir oyun.

**Ekran dili (v2 — Altın & Gümüş):** Parlak beyaz/kırık beyaz mermer zemin,
gümüş tabanlı çerçeveler, altın varak işlemeler. Renkli tatlılar bu asil
zemin üzerinde "mücevher gibi" öne çıkar. Koyu gül tahta paneli kaldırıldı;
tahta artık sedefli açık bir tepsi.

| Katman | Palet |
|---|---|
| Zemin | `--pearl #fcfcfe`, `--pearl-2 #f4f6fa`, `--pearl-3 #e9edf4` |
| Altın | `--gold #c9a227`, `--gold-bright #e8c766`, `--gold-deep #8a6812`, `--gold-soft #f7e9bb` |
| Gümüş | `--silver #b7c0cc`, `--silver-bright #eef2f8`, `--silver-deep #79848f` |
| Metin | `--ink #2e3440`, `--ink-soft #59616f`, `--ink-faint #8a929e` |
| Metal folyo | `--foil-gold`, `--foil-silver` (135° çok duraklı gradyan) |

Kural: **her metal yüzey çift yönlüdür** — gümüş gövde + altın kenar (tahta
çerçevesi), gümüş kart + altın yazı (HUD, cüzdan). Düz/tek renk metal
kullanılmaz.

---

## 2. Temel Mekanikler

### 2.1 Taşlar (7 tatlı — yalnızca kullanıcının gerçek render'ları)

Oyun **sadece** `Tatlı` klasöründeki 7 render'ı kullanır: `1.jpeg`–`7.jpeg`.
Bunların dışında hiçbir taş, çizim veya fotoğraf yoktur. Her görsel damalı
zeminden arındırılıp şeffaf PNG olarak `assets/sweets/` altına işlenmiştir.

| Dosya | Tatlı | Renk / doku |
|---|---|---|
| `1.jpeg` → `baklava.png` | Baklava Dilimi | altın, kırk kat yufka |
| `2.jpeg` → `fistikEzmesi.png` | Fıstık Ezmesi | yeşil rulo |
| `3.jpeg` → `fistikLokum.png` | Fıstıklı Lokum | yeşil lokum küpü |
| `4.jpeg` → `kunefe.png` | Künefe | turuncu tel + kaymak |
| `5.jpeg` → `kestane.png` | Kestane Şekeri | karamel kahve |
| `6.jpeg` → `tulumba.png` | Tulumba Tatlısı | altın şerbetli halka |
| `7.jpeg` → `revani.png` | Revani | irmik + hindistan cevizi |

Bölgeye göre bu 7'nin 5–7'si tahtaya girer (tekrar etmeden, döngüsel seçim);
bölge 1–2'de 5, bölge 3'te 6, bölge 4–5'te 7 tür.

### 2.2 Özel taşlar

| Eşleşme | Doğan taş | Etki |
|---|---|---|
| 4'lü | Şerbetli Tatlı (çizgili) | tüm satır ya da sütunu siler |
| L/T biçimli 5'li | Sıcak Künefe (bomba) | 3×3 alanı **iki kez** patlatır |
| düz 5'li | Altın Tepsi (renk bombası) | değiştirildiği tatlının tüm kopyalarını siler |

İki özel taş takası her zaman geçerlidir; renk bombası + normal taş takası
o rengin tamamını süpürür. Özel taşlar zincinemez: patlama zinciri
`Board.expand` ile kuyrukta genişletilir.

### 2.3 Engeller

| Engel | Kural | Hamle maliyeti* |
|---|---|---|
| Pudra Şekeri (jöle) | üstündeki tatlı eşleşince kırılır; 2 katmanlısı iki kez | ~1.6 hamle/katman |
| Tarihi Zincir | tatlıyı kilitler; sadece o tatlı eşleşince çözülür | ~3.5 hamle/adet |
| Karamel Barikat | sabit hücre; komşu patlamalarla kırılır, 2 turda 1 yayılır | ~2.2 hamle/adet |
| Kaya Şekeri | sabit, 2 vuruş; yalnızca komşu patlamalarla kırılır | ~5.5 hamle/adet |
| Kaymak (malzeme) | en alt satırdan çıkarılır; yatay kaydırılabilir | ~9 hamle/adet |

\* Maliyetler `dev/sim.js` otomatik oyuncu simülasyonuyla ölçülmüştür; seviye
bütçesi bu değerlerle kurulur (bkz. §5).

**Karamel sınır kuralı:** yayılma, bölümün başlangıç karamel sayısını aşamaz
(`caramelMax`). Temizlenen geri büyür ama tahta asla başlangıçtan kötüye
gitmez — kontrolsüz çoğalma kaynaklı kayıplar imkânsızdır.

**Malzeme mekaniği:** orta sıralarda (2–4) ve orta sütunlarda doğar (kenar
sütun yatay eşleşme yoksunluğunda malzemeyi boğar). Yatay kaydırma her zaman
geçerli bir hamledir (dikey değil). **Şerbet momentumu:** malzemenin hemen
altı temizlenirse collapse sırasında bir kademe ekstra kayar — "altı boşalan
kaymak dibe akar" hissi.

---

## 3. Bölge Yapısı ve Zorluk Eğrisi

| Bölge | Bölümler | Ad | Tema |
|---|---|---|---|
| 1 | 1–50 | Saray Bahçesi | eğitim: puan → jöle → zincir → çift jöle + kaya → malzeme |
| 2 | 51–120 | Şerbet Odası | orta: engeller yerleşir, hamleler bölge sonunda daralır |
| 3 | 121–220 | Baklava Atölyesi | ciddi: karamel + malzeme, şekilli tahtalar |
| 4 | 221–350 | Kervansaray Yolu | ileri: çift katman, çoklu hedef, tahta faktörü tam etkin |
| 5 | 351–500 | Sultanın Sofrası | usta: süreli bölümler (her 7.), en dar bütçeler, final boss |

- Her **10. bölüm** kurukafalı "zor bölüm" (☠): bütçe `%4` daha dar, isim
  "· Kurukafa" uzantılı.
- **500. bölüm "Son Ziyafet"**: beş hedef türünün hepsi zorunlu, 36 hamle,
  tahtanın tüm engelleri bir arada.
- **Bölge eşikleri** (her bölgenin ilk 3 bölümü): kolay tahta havuzu
  (tam/elmas/kapı), hedef yoğunluğu `%20` indirimli, +2 hamle — yeni bölge
  soluklanma noktasıdır, duvar değil.

### Hedef türleri
1. **Puan** — her bölümde görünür (bordo: `hedef = hamle × 215 / tahtaFaktörü`)
2. **Pudra şekeri temizle** — kümelenmiş bölgeler halinde
3. **Zincir çöz / karamel temizle / kaya kır** — engel sayım hedefleri
4. **Malzeme düşür** — az renkli (5) tahtalarda
5. **Zamana karşı** (351+, her 7. bölüm) — yalnızca puan hedefi; süre
   105→60 sn, hedef `saniye × 68` (deneyimli oyuncu üretimi ~80 puan/sn)

### Yıldız eşikleri
`[hedef, hedef × 1.25, hedef × 1.55]` — 1 yıldız bölümü bitirmek, 3 yıldız
ustalık ister (simülasyonda akıllı oyuncu ortalaması hedefin ~1.3 katı).

---

## 4. İlk 50 Bölümün Şablonları

Elle tasarlanmıştır (`js/data.js` → `TEMPLATES`). Her satırın hamle sayısı,
§5'teki maliyet modeliyle hedef sayıları uyumlu kalibre edilmiştir.

| # | Hamle | Hedef Puan | Tahta | Renk | Görevler | Ek |  |
|---|---|---|---|---|---|---|---|
| 1 | 22 | 3000 | tam 8×8 | 5 | puan | — |  |
| 2 | 22 | 3200 | tam 8×8 | 5 | puan | — |  |
| 3 | 21 | 3400 | tam 8×8 | 5 | puan | — |  |
| 4 | 21 | 3600 | tam 8×8 | 5 | puan | — |  |
| 5 | 20 | 3800 | tam 8×8 | 5 | puan | — |  |
| 6 | 20 | 4000 | tam 8×8 | 5 | puan | — |  |
| 7 | 20 | 4200 | elmas 8×8 | 5 | puan | — |  |
| 8 | 19 | 4400 | tam 9×8 | 5 | puan | — |  |
| 9 | 19 | 4600 | tam 9×8 | 5 | puan | — |  |
| 10 | 19 | 4800 | tam 9×8 | 6 | puan | — |  |
| 11 | 20 | 3600 | tam 8×8 | 5 | jöle 10 | — |  |
| 12 | 20 | 3600 | tam 8×8 | 5 | jöle 11 | — |  |
| 13 | 20 | 3800 | tam 8×8 | 5 | jöle 12 | — |  |
| 14 | 20 | 3800 | tam 8×8 | 6 | jöle 13 | — |  |
| 15 | 20 | 3800 | elmas 8×8 | 6 | jöle 10 | — |  |
| 16 | 20 | 4000 | tam 8×8 | 6 | jöle 14 | — |  |
| 17 | 21 | 4000 | tam 9×8 | 6 | jöle 15 | — |  |
| 18 | 21 | 4200 | tam 9×8 | 6 | jöle 16 | — | ☠ |
| 19 | 22 | 4200 | çapraz 9×9 | 6 | jöle 10 | — |  |
| 20 | 24 | 4400 | çapraz 9×9 | 6 | jöle 12 | — | ☠ |
| 21 | 22 | 4000 | tam 8×8 | 6 | jöle 8, zincir 3 | zincir |  |
| 22 | 22 | 4000 | tam 8×8 | 6 | jöle 9, zincir 3 | zincir |  |
| 23 | 24 | 4400 | tam 8×8 | 6 | jöle 9, zincir 4 | zincir |  |
| 24 | 24 | 4400 | tam 9×8 | 6 | jöle 10, zincir 4 | zincir |  |
| 25 | 32 | 4400 | çapraz 9×9 | 6 | jöle 5, zincir 2 | zincir |  |
| 26 | 34 | 4600 | çapraz 9×9 | 6 | jöle 5, zincir 3 | zincir |  |
| 27 | 26 | 4600 | tam 9×9 | 7 | jöle 11, zincir 5 | zincir |  |
| 28 | 26 | 4600 | tam 9×9 | 7 | jöle 11, zincir 5 | zincir | ☠ |
| 29 | 34 | 4600 | kule 9×9 | 7 | jöle 5, zincir 3 | zincir |  |
| 30 | 34 | 4600 | kule 9×9 | 7 | jöle 6, zincir 3 | zincir | ☠ |
| 31 | 26 | 4600 | tam 8×8 | 6 | jöle 8 | çift kat |  |
| 32 | 28 | 5000 | tam 8×8 | 6 | jöle 8, kaya 2 | çift kat, kaya |  |
| 33 | 28 | 5000 | tam 9×8 | 6 | jöle 8, kaya 2 | çift kat, kaya |  |
| 34 | 36 | 5000 | kapı 9×8 | 6 | jöle 6, kaya 2 | çift kat, kaya |  |
| 35 | 36 | 5400 | kapı 9×8 | 7 | jöle 4, zincir 2, kaya 1 | çift kat, zincir, kaya |  |
| 36 | 30 | 5400 | elmas 9×9 | 7 | jöle 8, kaya 2 | çift kat, kaya |  |
| 37 | 30 | 5400 | elmas 9×9 | 7 | jöle 8, zincir 4 | çift kat, zincir | ☠ |
| 38 | 36 | 5400 | kumsaati 9×9 | 7 | jöle 4, kaya 2 | çift kat, kaya |  |
| 39 | 38 | 5800 | kumsaati 9×9 | 7 | jöle 4, zincir 2, kaya 1 | çift kat, zincir, kaya | ☠ |
| 40 | 32 | 5800 | tam 9×9 | 7 | jöle 10, zincir 3, kaya 2 | çift kat, zincir, kaya | ☠ |
| 41 | 20 | 3600 | tam 8×8 | 5 | jöle 6, malzeme 1 | — |  |
| 42 | 26 | 3800 | tam 8×8 | 5 | jöle 4, malzeme 1 | — |  |
| 43 | 22 | 4000 | tam 9×8 | 5 | jöle 6, zincir 2, malzeme 2 | zincir |  |
| 44 | 24 | 4200 | kapı 9×8 | 5 | jöle 6, malzeme 2 | — |  |
| 45 | 26 | 4400 | kapı 9×8 | 6 | jöle 4, kaya 1, malzeme 2 | kaya | ☠ |
| 46 | 32 | 4600 | yüzük 9×9 | 6 | jöle 4, zincir 2, malzeme 1 | çift kat, zincir |  |
| 47 | 34 | 4800 | yüzük 9×9 | 6 | jöle 4, kaya 2, malzeme 1 | çift kat, kaya |  |
| 48 | 34 | 5000 | tam 9×9 | 6 | jöle 4, zincir 2, malzeme 2 | çift kat, zincir | ☠ |
| 49 | 34 | 5200 | halka 9×9 | 6 | jöle 4, kaya 2, malzeme 1 | çift kat, kaya | ☠ |
| 50 | 40 | 6200 | tam 9×9 | 7 | jöle 4, zincir 2, kaya 2, malzeme 2 | çift kat, zincir, kaya | ☠ 👑 |

Tasarım ilkeleri:
- **Tek yeni mekanik/bant:** 1–10 puan, 11–20 jöle, 21–30 zincir, 31–40 çift
  jöle + kaya, 41–50 malzeme. Boss 50 hepsini birleştirir.
- **Dar tahta = az hedef + çok hamle:** çapraz/kule/kumsaati tahtalarında
  hedef sayıları düşer, hamle sayısı artar (örn. 25: 32 hamle, jöle 5).
- **Malzeme bölümleri az renk:** 41–49'da 5–6 renk — eşleşme sıklığı
  malzeme düşürmenin yakıtıdır.

---

## 5. 51–500 Üreteci: Hamle Bütçesi Modeli

Her bölüm tohumdan deterministik üretilir (`rng(n × 7919 + 13)`); aynı bölüm
her açılışta aynıdır. Üreticinin kalbi **maliyet tablosu + bütçe**dir:

```
maliyet(tür)   = { jöle: katman×1.6, zincir: 3.5, karamel: 2.2, kaya: 5.5, malzeme: 9 }
tahtaFaktörü   = { tam: 1.0, elmas: 1.3, kapı: 1.45, diğerleri: 1.6 }
örtüşme        = { 2 tür: ×0.85, 3 tür: ×0.74, 4+ tür: ×0.64 }
M (hamle)      = 20 + round(k×10) + boss+6 − zor−2        (k = bölge içi ilerleme 0→1)
diff           = 0.68 + k×0.25 + zor+0.04 − boss0.05      (bölge eşiğinde ×0.8, +2 hamle)
bütçe          = M × diff
hedefSayıları  = olasılıklarla seç → maliyet × örtüşme × tahtaFaktörü → bütçeye ölçekle
puanHedefi     = M × 215 / tahtaFaktörü + 1200            (dar tahtada kaskad küçülür)
```

**Minimum sayı koruması:** ölçekleme taban değerlerin altına inemez
(jöle ≥ 4, zincir ≥ 2...). Tabanlar bütçeyi aşıyorsa hedef türleri sırayla
bırakılır: malzeme → kaya → zincir. Böylece dar tahtada "imkânsız" bölüm
doğamaz; daha az türlü, yine de dolu bir bölüm doğar.

**Renk kısıtları:** malzemeli bölümlerde ≤ 5 renk; tahta faktörü ≥ 1.4 olan
dar tahtalarda ≤ 6 renk (eşleşme seçeneği kurumasın).

**Çift kat jöle** 260'tan sonra ve zor bölümlerde devreye girer — bölge 4'ün
ortasından itibaren standart.

**Karamel** 120'den sonra, **kaya** 120'den sonra, **malzeme** 140'tan sonra
seçilebilir; her biri olasılıkla (0.4–0.6) girer, böylece bölüm çeşitliliği
korunur.

---

## 6. Rastgele Düşme Dengesi Algoritması

`js/board.js` içindeki kurallar:

1. **Üçlü doğuş yasağı** — kurulum sırasında her hücre, sol ve üst komşuları
   aynı renkse yeniden renklenir (`_createsMatch`, 40 deneme güvenliği).
2. **Renk dengesi (`pickType`)** — her renk eşit pay almalı. Yeni taş
   seçilirken renk sayacı tutulur; bir renk ortalamanın **%40 üstündeyse**
   yeniden seçilir (en fazla 3 deneme). Ölçüm: 5–7 renkli tahtalarda
   idealden sapma **en çok 7.5 puan** (bölüm 1), tipik 3–6 puan.
   Bu, tasarım belgesindeki `weighted_random([12.5]*6)` kuralının
   pratik karşılığıdır — sabit ağırlık yerine **canlı sayaca** dayanır,
   böylece kaskad sonrası doğan taşlar da dengelenir.
3. **Kümelenmiş engel yerleşimi** — jöle/zincir 'all'/'random' kipinde 1–2
   tohum noktası etrafında kümelenir. Dağınık hedeflerin "temizlik kuyruğu"
   (son birkaç hücreye eşleşme isabet etmemesi) oyunu imkânsızlaştırır;
   kümeler tek eşleşmeyle birlikte kırılır. 'center' bitişik merkez blok,
   'half' bitişik alt bant verir.
4. **Segment bazlı yerçekimi** — her sütun, oynanabilir-olmayan hücreler ve
   sabit engellerle bölünür; her segment kendi içinde sıkışır, boşluğu
   üstten yeni tatlı doldurur.
5. **Şerbet momentumu** — malzemenin hemen altı boşaldıysa bir kademe ekstra
   kayar (§2.3).
6. **Ölü tahta garantisi** — hiç eşleşme kalmadıysa otomatik karıştırma
   (`shuffle`, 60 deneme); karıştırma hamle harcamaz, oyuncuya haber verilir.
7. **İpucu sistemi** — 7 sn hareketsizlikte ilk geçerli hamle vurgulanır
   (`findHint`), 2.8 sn'de bir yenilenir.
8. **Eşleşme tespiti** — satır/sütun taramasıyla "run" bulunur; 4'lü →
   çizgili (yön eşleşmenin yönüne dik), L/T → bomba, 5'li → renk bombası.
   Özel taşın doğacağı hücre, oyuncunun dokunduğu hücre önceliklidir.

---

## 7. Joker Entegrasyon Mimarisi

Altı joker (`js/data.js` → `BOOSTERS`) tek bir akış hattından geçer:

```
booster çubuğu tıklaması (app.js renderBoosters)
        │
        ▼
A.onBoosterClick(id)                          [game.js]
        ├─ kahve5 → useExtraMoves()           anında: +5 hamle / sürelide +20 sn
        ├─ tepsi  → useColorBomb()            tahtaya renk bombası yerleştir
        ├─ stok yok → openShop(id)             dükkân modalı (odaklı)
        └─ diğerleri → state.boosterMode = id  [hedef seçimi modu]
                │
                ▼
tahtaya dokunuş → handleTap → applyBoosterAt  [tahta koordinatına çevirir]
        ├─ kahve (yer değiştirici): iki komşu seç → attemptSwap(a, b, free=true)
        ├─ merdane: tek hücre → hitCell → runBooster({hücre})
        ├─ havan (3×3): clear kümesi → runBooster
        └─ şerbet (satır+sütun): clear kümesi → runBooster
                │
                ▼
runBooster(clear)  →  Board.expand(clear)     [özel taş zincirlerini de tetikler]
                →  resolveLoop(...)           [aynı kaskad/puan/efekt hattı]
                →  finishTurn                 [karamel yayılımı, bitiş kontrolü]
```

Tasarım ilkeleri:
- **Tek çözümleme hattı:** joker mi eşleşme mi fark etmez; her temizleme
  `resolveLoop`'tan geçer — puan, kaskad, hedef sayacı, efektler otomatik
  doğru olur.
- **`free=true` ayrımı:** Közde Kahve takası hamle harcamaz; diğer jokerler
  tur sayar (karamel yayılımı dahil).
- **Envanter ↔ dükkân:** stok sıfırsa joker düğünü dükkânı odaklı açar;
  satın alma `Saray Altını` ile (fiyatlar §8). Envanter `localStorage`'da
  kalıcı.
- **Ekstra Hamle Kahvesi** kayıp ekranında da sunulur (süreli bölümde
  "Ekstra Süre Kahvesi (+20 sn)"); kullanılırsa kaybedilen can iade edilir.

---

## 8. Ekonomi

| Kaynak | Kural |
|---|---|
| Can (kalp) | 5 adet; kayıpta −1; 30 dk'da 1 yenilenir. Cüzdanda **5 kalp dizisi** (dolu ♥ / boş ♡) + geri sayım |
| Can satın alma | 200 altın → 5 can; 60 altın → 1 can |
| Ödüllü reklam | can 0 iken **+1 can** (günde 10 hak), hamle bitince **+3 hamle** (bölüm başına 1) |
| Saray Altını | başlangıç 250; bölüm geçişinde `30 + yıldız×20 + zor25 + boss150` |
| Joker fiyatları | merdane 90, kahve 120, şerbet 150, havan 170, tepsi 200, kahve5 110 |
| Yıldız | bölüm başına 1–3; haritada düğüm üstünde ve bölge kartında toplanır |

Kayıt: `localStorage['baklavaCrash.v2']` (v1'den geçiş uyumlu).
Reklam kotası kayda `adDaily: { date, used }` olarak yazılır ve gün değişince
kendiliğinden sıfırlanır.

### 8.1 Ödüllü reklam (rewarded ads) mimarisi — `js/ads.js`

```
oyuncu tetikler
 ├─ can 0 → "Canın Tükendi!" modalı → [Reklam İzle · +1 Can]
 └─ hamle bitti → "Bir Çay Molası" → [Reklam İzle · +3 Ekstra Hamle]
        │
        ▼
Ads.rewardedLife(onDone) / Ads.rewardedMoves(onDone)
        │  kota kontrolü (can için günde 10; hamle için bölümde 1)
        ▼
play(kind)  → 30 sn'lik "saray reklamı" sahnesi
        │   sayaç + altın ilerleme çubuğu; son 5 sn'de tık sesi
        ▼
finish(kind) → kota tüketilir → ödül ekranı ("Bir Can Kazandın!")
        │  anlatıcı repliği: "Sarayın kapıları açıldı!"
        ▼
[Afiyet Olsun] → onDone()
        ├─ +1 can: addLife(1); can 0'dan geldiyse bölümü açar
        └─ +3 hamle: resumeWithExtra(3) — kaybedilen can iade, hamle eklenir
```

Tasarım kararları:
- **Gerçek ağ yok, sahne var.** Entegrasyon noktası tek: `Ads.rewarded*`.
  Gerçek bir SDK bağlanacağında yalnızca `play()` içindeki zamanlayıcı,
  `sdk.showRewarded(...)` çağrısıyla değiştirilir; kota/ödül mantığı aynı kalır.
- **`?adSecs=N` test kancası** (3–60 sn) reklam süresini kısaltır.
- **Ödül asla iptal edilemez yarı yolda.** Süre bitmeden modal kapanmaz
  (`Ads.stop()` yalnız haritaya dönüşte çağrılır ve ödül vermez).
- **Bölüm başına 1 kural:** `state.adMovesUsedFor` bölüm numarasını tutar;
  ikinci kayıpta düğme "Reklam ödülü bu bölümde alındı" olarak kilitlenir.
- **Can iadesi:** reklamla devam edilen turda kaybedilen can geri verilir;
  oyuncu cezalandırılmış hissetmez.
- **Günlük kota** oyuncuyu reklam yorgunluğundan korur ve altın harcamaya
  (200/60 altın) anlamlı bir alternatif bırakır.

---

## 9. Denge Simülasyonu (`dev/sim.js`)

Oyun motoru Node'da yüklenir; iki otomatik oyuncuyla (rastgele / hedef odaklı
"akıllı") bölüm kazanma oranları ölçülür. **Joker kullanılmaz** — ölçüm ham
zorluktur; gerçek oyuncu ipucu + joker + planlama ile bunun üzerindedir.

Son ölçüm (60 deneme/seviye):

| Seviye | Rastgele | Akıllı | Not |
|---|---|---|---|
| 1 | %100 | %100 | eğitim |
| 11 | %38 | %95 | jöle girişi |
| 20 | %20 | %38 | bant 1 sonu (çapraz) |
| 25 | %38 | %37 | zincir + çapraz |
| 30 | %27 | %52 | bant 1 zor finali |
| 41 | %25 | %100 | malzeme girişi (5 renk) |
| 55 | %20 | %78 | bölge 2 |
| 121 | %25 | %45 | bölge 3 başı |
| 170 | %38 | %75 | bölge 3 |
| 280 | %20 | %55 | bölge 4 |
| 400 | %30 | %77 | bölge 5 (malzemeli, 5 renk) |
| 450 | %2 | %8 | usta bölgesi (elmas + çift jöle) |
| 500 | %13 | %35 | **Son Ziyafet** — jokersiz alt sınır |

Eğri hedefi: bölge 1'de %90+ → bölge 5'te %20–40 (akıllı bot). Can ekonomisi
(5 can, 30 dk) bu eğriyle eşleşir: geç bölgelerde 2–4 deneme normaldir.

Çalıştırma: `node dev/sim.js [deneme] [seviyeler...]`

---

## 10. Efekt ve Ses Kataloğu

### 10.1 Görsel efektler (`js/fx.js`)

Tek canvas katmanı (`#board .fx-layer`), parçacık havuzu + halka + hüzme.
Her efekt kendi `kind`'ı ile çizilir.

| Tetik | Parçacıklar | Ses |
|---|---|---|
| 3'lü eşleşme | tatlıya özel kırıntı/yaprak/tel + **altın–gümüş yıldız simleri** + ışık hüzmesi | tatlı dokusuna göre çıtırtı/puf/şangır |
| 4'lü / 5'li (özel doğdu) | ışık halkası + altın hüzme + 7 yıldız simi | çan tınısı |
| Şerbetli tatlı (satır/sütun) | altın bant + **gümüş çekirdek bant**, 26 kıvılcım/sim | şerbet dalgası |
| Künefe bombası (3×3) | **fırın buharı, altın közler, fıstık tozu**, şok dalgası, 5 hüzme | patlama + çan |
| Zincir çözüldü | **gümüş halka kırıkları** + beyaz simler | gümüş şakırtısı |
| Pudra şekeri kırıldı | **toz bulutu** (yumuşak daireler) + beyaz sim | pudra pufu |
| Büyük kombo (≥3) | **varak konfeti yağmuru**, 1–3 havai fişek, tahta altın flaşı | darbuka+tef+kanun |
| Joker | hedefte patlama + çan | "küt" + zil |

Ek: `FX.flash()` tahtaya `.flash-gold` sınıfıyla 0.62 sn'lik altın ışık
yıkaması yapar. Parçacık sayısı tahta boyutuna göre ölçeklenir
(`tile/64`), böylece mobilde de akıcı kalır.

### 10.2 Ses paketi (`js/app.js` → `Sound`)

Tamamı Web Audio ile sentezlenir — dosya indirmesi yok, çevrimdışı çalışır.

- **note()** — osilatör + zarf; portamento (`slide`) ve çok noktalı perde
  eğrisi (`curve`) destekler (neyin hüzünlü kayması için).
- **noise()** — bant geçiren filtreli beyaz gürültü: kadayıf çıtırtısı,
  toz, şakırtı.
- **chime()** — üç kademeli çan (1568→2093→2637 Hz).
- **thud()** — darbuka gövdesi (120→48 Hz) + alçak geçiren gürültü.

| Olay | Sentez |
|---|---|
| Eşleşme | tatlı `shard` tipine göre: `gloss`→şangır cam, `petal`→yumuşak puf, `thread/flake/crumb`→çıtırtı, `pistachio/coconut`→tıkırtı |
| Özel taş doğdu | yükselen testere + çan |
| Zincir | yüksek geçiren gürültü + 2350 Hz tını |
| Pudra | alçak geçiren uzun gürültü + düşen 880 Hz |
| Zafer | darbuka vuruşları + tef + kanun arpeji + çan |
| Yenilgi | portamento'lu ney (1.3 sn) + ud tınıları + hafif nefes gürültüsü |
| Joker | "küt" + zil |
| Ödül | çan + 1046 Hz |

### 10.3 Nida — sözsüz, tok erkek vokal nidaları

Oyun **Türkiye pazarıyla sınırlı değil**, bu yüzden konuşan bir anlatıcı yok.
Türkçe (ya da herhangi bir dile bağlı) TTS kaldırıldı; yerine **her kültürde
aynı okunan sözsüz vokal nidalar** sentezleniyor.

Motor: `js/app.js` → `Nida` (eski `Narrator` adı geriye dönük takma ad olarak
duruyor). Tamamı Web Audio ile üretilir, dosya yok, çevrimdışı çalışır.

**Ses zinciri**
```
glottal testere osilatör (f0 100–140 Hz)
   ├─ 3 formant bandı (F1/F2/F3, Q 5.5–11)      → ünlü karakteri
   ├─ peaking 195 Hz +7 dB                       → göğüs rezonansı ("tok")
   ├─ triangle alt oktav (lowpass 420 Hz)        → gövde/ağırlık
   ├─ LFO ~5.1 Hz                                → insan sesi titremesi
   └─ lowpass 3.3 kHz                            → parlaklığı kırp
        ↓
   nefes gürültüsü ("h" girişi, highpass 700 + lowpass 2.6 kHz, kısa)
        ↓
   kuru (0.95) + yankı (convolver, lowpass 1.9 kHz, ıslak 0.26)
        ↓
   kompresör → lowshelf +5 dB @220 Hz → çıkış 0.45
```
Yankı impulse'ı alçak geçiren süzgeçle üretilir (1800 Hz), böylece saray
salonu hissi verir ama tiz cızırtı eklemez.

**Nida sözlüğü** (sözsüz — kelime değil, vokal)

| Anahtar | Okunuş | Kullanım |
|---|---|---|
| `hah` | "Hah!" | 4'lü/5'li eşleşme (kısa onay) |
| `ohh` / `oooh` | "Ohh!" / "Oooh!" | kombo beğenisi |
| `hmm` | "Hmm" | onaylayan mırıltı |
| `hoo` | "Hoo!" | güç vurgusu |
| `aha` | "Aha!" | reklam ödülü, keşif |
| `sigh` | "Hmm…" (uzun, düşen) | hamle bitti |
| — | "Ha-ha-haa!" | bölüm kazanıldı (yükselen üç hece) |
| — | "Hoo—haa!" | zor bölüm / boss (ağırbaşlı) |

**Spektrum hedefi (ölçüldü):** alt bant (<260 Hz) %49–59, orta %21–27,
tiz %12–19, "hava" (>2.6 kHz) %2–11. Yani göğüs ağırlıklı, tok bir tını.
Tepe seviye 0.32–0.43 (SFX'in altında kalır, müziği bastırmaz).

**Kurallar:** ses kapalıysa hiç üretmez; üst üste binmesin diye 0.7–1.4 sn
boşluk, aynı tür için 3.2 sn tekrar sınırı. Cüzdandaki 🗣 düğmesi nida sesini
açar/kapatır (`state.voice`). `dev/nida.html` her nidayı tek tek dinlemek için
bir laboratuvar sunar.

Ekranda beliren **yazılar** (floatText övgüleri) yerelleştirilebilir metin
olarak `D.shouts` içinde tutulur — ses tarafı sözsüz olduğu için her pazarda
aynı çalışır, yazıyı istenen dile çevirmek yeterlidir.

---

## 11. Gizli Bonus Bölümler ve Etiketler

### 11.1 "Sultan Sevgisi" gizli bölümleri

Her 50 bölümde bir, **o bölüm 3 yıldızla bitirilirse** açılan ödül bölümü.
Haritada dünya kapısının altında altın madalyon olarak görünür.

| Sonrası | Bonus kimliği | Ad |
|---|---|---|
| 50 | `b50` | Sultan Sevgisi · Gül Ziyafeti |
| 100 | `b100` | Sultan Sevgisi · Fıstık Şöleni |
| 200 | `b200` | Sultan Sevgisi · Şerbet Gecesi |
| 350 | `b350` | Sultan Sevgisi · Boğaz Sofrası |
| 500 | `b500` | Sultan Sevgisi · Ebedi Ziyafet |

Kural (`generateBonus`):
- Kaynak bölümün **tahtası ve engelleri** aynen kullanılır
- **Yalnızca puan hedefi** (`goals: { score }`) — engel hedefi yok, ödül bölümü
- `moves = kaynak + 4`, `target = kaynak × 1.22`
- Yıldız eşikleri cömert: `[hedef, +%12, +%28]`
- Ödül: **120 + yıldız × 40** saray altını (3 yıldızda 240)
- Yıldızlar ayrı havuzda (`state.bonusStars[bonusId]`), normal ilerlemeyi etkilemez
- Tekrar oynanabilir

Kilit açma: `onWin` içinde `stars === 3 && D.bonusFor(cur)` ise
`state.bonusUnlocked[bonusId] = true`, kazanma ekranında "Gizli bölüm açıldı"
satırı ve doğrudan oynatma düğmesi belirir.

### 11.2 "Altın Sultanlık" etiketi

3 yıldızla tamamlanan bölümün düğümü `.golden` sınıfı alır:
altın folyo arka plan, parlayan 🜲 taç rozeti, 2.6 sn'lik ışıltı animasyonu.
Haritada tek bakışta "bu bölümü kusursuz bitirdim" bilgisini verir.

### 11.3 Seviye JSON dışa aktarma

```powershell
node dev/export-levels.js          # levels-1-50.json + levels-500.json
node dev/export-levels.js 120 140  # belirli aralık
```

Çıktı her bölüm için: numara, ad, dünya, zorluk etiketi, hamle/süre, hedef,
yıldız eşikleri, **tahta maskesi**, tatlı paleti, hedefler, engeller ve tohum.
Ayrıca `worlds`, `sweets`, `boosters`, `bonusLevels` bölümleri — tasarım
dokümanı ve QA için tek dosyada tam tanım.

---

## 12. Hesap, Bulut Kayıt ve Game Center

### 12.1 Üç katmanlı kayıt
```
1) YEREL        localStorage  → her cihazda, çevrimdışı, her zaman
2) BULUT        /api/save + Redis → 8 haneli oyun kodu ile cihazlar arası
3) GAME CENTER  GKLocalPlayer + iCloud KV → Apple kimliğiyle otomatik
```
Alt katman her zaman çalışır; üst katmanlar opsiyoneldir. Bulut kapalıysa
oyun yerel kayda düşer, hiçbir şey bozulmaz.

### 12.2 Çakışma çözümü — "daha çok ilerleme kazanır"
İki cihaz farklı ilerlemedeyse hiçbiri ezilmez:

| Alan | Kural |
|---|---|
| level, unlocked, coins | **maks** |
| stars, best, bonusStars | seviye bazında **maks** (birleşim) |
| inventory | joker bazında **maks** |
| bonusUnlocked | **birleşim** |
| lives, lastLifeAt, adDaily, dailyGift, ses | **en yeni** kayıttan |

Örnek: A cihazı 40. bölüm 20 yıldız, B cihazı 60. bölüm 8 yıldız →
sonuç 60. bölüm + 28 yıldız.

### 12.3 Eşitleme tetikleyicileri
- `A.save()` sonrası 2.5 sn gecikmeli sessiz itme
- 60 sn'de bir tam eşitleme (pull → merge → push), sekme görünürken
- Sekme gizlenince son itme
- Profil rozetinde durum noktası: yeşil/sarı/kırmızı

### 12.4 Çevrimdışı taşıma
Hesap açmadan da cihaz taşınabilir: `exportCode()` base64 metin üretir,
`importCode()` aynı kodu çözer ve **birleştirir** (ezmez).

### 12.5 Game Center / iCloud (iOS)
Native eklenti `ios/App/App/GameCenterPlugin.swift`:
`authenticate`, `load`, `save`, `submitScore`, `showBoard`, `isAuthenticated`.
Kayıt `NSUbiquitousKeyValueStore` üzerinde (1 MB, Apple'ın önerdiği yol).
Puan formülü: `toplamYıldız×1000 + açılanBölüm×100 + puan/10`.

Gerekli Xcode yetkileri `App.entitlements` içinde hazır:
`com.apple.developer.game-center` ve `com.apple.developer.ubiquity-kvstore-identifier`.

### 12.6 Gizlilik
Sunucuya yalnızca **oyun ilerlemesi** ve **görünen ad** gider; e-posta/parola
yok. Kimlik istemcide üretilen 32 haneli rastgele anahtardır. Tam ayrıntı ve
App Store beyan tablosu `ACCOUNT.md` içinde.

---

## 13. Bulut kayıtta gizlilik

Hesap açıldığında sunucuya yalnızca **oyun ilerlemesi** ve **görünen ad**
gider — e-posta, telefon, parola istenmez. Kimlik, istemcide üretilen
32 haneli rastgele anahtardır; şifre yoktur, bu yüzden ele geçirilmesi
hâlinde yalnızca o oyun kaydına erişilebilir (ödeme bilgisi yok).

Silme: hesap penceresinden "Bu Cihazdan Çık" yerel bağlantıyı keser;
tam silme için `DELETE /api/save?id=<playerId>` ucu (opsiyonel) veya
destek e-postası kullanılır. Game Center verisi Apple tarafından yönetilir,
bizim sunucumuza kopyalanmaz.

---

## 14. Dosya Mimarisi

```
index.html            ekran iskeleti (harita + oyun + modal/toast)
js/data.js            tatlılar, bölgeler, ilk 50 şablon, 500 üreteci, metinler, jokerler
js/board.js           motor: maske, eşleşme, engeller, momentum, yerçekimi, karıştırma
js/render.js          sprite üretimi (fotoğraf + canvas), özel taş süslemeleri
js/fx.js              canvas efekt motoru (altın/gümüş sim, buhar, köz, konfeti)
js/ads.js             ödüllü reklam modülü (can + hamle, günlük kota)
js/app.js             UI çekirdeği: karolar, HUD, kalpler, cüzdan, kayıt, ses, anlatıcı
js/map.js             500 düğümlük Saray Haritası (yılan yol, bölge kartları)
js/game.js            akış: hamle, çözümleme, jokerler, kazanma/kaybetme, ekonomi
css/style.css         tema (beyaz mermer + gümüş taban + altın işleme)
assets/sweets/        işlenmiş şeffaf tatlı PNG'leri
dev/sim.js            zorluk dengesi simülatörü
dev/gen-template-table.js  bu dokümandaki şablon tablosunun üreticisi
dev/diag-ing.js       malzeme mekaniği izleme aracı
dev/sprites.html      sprite galerisi
dev/assets.html       işlenmiş varlık galerisi
docs/                 ekran görüntüleri (harita, oyun, reklam, efekt)
```
