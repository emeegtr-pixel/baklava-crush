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

  /* --------------------------------------------------- özel tatlı süslemesi
     Tasarım kuralı: süsler tatlı fotoğrafının ORTASINI ÖRTMEZ; kenarda
     okunaklı bir "çerçeve" oluşturur. Her özel tatlının kendi imzası var:
       şerit  → üst-alt (ya da sol-sağ) yön oklu altın raylar
       bomba  → turuncu-amber alev dili halkası
       kare   → köşe mücevherli altın kare çerçeve
       renk   → sekiz renkli şerbet halkası + yıldız parıltıları */

  /* Şeritli (row/col): iki altın ray, yön okları (satır: sağ/sol,
     sütun: dikey döndürülmüş → aşağı/yukarı). */
  function drawStripe(ctx, vertical) {
    ctx.save();
    ctx.translate(M, M);
    ctx.scale(S / 176, S / 176);
    if (vertical) ctx.rotate(Math.PI / 2);
    ctx.lineJoin = 'round';

    function rail(dir) {
      ctx.save();
      if (dir < 0) ctx.scale(1, -1);
      var y = -62;
      /* gölge (altın rayın arkasında) */
      ctx.fillStyle = 'rgba(60, 32, 6, .55)';
      rrPath(ctx, -62, y - 6 + 3, 100, 13, 6.5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(32, y - 11 + 3); ctx.lineTo(68, y + 3); ctx.lineTo(32, y + 17 + 3);
      ctx.closePath(); ctx.fill();
      /* altın gövde */
      var g = ctx.createLinearGradient(0, y - 7, 0, y + 7);
      g.addColorStop(0, '#fffbe2');
      g.addColorStop(0.42, '#f8cf58');
      g.addColorStop(1, '#c2821b');
      ctx.fillStyle = g;
      rrPath(ctx, -64, y - 7, 100, 14, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(30, y - 13); ctx.lineTo(70, y); ctx.lineTo(30, y + 13);
      ctx.closePath(); ctx.fill();
      /* koyu kontur */
      ctx.strokeStyle = 'rgba(110, 64, 10, .92)';
      ctx.lineWidth = 2;
      rrPath(ctx, -64, y - 7, 100, 14, 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(30, y - 13); ctx.lineTo(70, y); ctx.lineTo(30, y + 13);
      ctx.stroke();
      /* üst ışık */
      ctx.fillStyle = 'rgba(255, 255, 255, .72)';
      rrPath(ctx, -56, y - 4.6, 82, 3.2, 1.6);
      ctx.fill();
      /* elmas çivi */
      ctx.fillStyle = '#fffdf0';
      ctx.beginPath();
      ctx.moveTo(-42, y - 8.5); ctx.lineTo(-36, y); ctx.lineTo(-42, y + 8.5); ctx.lineTo(-48, y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(110, 64, 10, .85)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
    rail(1);
    rail(-1);
    ctx.restore();
  }

  /* Künefe bombası: amber alev dili halkası + köşe parıltıları */
  function drawBurst(ctx) {
    ctx.save();
    ctx.translate(M, M);
    ctx.scale(S / 176, S / 176);
    ctx.lineJoin = 'round';

    /* dış halka: koyu kontur + turuncu-altın şerit */
    ctx.strokeStyle = 'rgba(96, 44, 6, .9)';
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.stroke();
    var ring = ctx.createLinearGradient(-66, -66, 66, 66);
    ring.addColorStop(0, '#fff2b8');
    ring.addColorStop(0.45, '#f9a836');
    ring.addColorStop(1, '#c24c1b');
    ctx.strokeStyle = ring;
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 250, 220, .6)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 69.5, 0, Math.PI * 2); ctx.stroke();

    /* 8 alev dili: dönüşümlü uzun / kısa */
    for (var i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((Math.PI / 4) * i + Math.PI / 8);
      var len = i % 2 ? 11 : 16;
      ctx.beginPath();
      ctx.moveTo(-7.5, -62);
      ctx.quadraticCurveTo(-5.5, -62 - len, 0, -62 - len - 6);
      ctx.quadraticCurveTo(5.5, -62 - len, 7.5, -62);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? '#ffd35a' : '#ff9a2e';
      ctx.fill();
      ctx.strokeStyle = 'rgba(96, 44, 6, .92)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 252, 230, .88)';
      ctx.beginPath(); ctx.arc(0, -62 - len * 0.42, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    /* 4 köşe parıltısı */
    ctx.fillStyle = 'rgba(255, 252, 232, .96)';
    for (var k = 0; k < 4; k++) {
      ctx.save();
      ctx.rotate((Math.PI / 2) * k + Math.PI / 4);
      ctx.translate(0, -80);
      ctx.beginPath();
      ctx.moveTo(0, -6.5); ctx.lineTo(2, -2); ctx.lineTo(6.5, 0); ctx.lineTo(2, 2);
      ctx.lineTo(0, 6.5); ctx.lineTo(-2, 2); ctx.lineTo(-6.5, 0); ctx.lineTo(-2, -2);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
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
    /* koyu dış kontur (açık zeminlerde de okunur) */
    ctx.strokeStyle = 'rgba(104, 60, 10, .92)';
    ctx.lineWidth = 9;
    rrPath(ctx, -66, -66, 132, 132, 16);
    ctx.stroke();
    /* altın çerçeve */
    var g = ctx.createLinearGradient(-66, -66, 66, 66);
    g.addColorStop(0, '#fff6d6');
    g.addColorStop(0.45, '#f0cf7c');
    g.addColorStop(1, '#c8952f');
    ctx.strokeStyle = g;
    ctx.lineWidth = 5.5;
    rrPath(ctx, -66, -66, 132, 132, 16);
    ctx.stroke();
    /* ince iç çizgi */
    ctx.strokeStyle = 'rgba(255, 250, 226, .82)';
    ctx.lineWidth = 2;
    rrPath(ctx, -55, -55, 110, 110, 10);
    ctx.stroke();
    /* köşe mücevherleri (kehribar elmas + açık çekirdek) */
    [[-66, -66], [66, -66], [-66, 66], [66, 66]].forEach(function (p) {
      ctx.save();
      ctx.translate(p[0], p[1]);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#e8a12e';
      ctx.fillRect(-6.6, -6.6, 13.2, 13.2);
      ctx.strokeStyle = 'rgba(110, 64, 10, .92)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-6.6, -6.6, 13.2, 13.2);
      ctx.fillStyle = '#fff6cf';
      ctx.fillRect(-3.3, -3.3, 6.6, 6.6);
      ctx.restore();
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

  /* Renk bombası: sekiz renkli "şerbet halkası" + yıldız parıltıları.
     Merkez yalnız hafif ısınır; tatlı fotoğrafı görünür kalır. */
  function drawColorBomb(ctx) {
    ctx.save();
    ctx.translate(M, M);
    ctx.scale(S / 176, S / 176);

    /* koyu conta */
    ctx.strokeStyle = 'rgba(80, 40, 8, .82)';
    ctx.lineWidth = 12.5;
    ctx.beginPath(); ctx.arc(0, 0, 67, 0, Math.PI * 2); ctx.stroke();

    /* gökkuşağı şerbet halkası */
    var colors = ['#e9534b', '#f29a2e', '#f6d04a', '#5fb95a', '#3fb0a8', '#4a8fe0', '#8a6fe0', '#d95fb0'];
    ctx.lineWidth = 9;
    for (var i = 0; i < 8; i++) {
      var a0 = (Math.PI / 4) * i - Math.PI / 2 + 0.03;
      var a1 = a0 + Math.PI / 4 - 0.06;
      ctx.strokeStyle = colors[i];
      ctx.beginPath(); ctx.arc(0, 0, 67, a0, a1); ctx.stroke();
    }
    /* altın iç ve dış hat */
    ctx.strokeStyle = 'rgba(255, 248, 220, .92)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 60.5, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, 0, 73.5, 0, Math.PI * 2); ctx.stroke();

    /* 8 ışık yıldızı */
    ctx.fillStyle = 'rgba(255, 255, 246, .97)';
    for (var s = 0; s < 8; s++) {
      ctx.save();
      ctx.rotate((Math.PI / 4) * s);
      ctx.translate(0, -80);
      ctx.beginPath();
      ctx.moveTo(0, -7); ctx.lineTo(2.2, -2.2); ctx.lineTo(7, 0); ctx.lineTo(2.2, 2.2);
      ctx.lineTo(0, 7); ctx.lineTo(-2.2, 2.2); ctx.lineTo(-7, 0); ctx.lineTo(-2.2, -2.2);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    /* merkezde hafif sıcak ışık */
    ctx.globalCompositeOperation = 'screen';
    var rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 54);
    rg.addColorStop(0, 'rgba(255, 250, 228, .3)');
    rg.addColorStop(0.6, 'rgba(255, 220, 140, .16)');
    rg.addColorStop(1, 'rgba(255, 220, 140, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill();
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
