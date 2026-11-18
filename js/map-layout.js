/* ==========================================================================
   Baklava Crush — HARİTA YERLEŞİM SÖZLEŞMESİ  (mobil öncelikli)
   ---------------------------------------------------------------------------
   Bu dosya "sahne" ile "sanat" arasındaki sözleşmedir. Görsel üretirken bu
   değerlere uyulursa çizilen yol, üretilen arka planla birebir oturur.

   Koordinat sistemi
     • x: bandın yüzdesi (0–100). 50 = tam orta.
     • y: bandın üstünden itibaren piksel.
     • Yol, TÜM harita boyunca tek bir sinüs eğrisidir: bölüm numarası
       global olduğu için dünya sınırında eğri kırılmaz (kesintisiz akış).

   SANAT SÖZLEŞMESİ (görsel üretirken)
     • Her dünya için DİKEY 9:16 sahne üret → bgMode: 'cover'
     • veya YATAY 16:9 üret → bgMode: 'hero' (üstte tam genişlik, altında
       aynı tonla devam eden zemin)
     • Yolu görselin İÇİNE çizdirme; yol kodla çizilir. Görsel yalnızca
       manzara + dekor taşır. Yolun geçeceği koridoru boş bırak.
   ========================================================================== */
(function (global) {
  'use strict';

  var L = {};

  /* ------------------------------------------------------------- düğümler */
  L.node = {
    spacing: 88,        /* bölümler arası dikey mesafe (px) */
    topPad: 300,        /* ilk bölümün üstündeki boşluk (px) */
    bottomPad: 150,     /* son bölümün altındaki boşluk (px) */
    amplitude: 24,      /* yatay salınım: bandın %'si */
    wavelength: 7,      /* kaç bölümde bir tam S — referanstaki gibi ekranda görünür */
    edgeGuard: 24       /* düğüm merkezinin kenardan en az uzaklığı (%) */
  };

  /* Yol kalınlıkları (px, non-scaling-stroke) */
  L.road = {
    shadow: 46,
    rail: 38,
    marble: 27,
    stitch: 2
  };

  /* --------------------------------------------------------------- bantlar */
  L.band = {
    heroAspect: 0.5625,     /* 16:9 görsel birebir sığar (kırpma yok) */
    svgAspect: 0.3,         /* SVG siluet 1000×300 → 3.33:1 */
    maxWidth: 560,          /* mobil öncelikli sahne kolonu */
    seam: 64                /* dünyalar arası yumuşak geçiş yüksekliği */
  };

  /* ------------------------------------------------------- dünya süslemesi */
  /* side: levhanın ve büyük tatlı heykelinin hangi yana düşeceği */
  var DECOR = {
    1:  { side: 'left',  ground: '#e8f3e2' },
    2:  { side: 'right', ground: '#f3ead2' },
    3:  { side: 'left',  ground: '#f7ecd9' },
    4:  { side: 'right', ground: '#f6e7ec' },
    5:  { side: 'left',  ground: '#efe9fa' },
    6:  { side: 'right', ground: '#f8e9cf' },
    7:  { side: 'left',  ground: '#dceef7' },
    8:  { side: 'right', ground: '#fdeaf3' },
    9:  { side: 'left',  ground: '#f3e9f4' },
    10: { side: 'right', ground: '#fbf0d5' }
  };

  L.decor = function (index) {
    return DECOR[index] || { side: index % 2 ? 'left' : 'right', ground: '#f6ecd6' };
  };

  /* ------------------------------------------------------------ eğri + yol */
  /* Bölüm numarasına göre düğümün yatay konumu (%). Global → kesintisiz. */
  L.nodeX = function (level) {
    var n = L.node;
    var t = (level - 1) / n.wavelength * Math.PI * 2;
    var x = 50 + n.amplitude * Math.sin(t);
    return Math.max(n.edgeGuard, Math.min(100 - n.edgeGuard, x));
  };

  /* Catmull-Rom → kübik bezier (yumuşak, doğal kıvrım) */
  L.smoothPath = function (pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return 'M' + pts[0].x.toFixed(2) + ',' + pts[0].y.toFixed(1);
    var d = 'M' + pts[0].x.toFixed(2) + ',' + pts[0].y.toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i];
      var p1 = pts[i];
      var p2 = pts[i + 1];
      var p3 = pts[i + 2] || p2;
      var c1x = p1.x + (p2.x - p0.x) / 6;
      var c1y = p1.y + (p2.y - p0.y) / 6;
      var c2x = p2.x - (p3.x - p1.x) / 6;
      var c2y = p2.y - (p3.y - p1.y) / 6;
      d += ' C' + c1x.toFixed(2) + ',' + c1y.toFixed(1) +
        ' ' + c2x.toFixed(2) + ',' + c2y.toFixed(1) +
        ' ' + p2.x.toFixed(2) + ',' + p2.y.toFixed(1);
    }
    return d;
  };

  /* Bir dünyanın noktaları. width ölçülmüş sahne genişliği (px). */
  L.bandPoints = function (region, width) {
    var n = L.node;
    var count = region.to - region.from + 1;
    var hasImg = !!region.bgImage;
    var heroH = hasImg
      ? Math.round((width || L.band.maxWidth) * L.band.heroAspect)
      : Math.round((width || L.band.maxWidth) * L.band.svgAspect);
    var topPad = Math.max(n.topPad, heroH + 128);
    var pts = [];
    for (var i = 0; i < count; i++) {
      var level = region.from + i;
      pts.push({ x: L.nodeX(level), y: topPad + i * n.spacing });
    }

    /* Yol, sahne vitrinin İÇİNDEN çıkar: ilk düğümün üstünde iki ara nokta.
       Böylece görsel ile yol arasında kopukluk olmaz. */
    var lead = [];
    var first = pts[0];
    lead.push({ x: first.x, y: first.y - 118, ghost: true });
    lead.push({ x: first.x, y: first.y - 58, ghost: true });

    return {
      hero: heroH,
      points: pts,
      path: lead.concat(pts),
      phantom: lead.length,
      topPad: topPad,
      height: topPad + (count - 1) * n.spacing + n.bottomPad
    };
  };

  /* Yol genişliği (px) — css/scene.css'teki --road ile birebir aynı:
     clamp(74px, 22vw, 116px). NOT: `.sc-road` --road'ı kendi bildirir; bu
     yüzden `.sc-band` içindeki masaüstü geçersiz kılması uygulanmaz —
     korkuluk hesabı da aynı clamp'ı kullanır. */
  L.roadPx = function (width) {
    var vw = global.innerWidth || width || L.band.maxWidth;
    return Math.max(74, Math.min(116, vw * 0.22));
  };

  /* Yol yarı genişliği (bandın yüzdesi) — süs yerleşimi için. */
  L.roadHalfPct = function (width) {
    var w = width || L.band.maxWidth;
    return (L.roadPx(w) / 2) / w * 100;
  };

  global.BaklavaMapLayout = L;
})(window);
