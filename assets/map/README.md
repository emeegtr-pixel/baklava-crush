# Harita Dünya Fonları

Bu klasör, saray haritasındaki her dünyanın **raster arka planını** barındırır.
Dosyalar eklendiği anda kod tarafında otomatik devreye girer; ek yapılandırma
gerekmez.

## Beklenen dosyalar

| Dosya | Dünya | Bölüm | Durum |
|---|---|---|---|
| `world-01.jpg` | Saray Bahçesi | 1–50 | ✅ hazır |
| `world-02.jpg` | Baklava Avlusu | 51–100 | ✅ hazır |
| `world-03.jpg` | Künefe Bahçesi | 101–150 | ✅ hazır |
| `world-04.jpg` | Şerbetli Tatlılar Çarşısı | 151–200 | ✅ hazır |
| `world-05.jpg` | Lokum ve Helva Sarayı | 201–250 | bekliyor |
| `world-06.jpg` | Sultan Sofrası | 251–300 | bekliyor |
| `world-07.jpg` | İstanbul Sarayları | 301–350 | bekliyor |
| `world-08.jpg` | Şekerleme Diyarı | 351–400 | bekliyor |
| `world-09.jpg` | Harem Bahçeleri | 401–450 | bekliyor |
| `world-10.jpg` | Büyük Sultan Sarayı | 451–500 | bekliyor |

Uzantı toleransı vardır: yol `.jpg` ise ve dosya yoksa `.png` denenir (tersi de).
Yani aynı dünyaya PNG koyarsan yolu değiştirmen gerekmez.

## Teknik gereksinimler

- **Oran** 16:9, **çözünürlük** 1600×900 (yayına giren dosyalar bu boyutta,
  ~250 KB). Kaynak 2752×1536 gelirse 1600×900 + JPEG kalite 82'ye indirilir.
- Format: JPG veya PNG (`.webp` de çalışır; yolu `js/data.js` içinde belirt)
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
- Service worker tarafında 10 fonun ayrıca `CORE` listesine eklenmesi gerekmez:
  `sw.js` içindeki `isAsset()` kuralı `assets/` altındaki bu görselleri ilk
  kullanıldıklarında `ASSET_CACHE` içine alır. Böylece kurulumda bütün 10 büyük
  dosya indirilmez; ziyaret edilen dünya çevrimdışı sonrasında da hazır olur.

## Yeniden üretim

Fonlar `art/prompts.json` içindeki `world-01-…` / `world-10-…` promptlarından,
aynı seri görünümü korunarak üretilir. Yeni bir dünya üretirken mevcut bir fonu
referans görsel olarak vermek, kıvrımlı altın yolun ve paletin seri boyunca
tutarlı kalmasını sağlar.

`js/data.js` yolu `.jpg` yazsa da `.png` dosya konursa otomatik denenir
(`js/map.js` içindeki uzantı toleransı), bu yüzden format değişince yolu
düzenlemek zorunlu değildir.

## Yeni dosya ekledikten sonra

```powershell
npx vercel --prod
```

`assets/` altı Vercel'de `max-age=31536000, immutable` ile önbelleklenir;
aynı dosya adıyla içerik değiştirirsen tarayıcı eski sürümü gösterebilir —
bu durumda adı `world-01-v2.png` yapıp `js/data.js` içindeki yolu güncelle.
