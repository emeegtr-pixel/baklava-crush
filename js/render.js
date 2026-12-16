/* ==========================================================================
   Baklava Crush — tatlı görselleri
   Yalnızca kullanıcının Tatlı klasöründeki 7 gerçek render kullanılır
   (assets/sweets içinde şeffaf PNG). Canvas ile çizilen yedek tatlı yoktur.
   Özel tatlı süslemeleri (şerit / bomba) görselin üzerine bindirilir.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------- ölçek (LOD)
     Ekran yoğunluğuna göre sprite çözünürlüğü seçilir. 3× üretim yapılmaz;
     yalnızca aktif yoğunluk üretilir (PERF.md §2). */
  var BASE_SIZE = 176;
  var LOD = (function () {
    var dpr = 1;
    try { dpr = Math.min(3, Math.max(1, global.devicePixelRatio || 1)); } catch (e) {}
    /* 1x → 128, 2x → 176, 3x → 220 */
    var size = dpr >= 2.5 ? 220 : (dpr >= 1.5 ? BASE_SIZE : 128);
    return { dpr: dpr, size: size };
  })();

  var S = LOD.size;
  var M = S / 2;
  var cache = {};
  var images = {};
  var ready = false;

  /* --------------------------------------------------------------- yardımcı */
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function ell(ctx, cx, cy, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2);
  }

  function glint(ctx, x, y, r, a) {
    ctx.save();
    ctx.globalAlpha = a == null ? 0.9 : a;
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * 0.14, y - r * 0.14, x + r, y);
    ctx.quadraticCurveTo(x + r * 0.14, y + r * 0.14, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.14, y + r * 0.14, x - r, y);
    ctx.quadraticCurveTo(x - r * 0.14, y - r * 0.14, x, y - r);
    ctx.fill();
    ctx.restore();
  }

  /* Tüm tatlılar kullanıcının gerçek render fotoğraflarıdır (assets/sweets).
     Canvas ile çizilen yedek tatlı yoktur. */

  /* ------------------------------------------------------------- yükleme */
  /* Görsel tabanı: sayfa kökte mi, dev/ altında mı? (galeri sayfaları için) */
  var BASE = (function () {
    try {
      var p = global.location.pathname || '';
      return /\/dev\//i.test(p) ? '../assets/sweets/' : 'assets/sweets/';
    } catch (e) { return 'assets/sweets/'; }
  })();

  function preload() {
    if (ready) return Promise.resolve();
    var list = global.BaklavaData.sweets.filter(function (s) { return s.photo; });
    return Promise.all(list.map(function (s) {
      return new Promise(function (res) {
        var img = new Image();
        img.onload = function () { images[s.photo] = img; ready = true; res(); };
        img.onerror = function () { res(); };
        img.src = BASE + s.photo + '.png';
      });
    })).then(function () { ready = true; });
  }

  /* --------------------------------------------------- özel tatlı süslemesi */
  function drawStripe(ctx, vertical) {
    ctx.save();
    ctx.translate(M, M);
    ctx.scale(S / 176, S / 176);
    if (vertical) ctx.rotate(Math.PI / 2);
    var g = ctx.createLinearGradient(-74, 0, 74, 0);
    g.addColorStop(0, 'rgba(255, 214, 120, 0)');
    g.addColorStop(0.25, 'rgba(255, 226, 150, .85)');
    g.addColorStop(0.5, 'rgba(255, 250, 224, .97)');
    g.addColorStop(0.75, 'rgba(255, 226, 150, .85)');
    g.addColorStop(1, 'rgba(255, 214, 120, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-74, -4, 148, 8);

    ctx.fillStyle = 'rgba(120, 62, 18, .88)';
    ctx.beginPath();
    ctx.moveTo(-70, 0); ctx.lineTo(-55, -7); ctx.lineTo(-55, 7); ctx.closePath();
    ctx.moveTo(70, 0); ctx.lineTo(55, -7); ctx.lineTo(55, 7); ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 252, 232, .95)';
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 20, 0, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBurst(ctx) {
    ctx.save();
    ctx.translate(M, M);
    ctx.scale(S / 176, S / 176);
    ctx.strokeStyle = 'rgba(255, 232, 160, .92)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 78, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 200, 108, .4)';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(0, 0, 73, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = 'rgba(255, 244, 202, .94)';
    for (var i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 / 12) * i);
      ctx.beginPath();
      ctx.moveTo(0, -80); ctx.lineTo(5.5, -66); ctx.lineTo(-5.5, -66);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    ctx.globalCompositeOperation = 'screen';
    var g = ctx.createRadialGradient(0, 0, 46, 0, 0, 82);
    g.addColorStop(0, 'rgba(255, 214, 120, 0)');
    g.addColorStop(0.7, 'rgba(255, 210, 120, .32)');
    g.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 82, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function rrPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* Kare şerbet: çift çerçeveli altın kare, köşe çivileri, iç ışıma */
  function drawSquare(ctx) {
    ctx.save();
    ctx.translate(M, M);
    ctx.scale(S / 176, S / 176);
    ctx.lineJoin = 'round';

    /* dış ışıma */
    ctx.strokeStyle = 'rgba(255, 196, 97, .45)';
    ctx.lineWidth = 14;
    rrPath(ctx, -66, -66, 132, 132, 16);
    ctx.stroke();
    /* altın çerçeve */
    var g = ctx.createLinearGradient(-66, -66, 66, 66);
    g.addColorStop(0, '#fff6d6');
    g.addColorStop(0.45, '#f0cf7c');
    g.addColorStop(1, '#c8952f');
    ctx.strokeStyle = g;
    ctx.lineWidth = 5;
    rrPath(ctx, -66, -66, 132, 132, 16);
    ctx.stroke();
    /* ince iç çizgi */
    ctx.strokeStyle = 'rgba(255, 250, 226, .82)';
    ctx.lineWidth = 2;
    rrPath(ctx, -55, -55, 110, 110, 10);
    ctx.stroke();
    /* köşe çivileri */
    ctx.fillStyle = '#fff8e0';
    [[-66, -66], [66, -66], [-66, 66], [66, 66]].forEach(function (p) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 6.4, 0, Math.PI * 2);
      ctx.fill();
    });
    /* köşelerde küçük ışık yıldızları */
    ctx.fillStyle = 'rgba(255, 252, 232, .95)';
    [[-66, 0], [66, 0], [0, -66], [0, 66]].forEach(function (p) {
      ctx.save();
      ctx.translate(p[0], p[1]);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-3.4, -3.4, 6.8, 6.8);
      ctx.restore();
    });
    ctx.restore();
  }

  function drawColorBomb(ctx) {
    ctx.save();
    ctx.translate(M, M);
    ctx.scale(S / 176, S / 176);
    ctx.globalCompositeOperation = 'screen';

    var rg = ctx.createRadialGradient(0, 0, 8, 0, 0, 84);
    rg.addColorStop(0, 'rgba(255, 252, 230, .95)');
    rg.addColorStop(0.45, 'rgba(255, 214, 120, .55)');
    rg.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, 84, 0, Math.PI * 2); ctx.fill();

    /* altın tepsi halkası */
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#f6d98f';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(150, 96, 24, .55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 78, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.stroke();

    /* yıldızlar */
    ctx.fillStyle = 'rgba(255, 252, 232, .95)';
    for (var i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 / 8) * i);
      ctx.beginPath();
      ctx.moveTo(0, -86); ctx.lineTo(4.4, -74); ctx.lineTo(-4.4, -74);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------- üretici */
  function sprite(typeIndex, special) {
    var key = typeIndex + '|' + (special || '');
    if (cache[key]) return cache[key];

    var sweet = global.BaklavaData.sweets[typeIndex];
    var canvas = document.createElement('canvas');
    canvas.width = S;
    canvas.height = S;
    var ctx = canvas.getContext('2d');

    if (sweet && sweet.photo && images[sweet.photo]) {
      var img = images[sweet.photo];
      var pad = 4;
      var scale = Math.min((S - pad * 2) / img.width, (S - pad * 2) / img.height);
      var dw = img.width * scale, dh = img.height * scale;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, (S - dw) / 2, (S - dh) / 2, dw, dh);
    } else {
      /* fotoğraf henüz yüklenmediyse sade altın daire (geçici) */
      ctx.fillStyle = '#f0dcae';
      ell(ctx, M, M, 52, 52, 0);
      ctx.fill();
    }

    if (special === 'row') drawStripe(ctx, false);
    else if (special === 'col') drawStripe(ctx, true);
    else if (special === 'burst') drawBurst(ctx);
    else if (special === 'square') drawSquare(ctx);
    else if (special === 'color') drawColorBomb(ctx);

    var url = canvas.toDataURL('image/png');
    cache[key] = url;
    return url;
  }

  function clearCache() { cache = {}; }

  /* Yükleme bitince önbelleği tazele (fotoğraflar sonradan geldiği için). */
  function whenReady() {
    return preload().then(function () { cache = {}; });
  }

  global.BaklavaRender = {
    sprite: sprite,
    preload: preload,
    whenReady: whenReady,
    clearCache: clearCache,
    lod: LOD,
    isReady: function () { return ready; }
  };
})(window);
