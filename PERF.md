# Baklava Crush — Teknik Performans Dokümanı

| Alan | Değer |
|---|---|
| Sürüm | 1.0 |
| Tarih | 2026-11-16 |
| Kapsam | Render, animasyon, bellek, ağ, ölçüm |
| İlgili doküman | VISION.md (bütçe tanımları, özellikle §6) |

## 0. Kapsam ve Varsayımlar

- Oyun: 500 bölümlük Türk tatlıları match-3. Tarayıcı (Vercel) + iOS (Capacitor WebView).
- Stack: saf HTML/CSS/JS, derleme adımı yok.
- Tahta: mutlak konumlanmış DOM karolar; hareket yalnız `transform` ile.
- Efektler: tek canvas2d katmanı (`js/fx.js`); parçacık, halka ve hüzme sistemleri.
- WebGL ve shader **kapsam dışıdır ve eklenmeyecektir**. Bu dokümandaki her teknik CSS veya canvas2d ile çözülür; shader gerektiren her istek bu dokümandaki karşılığına yönlendirilir.
- Hedef cihaz: orta seviye Android (4 GB RAM, Snapdragon 6xx) ve iPhone 11+.
- Referans bütçeler VISION.md §6'dan alınmıştır: eşzamanlı dekoratif animasyon ≤ 3, tahta başına efekt ≤ 26, global parçacık ≤ 140, animasyon süreleri mikro 120 ms / kısa 220 ms / orta 380 ms / kutlama 700 ms.

