/* ==========================================================================
   Baklava Crush — Saray Haritası (10 dünya · 500 bölüm)
   ---------------------------------------------------------------------------
   Candy Crush mantığında KIVRIMLI bir yol: bölüm noktaları sinüs eğrisi
   üzerinde zikzak ilerler, altın mermer yol SVG ile arkada çizilir.
   Her dünya kendi mimari sahnesiyle (köşk, saray, çeşme, köprü…) açılır.
   Bölüm ilerlemesi, yıldızlar ve kilitler mevcut oyun durumundan okunur.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = global.BaklavaApp;
  var D = global.BaklavaData;
  var L = global.BaklavaMapLayout;
  var Map = {};

  /* ------------------------------------------------------------ yardımcı */
  function esc(s) { return String(s == null ? '' : s); }

  /* --------------------------------------------------------- sahne çizimi */
  /* Sivri Osmanlı kubbesi */
  function dome(cx, baseY, r, h, cls) {
    return '<path class="' + (cls || 'h-dome') + '" d="M' + (cx - r) + ',' + baseY +
      ' C' + (cx - r) + ',' + (baseY - h * 0.5) + ' ' + (cx - r * 0.5) + ',' + (baseY - h * 0.88) + ' ' + cx + ',' + (baseY - h) +
      ' C' + (cx + r * 0.5) + ',' + (baseY - h * 0.88) + ' ' + (cx + r) + ',' + (baseY - h * 0.5) + ' ' + (cx + r) + ',' + baseY + ' Z"/>';
  }

  function minaret(x, baseY, h, w) {
    var top = baseY - h;
    return '<rect class="h-palace" x="' + (x - w / 2) + '" y="' + top + '" width="' + w + '" height="' + h + '" rx="' + (w / 2) + '"/>' +
      '<path class="h-roof" d="M' + (x - w) + ',' + top + ' L' + x + ',' + (top - w * 2.4) + ' L' + (x + w) + ',' + top + ' Z"/>' +
      '<rect class="h-light" x="' + (x - w) + '" y="' + (top + h * 0.24) + '" width="' + (w * 2) + '" height="' + (w * 0.42) + '" rx="2"/>' +
      '<circle class="h-crescent" cx="' + x + '" cy="' + (top - w * 3.2) + '" r="' + (w * 0.5) + '"/>';
  }

  function cypress(x, base, h) {
    var w = h * 0.22;
    return '<path class="h-tree" d="M' + x + ',' + base +
      ' C' + (x - w) + ',' + (base - h * 0.36) + ' ' + (x - w * 0.8) + ',' + (base - h * 0.78) + ' ' + x + ',' + (base - h) +
      ' C' + (x + w * 0.8) + ',' + (base - h * 0.78) + ' ' + (x + w) + ',' + (base - h * 0.36) + ' ' + x + ',' + base + ' Z"/>';
  }

  function cloud(x, y, s, o) {
    return '<g class="h-cloud" opacity="' + (o || 0.85) + '" transform="translate(' + x + ',' + y + ') scale(' + s + ')">' +
      '<ellipse cx="0" cy="0" rx="34" ry="16"/><ellipse cx="-26" cy="6" rx="22" ry="12"/>' +
      '<ellipse cx="26" cy="6" rx="24" ry="12"/><ellipse cx="4" cy="-10" rx="20" ry="12"/></g>';
  }

  /* Yapı varyantları: her dünyaya ayrı silüet */
  var LANDMARKS = {
    1: function () { /* Saray Bahçesi — orta köşk + revak */
      return '<rect class="h-palace" x="330" y="150" width="340" height="90"/>' +
        dome(500, 150, 120, 62) +
        '<rect class="h-light" x="360" y="182" width="34" height="58" rx="17"/>' +
        '<rect class="h-light" x="606" y="182" width="34" height="58" rx="17"/>' +
        '<path class="h-light" d="M470,240 L470,196 Q500,172 530,196 L530,240 Z"/>' +
        '<rect class="h-palace" x="200" y="186" width="130" height="54"/>' +
        '<rect class="h-palace" x="670" y="186" width="130" height="54"/>' +
        '<g class="h-arch">' + arch(210, 240, 30, 20, 4) + arch(690, 240, 30, 20, 4) + '</g>';
    },
    2: function () { /* Baklava Avlusu — baklava kuleleri */
      var t = '';
      [[300, 240, 54], [700, 240, 54], [360, 240, 40], [640, 240, 40]].forEach(function (p) {
        t += '<ellipse class="h-gold" cx="' + p[0] + '" cy="' + (p[1] - p[2]) + '" rx="46" ry="14"/>' +
          '<rect class="h-gold" x="' + (p[0] - 46) + '" y="' + (p[1] - p[2]) + '" width="92" height="' + p[2] + '" rx="6"/>' +
          '<ellipse class="h-light" cx="' + p[0] + '" cy="' + (p[1] - p[2] - 12) + '" rx="34" ry="10"/>';
      });
      return dome(500, 210, 150, 96) + '<rect class="h-palace" x="350" y="210" width="300" height="30"/>' + t;
    },
    3: function () { /* Künefe Bahçesi — tel platformlar */
      return dome(500, 200, 130, 84) +
        '<ellipse class="h-kunefe" cx="330" cy="238" rx="92" ry="20"/>' +
        '<ellipse class="h-light" cx="330" cy="232" rx="54" ry="14"/>' +
        '<ellipse class="h-kunefe" cx="690" cy="238" rx="92" ry="20"/>' +
        '<ellipse class="h-light" cx="690" cy="232" rx="54" ry="14"/>';
    },
    4: function () { /* Şerbetli Çarşı — revaklı çarşı */
      var a = '';
      for (var i = 0; i < 7; i++) a += arch(190 + i * 100, 244, 38, 26, 1);
      return '<rect class="h-palace" x="170" y="140" width="660" height="104"/>' +
        '<g class="h-arch">' + a + '</g>' +
        '<path class="h-roof" d="M170,140 L200,120 L230,140 L260,120 L290,140 L320,120 L350,140 L380,120 L410,140 L440,120 L470,140 L500,120 L530,140 L560,120 L590,140 L620,120 L650,140 L680,120 L710,140 L740,120 L770,140 L800,120 L830,140 Z"/>';
    },
    5: function () { /* Lokum Sarayı — renkli lokum kuleleri */
      var s = '';
      var cols = ['h-lokum-a', 'h-lokum-b', 'h-lokum-c', 'h-lokum-d'];
      [[280, 240], [330, 240], [670, 240], [720, 240]].forEach(function (p, i) {
        s += '<rect class="' + cols[i % 4] + '" x="' + (p[0] - 20) + '" y="' + (p[1] - 26) + '" width="40" height="26" rx="7"/>' +
          '<rect class="' + cols[(i + 1) % 4] + '" x="' + (p[0] - 20) + '" y="' + (p[1] - 56) + '" width="40" height="26" rx="7"/>' +
          '<rect class="' + cols[(i + 2) % 4] + '" x="' + (p[0] - 20) + '" y="' + (p[1] - 86) + '" width="40" height="26" rx="7"/>';
      });
      return dome(500, 214, 118, 78) + s;
    },
    6: function () { /* Sultan Sofrası — büyük ziyafet salonu */
      return '<rect class="h-palace" x="210" y="160" width="580" height="84"/>' +
        dome(500, 160, 190, 88) +
        '<g class="h-arch">' + arch(250, 244, 42, 30, 6) + '</g>' +
        '<ellipse class="h-gold" cx="500" cy="244" rx="170" ry="16"/>';
    },
    7: function () { /* İstanbul Sarayları — köprü + yalı */
      return '<rect class="h-water" x="0" y="200" width="1000" height="60"/>' +
        '<path class="h-palace" d="M0,200 Q250,160 500,196 Q750,232 1000,188 L1000,240 L0,240 Z"/>' +
        '<rect class="h-palace" x="150" y="150" width="200" height="54"/>' +
        dome(250, 150, 74, 40) + minaret(120, 204, 92, 9) + minaret(390, 204, 84, 8) +
        '<path class="h-bridge" d="M560,208 Q700,150 840,208" fill="none"/>' +
        '<rect class="h-bridge" x="560" y="204" width="280" height="6" rx="3"/>';
    },
    8: function () { /* Şekerleme Diyarı — şeker kuleleri */
      var c = '';
      [[300, 240, 96], [700, 240, 96], [400, 240, 66], [600, 240, 66]].forEach(function (p, i) {
        c += '<path class="' + (i % 2 ? 'h-candy-a' : 'h-candy-b') + '" d="M' + (p[0] - 26) + ',' + p[1] +
          ' Q' + (p[0] - 30) + ',' + (p[1] - p[2] * 0.6) + ' ' + p[0] + ',' + (p[1] - p[2]) +
          ' Q' + (p[0] + 30) + ',' + (p[1] - p[2] * 0.6) + ' ' + (p[0] + 26) + ',' + p[1] + ' Z"/>' +
          '<circle class="h-light" cx="' + p[0] + '" cy="' + (p[1] - p[2] - 6) + '" r="9"/>';
      });
      return dome(500, 206, 120, 80) + c;
    },
    9: function () { /* Harem Bahçeleri — kameriye + laleler */
      var tulip = '';
      for (var i = 0; i < 10; i++) {
        var x = 120 + i * 84;
        tulip += '<path class="h-tulip" d="M' + x + ',240 q-9,-18 0,-30 q9,12 0,30 Z"/>' +
          '<path class="h-tulip" d="M' + x + ',240 q-14,-8 -13,-19 q10,5 13,19 Z" opacity=".7"/>' +
          '<path class="h-stem" d="M' + x + ',240 l0,-16"/>';
      }
      return '<rect class="h-palace" x="380" y="150" width="240" height="92"/>' +
        dome(500, 150, 96, 54) +
        '<g class="h-arch">' + arch(396, 242, 34, 26, 4) + '</g>' + tulip;
    },
    10: function () { /* Büyük Sultan Sarayı — görkemli final */
      return '<rect class="h-palace" x="180" y="150" width="640" height="92"/>' +
        dome(500, 150, 210, 104) +
        dome(320, 190, 74, 44) + dome(680, 190, 74, 44) +
        minaret(150, 242, 150, 12) + minaret(850, 242, 150, 12) +
        '<g class="h-arch">' + arch(230, 242, 40, 34, 5) + '</g>' +
        '<ellipse class="h-gold" cx="500" cy="242" rx="200" ry="14"/>';
    }
  };

  /* kemer dizisi (x konumundan başlar) */
  function arch(x0, baseY, w, h, n) {
    var out = '';
    for (var i = 0; i < n; i++) {
      var x = x0 + i * (w + 12);
      out += '<path d="M' + x + ',' + baseY + ' L' + x + ',' + (baseY - h + 6) +
        ' Q' + (x + w / 2) + ',' + (baseY - h - 10) + ' ' + (x + w) + ',' + (baseY - h + 6) +
        ' L' + (x + w) + ',' + baseY + ' Z"/>';
    }
    return out;
  }

  /* Dünya giriş sahnesi */
  function heroSvg(region) {
    var k = region.key;
    var lm = (LANDMARKS[region.index] || LANDMARKS[1])();
    var trees = cypress(92, 258, 116) + cypress(146, 258, 88) +
      cypress(864, 258, 116) + cypress(918, 258, 88);

    var sweet = (D.sweets[region.sweetStart] || D.sweets[0]);
    var sweetImg = sweet.photo ? 'assets/sweets/' + sweet.photo + '.png' : '';

    return '<svg class="hero-svg sc-hero-svg" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="sky-' + k + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="' + region.sky1 + '"/>' +
          '<stop offset="100%" stop-color="' + region.sky2 + '"/>' +
        '</linearGradient>' +
        '<linearGradient id="land-' + k + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="' + region.land + '"/>' +
          '<stop offset="100%" stop-color="' + hexMix(region.land, '#ffffff', 0.45) + '"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect x="0" y="0" width="1000" height="300" fill="url(#sky-' + k + ')"/>' +
      /* güneş + bulutlar */
      '<circle class="h-sun" cx="828" cy="48" r="44"/>' +
      '<g class="hero-clouds">' + cloud(150, 52, 1, .85) + cloud(520, 34, .8, .7) + cloud(890, 76, .68, .6) + '</g>' +
      /* uzak tepeler */
      '<path class="h-hill" d="M0,196 Q190,140 380,178 Q560,216 740,172 Q880,140 1000,182 L1000,300 L0,300 Z"/>' +
      /* ana yapı — üstte, levhanın arkasında kalmayacak şekilde */
      '<g class="hero-landmark" transform="translate(0,-34)">' + lm + '</g>' +
      /* servi + bahçe */
      '<g class="hero-trees">' + trees + '</g>' +
      '<path fill="url(#land-' + k + ')" d="M0,250 Q250,232 500,246 Q750,260 1000,242 L1000,300 L0,300 Z"/>' +
      /* tatlı platformu — sol altta, levhayla çakışmaz */
      '<g class="hero-platform">' +
        '<ellipse class="h-shadow" cx="158" cy="286" rx="88" ry="12"/>' +
        '<ellipse class="h-marble" cx="158" cy="276" rx="78" ry="17"/>' +
        '<ellipse class="h-marble-top" cx="158" cy="269" rx="78" ry="17"/>' +
        (sweetImg ? '<image href="' + sweetImg + '" x="94" y="196" width="128" height="128" preserveAspectRatio="xMidYMid meet"/>' : '') +
      '</g>' +
      /* fenerler */
      '<g class="hero-lamps">' + lamp(300, 268) + lamp(700, 268) + '</g>' +
    '</svg>';
  }

  function lamp(x, baseY) {
    return '<rect class="h-lamp-post" x="' + (x - 2.5) + '" y="' + (baseY - 54) + '" width="5" height="54" rx="2"/>' +
      '<path class="h-lamp-glass" d="M' + (x - 11) + ',' + (baseY - 62) + ' L' + x + ',' + (baseY - 78) + ' L' + (x + 11) + ',' + (baseY - 62) + ' Z"/>' +
      '<circle class="h-lamp-glow" cx="' + x + '" cy="' + (baseY - 62) + '" r="17"/>';
  }

  /* #rrggbb → beyazla karıştır */
  function hexMix(a, b, t) {
    function p(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
    var A1 = p(a), B1 = p(b);
    var r = Math.round(A1[0] + (B1[0] - A1[0]) * t);
    var g = Math.round(A1[1] + (B1[1] - A1[1]) * t);
    var bl = Math.round(A1[2] + (B1[2] - A1[2]) * t);
    return '#' + [r, g, bl].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }

  /* ------------------------------------------------------------ düğümler */
  function difficultyOf(cfg) {
    if (cfg.boss) return { label: 'Efsanevi', cls: 'diff-boss' };
    if (cfg.hard) return { label: 'Zor', cls: 'diff-hard' };
    if (cfg.moves <= 16) return { label: 'Zor', cls: 'diff-hard' };
    if (cfg.moves >= 26) return { label: 'Kolay', cls: 'diff-easy' };
    return { label: 'Normal', cls: 'diff-normal' };
  }

  function starsHtml(n) {
    var out = '';
    for (var i = 0; i < 3; i++) out += '<i class="' + (i < n ? 'on' : '') + '">★</i>';
    return '<span class="lvl-stars">' + out + '</span>';
  }

  function nodeHtml(n, region, x, y) {
    var s = A.state;
    var st = s.stars[n] || 0;
    var unlocked = n <= s.unlocked;
    var current = n === s.unlocked;
    var cfg = D.generateLevel(n);
    var diff = difficultyOf(cfg);

    var cls = 'lvl';
    if (st > 0) cls += ' done';
    if (st === 3) cls += ' golden';       /* Altın Sultanlık */
    if (current) cls += ' current';
    if (!unlocked) cls += ' locked';
    if (cfg.hard) cls += ' hard';
    if (cfg.boss) cls += ' boss';
    cls += ' ' + diff.cls;

    var badge = '';
    if (!unlocked) badge = '<span class="sc-badge lock" aria-hidden="true">🔒</span>';
    else if (cfg.boss || st === 3) badge = '<span class="sc-badge boss" aria-hidden="true">♛</span>';

    return '<div class="' + cls + '" style="left:' + x.toFixed(2) + '%;top:' + Math.round(y) + 'px" data-level="' + n + '">' +
      (current ? '<span class="sc-play">OYNA</span><span class="sc-crown" aria-hidden="true"></span>' : '') +
      '<button type="button" class="lvl-btn" ' + (unlocked ? '' : 'aria-disabled="true"') +
        ' aria-label="Bölüm ' + n + ' — ' + cfg.name + (unlocked ? '' : ' (kilitli)') + '">' +
        '<span class="lvl-num">' + n + '</span>' +
        (unlocked ? starsHtml(st) : '') +
        badge +
      '</button>' +
    '</div>';
  }

  /* Gizli "Sultan Sevgisi" bonus düğümü — dünyanın altında altın madalyon */
  function bonusHtml(bonus, unlockedBonus) {
    var st = A.state.bonusStars && A.state.bonusStars[bonus.id] || 0;
    var cls = 'sc-bonus' + (unlockedBonus ? '' : ' locked') + (st ? ' done' : '');
    return '<div class="' + cls + '" data-bonus="' + bonus.id + '" data-after="' + bonus.after + '">' +
      '<button type="button" class="bonus-btn" aria-label="' + bonus.name + '">' +
        '<span class="bn-glyph">✦</span>' +
        '<span class="bn-label">' + (unlockedBonus ? bonus.name.replace('Sultan Sevgisi · ', '') : 'Gizli') + '</span>' +
        (unlockedBonus ? starsHtml(st) : '<span class="bn-lock">🔒</span>') +
      '</button>' +
    '</div>';
  }

  /* --------------------------------------------------------------- çizim */
  var lastWidth = 0;

  /* ---------------------------------------------------------------- yol SVG
     ÖNEMLİ: yol artık piksel uzayında çizilir (viewBox "0 0 genişlik yükseklik").
     Eskiden viewBox "0 0 100 h" idi; x yüzde, y piksel olduğu için ölçek
     oranı bozuktu — döndürülmüş hiçbir şekil (korkuluk dikmesi) doğru
     görünemiyordu. Piksel uzayında 1 birim = 1 CSS px; dikmeler, korkuluk
     kirişi ve gölgeler gerçek normal boyutlarında çizilir. */

  /* Catmull-Rom eğrisini yoğun örnekle (her ~5 px'te bir nokta + teğet) */
  function samplePath(pts, step) {
    var out = [];
    if (!pts || pts.length < 2) return out;
    step = step || 6;
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i],
          p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
      var c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      var segLen = Math.sqrt((p2.x - p1.x) * (p2.x - p1.x) + (p2.y - p1.y) * (p2.y - p1.y));
      var n = Math.max(2, Math.ceil(segLen / step));
      for (var k = 0; k < n; k++) {
        var t = k / n, u = 1 - t;
        var a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
        out.push({
          x: a * p1.x + b * c1x + c * c2x + d * p2.x,
          y: a * p1.y + b * c1y + c * c2y + d * p2.y,
          tx: 3 * u * u * (c1x - p1.x) + 6 * u * t * (c2x - c1x) + 3 * t * t * (p2.x - c2x),
          ty: 3 * u * u * (c1y - p1.y) + 6 * u * t * (c2y - c1y) + 3 * t * t * (p2.y - c2y)
        });
      }
    }
    var last = pts[pts.length - 1];
    var prev = out[out.length - 1] || { x: last.x, y: last.y - 1 };
    out.push({ x: last.x, y: last.y, tx: last.x - prev.x, ty: last.y - prev.y });
    return out;
  }

  /* Yoğun eğriyi normal yönünde kaydır. dist işaretli: + sağ, − sol. */
  function offsetDense(dense, dist) {
    var out = [];
    for (var i = 0; i < dense.length; i++) {
      var s = dense[i];
      var m = Math.sqrt(s.tx * s.tx + s.ty * s.ty) || 1;
      var nx = s.ty / m, ny = -s.tx / m;   /* teğet aşağı akarken sağ normal */
      out.push({ x: s.x + nx * dist, y: s.y + ny * dist, nx: nx, ny: ny });
    }
    return out;
  }

  /* Yoğun noktalardan düz çizgi yolu (örnekler zaten ~6 px aralıklı) */
  function polyPath(pts) {
    if (!pts.length) return '';
    var d = 'M' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
    for (var i = 2; i < pts.length; i += 2) {
      d += ' L' + pts[i].x.toFixed(1) + ' ' + pts[i].y.toFixed(1);
    }
    var last = pts[pts.length - 1];
    return d + ' L' + last.x.toFixed(1) + ' ' + last.y.toFixed(1);
  }

  var BALU_H = 15;       /* dikme yüksekliği (px) */
  var BALU_GAP = 30;     /* dikme aralığı (px) — tırtık değil, tek tek sütun */

  /* Korkuluk: taş kaide + oyma dikmeler + altın kiriş.
     dist = yol merkezinden korkuluk TABANINA uzaklık (px, işaretli).
     Dikmeler ekranda DİKEY durur (harita 2.5D), kiriş de taban çizgisinin
     BALU_H kadar yukarısından geçer — böylece korkuluk tek parça okunur. */
  function railHtml(dense, dist, baluId) {
    var base = offsetDense(dense, dist);
    var dBase = polyPath(base);
    var dCap = polyPath(base.map(function (p) {
      return { x: p.x, y: p.y - BALU_H };
    }));

    /* Dikmeler — eğri boyunca eşit yay uzunluğunda */
    var posts = '';
    var acc = BALU_GAP * 0.55, next = acc;
    for (var i = 1; i < base.length; i++) {
      var dx = base[i].x - base[i - 1].x, dy = base[i].y - base[i - 1].y;
      acc += Math.sqrt(dx * dx + dy * dy);
      if (acc < next) continue;
      next += BALU_GAP;
      var p = base[i];
      posts += '<use href="#' + baluId + '" transform="translate(' + p.x.toFixed(1) + ' ' +
        p.y.toFixed(1) + ')"/>';
    }

    return '<path class="rl-shadow" d="' + dBase + '"/>' +
      '<path class="rl-base" d="' + dBase + '"/>' +
      posts +
      '<path class="rl-cap" d="' + dCap + '"/>' +
      '<path class="rl-cap-hi" d="' + dCap + '"/>';
  }

  /* Tek dikme tanımı — her dünya kendi <defs>'ini taşır (id benzersiz).
     Renkler satır içi `style` ile verilir: `.sc-road path { fill: none }`
     kuralı sunum özniteliklerini (fill="...") ezer, satır içi stil ezmez. */
  function balusterDefs(id) {
    var M = 'style="fill:#fbf3df;stroke:#d9c9a3;stroke-width:.7"';
    var S = 'style="fill:#efe2c2;stroke:#d9c9a3;stroke-width:.6"';
    return '<defs><g id="' + id + '">' +
        '<path ' + M + ' d="M-3 0 C-4 -4.4 -2.3 -8.4 -3.2 -12 L3.2 -12 C2.3 -8.4 4 -4.4 3 0 Z"/>' +
        '<rect ' + S + ' x="-4.1" y="-14" width="8.2" height="2.6" rx="1.2"/>' +
        '<rect ' + S + ' x="-4.7" y="-2.2" width="9.4" height="2.8" rx="1.2"/>' +
        '<path style="fill:none;stroke:#fffdf4;stroke-width:1.2;stroke-linecap:round" d="M-1.7 -1.9 L-2 -11"/>' +
      '</g></defs>';
  }

  /* Yol + iki yanında gerçek korkuluk (referanstaki mermer korkuluk dili).
     worldId: her dünyanın kendi dikme tanımı için benzersiz kimlik. */
  function roadSvg(points, h, width, worldId) {
    var road = L.roadPx(width);
    var W = width || L.band.maxWidth;
    var baluId = 'bc-balu-' + worldId;

    /* yol merkez çizgisi, piksel uzayında */
    var centre = [];
    for (var i = 0; i < points.length; i++) {
      centre.push({ x: points[i].x / 100 * W, y: points[i].y });
    }
    var d = L.smoothPath(centre);

    var rails = '';
    var dense = samplePath(centre, 6);
    if (dense.length > 2) {
      /* taş korkuluk, altın kenarın hemen dışında */
      rails = railHtml(dense, -(road / 2 + 4.5), baluId) +
              railHtml(dense, road / 2 + 4.5, baluId);
    }

    var defs = balusterDefs(baluId);

    return '<svg class="sc-road" viewBox="0 0 ' + W + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
      defs +
      '<path class="rd-shadow" d="' + d + '"/>' +
      '<path class="rd-rim" d="' + d + '"/>' +
      '<path class="rd-rail" d="' + d + '"/>' +
      '<path class="rd-rail-hi" d="' + d + '"/>' +
      '<path class="rd-marble" d="' + d + '"/>' +
      '<path class="rd-stitch" d="' + d + '"/>' +
      rails +
    '</svg>';
  }

  function plaqueHtml(region, done, levels, stars, locked) {
    return '<div class="sc-plaque">' +
      '<span class="sp-kicker">Dünya ' + region.index + '</span>' +
      '<h2>' + region.name + '</h2>' +
      '<span class="sp-meta">Bölüm ' + region.from + '–' + region.to + ' · ★ ' + stars + '</span>' +
      '<i class="sp-bar"><i style="width:' + Math.round(done / levels * 100) + '%"></i></i>' +
      (locked ? '<span class="sc-lock">🔒 Bölüm ' + region.from + ' ile açılır</span>' : '') +
    '</div>';
  }

  function propHtml(region) {
    var sweet = D.sweets[region.sweetStart] || D.sweets[0];
    if (!sweet || !sweet.photo) return '';
    return '<div class="sc-prop" aria-hidden="true">' +
      '<img src="assets/sweets/' + sweet.photo + '.png" alt="" loading="lazy" decoding="async">' +
    '</div>';
  }

  /* Yolun iki yanını dolduran bahçe süsleri: fener, çalı, servi.
     Her düğümde bir tanesi, yolun ters tarafına yerleşir.
     NOT: Fener sprite'ı js/map-props.js'teki tek tanımdan gelir — iki ayrı
     fener çizimi tutmak stil ayrışmasına yol açıyordu. */
  var DECO_SPRITES = {
    lamp: null,   /* çalışma anında map-props'tan alınır */
    bush: '<svg viewBox="0 0 64 40" aria-hidden="true">' +
      '<ellipse cx="32" cy="34" rx="28" ry="7" fill="#8a6a2c" opacity=".18"/>' +
      '<circle cx="20" cy="24" r="12" fill="#7fae6a"/>' +
      '<circle cx="36" cy="20" r="15" fill="#8fbe78"/>' +
      '<circle cx="48" cy="26" r="10" fill="#77a463"/>' +
      '<circle cx="27" cy="17" r="4" fill="#f6b8c8"/>' +
      '<circle cx="43" cy="22" r="3.4" fill="#f6b8c8"/></svg>',
    cypress: '<svg viewBox="0 0 36 84" aria-hidden="true">' +
      '<path d="M18 84 C4 62 8 30 18 4 C28 30 32 62 18 84 Z" fill="#5f8f63"/>' +
      '<path d="M18 84 C11 62 13 34 18 12" fill="none" stroke="#4f7d53" stroke-width="1.6" opacity=".7"/></svg>'
  };

  function decoSpriteHtml(sprite) {
    if (sprite === 'lamp') {
      var MP = global.BaklavaMapProps;
      if (MP && MP.lamp) return MP.lamp;
      return '';
    }
    return DECO_SPRITES[sprite] || '';
  }

  var DECO_W = { lamp: 44, bush: 62, cypress: 32 };

  /* Süsler yolu takip eder: düğümün iki yanına, yolun dışına yerleşir.
     Sıra: çalı, servi, fener → referanstaki bahçe ritmi. */
  function decorHtml(points, width) {
    var out = '';
    var order = ['bush', 'cypress', 'lamp', 'cypress', 'bush'];
    var lastRight = null;
    for (var i = 0; i < points.length; i++) {
      var p = points[i];
      var sprite = order[i % order.length];

      /* düğümün konumuna göre dışa doğru: yol sağdaysa süs sağa */
      var side = p.x > 50 ? 'right' : 'left';
      /* aynı tarafa üst üste yığmayı önle: iki düğümde bir taraf değişsin */
      if (lastRight === (side === 'right') && sprite !== 'lamp') {
        side = side === 'right' ? 'left' : 'right';
      }
      lastRight = side === 'right';

      out += decoSprite(sprite, side, p, width);
    }
    return out;
  }

  function decoSprite(sprite, side, p, width) {
    var html = decoSpriteHtml(sprite);
    if (!html) return '';
    /* korkuluk ≈16 px; süs onun da dışında durur */
    var W0 = width || L.band.maxWidth;
    var roadPx = L.roadPx ? L.roadPx(W0) : W0 * 0.22;
    var gapPct = (roadPx / 2 + 20 + DECO_W[sprite] * 0.25) / W0 * 100;
    var x = side === 'right' ? p.x + gapPct : p.x - gapPct;
    x = Math.max(5, Math.min(95, x));
    return '<span class="sc-deco sc-deco-' + sprite + ' is-' + side + '"' +
      ' style="left:' + x.toFixed(1) + '%;top:' + Math.round(p.y) + 'px;width:' +
      DECO_W[sprite] + 'px">' + html + '</span>';
  }

  Map.render = function (opts) {
    var wrap = A.el.mapPath;
    if (!wrap) return;
    var s = A.state;
    var width = wrap.clientWidth || L.band.maxWidth;
    lastWidth = width;
    var html = '';

    D.regions.forEach(function (region) {
      var levels = region.to - region.from + 1;
      var done = 0, stars = 0;
      for (var n = region.from; n <= region.to; n++) {
        if (s.stars[n]) done++;
        stars += s.stars[n] || 0;
      }
      var lockedWorld = s.unlocked < region.from;
      var completed = done === levels;

      var geo = L.bandPoints(region, width);
      var decor = L.decor(region.index);

      var heroH = geo.hero;
      var bgMode = region.bgMode || (region.bgImage ? 'hero' : 'svg');

      var nodes = '';
      for (var j = 0; j < levels; j++) {
        nodes += nodeHtml(region.from + j, region, geo.points[j].x, geo.points[j].y);
      }

      var bonus = D.bonusFor(region.to);
      var bonusOpen = !!(bonus && s.bonusUnlocked && s.bonusUnlocked[bonus.id]);

      var styleVars = '--hero:' + heroH + 'px;--ground:' + decor.ground +
        ';--sky:' + (region.sky2 || '#eaf4fb');
      if (region.bgImage) styleVars += ';--tex:url(' + region.bgImage + ')';

      html += '<section class="sc-band bg-' + bgMode +
        (region.bgImage ? ' has-img' : '') +
        (lockedWorld ? ' is-locked' : '') + (completed ? ' is-complete' : '') +
        ' side-' + decor.side +
        '" data-world="' + region.index + '" data-region="' + region.key + '"' +
        ' style="' + styleVars + '">';

      /* zemin her zaman: uzun dünya boyunca doku sürer */
      html += '<div class="sc-ground" aria-hidden="true"></div>';

      /* sahne vitrini: SVG siluet her zaman yedek katman olarak basılır.
         Raster görsel varsa üstüne biner; yoksa/404 ise SVG sahneyi taşır. */
      html += '<div class="sc-visual" aria-hidden="true">' +
        heroSvg(region) +
        (region.bgImage
          ? '<div class="sc-visual-img" data-src="' + region.bgImage + '"></div>'
          : '') +
        '</div>';

      html += plaqueHtml(region, done, levels, stars, lockedWorld);
      html += propHtml(region);

      html += '<div class="sc-stage" style="height:' + geo.height + 'px">' +
        roadSvg(geo.path, geo.height, width, region.index) + decorHtml(geo.points, width) +
        (global.BaklavaMapProps ? global.BaklavaMapProps.place(geo.points, width, region.index) : '') +
        nodes +
      '</div>';

      html += '<div class="sc-gate' + (completed ? ' open' : '') + '">' +
        '<span class="gt-icon" aria-hidden="true">' + (completed ? '✦' : '⛩') + '</span>' +
        '<b>' + (completed ? 'Dünya tamamlandı!' : 'Dünya sonu') + '</b>' +
        '<i>' + (completed ? 'Sonraki diyara geçebilirsin.' : 'Tüm bölümleri tamamla, kapı açılsın.') + '</i>' +
      '</div>';

      if (bonus) html += bonusHtml(bonus, bonusOpen);

      html += '</section>';
    });

    wrap.innerHTML = html;

    /* Raster sahne: gerçekten yüklenirse SVG'nin üstüne biner.
       Yoksa/bozuksa hiç dokunulmaz → SVG sahne görünür (zarif geri düşüş).
       Uzantı toleransı: data.js .jpg diyorsa .png de denenir. */
    Array.prototype.forEach.call(wrap.querySelectorAll('.sc-visual-img'), function (el) {
      var url = el.dataset.src;
      var band = el.closest('.sc-band');
      if (!url) { el.remove(); if (band) band.classList.add('no-img'); return; }

      var candidates = [url];
      var alt = /\.jpe?g$/i.test(url) ? url.replace(/\.jpe?g$/i, '.png')
        : url.replace(/\.png$/i, '.jpg');
      if (alt !== url) candidates.push(alt);

      (function tryNext(i) {
        if (i >= candidates.length) {
          el.remove();
          if (band) band.classList.add('no-img');   /* SVG yedeği öne çıkar */
          return;
        }
        var probe = new Image();
        probe.onload = function () { el.style.backgroundImage = 'url(' + candidates[i] + ')'; };
        probe.onerror = function () { tryNext(i + 1); };
        probe.src = candidates[i];
      })(0);
    });

    /* tıklama */
    Array.prototype.forEach.call(wrap.querySelectorAll('.lvl-btn'), function (btn) {
      btn.addEventListener('click', function () {
        var host = btn.parentNode;
        var n = parseInt(host.dataset.level, 10);
        A.Sound.click();
        Map.openLevel(n);
      });
    });

    /* bonus düğümleri */
    Array.prototype.forEach.call(wrap.querySelectorAll('.bonus-btn'), function (btn) {
      btn.addEventListener('click', function () {
        var host = btn.parentNode;
        var after = parseInt(host.dataset.after, 10);
        A.Sound.click();
        Map.openBonus(after);
      });
    });

    A.updateChrome();
    if (!opts || opts.scroll !== false) Map.scrollToCurrent();
    if (A.Ads) A.Ads.mountSlots(document.getElementById('adSlotMap'));
  };

  /* Genişlik değişince sahneyi yeniden ölç: düğüm aralığı ve hero yüksekliği
     px'e bağlı olduğu için yeniden çizim gerekir. Kaydırma oranı korunur. */
  var rzTimer = null;
  global.addEventListener('resize', function () {
    if (rzTimer) clearTimeout(rzTimer);
    rzTimer = setTimeout(function () {
      var wrap = A.el.mapPath;
      if (!wrap) return;
      var w = wrap.clientWidth;
      if (!w || Math.abs(w - lastWidth) < 24) return;

      var before = lastWidth || 1;
      var docH = document.documentElement.scrollHeight || 1;
      var ratio = (global.scrollY || 0) / docH;

      Map.render({ scroll: false });

      var after = document.documentElement.scrollHeight || 1;
      global.scrollTo(0, Math.round(ratio * after));
      lastWidth = w;
    }, 200);
  });

  /* Mevcut bölümü görünür alana getir */
  Map.scrollToCurrent = function () {
    var el = document.querySelector('.sc-scene .lvl.current') ||
      document.querySelector('.sc-scene .lvl');
    if (!el) return;
    setTimeout(function () {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 80);
  };

  /* ------------------------------------------------------ bölüm penceresi */
  var GOAL_META = {
    score: { icon: '★', label: 'Puan hedefi' },
    jelly: { icon: '◆', label: 'Pudra şekeri' },
    chain: { icon: '⛓', label: 'Zincir çöz' },
    caramel: { icon: '▨', label: 'Karamel temizle' },
    rock: { icon: '⬢', label: 'Kaya şekeri kır' },
    ingredient: { icon: '◍', label: 'Kaymak düşür' }
  };

  Map.openLevel = function (n) {
    var s = A.state;
    var cfg = D.generateLevel(n);
    var locked = n > s.unlocked;
    var st = s.stars[n] || 0;
    var best = s.best[n] || 0;
    var diff = difficultyOf(cfg);

    if (locked) {
      A.toast('Bölüm ' + n + ' kilitli — önce ' + (n - 1) + '. bölümü tamamla.', 2200);
      Map.shakeNode(n);
      return;
    }

    var goals = cfg.goalList.map(function (g) {
      var m = GOAL_META[g.type] || GOAL_META.score;
      var val = g.count ? (g.count + ' adet') : A.fmt(cfg.target) + ' puan';
      return '<li class="ls-goal"><span class="ls-ico">' + m.icon + '</span>' +
        '<span class="ls-lbl">' + m.label + '</span><b>' + val + '</b></li>';
    }).join('');

    var boosters = (A.D.boosters || []).map(function (b) {
      var cnt = s.inventory[b.id] || 0;
      return '<span class="ls-booster' + (cnt ? '' : ' empty') + '" title="' + b.name + '">' +
        b.icon + '<i>' + cnt + '</i></span>';
    }).join('');

    var movesLine = cfg.timed
      ? 'Süre: <b>' + cfg.seconds + ' sn</b>'
      : 'Hamle: <b>' + cfg.moves + '</b>';

    A.openModal(
      '<div class="level-sheet">' +
        '<div class="ls-head">' +
          '<span class="ls-world">Dünya ' + cfg.region.index + ' · ' + cfg.region.name + '</span>' +
          '<div class="ls-numrow"><span class="ls-num">' + n + '</span>' +
            '<div class="ls-title"><b>' + cfg.name + '</b>' +
              '<span class="ls-diff ' + diff.cls + '">' + diff.label + '</span></div>' +
          '</div>' +
          '<div class="ls-stars">' + starsHtml(st) + '</div>' +
        '</div>' +
        '<div class="ls-body">' +
          '<div class="ls-row"><span>Hedefler</span><span>' + movesLine + '</span></div>' +
          '<ul class="ls-goals">' + goals + '</ul>' +
          '<div class="ls-row"><span>Jokerlerin</span><span class="ls-meta">' +
            (st ? 'En iyi: ' + A.fmt(best) : 'Henüz oynanmadı') + '</span></div>' +
          '<div class="ls-boosters">' + boosters + '</div>' +
        '</div>' +
        '<div class="ls-actions">' +
          '<button class="btn wide" id="lsStart">' + (st ? 'Tekrar Oyna' : 'Bölümü Başlat') + '</button>' +
          '<button class="btn soft wide" id="lsShop">Joker Dükkânı</button>' +
          '<button class="btn ghost wide" id="lsClose">Kapat</button>' +
        '</div>' +
      '</div>', 'level'
    );

    A.bindModal('lsStart', function () {
      A.closeModal();
      A.startLevel(n);
    });
    A.bindModal('lsShop', function () { A.closeModal(); if (A.openShop) A.openShop(); });
    A.bindModal('lsClose', function () { A.closeModal(); });
  };

  /* ------------------------------------------------------ gizli bonus bölüm */
  Map.openBonus = function (after) {
    var s = A.state;
    var bonus = D.bonusFor(after);
    if (!bonus) return;

    if (!(s.bonusUnlocked && s.bonusUnlocked[bonus.id])) {
      A.toast('Gizli bölüm! ' + after + '. bölümü 3 yıldızla bitir.', 2600);
      return;
    }

    var cfg = D.generateBonus(after);
    var st = (s.bonusStars && s.bonusStars[bonus.id]) || 0;

    A.openModal(
      '<div class="level-sheet bonus-sheet">' +
        '<div class="ls-head">' +
          '<span class="ls-world">Gizli Bölüm · Sultan Sevgisi</span>' +
          '<div class="ls-numrow">' +
            '<span class="ls-num bonus-medal">✦</span>' +
            '<div class="ls-title"><b>' + cfg.name + '</b>' +
              '<span class="ls-diff diff-boss">Ödül Bölümü</span></div>' +
          '</div>' +
          '<div class="ls-stars">' + starsHtml(st) + '</div>' +
        '</div>' +
        '<div class="ls-body">' +
          '<p class="bonus-note">Sultanın özel ikramı: bol hamle, cömert yıldızlar. ' +
            'Her oynanışta saray altını kazandırır.</p>' +
          '<div class="ls-row"><span>Hedef</span><span>Hamle: <b>' + cfg.moves + '</b></span></div>' +
          '<ul class="ls-goals">' +
            '<li class="ls-goal"><span class="ls-ico">★</span>' +
              '<span class="ls-lbl">Puan hedefi</span><b>' + A.fmt(cfg.target) + '</b></li>' +
          '</ul>' +
        '</div>' +
        '<div class="ls-actions">' +
          '<button class="btn wide" id="bnStart">' + (st ? 'Yeniden Oyna' : 'Bonusu Oyna') + '</button>' +
          '<button class="btn ghost wide" id="bnClose">Kapat</button>' +
        '</div>' +
      '</div>', 'level'
    );
    A.bindModal('bnStart', function () { A.closeModal(); A.startBonus(after); });
    A.bindModal('bnClose', function () { A.closeModal(); });
  };

  Map.shakeNode = function (n) {    var el = document.querySelector('.lvl[data-level="' + n + '"]');
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    setTimeout(function () { el.classList.remove('shake'); }, 600);
  };

  /* Yeni dünya açıldığında kutlama. onGo verilirse buton onu çalıştırır. */
  Map.announceWorld = function (level, onGo) {
    var r = D.regionOf(level);
    if (r.from !== level) { if (onGo) onGo(); return; }
    A.openModal(
      '<div class="world-unlock">' +
        '<div class="wu-burst" aria-hidden="true">✦</div>' +
        '<div class="eyebrow">Yeni diyar açıldı</div>' +
        '<h2>Dünya ' + r.index + '</h2>' +
        '<p class="wu-name">' + r.name + '</p>' +
        '<p class="lede">' + r.desc + '</p>' +
        '<div class="actions">' +
          '<button class="btn wide" id="wuGo">Keşfetmeye Başla</button>' +
        '</div>' +
      '</div>', 'world-unlock-modal'
    );
    A.Sound.win();
    A.Nida.say('win');
    A.bindModal('wuGo', function () {
      A.closeModal();
      if (typeof onGo === 'function') { onGo(); return; }
      A.Map.show();
      setTimeout(function () {
        var w = document.querySelector('.sc-band[data-world="' + r.index + '"]');
        if (w) w.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }, 120);
    });
  };

  Map.show = function () {
    A.showScreen('map');
    Map.render();
  };

  global.BaklavaMap = Map;
  A.Map = Map;
})(window);
