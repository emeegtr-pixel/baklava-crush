# Baklava Crush — Ana Menü + 10 Harita Promptları

Referans görselin dili: **stylized 3D, mobil casual key-art, altın + pastel, kıvrımlı altın yol, dev tatlı heykelleri, Osmanlı silüeti.**
Aşağıdaki promptlar Midjourney / Flux / GPT-Image / Ideogram ile çalışacak şekilde İngilizce yazıldı; isimler ve UI Türkçe kalıyor.

---

## 0. Ortak "STYLE LOCK" (her promptun sonuna ekle)

```
hyper-detailed stylized 3D render, mobile casual game key art, glossy candy-like
materials, subsurface sheen, sparkling highlights, soft global illumination,
volumetric god rays, warm golden-hour light, pastel sky with fluffy clouds,
cinematic depth of field, rich saturated color, clean readable silhouettes,
no text, no letters, no numbers, no UI, no watermark
```

**Negative prompt (MJ: `--no ...`, SD/Flux: negative alanı):**

```
text, letters, numbers, watermark, logo, ui, buttons, hud, blurry, low contrast,
muddy colors, photorealistic people, distorted architecture, extra minarets,
cluttered foreground, harsh black shadows
```

> **Önemli:** AI sayı/yıldız yazmayı beceremez. Promptta "boş altın madalyon" iste, **1..N numaralarını ve 3 yıldızı oyun kodunda bas** (`map.js` zaten SVG ile çiziyor).

---

## 1. ANA MENÜ / HARİTA EKRANI PROMPTU

### Uzun versiyon (16:9 — referans görselin aynısı)

```
Mobile casual game map screen background, Ottoman Istanbul sweets wonderland,
ultra-detailed stylized 3D render, warm golden-hour sunlight, soft pastel blue sky
with fluffy cumulus clouds and circling seagulls.

A wide winding golden marble path snakes in a smooth S-curve from the bottom center
of the frame up to a grand white marble mosque-palace complex crowning a hill:
one huge central dome, cascading smaller domes, slender minarets with crescents,
hazy blue distance. The path is lined with carved marble balustrades and ornate
golden lanterns glowing warm.

Left foreground: an ornate golden Ottoman kiosk with red velvet curtains and brass
lanterns, and a giant tray of pistachio baklava stacked in neat glossy rows.
Right foreground: a towering golden nest of künefe with melted cheese and crushed
pistachios on a marble plinth, and a plate of syrup-glossy tulumba on a
red-and-white striped candy cart. Rose-pink blossom trees, tall cypress trees,
bowls of green pistachios.

Mid-ground: an arched marble bridge over a turquoise fountain pool with sparkling
water jets, cascading terraced fountains behind it. Pink and white flowers along
the path edges. Fluffy white clouds drift across the very bottom of the frame.

Along the path: eight empty round gold medallion platforms with beveled rims,
evenly spaced along the curve, blank surfaces, no numbers. Generous empty sky in
the top-left and top-right corners for UI.

hyper-detailed stylized 3D render, mobile casual game key art, glossy candy-like
materials, subsurface sheen, sparkling highlights, soft global illumination,
volumetric god rays, cinematic depth of field, rich saturated color, clean readable
silhouettes, no text, no letters, no numbers, no UI, no watermark
```

Parametre önerisi (Midjourney): `--ar 16:9 --style raw --v 7 --s 250`
(Flux/GPT-Image: "wide 16:9")

### Kısa versiyon (tek paragraf, GPT-Image / Ideogram için)

```
Stylized 3D mobile game map screen: a winding golden marble path S-curving from
bottom to a white domed Ottoman palace on a hill, pistachio baklava tray under a
golden kiosk on the left, giant künefe nest on the right, turquoise fountain pool
and arched marble bridge, cypresses and pink blossoms, eight blank gold medallion
platforms along the path, pastel sky, golden-hour light, glossy candy materials,
no text, no numbers, no UI, 16:9
```

### Dikey (9:16 — mobil gerçek ekran)

Aynı prompt + şu değişiklikler:

```
portrait 9:16 composition, camera pulled back and tilted down, path enters from the
bottom edge and fills the lower two thirds, palace skyline in the top third,
left/right heroes cropped at the edges, large empty sky band at the top for the HUD
```

---

## 2. ANA MENÜ UI YERLEŞİMİ (kodda üstüne binecek katman)