Genel hedefler: 60 FPS eşleşme animasyonu, ilk yükleme < 2.5 sn (3G'de < 6 sn), bellek < 150 MB.

## 1. Performans Bütçesi

Her hedefin yanında ölçüm yöntemi verilir. Ölçüm yöntemi olmayan hedef kabul edilmez.

| Metrik | Hedef | Ölçüm yöntemi |
|---|---|---|
| Eşleşme animasyonu kare hızı | 60 FPS (alt sınır 45 FPS) | Chrome DevTools > Performance (FPS grafiği); iOS'te Safari > Web Inspector |
| İlk yükleme (kablolu/4G) | < 2.5 sn | Lighthouse (FCP + TTI), DevTools > Network |
| İlk yükleme (3G) | < 6 sn | WebPageTest "3G Slow" profili |
| JS heap + DOM belleği | < 150 MB | DevTools > Memory; iOS'te Xcode Instruments > Allocations |
| Kare başına layout | 0 (en fazla 1) | Performance panel > Layout dilimleri |
| Kare başına recalculate style | ≤ 2 | Performance panel > Recalculate Style dilimleri |
| Uzun görev (> 50 ms) | Oyun sırasında 0 adet | `PerformanceObserver` (longtask), Performance panel |
| Eşzamanlı dekoratif animasyon | ≤ 3 (VISION.md §6) | dekoratif animasyon sayaç logu |
| Tahta başına efekt | ≤ 26 (VISION.md §6) | `BaklavaFX.activeEffects` |
| Global parçacık | ≤ 140 (VISION.md §6) | fx.js havuz doluluk oranı |
| Sprite üretimi (açılış, tek sefer) | ≤ 150 ms toplam | `console.time('sprites')` |
| Harita ilk çizim (aktif dünya) | ≤ 100 ms | `console.time('map.render')` |
| Düşen kare oranı (kaskad sırasında) | < %5 | Performance panel > Frames > Dropped |

## 2. Sprite LOD (shader yerine)

Proje WebGL/shader kullanmaz. Görüntü kalitesi, cihaz yoğunluğuna göre önceden üretilmiş sprite kademesi (LOD) ile sağlanır.

Mevcut durum: `js/render.js` her sprite'ı 176 px canvas'a çizip `canvas.toDataURL()` ile önbelleğe alır. Tek boyut tüm cihazlara sunulur.

Öneri: `devicePixelRatio`'ya göre üç kademe. Yalnızca aktif kademe üretilir.

| Kademe | Koşul | Sprite boyutu | Örnek cihaz |
|---|---|---|---|
| @1x | dpr < 1.5 | 96 px | bütçe Android WebView |
| @2x | 1.5 ≤ dpr < 2.5 | 144 px | çoğu Android, iPhone 11 |
| @3x | dpr ≥ 2.5 | 192 px | iPhone 11 Pro ve üzeri |

### 2.1 Bellek hesabı

- Bir sprite dataURL'i string olarak ~15–40 KB yer kaplar.
- 7 tatlı + 4 süsleme (row/col/burst/color) = 11 sprite.
- Üç yoğunluğun tümü: 33 sprite ≈ 0.5–1.3 MB string + kod çözülmüş bitmap'ler.
- Yalnız aktif yoğunluk: 11 sprite ≈ 165–440 KB string.
- Kod çözülmüş bitmap: @3x'te 192² × 4 B ≈ 147 KB/sprite (11 sprite ≈ 1.6 MB); @1x'te 96² × 4 B ≈ 37 KB/sprite (11 sprite ≈ 0.4 MB).

Kural: açılışta yalnızca bir yoğunluk üretilir. `devicePixelRatio` oyun oturumu içinde sabit kabul edilir.

### 2.2 Üretim maliyeti

`canvas.toDataURL()` senkrondur ve pahalıdır. Orta seviye Android'de tek sprite 5–15 ms sürebilir. 11 sprite'ı arka arkaya üretmek 50–150 ms main-thread kilidi demektir; bu bir "uzun görev"dir (> 50 ms) ve açılış animasyonunu düşürür.

Çözüm: sprite'lar kare başına 1–2 adet olacak biçimde sırayla üretilir. Üretim tek seferlik ve idempotenttir.

### 2.3 Kod örneği: LOD seçimi ve önbellek anahtarı

```js
// js/render.js — LOD seçimi
const LODS = [
  { tag: '1x', dpr: 1, size: 96 },
  { tag: '2x', dpr: 2, size: 144 },
  { tag: '3x', dpr: 3, size: 192 },
];

const ACTIVE_LOD = pickLod(window.devicePixelRatio || 1);

function pickLod(dpr) {
  if (dpr >= 2.5) return LODS[2];
  if (dpr >= 1.5) return LODS[1];
  return LODS[0];
}

// Önbellek anahtarı: yoğunluk dahil. Yanlış yoğunluklu isabet imkânsız.
const spriteCache = new Map();
function spriteKey(id) {
  return id + '@' + ACTIVE_LOD.tag;
}

function getSprite(id) {
  const key = spriteKey(id);
  if (!spriteCache.has(key)) {
    spriteCache.set(key, bakeSprite(id, ACTIVE_LOD.size)); // toDataURL burada
  }
  return spriteCache.get(key);
}

// Açılışta sıralı üretim: kare başına 2 sprite, uzun görevi böler.
function bakeAll(ids, perFrame = 2) {
  return new Promise((resolve) => {
    let i = 0;
    (function step() {
      const end = Math.min(i + perFrame, ids.length);
      for (; i < end; i++) getSprite(ids[i]);
      if (i < ids.length) requestAnimationFrame(step);
      else resolve();
    })();
  });
}

// Kullanım: bakeAll(A.SPRITE_IDS) — 7 tatlı + 4 süsleme
```

11 sprite, kare başına 2 adet ile 6 karede (~100 ms) üretilir. Toplam süre `console.time('sprites')` ile ölçülür; hedef ≤ 150 ms.

## 3. DOM Karo Optimizasyonu

10×10 tahta = 100 mutlak konumlu karo. Bu ölçekte kurallar: yalnız `transform` animasyonu, sınırlı `will-change`, geri dönüşüm havuzu.

### 3.1 Transform-only kuralı

Karo konumu `left/top` yerine `transform: translate3d(x, y, 0)` ile verilir. `translate3d` GPU compositing'e yönlendirir; layout ve paint tetiklemez.

Kaçınılacak özellikler:

| Kaçınılan | Yerine | Neden |
|---|---|---|
| `left`, `top` animasyonu | `transform: translate3d()` | layout tetikler |
| `width`, `height` animasyonu | `transform: scale()` | layout + paint |
| `display: none` geçişi | `opacity` + `visibility` | layout |
| `font-size` animasyonu | `transform: scale()` — sprite bitmap'i zaten sabit | layout + paint |
| `box-shadow` animasyonu | fx.js'te önceden çizilmiş halka sprite'ı | paint maliyeti yüksek |
| Döngü içinde `getBoundingClientRect()` | grid'den hesap: `x * A.TILE + A.OX` | forced synchronous layout |
| `offsetTop` / `offsetLeft` okuma | aynı hesap | forced layout |
| `innerHTML` ile karo üretimi | `createElement` + geri dönüşüm havuzu | parse + çöp üretimi |

Read-before-write kuralı: bir kare içinde önce tüm ölçümler (read), sonra tüm DOM yazımları (write) yapılır. Aralarıksız read/write dizisi "layout thrashing" yaratır.

### 3.2 will-change sınırı

`will-change: transform` her karo üzerinde kalıcı tutulmaz. Her `will-change` tarayıcıda bir katman (layer) ayırır; 100 karo = 100 katman = bellek patlaması.

Kural:

- `will-change` yalnız animasyon başında eklenir, `transitionend`'de kaldırılır.
- Eşzamanlılık üst sınırı: tahta başına efekt ≤ 26 + dekoratif animasyon ≤ 3 (VISION.md §6) ⇒ aynı anda en fazla ~30 karo animasyonda olabilir. `will-change` sayısı 30'u aşamaz.

```js
// board.js — will-change'ı animasyon penceresiyle sınırla
function animateSwap(el, x, y) {
  el.style.willChange = 'transform';
  el.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0)';
  el.addEventListener('transitionend', () => {
    el.style.willChange = ''; // katmanı hemen bırak
  }, { once: true });
}
```

### 3.3 Karo geri dönüşüm havuzu

Mevcut kod karo silerken `popTile` düğümü DOM'dan çıkarıp çöpe gönderir. Kaskad sırasında tek hamle 20–40 karo yaratır ve yok eder. Her yaratma bir `createElement` + attribute yazımı, her silme bir GC adayıdır.

Öneri: `popTile` yerine `recycleTile`. Havuzdan alınan düğüm yeniden kullanılır.

```js
// board.js — karo geri dönüşüm havuzu
const tilePool = [];
const POOL_MAX = 128; // 10×10 tahta + tampon

function acquireTile() {
  const el = tilePool.pop() || document.createElement('div');
  el.className = 'tile';
  return el;
}

function recycleTile(el) {
  el.remove();                  // DOM'dan ayır
  el.className = '';
  el.removeAttribute('style');  // transform, will-change temizlenir
  el.textContent = '';          // süsleme rozetleri vb.
  if (tilePool.length < POOL_MAX) tilePool.push(el);
}

// Olaylar karo başına değil, tahta konteynerinde delegasyonla dinlenir.
// Böylece havuza dönen karo üzerinde unutulmuş listener kalmaz.
boardEl.addEventListener('pointerdown', (e) => {
  const tile = e.target.closest('.tile');
  if (tile) A.onTilePointer(tile, e);
});
```

Kazanç: kaskad sırasında `createElement` çağrısı ~0'a iner; GC duraklamaları azalır.

### 3.4 Ölçüm

DevTools > Performance > bir kare seçilir > Summary. Oyun döngüsünde "Layout" ve "Recalculate Style" 0 olmalıdır. Yöntem:

1. Performance kaydını başlat (CPU: 4× slowdown).
2. 10 saniye boyunca ardışık eşleşmeler yap.
3. Kaydı durdur; Frames şeridindeki kırmızı (düşen) karelere bak.
4. Summary'de Layout > 0 ise 3.1 tablosuna dön; tetikleyen özelliği bul.

## 4. Canvas Efekt Katmanı

Tüm parçacık, halka ve hüzme efektleri tek canvas2d katmanında (`js/fx.js`, `BaklavaFX`) çizilir. Ek canvas yok; WebGL yok.

### 4.1 dpr sınırı 2

3x cihazda tam çözünürlük, piksel başına 9× iş demektir (3² = 9). Efekt katmanında bu fark görünmez ama fill-rate'i yakar.

```js
// js/fx.js — dpr üst sınırı 2
function resizeFx(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width  = Math.round(canvas.clientWidth  * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // çizim koordinatları CSS px kalır
}
```

Kazanç: dpr 3 cihazlarda efekt katmanı fill-rate'i ~%55 azalır.

### 4.2 Parçacık havuzu: sabit dizi + ring buffer

Kurallar:

- Havuz 140 elemanlı sabit dizidir (VISION.md: global parçacık ≤ 140). Çalışma sırasında dizi büyütülmez.
- Yazma konumu `head` halka üzerinde ilerler.
- Bütçe dolunca `head` en eski parçacığın üstüne yazar: en eski atılır.
- Ölü parçacık slot'ta `life <= 0` olarak kalır; güncelleme ve çizim atlar.
- `splice` kullanılmaz: tüm sonraki elemanları kaydırır, kare başına maliyet yaratır.

```js
// js/fx.js — ring buffer parçacık havuzu
const MAX_PARTICLES = 140;              // VISION.md bütçesi
const particles = new Array(MAX_PARTICLES);
let head = 0;

function spawnParticle(cfg) {
  if (Math.random() > BaklavaFX.quality) return; // kalite kademesi (4.5)
  particles[head] = {
    x: 0, y: 0, vx: 0, vy: 0, g: 900,
    r: 4, color: '#f6c453', ttl: 0.6,
    ...cfg,
    life: cfg.ttl,
  };
  head = (head + 1) % MAX_PARTICLES;    // doluysa en eskiyi ez
}

function stepParticles(dt) {
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const p = particles[i];
    if (p === undefined || p.life <= 0) continue;
    p.life -= dt;
    p.vy += p.g * dt;
    p.x  += p.vx * dt;
    p.y  += p.vy * dt;
  }
}
```

Not: parçacığı diziden hemen çıkarmak gerekiyorsa (hedefe çarpma gibi) `splice` yerine swap-remove kullanılır: `arr[i] = arr[lastAlive]; lastAlive--;`. Ana döngü ring buffer olduğu için swap-remove yalnız ek küçük sistemlerde (halka, hüzme) gerekir.

### 4.3 Tek döngü, görünmezken durma

Oyunda tek `requestAnimationFrame` döngüsü vardır:

- `document.hidden` ise döngü durur (sekme / WKWebView arka plan).
- Canvas görünür değilse döngü durur (harita ekranı, tam ekran modal).
- Aktif efekt kalmadıysa döngü kendini durdurur; ilk `spawn` yeniden başlatır.

```js
// js/fx.js — tek rAF döngüsü
let rafId = 0;
let lastT = 0;

function frame(t) {
  rafId = 0;
  const dt = Math.min((t - lastT) / 1000, 0.05); // arka plandan dönüşte dt sıçramasını kırp
  lastT = t;
  BaklavaFX.tickFps(dt);   // kalite kademesi (4.5)
  stepParticles(dt);
  drawParticles();
  if (BaklavaFX.hasActive()) rafId = requestAnimationFrame(frame);
}

BaklavaFX.wake = function () {
  if (!rafId) rafId = requestAnimationFrame(frame);
};

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelAnimationFrame(rafId); rafId = 0; }
  else BaklavaFX.wake();
});

// Efekt katmanının görünmediği ekranlarda (harita vb.):
const fxObserver = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) BaklavaFX.wake();
  else { cancelAnimationFrame(rafId); rafId = 0; }
});
fxObserver.observe(fxCanvas);
```

### 4.4 Bütçe dolduğunda davranış

`head` halka üzerinde döndüğü için 141. parçacık istendiğinde dizi büyütülmez; en eski slot ezilir. Bütçe hiç aşılamaz ve en yeni efekt her zaman görünür kalır. VISION.md'deki ≤ 140 sınırı kod tarafından inşa edilmiş olur.

### 4.5 Kalite kademesi

Cihaz yavaşlarsa efekt yoğunluğu otomatik kısılır:

- fps < 45 (EMA ile ölçülür) → parçacık üretimi %50'ye iner (`quality = 0.5`).
- fps > 55 → tam kaliteye döner (`quality = 1`).
- İki eşik arasındaki boşluk (histerezis) aç/kapa titreşimini önler.

```js
// js/fx.js — kalite kademesi
BaklavaFX.quality = 1;
let emaFps = 60;

BaklavaFX.tickFps = function (dt) {
  emaFps = emaFps * 0.95 + (1 / Math.max(dt, 1e-4)) * 0.05;
  if (emaFps < 45) BaklavaFX.quality = 0.5;
  else if (emaFps > 55) BaklavaFX.quality = 1;
};
```

## 5. 500 Düğümlü Harita

### 5.1 Sorun

Harita 10 dünya × 50 bölüm = 500 düğüm + her dünya için bir SVG sahne (15–50 path). `Map.render` hepsini tek seferde DOM'a basar.

| Senaryo | DOM düğümü | SVG path (yaklaşık) | Tahmini maliyet |
|---|---|---|---|
| Mevcut: tüm harita | ~520 | 150–500 | 120–400 ms + kalıcı paint maliyeti |
| Öneri: 3 dünya penceresi | ~160 | 45–150 | 40–120 ms, yalnız kaydırırken |

500 düğümlük DOM kaydırma sırasında sürekli paint maliyeti yaratır; orta seviye Android'de kaydırma fps'i düşer.

### 5.2 Çözüm: dünya bazında sanallaştırma

- Her dünya için sabit yükseklikli placeholder `div` oluşturulur; kaydırma çubuğu doğru kalır.
- `IntersectionObserver` placeholder görünür olunca gerçek dünyayı render eder (`renderWorld`).
- Görünümden uzaklaşan dünyaların içeriği boşaltılır. DOM'da en fazla 3 dünya bulunur: görünür olan ± 1.

```js
// js/map.js — dünya bazlı sanallaştırma
const WORLDS = 10;
const WORLD_H = 1600; // ölçülen sabit yükseklik (px)

const worldCache = new Array(WORLDS).fill(null);

function renderWorld(index) {
  if (worldCache[index]) return worldCache[index];

  const el = document.createElement('section');
  el.className = 'world';
  el.dataset.world = index;
  // SVG sahne (15–50 path) + 50 bölüm düğümü burada üretilir
  el.innerHTML = worldTemplate(index); // statik şablon, tek sefer
  bindWorldEvents(el, index);

  worldCache[index] = el;
  return el;
}

const mapIO = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const ph = entry.target;
    const index = +ph.dataset.worldIndex;

    if (entry.isIntersecting) {
      ph.replaceWith(renderWorld(index)); // placeholder -> gerçek dünya
    } else {
      const el = mapRoot.querySelector('.world[data-world="' + index + '"]');
      if (el) {
        worldCache[index] = null; // içerik çöpe gider
        const fresh = document.createElement('div');
        fresh.className = 'world-placeholder';
        fresh.dataset.worldIndex = index;
        fresh.style.height = WORLD_H + 'px';
        el.replaceWith(fresh);
        mapIO.observe(fresh);
      }
    }
  }
}, { root: mapScroller, rootMargin: '300px 0px' }); // 300 px erken yükle

function buildMap() {
  for (let i = 0; i < WORLDS; i++) {
    const ph = document.createElement('div');
    ph.className = 'world-placeholder';
    ph.dataset.worldIndex = i;
    ph.style.height = WORLD_H + 'px';
    mapScroller.appendChild(ph);
    mapIO.observe(ph);
  }
}
```

Notlar:

- `rootMargin: 300px` hızlı kaydırmada boş dünya gösterme riskini düşürür.
- Oyun ilerledikçe `A.state.level` üzerinden kaydırma konumu hesaplanır; kullanıcı hep yüklü dünyanın ortasına atılır.
- `worldCache` yalnız DOM elemanı tutar; bölüm kilit durumu her render'da `A.state`'ten okunur. Bu yüzden cache boşaltmak veri kaybettirmez.

### 5.3 Ölçüm

`console.time('map.render')` / `renderWorld` içinde açılır. Hedef: ilk görünür dünya ≤ 100 ms. Harita kaydırma Performance kaydında Paint dilimleri incelenir; sanallaştırma sonrası kaydırma fps'i 55+ olmalıdır.

## 6. Animasyon Bütçesi ve Zamanlama

### 6.1 Süreler (VISION.md §6)

| Kademe | Süre | Kullanım alanı |
|---|---|---|
| mikro | 120 ms | karo seçimi, tık vurgusu |
| kısa | 220 ms | karo yer değiştirme, tek karo düşüşü |
| orta | 380 ms | eşleşme patlaması, süsleme tetiklenmesi |
| kutlama | 700 ms | bölüm sonu, özel süsleme kombinasyonu |

Eşzamanlılık bütçeleri: dekoratif animasyon ≤ 3, tahta başına efekt ≤ 26 (VISION.md §6).

Süreler CSS değişkenlerinde tek yerden tanımlanır; JS tarafında aynı değerler tek bir nesnede tutulur. Sürükleme hissi için easing `cubic-bezier(.2,.7,.3,1)` önerilir.

```css
:root {
  --t-micro: 120ms;
  --t-short: 220ms;
  --t-medium: 380ms;
  --t-celebration: 700ms;
}
.tile { transition: transform var(--t-short) cubic-bezier(.2,.7,.3,1); }
.tile.selected { transition-duration: var(--t-micro); }
.fx-burst { transition-duration: var(--t-medium); }
.fx-celebrate { transition-duration: var(--t-celebration); }
```

```js
// js/app.js — tek doğruluk kaynağı JS aynası
A.DUR = { micro: 120, short: 220, medium: 380, celebration: 700 };
```

### 6.2 Composite-only CSS animasyonları

Yalnız `transform` ve `opacity` animasyonu yapılır. Bu iki özellik layout/paint tetiklemez; tarayıcı compositor'da çizer. Kontrol: DevTools > Performance > animasyonlu karede yalnızca "Composite Layers" görünmeli; "Layout" veya "Paint" görünmemeli.

| Efekt | Composite-only çözüm |
|---|---|
| patlama büyümesi | `transform: scale(1 → 1.4)` + `opacity: 1 → 0` |
| düşen karo | `transform: translateY(...)` |
| parlak vurgu | `opacity` animasyonlu overlay katmanı |
| bulanık ışıma | statik radial-gradient sprite'ı + `opacity` (blur animasyonu yok) |

### 6.3 prefers-reduced-motion

```css
@media (prefers-reduced-motion: reduce) {
  .tile, .fx-burst, .fx-celebrate {
    transition-duration: 1ms !important;
    animation-duration: 1ms !important;
  }
}
```

```js
// js/app.js — açılışta bir kez oku, kuralı uygula
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (REDUCED) {
  A.DUR = { micro: 1, short: 1, medium: 1, celebration: 1 };
  BaklavaFX.quality = 0;      // parçacık tamamen kapanır
  fxCanvas.style.display = 'none';
}
```

Reduced-motion açıkken oyun oynanabilir kalır: eşleşme anında sonuç uygulanır, süsleme animasyonları atlanır.

### 6.4 Uzun görev tespiti ve bölme

Tespit:

```js
// js/app.js — longtask izleyici (canlı ve kayıt altında)
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      console.warn('[perf] uzun görev', Math.round(e.duration), 'ms');
    }
  }).observe({ entryTypes: ['longtask'] });
} catch (_) { /* eski WebView: sessiz geç */ }
```

Bölme deseni: 50 ms'yi aşması muhtemel her döngü (kaskad çözümü, 500 düğümlü harita render'ı, sprite üretimi) parçalara bölünür; parçalar arası kare verilir.

