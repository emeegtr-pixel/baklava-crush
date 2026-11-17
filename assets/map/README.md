# Harita Dünya Fonları

Bu klasör, saray haritasındaki her dünyanın **raster arka planını** barındırır.
Dosyalar eklendiği anda kod tarafında otomatik devreye girer; ek yapılandırma
gerekmez.

## Beklenen dosyalar

| Dosya | Dünya | Bölüm |
|---|---|---|
| `world-01.png` | Saray Bahçesi | 1–50 |
| `world-02.png` | Baklava Avlusu | 51–100 |
| `world-03.png` | Künefe Bahçesi | 101–150 |
| `world-04.png` | Şerbetli Tatlılar Çarşısı | 151–200 |
| `world-05.png` | Lokum ve Helva Sarayı | 201–250 |
| `world-06.png` | Sultan Sofrası | 251–300 |
| `world-07.png` | İstanbul Sarayları | 301–350 |
| `world-08.png` | Şekerleme Diyarı | 351–400 |
| `world-09.png` | Harem Bahçeleri | 401–450 |
| `world-10.png` | Büyük Sultan Sarayı | 451–500 |

## Teknik gereksinimler

- **Oran** 16:9, **çözünürlük** 1600×900 (@1x) veya 3200×1800 (@2x)
- Format: PNG (veya `.jpg` / `.webp` — uzantı `js/data.js` içinde güncellenmeli)
- Tek ışık kaynağı: sol üst 135°, `#fff6d6`; gölgede saf siyah yok
- Tatlı görseli **içermez** (VISION.md §1/1)

Prompt metinleri `art/prompts.json` içindeki `world-01-…` / `world-10-…`
girdilerinde hazırdır.

## Davranış

- Görsel **varsa**: `.world-hero-bg` katmanı boyanır, SVG siluet katmanı
  `mix-blend-mode: multiply` ile %55 opaklıkta doku olarak üstüne biner.
- Görsel **yoksa veya bozuksa**: `js/map.js` içindeki yükleme denetimi
  `.has-bg` sınıfını kaldırır ve sahne tam opaklıkta SVG siluetiyle görünür.
  Hiçbir görsel bozulma olmaz; konsolda yalnızca bir 404 kaydı kalır.

## Yeni dosya ekledikten sonra

```powershell
npx vercel --prod
```

`assets/` altı Vercel'de `max-age=31536000, immutable` ile önbelleklenir;
aynı dosya adıyla içerik değiştirirsen tarayıcı eski sürümü gösterebilir —
bu durumda adı `world-01-v2.png` yapıp `js/data.js` içindeki yolu güncelle.