| Bölge | İçerik | Not |
|---|---|---|
| Sol üst | Yuvarlak altın çerçeveli profil avatarı | 96–110 px |
| Üst orta-sol | ❤️ 5 → "Dolu" + altın `+` butonu | kalp/altın barı aynı yükseklik |
| Üst orta | 🪙 300 + altın `+` butonu | |
| Sağ üst | ⚙️ ayarlar + ✉️ gelen kutusu | yuvarlak altın butonlar |
| Yol | 1..N altın madalyon + 3 yıldız | `map.js` üretir |
| Bölge etiketi | Parşömen/altın plaka ("Topkapı Sarayı") | sol alt veya yol kenarı |

Üretim sırası: **1)** arka plan (yazısız) → **2)** UI katmanı kodda → **3)** AI'dan ayrıca buton/plaka asset'i istersen şeffaf PNG.

---

## 3. H�K�YE AKI�I (10 d�nya = 10 harita)

**Ana hat:** Saray mutfağının çırağı, büyük ziyafete hazırlanırken büyükannesinden kalan
**"Altın Tarif Defteri"**nin 10 sayfası dağılır. Her dünya bir sayfayı geri kazandırır;
10. sayfa finalde "Büyük Sultan Sofrası"nı kurar.

| # | Bölüm | Dünya | Hikâye görevi | Renk paleti | Oynanış dokunuşu |
|---|---|---|---|---|---|
| 1 | 1–50 | Saray Bahçesi | Çıraklık; ilk sayfa havuzda bulunur | nane yeşili, mermer, turkuaz | öğretici, 4 taş |
| 2 | 51–100 | Baklava Avlusu | Fıstık bahçesinden malzeme toplanır | bal, kehribar, fıstık yeşili | 5 taş, fıstık engeli |
| 3 | 101–150 | Künefe Bahçesi | Kadayıf telleri arasında sayfa | turuncu, bakır, kaymak beyazı | tel/jöle blokları |
| 4 | 151–200 | Şerbetli Tatlılar Çarşısı | Çarşıda şerbet yarışı | gül kurusu, pembe, altın | şerbet akışı / kilitli kutular |
| 5 | 201–250 | Lokum ve Helva Sarayı | Renkli lokum kuleleri, saray yolu | lila, mor, şeker pembe | renk değiştiren lokum |
| 6 | 251–300 | Sultan Sofrası | İlk büyük ziyafet provası | altın, krem, koyu ahşap | tepsi/tabak toplama |
| 7 | 301–350 | İstanbul Sarayları | Boğaz'dan saraya yolculuk | deniz mavisi, beyaz mermer | dalga / kayık mekaniği |
| 8 | 351–400 | Şekerleme Diyarı | Masalsı ara bölüm, sayfa pamuk şekerde | pembe, mint, pastel gökkuşağı | şeker bombası |
| 9 | 401–450 | Harem Bahçeleri | Lale ve çini bahçesinde son sınav | mor, lale kırmızısı, çini mavisi | lale patlatma |
| 10 | 451–500 | Büyük Sultan Sarayı | 10 sayfa birleşir, final ziyafeti | altın, kırmızı, gece moru | final + havai fişek |

---

## 4. HARİTA PROMPTLARI (her biri kendi ekranı)

> Hepsinin sonuna **STYLE LOCK** bloğunu ekle. Ortak sahne kuralı:
> *kıvrımlı altın yol + boş altın madalyonlar + tatlı heykelleri + silüet.*

### Harita 1 — Saray Bahçesi (1–50)
```
Ottoman palace garden map screen, serene training grounds. Marble reflecting pool
with a small fountain in the center, low cypress trees in perfect rows, white
marble colonnade with a modest domed pavilion, trimmed rose hedges, pomegranate
and pistachio bowls on stone ledges. A winding golden path loops around the pool,
six blank gold medallion platforms along it. Fresh mint-green and cream palette,
turquoise water, soft morning light, first golden recipe page glowing on a marble
pedestal.
```

### Harita 2 — Baklava Avlusu (51–100)
```
Pistachio orchard courtyard map screen. Endless rows of pistachio trees and
hanging green nut clusters, giant stacked baklava towers on gold plinths, a
honey-sherbet fountain pouring amber syrup, copper trays and pastry brushes,
wooden drying racks with layered yufka sheets. Golden winding path between the
towers, seven blank gold medallions. Honey-amber palette, warm afternoon sun,
dust motes in light beams.
```

### Harita 3 — Künefe Bahçesi (101–150)
```
Künefe garden map screen. Archways made of golden kadayıf threads, spinning
copper kadayıf drums, wheels of white cheese on marble stands, giant künefe nests
with pistachio crumble glowing hot, syrup pools reflecting orange light. Terraced
garden with shallow steps and brass braziers, winding golden path with eight blank
medallions. Copper, burnt orange and cream palette, sunset backlight, steam rising.
```