```js
// js/board.js — kaskadı parçalara böl
function nextFrame() {
  return new Promise((r) => requestAnimationFrame(r));
}

async function processInChunks(items, fn, chunkSize = 25) {
  for (let i = 0; i < items.length; i += chunkSize) {
    fn(items.slice(i, i + chunkSize));
    await nextFrame(); // her parça arası kare ver
  }
}

// Kullanım: kaskad çözümü satır grupları halinde
await processInChunks(matchedRows, resolveRowGroup, 3);
```

Uygulama sırası: önce ölç (longtask listesi), sonra yalnız gerçekten 50 ms aşan döngüyü böl. Erken bölme, animasyon akışını gereksiz yavaşlatır.

## 7. Bellek ve Sızıntı

### 7.1 setTimeout ile silinen DOM düğümleri

Riskli desen: animasyon bitişinde düğümü silmek için `setTimeout` kurmak, ama düğümün başka bir yoldan çoktan silinmiş olması. Timer yine de ateşlenir; kopuk (detached) düğüm ve öksüz listener kalır.

```js
// RİSKLİ: el bu sürede başka yerden silinmiş olabilir
setTimeout(() => el.remove(), 380);
```

Çözüm: `isConnected` koruması + WeakMap kaydı. Olay dinleyicileri karo başına değil, konteynerde delegasyonla dinlenir (3.3); böylece düğüm havuza dönerken üzerinde unutulmuş listener kalmaz.

