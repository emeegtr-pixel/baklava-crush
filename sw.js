/* ==========================================================================
   Baklava Crush — service worker (çevrimdışı oynanabilirlik)
   ---------------------------------------------------------------------------
   App Store Guideline 4.2 "minimum functionality" için önemli: uygulama
   internet olmadan da açılıp oynanabilmelidir. Bu worker, çekirdek varlıkları
   önbelleğe alır ve çevrimdışıyken de oyunu açar.

   Strateji:
     • HTML belgeleri  → network-first (güncel kalsın), çevrimdışıysa önbellek
     • css/js          → stale-while-revalidate
     • assets/ görseller → cache-first (değişmez, uzun ömürlü)
     • assets/map/world-*.png → CORE listesine gerek yok; isAsset() kuralı
       bunları ilk kullanıldıklarında tembel biçimde ASSET_CACHE'e alır.
       Böylece kurulumda 10 büyük fonun tamamı indirilmez.
   ========================================================================== */
'use strict';

const VERSION = 'baklava-v7';
const CORE_CACHE = VERSION + '-core';
const ASSET_CACHE = VERSION + '-assets';

/* ilk kurulumda önbelleğe alınacak çekirdek dosyalar */
const CORE = [
  './',
  './index.html',
  './privacy.html',
  './css/style.css',
  './css/map.css',
  './css/scene.css',
  './css/ios.css',
  './css/worldmap.css',
  './css/ui.css',
  './css/unity.css',
  './js/data.js',
  './js/ui-icons.js',
  './js/render.js',
  './js/board.js',
  './js/fx.js',
  './js/app.js',
  './js/adsense-config.js',
  './js/ads.js',
  './js/adsense.js',
  './js/ads-mobile.js',
  './js/map-layout.js',
  './js/map-props.js',
  './js/worldmap.js',
  './js/map.js',
  './js/meta.js',
  './js/story.js',
  './js/tutorial.js',
  './js/game.js',
  './favicon.svg',
  './assets/brand/logo-192.png',
  './assets/brand/logo-384.png',
  './assets/sweets/baklava.png',
  './assets/sweets/fistikLokum.png',
  './assets/sweets/fistikEzmesi.png',
  './assets/sweets/kunefe.png',
  './assets/sweets/kestane.png',
  './assets/sweets/tulumba.png',
  './assets/sweets/revani.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CORE_CACHE)
      .then(cache => cache.addAll(CORE).catch(() => {
        /* tek dosya bile yoksa kurulumu bozma: tek tek dene */
        return Promise.all(CORE.map(url =>
          cache.add(url).catch(() => null)
        ));
      }))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CORE_CACHE && k !== ASSET_CACHE)
            .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

function isHtml(request) {
  return request.mode === 'navigate' ||
    (request.headers.get('accept') || '').includes('text/html');
}

function isAsset(url) {
  return /\/assets\//.test(url.pathname) ||
    /\.(png|jpe?g|webp|svg|gif|ico|woff2?|ttf)$/i.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   /* AdSense vb. dokunma */

  /* HTML: network-first */
  if (isHtml(req)) {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CORE_CACHE).then(c => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  /* görseller: cache-first */
  if (isAsset(url)) {
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(ASSET_CACHE).then(c => c.put(req, copy)).catch(() => {});
        return res;
      }))
    );
    return;
  }

  /* css/js: NETWORK-FIRST — güncellemeler anında görünsün, çevrimdışıyken önbellek */
  event.respondWith(
    fetch(req)
      .then(res => {
        const copy = res.clone();
        caches.open(CORE_CACHE).then(c => c.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req))
  );
});

/* oyun tarafından "önbelleğe hazırla" çağrısı */
self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'CACHE_ALL') return;
  event.waitUntil(
    caches.open(ASSET_CACHE).then(cache =>
      Promise.all((event.data.urls || []).map(u => cache.add(u).catch(() => null)))
    ).then(() => {
      if (event.source) event.source.postMessage({ type: 'CACHE_READY' });
    })
  );
});