### Harita 4 — Şerbetli Tatlılar Çarşısı (151–200)
```
Ottoman street bazaar of syrupy desserts. Narrow cobbled market street with
red-and-white striped awnings, stalls of tulumba, şöbiyet and lokma, brass syrup
cauldrons, hanging lanterns, wooden crates of sugar and rose petals, a rose-pink
mosque with one minaret closing the vista. Golden winding path down the middle of
the street, seven blank medallions. Rose, pink and gold palette, lively warm
evening light, steam and confetti of powdered sugar.
```

### Harita 5 — Lokum ve Helva Sarayı (201–250)
```
Pastel lokum and helva palace map screen. Towers and arches built of translucent
jewel-toned Turkish delight cubes, stacked helva slabs dusted with sugar, floating
sugar-glass staircases, iridescent candy domes, a courtyard of purple and pink
crystal fountains. Winding golden path climbing between the candy towers, eight
blank medallions. Lilac, violet and candy-pink palette, dreamy twilight, glowing
internal light inside the lokum.
```

### Harita 6 — Sultan Sofrası (251–300)
```
Grand Ottoman banquet hall map screen. A very long polished table set with gold
plates, silver trays of assorted sweets, crystal sherbet glasses and candelabras,
ornate tiled walls, red carpet, huge chandelier dripping warm light, arched
windows showing the palace garden. Golden path running along the table's edge
between platters, seven blank medallions. Gold, cream and deep burgundy palette,
warm candlelight, rich reflections.
```

### Harita 7 — İstanbul Sarayları (301–350)
```
Bosphorus waterfront palace map screen. White marble waterside palace (yalı) with
carved balconies, a domed mosque skyline across the strait, seagulls, moored
caiques with striped sails, an arched stone bridge, cypress-lined promenade,
turquoise sea with sparkling ripples. Golden path along the shore and over the
bridge, eight blank medallions. Sea-blue, white marble and soft gold palette,
bright breezy daylight, hazy distant hills.
```

### Harita 8 — Şekerleme Diyarı (351–400)
```
Whimsical candy dreamland map screen. Cotton-candy cloud formations, lollipop
trees, macaron hills, chocolate rivers with caramel waterfalls, marshmallow
pavilions, a carousel of sugar candies, pastel rainbow arcs in the sky. Golden
path floating on candy clouds with eight blank medallions. Pink, mint and pastel
rainbow palette, magical soft light, sparkles and sugar dust in the air.
```

### Harita 9 — Harem Bahçeleri (401–450)
```
Ottoman harem courtyard garden map screen. Geometric tulip beds in red and white,
Iznik-tiled pavilion walls in cobalt blue, gilded kiosks with stained-glass
windows, a marble pool with a single jet, rose trellises, brass lanterns, silk
cushions on stone benches. Golden path winding through the tulips, eight blank
medallions. Violet, tulip-red and Iznik-blue palette, late-afternoon glow, petals
drifting in the air.
```

### Harita 10 — Büyük Sultan Sarayı (451–500)
```
Grand final imperial palace map screen. Monumental golden-domed throne hall
opening onto a terrace, ten ornate golden recipe pages levitating in a circle,
a colossal dessert banquet table, marble staircases with gold balustrades,
fireworks and golden confetti over the palace skyline, crescent moon and deep
violet night sky. Golden path climbing the stairs to a radiant crown-shaped
medallion at the very top, nine blank medallions below it. Gold, crimson and
midnight-violet palette, dramatic celebratory lighting.
```

---

## 5. Üretim ipuçları

1. **Tek seferde 3 varyant** üret, aynı seed'i koru → 10 harita birbirine "aynı oyun" gibi görünür.
2. Harita ekranlarında **kamera açısını sabit tut** (yukarıdan 25–35°, yol ekranın altından girsin), sadece sahne değişsin.
3. Bölge rengi zaten `data.js` içinde (`sky1`, `sky2`, `land`, `accent`) — prompt paletini bunlarla eşleştirdim, kodda gradient olarak da kullanabilirsin.
4. Yazı/numara/UI **asla** AI'ya yazdırılma; hepsi SVG/HTML katmanı.
5. Şeffaf PNG gerekenler (buton, parşömen plaka, madalyon, yıldız) için: *"single game UI asset, centered, isolated on plain white background, soft drop shadow, glossy gold, no text"*.