```js
// js/app.js — güvenli ertelenmiş silme
const timerRegistry = new WeakMap();

function afterNode(el, ms, fn) {
  const id = setTimeout(() => {
    if (!el.isConnected) return; // düğüm DOM'da değil: sessiz çık
    fn(el);
  }, ms);
  timerRegistry.set(el, id); // düğüm çöp olurken kayıt da gider
  return id;
}

// Kullanım: afterNode(tileEl, A.DUR.medium, recycleTile)
```

### 7.2 A.tiles öksüz kayıt riski

`A.tiles` bir `Map`; anahtar `"x,y"`, değer karo elemanı. Kalo DOM'dan silinir ama kayıt silinmezse: öksüz kayıt büyür, `A.tiles.get()` geçersiz eleman döndürür, GC düğümü temizleyemez (Map tutar).

Kural: her silme tek fonksiyondan geçer; silme ve kayıt düşme atomiktir. Ek güvence olarak her kaskad sonrası süpürme yapılır.

```js
// js/board.js — tek silme noktası + süpürme
function removeTile(x, y) {
  const key = x + ',' + y;
  const el = A.tiles.get(key);
  if (!el) return;
  A.tiles.delete(key); // önce kaydı düş
  recycleTile(el);     // sonra düğümü havuza ver (3.3)
}

// Her kaskad sonunda: öksüz kayıtları süpür
function sweepTiles() {
  for (const [key, el] of A.tiles) {
    if (!el.isConnected) A.tiles.delete(key);
  }
}
```

