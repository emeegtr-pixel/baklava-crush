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
  var Map = {};

  var SPACING = 74;      /* dikey düğüm aralığı (px) */
  var TOP_PAD = 84;      /* ilk düğümün üstündeki boşluk */
  var BOTTOM_PAD = 96;
  var SWING = 31;        /* yatay salınım (%) */

  /* ------------------------------------------------------------ yardımcı */
  function esc(s) { return String(s == null ? '' : s); }

  function nodeX(i, worldIdx) {
    /* sinüs + dünya fazı: her dünya farklı yerden kıvrılır */
    return 50 + SWING * Math.sin(i * 0.72 + worldIdx * 1.15);
  }

  /* Catmull-Rom → kübik bezier: yumuşak yol */
  function smoothPath(pts) {
    if (pts.length < 2) return '';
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
  }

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

    return '<svg class="hero-svg" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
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

  function nodeHtml(n, region, x, y, worldIdx) {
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
    if (!unlocked) badge = '<span class="lvl-badge lvl-lock" aria-hidden="true">🔒</span>';
    else if (st === 3) badge = '<span class="lvl-badge lvl-gold" aria-hidden="true">♛</span>';
    else if (cfg.boss) badge = '<span class="lvl-badge lvl-crown" aria-hidden="true">♛</span>';
    else if (cfg.hard) badge = '<span class="lvl-badge lvl-skull" aria-hidden="true">☠</span>';

    return '<div class="' + cls + '" style="left:' + x.toFixed(2) + '%;top:' + y + 'px" data-level="' + n + '">' +
      '<button type="button" class="lvl-btn" ' + (unlocked ? '' : 'aria-disabled="true"') +
        ' aria-label="Bölüm ' + n + ' — ' + cfg.name + (unlocked ? '' : ' (kilitli)') + '">' +
        '<span class="lvl-num">' + n + '</span>' +
        (unlocked ? starsHtml(st) : '') +
        badge +
      '</button>' +
      (current ? '<span class="lvl-play">OYNA</span>' : '') +
    '</div>';
  }

  /* Gizli "Sultan Sevgisi" bonus düğümü — dünyanın altında altın madalyon */
  function bonusHtml(bonus, unlockedBonus, cx) {
    var st = A.state.bonusStars && A.state.bonusStars[bonus.id] || 0;
    var cls = 'bonus-node' + (unlockedBonus ? '' : ' locked') + (st ? ' done' : '');
    return '<div class="' + cls + '" style="left:' + cx + '%" data-bonus="' + bonus.id + '" data-after="' + bonus.after + '">' +
      '<button type="button" class="bonus-btn" aria-label="' + bonus.name + '">' +
        '<span class="bn-glyph">✦</span>' +
        '<span class="bn-label">' + (unlockedBonus ? bonus.name.replace('Sultan Sevgisi · ', '') : 'Gizli') + '</span>' +
        (unlockedBonus ? starsHtml(st) : '<span class="bn-lock">🔒</span>') +
      '</button>' +
    '</div>';
  }

  /* --------------------------------------------------------------- çizim */
  Map.render = function () {
    var wrap = A.el.mapPath;
    if (!wrap) return;
    var s = A.state;
    var html = '';

    D.regions.forEach(function (region, wi) {
      var levels = region.to - region.from + 1;
      var done = 0, stars = 0;
      for (var n = region.from; n <= region.to; n++) {
        if (s.stars[n]) done++;
        stars += s.stars[n] || 0;
      }
      var lockedWorld = s.unlocked < region.from;
      var completed = done === levels;

      var pts = [];
      for (var i = 0; i < levels; i++) {
        pts.push({ x: nodeX(i, wi), y: TOP_PAD + i * SPACING });
      }
      var pathH = TOP_PAD + (levels - 1) * SPACING + BOTTOM_PAD;
      var d = smoothPath(pts);

      html += '<section class="world' + (lockedWorld ? ' is-locked' : '') + (completed ? ' is-complete' : '') +
        '" data-world="' + region.index + '" data-region="' + region.key + '">';

      /* ---- dünya giriş sahnesi ---- */
      html += '<div class="world-hero' + (region.bgImage ? ' has-bg' : '') + '">' +
        (region.bgImage ? '<div class="world-hero-bg" style="background-image:url(' + region.bgImage + ')"></div>' : '') +
        heroSvg(region) +
        '<div class="world-banner">' +
          '<span class="world-kicker">Dünya ' + region.index + ' · ' + region.from + '–' + region.to + '</span>' +
          '<h2>' + region.name + '</h2>' +
          '<p>' + region.desc + '</p>' +
          '<div class="world-progress">' +
            '<span class="wp-stars">★ ' + stars + '</span>' +
            '<i class="wp-bar"><span style="width:' + Math.round(done / levels * 100) + '%"></span></i>' +
            '<span class="wp-count">' + done + '/' + levels + '</span>' +
          '</div>' +
        '</div>' +
        (lockedWorld ? '<div class="world-lock"><span>🔒</span><b>Kilitli</b><i>Bölüm ' + region.from + ' için ' +
          (region.from - 1) + '. bölümü tamamla</i></div>' : '') +
      '</div>';

      /* ---- yol ---- */
      html += '<div class="world-path" style="height:' + pathH + 'px">' +        '<svg class="road-svg" viewBox="0 0 100 ' + pathH + '" preserveAspectRatio="none" aria-hidden="true">' +
          '<path class="road-edge" d="' + d + '"/>' +
          '<path class="road-gold" d="' + d + '"/>' +
          '<path class="road-marble" d="' + d + '"/>' +
          '<path class="road-stitch" d="' + d + '"/>' +
        '</svg>' +
        '<div class="world-deco" aria-hidden="true"></div>' +
        (function () {
          var h = '';
          for (var j = 0; j < levels; j++) {
            h += nodeHtml(region.from + j, region, pts[j].x, pts[j].y, wi);
          }
          return h;
        })() +
      '</div>';

      /* ---- dünya sonu kapısı + gizli bonus ---- */
      var bonus = D.bonusFor(region.to);
      var bonusOpen = !!(bonus && s.bonusUnlocked && s.bonusUnlocked[bonus.id]);

      html += '<div class="world-gate' + (completed ? ' open' : '') + '">' +
        '<span class="gate-icon" aria-hidden="true">' + (completed ? '✦' : '⛩') + '</span>' +
        '<b>' + (completed ? 'Dünya tamamlandı!' : 'Dünya sonu') + '</b>' +
        '<i>' + (completed ? 'Sonraki diyara geçebilirsin.' : 'Tüm bölümleri bitir, kapı açılsın.') + '</i>' +
        (bonus ? bonusHtml(bonus, bonusOpen, 50) : '') +
      '</div>';

      html += '</section>';
    });

    wrap.innerHTML = html;

    /* raster fon: yalnızca gerçekten yüklenirse boya.
       Görsel henüz yoksa siluet katmanı tam opaklıkta kalır (tasarım bozulmaz).
       Uzantı toleransı: .jpg → .png → pes et */
    Array.prototype.forEach.call(wrap.querySelectorAll('.world-hero.has-bg'), function (hero) {
      var bg = hero.querySelector('.world-hero-bg');
      if (!bg) { hero.classList.remove('has-bg'); return; }
      var url = (bg.style.backgroundImage || '').replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
      if (!url) { hero.classList.remove('has-bg'); return; }

      var candidates = [url];
      var alt = /\.jpe?g$/i.test(url)
        ? url.replace(/\.jpe?g$/i, '.png')
        : url.replace(/\.png$/i, '.jpg');
      if (alt !== url) candidates.push(alt);

      bg.style.backgroundImage = 'none';
      (function tryNext(i) {
        if (i >= candidates.length) {
          hero.classList.remove('has-bg');
          bg.style.display = 'none';
          return;
        }
        var probe = new Image();
        probe.onload = function () { bg.style.backgroundImage = 'url(' + candidates[i] + ')'; };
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
    Map.scrollToCurrent();
    if (A.Ads) A.Ads.mountSlots(document.getElementById('adSlotMap'));
  };

  /* Mevcut bölümü görünür alana getir */
  Map.scrollToCurrent = function () {
    var el = document.querySelector('.map-scroll .lvl.current') ||
      document.querySelector('.map-scroll .lvl');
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
        var w = document.querySelector('.world[data-world="' + r.index + '"]');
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