Doğrulama: DevTools > Memory > Heap Snapshot > "Detached" filtresi. Oyun döngüsünde kopuk `.tile` düğümü görünmemeli.

### 7.3 localStorage yazma sıklığı (save debounce)

Mevcut kayıt 2.5 sn gecikmeyle buluta gider. Her hamlede anında yazmak hem ana iş parçacığını meşgul eder (JSON.stringify + ağ) hem de gereksiz trafik yaratır.

Kural: hamle `queueSave` ile işaretler; 2.5 sn sessizlik sonrası tek yazım yapılır. Kullanıcı oyundan ayrılırsa bekleyen kayıt anında boşaltılır (flush) — 2.5 sn penceresinde veri kaybı olmamalı.

```js
// js/save.js — debounce + kritik anda flush
let saveTimer = 0;
let pending = false;

function queueSave() {
  pending = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 2500); // mevcut bulut gecikmesiyle uyumlu
}

async function flushSave() {
  if (!pending) return;
  pending = false;
  clearTimeout(saveTimer);
  localStorage.setItem('baklava-save', JSON.stringify(A.state)); // senkron, küçük payload
  await cloudPut(A.state);                                        // ağ isteği
}

addEventListener('pagehide', flushSave); // iOS WKWebView'te güvenilir
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flushSave();      // arka plana atılınca
});
```

Not: `A.state` yalnız ilerleme verisi tutar (bölüm, yıldız, altın); tahta anlık görüntüsü kaydedilmez. Payload < 10 KB kalır; `JSON.stringify` maliyeti ihmal edilebilir.

## 8. Yükleme ve Ağ

### 8.1 Kritik CSS ve script sırası

Kritik CSS (açılış ekranı, tahta ızgarası, karo boyutu) HTML içinde inline edilir; kalan CSS `defer` edilemez, bu yüzden tek küçük dosya olarak `<head>`'e konur ve boyutu < 15 KB tutulur. JS dosyaları `defer` ile, bağımlılık sırasına göre yüklenir:

```html
<style>/* kritik CSS: splash, tahta ızgarası, karo boyutu */</style>
<script defer src="js/data.js"></script>   <!-- bölüm tanımları: bağımlılığı yok -->
<script defer src="js/render.js"></script> <!-- sprite fabrikası: data + LOD -->
<script defer src="js/board.js"></script>  <!-- tahta mantığı: render -->
<script defer src="js/fx.js"></script>     <!-- canvas efektleri: bağımsız -->
<script defer src="js/app.js"></script>    <!-- durum (A.state), yönlendirme -->
<script defer src="js/save.js"></script>   <!-- kayıt/senkron: app -->
<script defer src="js/map.js"></script>    <!-- harita: app + save -->
<script defer src="js/game.js"></script>   <!-- giriş noktası: hepsi -->
```

`defer` HTML parse'ı bloklamaz ve sırayı korur. `data.js` önce gelir çünkü diğerleri bölüm verisi olmadan başlayamaz; `game.js` sonda çünkü hepsine bağlı.

Boyut bütçesi:

| Varlık | Hedef |
|---|---|
| HTML (kritik CSS dahil) | < 15 KB |
| JS toplam (8 dosya) | < 60 KB (gzip) |
| data.js (500 bölüm tanımı) | < 40 KB |
| Sprite dataURL | indirilmez; çalışma zamanında üretilir (§2) |

### 8.2 Service worker önbellek stratejisi

| Kaynak | Strateji | Gerekçe |
|---|---|---|
| HTML | network-first | kod güncelliği kritik; çevrimdışı yedek |
| js / css | network-first | hata düzeltmeleri anında yayılmalı |
| sprite/asset, SVG sahne, ikon | cache-first | sürüm değişmedikçe içerik sabit |

```js
// sw.js — strateji uygulaması
const CACHE = 'baklava-v1'; // her deploy'da sürüm artır

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  const isCode = event.request.mode === 'navigate'
    || /\.(html|js|css)$/.test(url.pathname);

  event.respondWith(
    isCode ? networkFirst(event.request) : cacheFirst(event.request)
  );
});

async function networkFirst(request) {
  try {
    const fresh = await fetch(request);
    const cache = await caches.open(CACHE);
    cache.put(request, fresh.clone());
    return fresh;
  } catch (_) {
    return (await caches.match(request)) || Response.error(); // çevrimdışı yedek
  }
}

async function cacheFirst(request) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const fresh = await fetch(request);
  const cache = await caches.open(CACHE);
  cache.put(request, fresh.clone());
  return fresh;
}
```

Deploy'da `CACHE` adı `baklava-v2` yapılır; eski önbellek `activate` olayında silinir.

### 8.3 Görsel sıkıştırma: PNG → WebP

Statik varlıklar (sahne dokuları, büyük ikonlar) 256 px PNG yerine WebP q80 olarak sunulur. Sprite'lar dataURL olduğu için bu madde yalnız indirilen dosyalara uygulanır.

| Varlık (256 px) | PNG | WebP q80 (hedef) | Kazanç |
|---|---|---|---|
| Dünya sahne arka planı (10 adet) | ~110 KB/adet | ~38 KB/adet | ~%65 |
| Tatlı büyük ikonları | ~45 KB/adet | ~16 KB/adet | ~%64 |
| UI dokuları | ~30 KB/adet | ~11 KB/adet | ~%63 |
| Toplam (10 sahne + UI) | ~1.4 MB | ~0.5 MB | ~%64 |

WebP; Capacitor WKWebView (iOS 14+) ve hedeflenen tüm Android WebView sürümlerinde desteklenir. 3G'de ~0.9 MB tasarruf, kabaca 2–3 sn yüklenme kazancı demektir.

## 9. Ölçüm Planı

Ortam kurulumu (her ölçüm öncesi):

- Donanım: orta seviye Android (Snapdragon 6xx, 4 GB RAM) USB ile bağlı + iPhone 11.
- Chrome DevTools: CPU throttle 4×, Network throttle "Slow 4G" ve "3G Slow".
- iOS: Safari > Geliştir > cihaz adı > Capacitor WebView (Web Inspector). Bellek için Xcode Instruments > Allocations.

| Adım | Araç | Ölçülen | Hedef |
|---|---|---|---|
| 1 | Lighthouse (Mobile, throttle açık) | FCP, TTI, LCP, toplam bayt | FCP < 1.2 sn, TTI < 2.5 sn |
| 2 | WebPageTest, 3G profili | tam yükleme süresi | < 6 sn |
| 3 | DevTools Performance, 10 sn kaskad kaydı | FPS, layout/kare, dropped frames | 60 FPS, layout 0, dropped < %5 |
| 4 | PerformanceObserver longtask (canlı konsol) | > 50 ms görevler | 0 adet |
| 5 | Safari Web Inspector, gerçek cihaz | WKWebView fps, JS süreleri | 60 FPS |
| 6 | Xcode Instruments > Allocations | iOS toplam bellek | < 150 MB |
| 7 | DevTools Memory, 3 anlık görüntü kuralı | heap büyümesi, Detached düğümler | eğim ~0, Detached yok |
| 8 | `console.time('sprites')` | sprite üretim süresi | ≤ 150 ms |
| 9 | `console.time('map.render')` | ilk dünya render | ≤ 100 ms |
| 10 | `BaklavaFX.quality` + emaFps logu | kalite kademesi davranışı | oyun boyunca 1.0 kalır (hedef cihazda) |

3 anlık görüntü kuralı (adım 7):

1. Oyun açılışında heap snapshot al.
2. 10 bölüm oynadıktan sonra ikinci snapshot al.
3. 10 bölüm daha oynadıktan sonra üçüncü snapshot al.
4. Karşılaştır: 1→2 arasında büyümeyi kabul et (cache'ler dolar), 2→3 arasında büyüme sıfıra yaklaşmalı. Sürüyorsa 7.1–7.2'deki sızıntı noktalarına dön.

Kayıt altına alma: her ölçüm sonucu bu dokümanın başındaki bütçe tablosuna tarihle işlenir; gerileme varsa ilgili bölümdeki çözüm uygulanır.

## 10. Öncelik Sırası

| Öncelik | İş | İlgili bölüm | Tahmini kazanç | Risk |
|---|---|---|---|---|
| P0 | Yalnız aktif LOD yoğunluğunu üret + sıralı bake | §2 | sprite belleği ~%60 az; açılışta 50–100 ms main-thread kazancı | düşük |
| P0 | Tek rAF döngüsü + görünmezken durdurma | §4.3 | arka planda CPU/pil tüketimi 0'a iner | düşük |
| P0 | Karolarda transform-only + will-change sınırı | §3.1–3.2 | 60 FPS'e giden ana yol; layout 0/kare | orta |
| P0 | `pagehide` / `visibilitychange`'ta save flush | §7.3 | kapanmada veri kaybı 0 | düşük |
| P1 | Ring buffer parçacık havuzu + kalite kademesi | §4.2, §4.5 | yavaş cihazlarda 10–15 fps geri kazanç; GC azalır | düşük |
| P1 | Harita dünya bazlı sanallaştırma | §5 | ilk harita render ~%70 hızlı; DOM ~%70 az | orta |
| P1 | `recycleTile` havuzu | §3.3 | kaskadda GC duraklamaları azalır | düşük |
| P2 | PNG → WebP q80 dönüşümü | §8.3 | ~%60 görsel bayt; 3G'de 2–3 sn | düşük |
| P2 | Service worker (cache-first assets) | §8.2 | tekrar yükleme < 1 sn | orta |
| P2 | longtask PerformanceObserver | §6.4 | ölçüm altyapısı; doğrudan fps kazancı yok | düşük |

Sıralama gerekçesi: P0 kullanıcıya dokunan iki hedefi (60 FPS, veri kaybı yok) doğrudan korur ve birbirinden bağımsız uygulanabilir. P1 verimlilik kazançlarıdır; P2 ölçüm ve tekrar ziyaret maliyetini düşürür. Her madde tek bir PR olmalı; maddeler birbirine bağlanmamalıdır.
