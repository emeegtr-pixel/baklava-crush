/* ==========================================================================
   Baklava Crush — 2.5D DÜNYA HARİTASI (tek parça perspektif koridor)
   --------------------------------------------------------------------------
   Eski "üstte sabit manzara kutusu + altta düz harita" ayrımı kaldırıldı.
   Tek sahne: yol ekranın altından başlar, ufuktaki saray kubbelerine doğru
   perspektifle daralır; düğümler ve süsler ufka yaklaştıkça küçülür.

   Katmanlar (scrollSpeed):
     sky    0.1x  gökyüzü, bulutlar, ufuk silueti, uzak panorama
     far    0.4x  tepeler, serviler, su kemeri, uzak çeşmeler
     ground 1.0x  perspektif çimen/mermer/altın yol (canvas) + düğümler
     fore   1.3x  kenarlarda bulanık servi, sütun, lale, tabak (DOF)

   Performans
     • Kaydırma passive dinlenir; tüm hesap tek rAF içinde toplanır.
     • Boşta JS döngüsü YOK — bulut, su, yaprak, mevcut düğüm nabzı CSS.
     • Düğümler sabit (500); yalnız görünen ~15 tanesinin transform'u değişir.
     • Süsler ve ön plan sanal havuzdadır (DOM'a ~40 düğüm).
     • Canvas DPR'si 2 ile sınırlı; yalnız kaydırma/dünya değişiminde çizilir.

   Dışa açılan: global.BaklavaWorldMap (WM). map.js bunu Map API'sine bağlar.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = global.BaklavaApp || {};
  var D = global.BaklavaData;
  var L = global.BaklavaMapLayout;
  var MP = global.BaklavaMapProps;

  var WM = {};

  /* ------------------------------------------------------------- sabitler */
  var SPEED = { sky: 0.1, far: 0.4, ground: 1.0, fore: 1.3 };
  var PX = 96;           /* bir bölümün kameradaki kaydırma karşılığı (px) */
  var Q = 3.1;           /* perspektif yumuşatma katsayısı */
  var P = 3.9;           /* ölçek payı: scale(d) = P / (d + Q) */
  var D_NEAR = 0.56;     /* kameranın hemen önü (alt çubuğun üstünde kal) */
  var D_FAR = 7.8;       /* görüş menzili (bölüm adımı) */
  var AHEAD = 1.55;      /* mevcut bölümün kameradan uzaklığı */
  var CAM_MIN = -0.5;
  var FORE = 0.72;       /* ön plan derinlik çarpanı → ~1.39x hız (1.3 hedef) */

  WM.SPEED = SPEED;
  WM.PX_PER_LEVEL = PX;

  /* ------------------------------------------------------------- yardımcı */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  WM.clamp = clamp;

  function hexRgb(h) {
    h = (h || '#cccccc').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
  }
  function rgbHex(r, g, b) {
    function c(v) { v = Math.round(clamp(v, 0, 255)); return ('0' + v.toString(16)).slice(-2); }
    return '#' + c(r) + c(g) + c(b);
  }
  function mix(a, b, t) {
    var x = hexRgb(a), y = hexRgb(b);
    return rgbHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
  }
  function rgbs(h, a) { return rgba(h, a); }
  function rgba(h, a) {
    var c = hexRgb(h);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }
  WM.mix = mix;

  /* --------------------------------------------------------- projeksiyon
     d: bölüm adımı cinsinden kameradan uzaklık (0 = kamera, ∞ = ufuk).
     Sadece matematik — testler doğrudan çağırır. */
  WM.scaleAt = function (d) { return P / (Math.max(0, d) + Q); };
  WM.fracAt = function (d) { return Q / (Math.max(0, d) + Q); };   /* 0..1 (1 = ekran altı) */
  WM.yAt = function (d, H, HZ) { return HZ + (H - HZ) * WM.fracAt(d); };
  var FOCUS_BIAS = 1.3;  /* mevcut bölüm ekranın ~2/3 yüksekliğine oturur */
  WM.camForLevel = function (n) { return n - AHEAD - FOCUS_BIAS; };
  WM.levelAtCam = function (cam) { return cam + AHEAD; };

  /* Yolun yatay konumu: ufka yaklaştıkça salınım sönümlenir ki koridor
     zikzak değil, ufuk noktasına akan yumuşak bir kıvrım gibi görünsün. */
  WM.lateral = function (pos, d, SW) {
    var sx = SW === undefined ? (S ? S.SW : 440) : SW;
    var s = WM.scaleAt(d);
    /* yumuşak sönüm (smoothstep): ufka doğru salınım sıfıra akar, yol kırılmaz */
    var t = clamp((d - 2.2) / 7.2, 0, 1);
    var damp = 1 - (t * t * (3 - 2 * t));
    return (L.nodeX(pos) - 50) / 100 * sx * s * 1.45 * (0.03 + 0.97 * damp);
  };
  WM.roadX = function (pos, d) {
    if (!S) return 0;
    return S.CX + WM.lateral(pos, d, S.SW);
  };

  /* --------------------------------------------------------------- palet */
  function basePal(region) {
    var dec = L && L.decor ? L.decor(region.index) : { ground: '#f6ecd6' };
    var land = region.land || '#a9cf9a';
    return {
      sky1: region.sky1 || '#cfeaf7',
      sky2: region.sky2 || '#eaf7ef',
      land: land,
      accent: region.accent || '#2f8f6a',
      ground: dec.ground || '#f6ecd6',
      /* çimen: dünyanın toprak tonu + bahçe yeşili */
      grassTop: mix(land, '#ffffff', 0.52),
      grassMid: mix(land, '#6aa65a', 0.42),
      grassBot: mix(mix(land, '#5c9a52', 0.55), '#3d6e38', 0.28),
      marble: '#fdf7e6',
      gold: '#c9a227',
      goldD: '#8a5f14',
      goldL: '#f3dda0',
      haze: mix(region.sky2 || '#eaf7ef', '#ffffff', 0.35)
    };
  }
  function blendPal(a, b, t) {
    if (t <= 0) return a;
    if (t >= 1) return b;
    var o = {};
    Object.keys(a).forEach(function (k) { o[k] = mix(a[k], b[k], t); });
    return o;
  }

  /* Dünya geçişi: kamera sonraki dünyaya 3.2 bölüm kala çapraz geçiş yapar */
  function worldAt(cam) {
    var wF = cam + 2.2;
    var r1 = D.regionOf(clamp(Math.floor(wF), 1, 500));
    var nextFrom = r1.to + 1;
    var t = 0, r2 = r1;
    if (nextFrom <= 500 && wF > nextFrom - 3.2) {
      t = clamp((wF - (nextFrom - 3.2)) / 3.2, 0, 1);
      r2 = D.regionOf(nextFrom);
    }
    return { r1: r1, r2: r2, t: t, pal: blendPal(basePal(r1), basePal(r2), t) };
  }

  /* --------------------------------------------------------------- durum */
  var S = null;   /* ölçülmüş sahne durumu (mount ile kurulur) */

  WM.ready = function () { return !!(S && S.wrap && A.state && A.state.view === 'map'); };

  /* ------------------------------------------------------- düğüm işaretleme */
  function starsHtml(n) {
    var out = '';
    for (var i = 0; i < 3; i++) out += '<i class="' + (i < n ? 'on' : '') + '">★</i>';
    return '<span class="lvl-stars">' + out + '</span>';
  }

  function nodeHtml(n) {
    var st = A.state.stars[n] || 0;
    var unlocked = n <= A.state.unlocked;
    var current = n === A.state.unlocked;
    var cfg = D.generateLevel(n);

    var cls = 'lvl';
    if (st > 0) cls += ' done';
    if (st === 3) cls += ' golden';
    if (current) cls += ' current';
    if (!unlocked) cls += ' locked';
    if (cfg.hard) cls += ' hard';
    if (cfg.boss) cls += ' boss';

    var badge = '';
    if (!unlocked) badge = '<span class="sc-badge lock" aria-hidden="true">🔒</span>';
    else if (cfg.boss || st === 3) badge = '<span class="sc-badge boss" aria-hidden="true">♛</span>';

    return '<div class="' + cls + '" data-level="' + n + '">' +
      (current ? '<span class="sc-play">OYNA</span><span class="sc-crown" aria-hidden="true"></span>' : '') +
      '<button type="button" class="lvl-btn" ' + (unlocked ? '' : 'aria-disabled="true"') +
        ' aria-label="Bölüm ' + n + ' — ' + cfg.name + (unlocked ? '' : ' (kilitli)') + '">' +
        '<span class="lvl-num">' + n + '</span>' +
        (unlocked ? starsHtml(st) : '') +
        badge +
      '</button>' +
    '</div>';
  }

  function buildNodes() {
    var html = '';
    for (var n = 1; n <= D.maxLevel; n++) html += nodeHtml(n);
    S.nodesEl.innerHTML = html;
    S.nodeEls = [];
    var els = S.nodesEl.querySelectorAll('.lvl');
    for (var i = 0; i < els.length; i++) S.nodeEls[+els[i].dataset.level] = els[i];
  }

  /* ----------------------------------------------------- süs & ön plan tanımı
     Süsler yola bağlıdır (dünya düzenine göre deterministik). DOM'a hepsi
     basılmaz; görünen dilim için sanal havuz kullanılır. */
  var SMALL = ['roses', 'cypress', 'lamp', 'tulips', 'nuts', 'cezve'];
  var BIG = ['gazebo', 'fountain', 'arch', 'kunefe', 'baklava'];

  function buildProps() {
    var defs = [];
    for (var n = 1; n <= D.maxLevel; n++) {
      var reg = D.regionOf(n);
      var side = (n % 2 === 0) ? 1 : -1;
      defs.push({ pos: n, side: side, kind: SMALL[(n * 3 + reg.index) % SMALL.length], big: false });
      if (n % 3 === 1) {
        defs.push({ pos: n + 0.42, side: -side, kind: BIG[(Math.floor(n / 3) + reg.index) % BIG.length], big: true });
      }
      if (n === reg.from && n > 1) {
        defs.push({ pos: n - 0.08, side: 1, kind: 'arch', big: true });
      }
    }
    defs.sort(function (a, b) { return a.pos - b.pos; });
    return defs;
  }

  var FORE_KINDS = ['cypress', 'tulips', 'column', 'plate', 'cypress', 'tulips'];
  function buildFore() {
    var defs = [];
    for (var n = 1; n <= D.maxLevel; n++) {
      defs.push({ pos: n + 0.28, side: (n % 2 ? -1 : 1), kind: FORE_KINDS[(n * 5) % FORE_KINDS.length] });
    }
    return defs;
  }

  /* Ön plan süsleri (map-props'ta olmayan iki tanesi burada) */
  var FORE_SVG = {
    column: '<svg viewBox="0 0 56 176" aria-hidden="true">' +
      '<ellipse cx="28" cy="170" rx="22" ry="6" fill="#6d4a0e" opacity=".22"/>' +
      '<rect x="10" y="160" width="36" height="10" rx="3" fill="#d9cdb2"/>' +
      '<rect x="10" y="160" width="36" height="4" rx="2" fill="#fbf8ef"/>' +
      '<rect x="16" y="36" width="24" height="124" fill="#eee7d6"/>' +
      '<rect x="16" y="36" width="8" height="124" fill="#fbf8ef"/>' +
      '<path d="M16 36v124h24V36" fill="none" stroke="#c8bfa8" stroke-width="1.2"/>' +
      '<g stroke="#d8cdb4" stroke-width="1" opacity=".7"><path d="M22 44v108"/><path d="M28 44v108"/><path d="M34 44v108"/></g>' +
      '<rect x="10" y="26" width="36" height="11" rx="3" fill="#c9a227"/>' +
      '<rect x="10" y="26" width="36" height="4" rx="2" fill="#f3dda0"/>' +
      '<path d="M12 26 Q28 6 44 26 Z" fill="#e8c766"/>' +
      '<circle cx="28" cy="8" r="4.4" fill="#c9a227"/>' +
    '</svg>',
    plate: '<svg viewBox="0 0 120 64" aria-hidden="true">' +
      '<ellipse cx="60" cy="54" rx="50" ry="8" fill="#6d4a0e" opacity=".2"/>' +
      '<ellipse cx="60" cy="46" rx="50" ry="12" fill="#8a5f14"/>' +
      '<ellipse cx="60" cy="42" rx="50" ry="12" fill="#c9a227"/>' +
      '<ellipse cx="60" cy="40" rx="40" ry="8.5" fill="#f3dda0"/>' +
      /* lokum küpleri */
      '<rect x="28" y="30" width="15" height="13" rx="3.5" fill="#f3c0d0"/><rect x="28" y="30" width="15" height="4.5" rx="2" fill="#fbe0e8"/>' +
      '<rect x="44" y="27" width="15" height="14" rx="3.5" fill="#e7a33c"/><rect x="44" y="27" width="15" height="4.5" rx="2" fill="#f7cf86"/>' +
      '<rect x="60" y="30" width="15" height="13" rx="3.5" fill="#c94f43"/><rect x="60" y="30" width="15" height="4.5" rx="2" fill="#e88a7d"/>' +
      '<rect x="76" y="29" width="14" height="12" rx="3.5" fill="#b9d38a"/><rect x="76" y="29" width="14" height="4" rx="2" fill="#def0bc"/>' +
      /* nar taneleri */
      '<g fill="#a8322c"><circle cx="20" cy="40" r="2.4"/><circle cx="23" cy="36" r="2"/><circle cx="17" cy="37" r="1.8"/></g>' +
      '<g fill="#e2607f"><circle cx="99" cy="38" r="2.4"/><circle cx="103" cy="41" r="2"/><circle cx="96" cy="42" r="1.8"/></g>' +
      /* altın tepsi kenar ışığı */
      '<path d="M14 40 Q60 52 106 40" stroke="#fff6d6" stroke-width="1.6" fill="none" opacity=".75"/>' +
    '</svg>'
  };

  function spriteFor(kind) {
    if (FORE_SVG[kind]) return FORE_SVG[kind];
    if (MP && MP[kind]) return MP[kind];
    return '';
  }

  function makePool(container, size, cls) {
    var pool = [];
    for (var i = 0; i < size; i++) {
      var el = document.createElement('span');
      el.className = cls;
      el.setAttribute('aria-hidden', 'true');
      el.style.transform = 'translate3d(-9999px,0,0)';
      container.appendChild(el);
      pool.push({ el: el, kind: null, shown: false });
    }
    return pool;
  }

  /* ------------------------------------------------------- zemin (canvas)
     Perspektif çimen + biçme dilimleri + mermer yan yürüyüş yolları +
     çiçek tarhları + kıvrımlı altın yol. Yalnız kamera/palet değişince
     yeniden çizilir; boşta maliyet sıfırdır. */
  var ROAD_BASE = 46;
  var ROAD_DS = [0.14, 0.22, 0.33, 0.46, 0.62, 0.8, 1.0, 1.23, 1.48, 1.76, 2.07,
    2.4, 2.78, 3.2, 3.67, 4.2, 4.8, 5.47, 6.22, 7.06, 8.0, 9.06, 10.25, 11.6,
    13.1, 14.8, 17, 20, 24, 30, 40, 56, 80, 120];

  function hash(n, salt) {
    var x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function drawGround(cam, pal) {
    if (!S || !S.ctx) return;
    var g = S.ctx, W = S.W, H = S.H, HZ = S.HZ, CX = S.CX, SW = S.SW, k = S.k;
    g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    /* 1) çimen: ufkun 52px üstünden şeffaf başlar, HZ'de gökyüzü tonuna
       oturur → ufukta sert dikiş çizgisi kalmaz. */
    var topCol = mix(pal.sky2, pal.grassTop, 0.6);
    var y0 = HZ - 52;
    var hzStop = (HZ - y0) / (H - y0);
    var gr = g.createLinearGradient(0, y0, 0, H);
    gr.addColorStop(0, rgba(topCol, 0));
    gr.addColorStop(hzStop, rgba(topCol, 0));
    gr.addColorStop(Math.min(1, hzStop + 0.035), mix(topCol, pal.grassTop, 0.68));
    gr.addColorStop(Math.min(1, hzStop + 0.09), pal.grassTop);
    gr.addColorStop(hzStop + (1 - hzStop) * 0.26, pal.grassMid);
    gr.addColorStop(1, pal.grassBot);
    g.fillStyle = gr;
    g.fillRect(0, y0, W, H - y0);

    /* 2) ufukta sıcak pus: uzak katman zemine dikişsiz karışır */
    var hz = g.createLinearGradient(0, HZ - 36, 0, HZ + 84);
    hz.addColorStop(0, rgba(pal.haze, 0.14));
    hz.addColorStop(36 / 120, rgba(pal.haze, 0.22));
    hz.addColorStop(1, rgba(pal.haze, 0));
    g.fillStyle = hz;
    g.fillRect(0, HZ - 36, W, 120);

    /* 3) çim biçme dilimleri (ufuk noktasından yayılır) + yatay bantlar */
    g.save();
    g.beginPath(); g.rect(0, HZ, W, H - HZ); g.clip();
    for (var wi = 0; wi < 16; wi += 2) {
      var xa = CX + (wi - 5) * W * 0.11, xb = xa + W * 0.11;
      g.fillStyle = 'rgba(255,255,255,.05)';
      g.beginPath(); g.moveTo(CX, HZ); g.lineTo(xa, H); g.lineTo(xb, H); g.closePath(); g.fill();
    }
    var bandD = 0.55, bi = 0;
    while (bandD < 30) {
      var y1 = HZ + (H - HZ) * (Q / (bandD + Q));
      var y2 = HZ + (H - HZ) * (Q / (bandD * 1.14 + Q));
      if (bi % 2 === 0) {
        g.fillStyle = 'rgba(20,40,10,.04)';
        g.fillRect(0, y1, W, y2 - y1);
      }
      bandD *= 1.42; bi++;
    }
    g.restore();

    /* ====================================================================
       4) BÖLÜMLER ARASI YOL — perspektif altın taş yol
          • yumuşak S kıvrımı, ufukta altın bir noktaya dönüşerek biten
            (düz kesilmiş şerit değil) ogival kemer/kapı
          • mermer döşeme: enine derzler + boyuna iki altın damar + dama
            parıltısı • çift altın bordür + gölgeli dış korkuluk
          • korkuluk dikmeleri: altın toplar, her 6. dikme ışıklı fener
          • dönüş noktalarında (bölüm düğümleri) altın "düğüm taşı"
          Çizim yalnız kamera değişince çalışır (rAF içinde, boşta sıfır).
       ==================================================================== */
    var ROAD_IN = 6.5;          /* mermer yüzey yarı genişliği (s*k biriminde) */
    var i2, j2;
    var firstD = ROAD_DS[0], lastD = ROAD_DS[ROAD_DS.length - 1];

    function roadPts() {
      var out = [], i;
      for (i = 0; i < ROAD_DS.length; i++) {
        var d = ROAD_DS[i], sc = WM.scaleAt(d);
        out.push({
          d: d, s: sc,
          x: WM.roadX(cam + d, d),
          y: HZ + (H - HZ) * (Q / (d + Q)),
          half: ROAD_BASE * sc * k
        });
      }
      return out;
    }

    /* Eşit genişlikli şerit (gölge, bordür, yüzey): sol kenar ileri, sağ geri */
    function band(pts, extra, dy) {
      g.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var q = pts[i];
        var x = q.x - (q.half + extra * q.s * k);
        if (i === 0) g.moveTo(x, q.y + (dy || 0)); else g.lineTo(x, q.y + (dy || 0));
      }
      for (var j = pts.length - 1; j >= 0; j--) {
        var r = pts[j];
        g.lineTo(r.x + (r.half + extra * r.s * k), r.y + (dy || 0));
      }
      g.closePath();
    }

    /* Kenar eğrisi (ince çizgi: damar, bordür çizgisi) */
    function edge(pts, sign, off) {
      g.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var q = pts[i];
        var x = q.x + sign * (q.half - off * q.s * k);
        if (i === 0) g.moveTo(x, q.y); else g.lineTo(x, q.y);
      }
    }

    /* Yolun ortasına, verilen noktada (d) köşe çubuğu */
    function across(pts, idx, off) {
      var q = pts[idx], n = pts[Math.min(pts.length - 1, idx + 1)];
      var dx = n.x - q.x, dy = n.y - q.y;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      /* yatay normal (yol eğimi ile uyumlu hafif dönük derz) */
      var nx = -dy / len, ny = dx / len;
      var w = q.half - off * q.s * k;
      if (w < 0.8) return null;
      var tilt = 0.35;
      return {
        x1: q.x - w * (1 + nx * tilt), y1: q.y - w * ny * tilt,
        x2: q.x + w * (1 - nx * tilt), y2: q.y + w * ny * tilt,
        x: q.x, y: q.y, w: w, s: q.s
      };
    }

    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';

    /* ---- 4b) korkuluk gölgesi + gölgeli dış çizgi ---- */
    var pts = roadPts();

    band(pts, 13.5, 4.5);
    g.fillStyle = 'rgba(46, 30, 6, .2)';
    g.fill();

    band(pts, 7.2, 0.5);
    g.fillStyle = rgba(pal.goldD, 0.95);
    g.fill();

    /* ---- 4c) dış altın korkuluk (çift şerit + üst ışık) ---- */
    band(pts, 4.6, 0);
    g.fillStyle = pal.gold;
    g.fill();
    band(pts, 2.6, 0);
    g.fillStyle = pal.goldL;
    g.fill();
    /* korkuluk gölge çizgisi (dış sınır) */
    g.strokeStyle = rgba(mix(pal.goldD, '#2b1a04', 0.45), 0.75);
    g.lineWidth = 1;
    edge(pts, -1, -7.2);
    g.stroke();
    edge(pts, 1, -7.2);
    g.stroke();

    /* ---- 4d) mermer döşeme yüzeyi ---- */
    band(pts, -ROAD_IN + 1.2, 0);
    g.fillStyle = rgba(mix(pal.goldD, '#3a2406', 0.4), 0.55);
    g.fill();
    band(pts, -ROAD_IN, 0);
    var surfG = g.createLinearGradient(0, HZ, 0, H);
    surfG.addColorStop(0, mix(pal.marble, pal.haze, 0.45));
    surfG.addColorStop(0.35, pal.marble);
    surfG.addColorStop(0.8, mix(pal.marble, '#e8d9b0', 0.5));
    surfG.addColorStop(1, mix(pal.marble, '#d9c690', 0.7));
    g.fillStyle = surfG;
    g.fill();

    /* ---- 4e) mermer damarları: boyuna iki altın çizgi + orta bal damarı ---- */
    g.strokeStyle = rgba(pal.gold, 0.42);
    g.lineWidth = Math.max(0.7, 1.6 * k);
    edge(pts, -1, ROAD_IN * 0.44); g.stroke();
    edge(pts, 1, ROAD_IN * 0.44); g.stroke();

    g.strokeStyle = rgba(pal.goldD, 0.22);
    g.lineWidth = Math.max(0.6, 1.2 * k);
    edge(pts, -1, ROAD_IN * 0.78); g.stroke();
    edge(pts, 1, ROAD_IN * 0.78); g.stroke();

    /* ---- 4f) enine derzler (dönüşümlü açık/koyu taş sıraları) ---- */
    for (i2 = 1; i2 < pts.length - 2; i2++) {
      var q = pts[i2];
      var sc = q.s * k;
      if (sc < 0.05) continue;
      var wIn = q.half - ROAD_IN * sc;
      if (wIn < 1) continue;
      /* her şerit arası taş tonu (açık/koyu dama) */
      if (i2 % 2 === 0) {
        var segTop = q.y;
        var qN = pts[i2 + 1];
        var segBot = qN.y;
        g.fillStyle = 'rgba(176, 143, 74, .06)';
        g.fillRect(q.x - wIn, segTop, wIn * 2, segBot - segTop);
      }
      /* derz: hafif eğimli, gölgeli/ışıklı çift çizgi */
      var a1 = across(pts, i2, ROAD_IN);
      if (!a1) continue;
      g.strokeStyle = 'rgba(150, 118, 58, .26)';
      g.lineWidth = Math.max(0.7, 1.25 * sc);
      g.beginPath(); g.moveTo(a1.x1, a1.y1); g.lineTo(a1.x2, a1.y2); g.stroke();
      g.strokeStyle = 'rgba(255, 255, 255, .5)';
      g.lineWidth = Math.max(0.5, 0.7 * sc);
      g.beginPath(); g.moveTo(a1.x1, a1.y1 + 1.2); g.lineTo(a1.x2, a1.y2 + 1.2); g.stroke();
      /* orta küçük altın rozet (her 3. derz) */
      if (i2 % 3 === 0) {
        g.fillStyle = rgba(pal.gold, 0.55);
        var rr = Math.max(0.9, 2.2 * sc);
        g.beginPath();
        g.moveTo(q.x, q.y - rr); g.lineTo(q.x + rr * 1.3, q.y); g.lineTo(q.x, q.y + rr); g.lineTo(q.x - rr * 1.3, q.y);
        g.closePath(); g.fill();
      }
    }

    /* ---- 4g) düğüm taşları: bölüm düğümü konumlarında altın disk/motif ---- */
    var nStart2 = Math.max(1, Math.floor(cam + 0.4));
    var nEnd2 = Math.min(D.maxLevel, Math.ceil(cam + 11));
    for (var ln2 = nStart2; ln2 <= nEnd2; ln2++) {
      var ld = ln2 - cam;
      var lsc = WM.scaleAt(ld);
      var lu = lsc * k;
      if (lu < 0.22) continue;
      var lx = WM.roadX(ln2, ld);
      var ly = HZ + (H - HZ) * (Q / (ld + Q));
      var lw = (ROAD_BASE - ROAD_IN) * lsc * k * 0.5;
      if (lw < 1.2) continue;
      /* gölge */
      g.fillStyle = 'rgba(46, 30, 6, .22)';
      g.beginPath(); g.ellipse(lx, ly + 1.8 * lu, lw * 1.1, Math.max(1.2, 5.2 * lu), 0, 0, Math.PI * 2); g.fill();
      /* altın çerçeve */
      g.fillStyle = pal.gold;
      g.beginPath(); g.ellipse(lx, ly, lw, Math.max(1.4, 4.8 * lu), 0, 0, Math.PI * 2); g.fill();
      /* açık iç yüzey */
      g.fillStyle = pal.goldL;
      g.beginPath(); g.ellipse(lx, ly - 0.4 * lu, lw * 0.8, Math.max(1.0, 3.5 * lu), 0, 0, Math.PI * 2); g.fill();
      /* iç mermer */
      g.fillStyle = mix(pal.marble, pal.goldL, 0.35);
      g.beginPath(); g.ellipse(lx, ly - 0.6 * lu, lw * 0.54, Math.max(0.8, 2.5 * lu), 0, 0, Math.PI * 2); g.fill();
      /* yıldız motif (yakın düğümlerde) */
      if (lu > 0.42) {
        g.fillStyle = rgba(pal.goldD, 0.55);
        var sr = Math.max(1.2, 2.4 * lu);
        g.beginPath();
        for (var st = 0; st < 8; st++) {
          var sa = (Math.PI / 4) * st - Math.PI / 2;
          var srad = st % 2 ? sr * 0.42 : sr;
          var px2 = lx + Math.cos(sa) * srad * 1.25, py2 = ly - 0.9 * lu + Math.sin(sa) * srad * 0.7;
          if (st === 0) g.moveTo(px2, py2); else g.lineTo(px2, py2);
        }
        g.closePath(); g.fill();
      }
    }

    /* ---- 4h) korkuluk dikmeleri: her bölüm adımında bir çift altın
       direk; dönüşümlü olarak birinde ışıklı fener yanar. Perspektifle
       küçülür, ufukta tek toz zerresine döner. ---- */
    var bStart = Math.max(1, Math.floor(cam + 0.3));
    var bEnd = Math.min(D.maxLevel, Math.ceil(cam + 12));
    for (var bn = bStart; bn <= bEnd; bn++) {
      var bd = bn - cam;
      var bs = WM.scaleAt(bd);
      var bu = bs * k;
      if (bu < 0.05) continue;
      var bx0 = WM.roadX(bn, bd);
      var by0 = HZ + (H - HZ) * (Q / (bd + Q));
      var bh = ROAD_BASE * bs * k;
      [-1, 1].forEach(function (sd) {
        var bx = bx0 + sd * (bh + 3.6 * bu);
        var by = by0 + 1.2 * bu;
        var br = Math.max(1.2, 4.4 * bu);
        /* gölge */
        g.fillStyle = 'rgba(46, 30, 6, .32)';
        g.beginPath(); g.ellipse(bx + 0.8 * bu, by + br * 0.8, br * 0.95, br * 0.42, 0, 0, Math.PI * 2); g.fill();
        /* direk gövdesi (altın) */
        g.fillStyle = pal.gold;
        g.beginPath();
        g.moveTo(bx - br * 0.66, by + br * 0.7);
        g.lineTo(bx - br * 0.48, by - br * 1.6);
        g.lineTo(bx + br * 0.48, by - br * 1.6);
        g.lineTo(bx + br * 0.66, by + br * 0.7);
        g.closePath(); g.fill();
        g.fillStyle = rgba(pal.goldL, 0.85);
        g.fillRect(bx - br * 0.16, by - br * 1.55, br * 0.32, br * 2.2);
        /* başlık: top */
        g.fillStyle = pal.goldL;
        g.beginPath(); g.arc(bx, by - br * 1.95, br * 0.82, 0, Math.PI * 2); g.fill();
        g.strokeStyle = rgba(pal.goldD, 0.72);
        g.lineWidth = Math.max(0.6, 0.8 * bu);
        g.stroke();
        g.fillStyle = 'rgba(255, 255, 255, .8)';
        g.beginPath(); g.arc(bx - br * 0.28, by - br * 2.2, br * 0.26, 0, Math.PI * 2); g.fill();
        /* her 2. direk çiftinde fener */
        if (bn % 2 === 0 && bu > 0.14) {
          var gl = g.createRadialGradient(bx, by - br * 2.8, 0, bx, by - br * 2.8, br * 4.6);
          gl.addColorStop(0, 'rgba(255, 228, 150, .72)');
          gl.addColorStop(0.5, 'rgba(255, 228, 150, .22)');
          gl.addColorStop(1, 'rgba(255, 228, 150, 0)');
          g.fillStyle = gl;
          g.beginPath(); g.arc(bx, by - br * 2.8, br * 4.6, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(255, 244, 200, .96)';
          g.beginPath(); g.arc(bx, by - br * 3.0, br * 0.54, 0, Math.PI * 2); g.fill();
        }
      });
    }

    /* ---- 4i) ufka karışan altın pus (yol odağa akar) ---- */
    (function horizonFade() {
      var hf = g.createLinearGradient(0, HZ - 4, 0, HZ + (H - HZ) * 0.26);
      var topCol2 = mix(pal.sky2, pal.grassTop, 0.45);
      hf.addColorStop(0, rgba(topCol2, 0.95));
      hf.addColorStop(0.35, rgba(mix(pal.haze, pal.goldL, 0.35), 0.35));
      hf.addColorStop(1, rgba(pal.haze, 0));
      g.fillStyle = hf;
      g.fillRect(0, HZ - 4, W, (H - HZ) * 0.26 + 4);
    })();

    /* ---- 4a) ufuk kapısı (yolun bittiği noktada yükselen altın kemer) ---- */
    (function horizonGate() {
      var anchor = ROAD_DS[ROAD_DS.length - 3];
      var sc = WM.scaleAt(anchor);
      var gx = WM.roadX(cam + anchor, anchor);
      var gy = HZ + (H - HZ) * (Q / (anchor + Q));
      var gw = Math.max(6, 30 * sc * k * 2.0);
      var gh = gw * 2.1;
      /* ışık halesi */
      var halo = g.createRadialGradient(gx, gy - gh * 0.4, 0, gx, gy - gh * 0.4, gw * 3.2);
      halo.addColorStop(0, rgbs(pal.goldL, 0.55));
      halo.addColorStop(0.55, rgbs(pal.goldL, 0.16));
      halo.addColorStop(1, rgbs(pal.goldL, 0));
      g.fillStyle = halo;
      g.beginPath(); g.arc(gx, gy - gh * 0.4, gw * 3.2, 0, Math.PI * 2); g.fill();
      /* kapı gövdesi: sivri kemerli saray kapısı */
      g.beginPath();
      g.moveTo(gx - gw, gy);
      g.lineTo(gx - gw, gy - gh * 0.52);
      g.quadraticCurveTo(gx - gw, gy - gh * 0.86, gx, gy - gh);
      g.quadraticCurveTo(gx + gw, gy - gh * 0.86, gx + gw, gy - gh * 0.52);
      g.lineTo(gx + gw, gy);
      g.closePath();
      g.fillStyle = rgba(pal.goldD, 0.95);
      g.fill();
      g.strokeStyle = rgba(pal.goldL, 0.9);
      g.lineWidth = Math.max(1.2, gw * 0.16);
      g.stroke();
      /* iç karanlık geçit + ışık */
      g.beginPath();
      g.moveTo(gx - gw * 0.62, gy);
      g.lineTo(gx - gw * 0.62, gy - gh * 0.5);
      g.quadraticCurveTo(gx - gw * 0.62, gy - gh * 0.8, gx, gy - gh * 0.9);
      g.quadraticCurveTo(gx + gw * 0.62, gy - gh * 0.8, gx + gw * 0.62, gy - gh * 0.5);
      g.lineTo(gx + gw * 0.62, gy);
      g.closePath();
      var gateG = g.createLinearGradient(0, gy - gh, 0, gy);
      gateG.addColorStop(0, rgba(pal.goldL, 0.95));
      gateG.addColorStop(1, rgba(pal.gold, 0.55));
      g.fillStyle = gateG;
      g.fill();
      /* tepe süsü (alem) */
      g.fillStyle = pal.goldL;
      g.beginPath(); g.arc(gx, gy - gh - Math.max(1.5, gw * 0.2), Math.max(1.5, gw * 0.22), 0, Math.PI * 2); g.fill();
    })();

    g.restore();

    /* 8) alt kenarda okunabilirlik için hafif derinlik gölgesi */
    var fade = g.createLinearGradient(0, H - 150, 0, H);
    fade.addColorStop(0, 'rgba(25,16,4,0)');
    fade.addColorStop(1, 'rgba(25,16,4,.26)');
    g.fillStyle = fade;
    g.fillRect(0, H - 150, W, 150);

    /* alt köşe gölgeleri: radyal → ufuk çizgisinde sert kenar oluşmaz */
    [0, W].forEach(function (cx0) {
      var rg = g.createRadialGradient(cx0, H, 0, cx0, H, W * 0.62);
      rg.addColorStop(0, 'rgba(14,24,8,.3)');
      rg.addColorStop(0.55, 'rgba(14,24,8,.1)');
      rg.addColorStop(1, 'rgba(14,24,8,0)');
      g.fillStyle = rg;
      g.fillRect(0, HZ, W, H - HZ);
    });
  }

  /* ------------------------------------------------- uzak katman (0.4x)
     Tepeler, su kemeri, servi sırası, uzak çeşmeler. Renkler dünyanın
     paletinden türetilir; dünya değişince yeniden basılır. */
  function farSvg(pal) {
    var hillA = mix(pal.land, pal.haze, 0.5);
    var hillB = mix(pal.land, pal.accent, 0.22);
    var pale = mix(pal.haze, pal.land, 0.4);
    var cy = mix(pal.accent, '#2f5a34', 0.55);
    var cyL = mix(cy, '#ffffff', 0.2);

    var s = '<svg class="wm-far-svg" viewBox="0 0 1200 170" preserveAspectRatio="none" aria-hidden="true">';

    /* arka tepeler */
    s += '<path d="M0,112 Q150,70 300,96 Q460,124 620,86 Q800,48 980,92 Q1100,120 1200,100 L1200,170 L0,170 Z" fill="' + hillA + '"/>';
    /* su kemeri (arkada, sol-orta) */
    s += '<g fill="' + pale + '" opacity=".85">';
    s += '<rect x="70" y="96" width="470" height="9" rx="2"/>';
    for (var x = 78; x < 532; x += 42) {
      s += '<rect x="' + x + '" y="104" width="10" height="54"/>';
    }
    s += '</g>';
    s += '<g fill="' + hillA + '">';
    for (var x2 = 100; x2 < 532; x2 += 42) {
      s += '<path d="M' + x2 + ',150 L' + x2 + ',124 Q' + (x2 + 16) + ',106 ' + (x2 + 32) + ',124 L' + (x2 + 32) + ',150 Z"/>';
    }
    s += '</g>';
    /* orta tepeler */
    s += '<path d="M0,132 Q220,98 430,126 Q640,152 860,116 Q1040,90 1200,124 L1200,170 L0,170 Z" fill="' + hillB + '"/>';
    /* servi sırası (iki küme) */
    function cyp(x3, h) {
      var w = h * 0.2;
      return '<path d="M' + x3 + ',160 C' + (x3 - w) + ',' + (160 - h * 0.4) + ' ' + (x3 - w * 0.7) + ',' + (160 - h * 0.78) + ' ' + x3 + ',' + (160 - h) +
        ' C' + (x3 + w * 0.7) + ',' + (160 - h * 0.78) + ' ' + (x3 + w) + ',' + (160 - h * 0.4) + ' ' + x3 + ',160 Z"/>';
    }
    s += '<g fill="' + cy + '" opacity=".92">';
    for (var ci = 0; ci < 9; ci++) {
      var cx = 590 + ci * 22 + (ci % 3) * 6;
      s += cyp(cx, 34 + (ci % 4) * 9);
    }
    for (var cj = 0; cj < 7; cj++) {
      s += cyp(1080 + cj * 24, 30 + (cj % 3) * 10);
    }
    s += '</g>';
    s += '<g fill="' + cyL + '" opacity=".55">';
    for (var cl = 0; cl < 9; cl += 2) {
      var cxl = 590 + cl * 22 + (cl % 3) * 6;
      s += '<path d="M' + cxl + ',154 C' + (cxl - 3) + ',138 ' + (cxl - 2) + ',124 ' + cxl + ',118 C' + (cxl + 2) + ',124 ' + (cxl + 3) + ',138 ' + cxl + ',154 Z"/>';
    }
    s += '</g>';
    /* uzak çeşmeler: ince su sütunları */
    [300, 880].forEach(function (fx) {
      s += '<g fill="none" stroke="' + rgba(pal.haze, 0.85) + '" stroke-width="2.4" stroke-linecap="round">' +
        '<path d="M' + fx + ',156 Q' + (fx - 12) + ',132 ' + (fx - 16) + ',140"/>' +
        '<path d="M' + fx + ',156 Q' + (fx + 12) + ',132 ' + (fx + 16) + ',140"/>' +
        '<path d="M' + fx + ',156 Q' + fx + ',126 ' + fx + ',118"/>' +
        '</g><circle cx="' + fx + '" cy="156" r="4" fill="' + rgba(pal.haze, 0.8) + '"/>';
    });
    /* ön yeşil şerit */
    s += '<path d="M0,152 Q200,138 400,150 Q640,162 880,146 Q1060,136 1200,148 L1200,170 L0,170 Z" fill="' + mix(pal.grassTop, pal.haze, 0.42) + '"/>';
    s += '</svg>';
    return s;
  }

  /* Gökyüzü: ufuk çizgisine (--hz) kadar süzülür ve tam ufukta zeminin
     başlangıç tonuna oturur; böylece sabit katmanla canvas arasında dikiş
     çizgisi kalmaz. */
  function fadeSky(el, pal, hzPx) {
    var top = mix(pal.sky2, pal.grassTop, 0.45);
    var a = Math.round(hzPx);
    el.style.background = 'linear-gradient(180deg,' + pal.sky1 + ' 0px,' + pal.sky2 + ' ' + Math.round(a * 0.16) + 'px,' +
      mix(pal.sky2, top, 0.45) + ' ' + Math.round(a * 0.66) + 'px,' + top + ' ' + a + 'px,' + top + ' 100%)';
  }

  /* --------------------------------------------------- dünya levhası (HUD) */
  function updatePlaque(region) {
    var s = A.state;
    var key = region.index + '|' + s.unlocked + '|' + JSON.stringify(s.stars[region.from] || 0);
    if (S.plaqueKey === key) return;
    S.plaqueKey = key;
    var levels = region.to - region.from + 1;
    var done = 0, stars = 0;
    for (var n = region.from; n <= region.to; n++) {
      if (s.stars[n]) done++;
      stars += s.stars[n] || 0;
    }
    var locked = s.unlocked < region.from;
    var UIp = global.BaklavaUI;
    S.els.plaque.innerHTML =
      '<span class="wm-pl-kicker">Dünya ' + region.index + '</span>' +
      '<h2>' + region.name + '</h2>' +
      (region.storyTitle && !locked
        ? '<span class="wm-pl-story">' + (UIp && UIp.has('scroll') ? UIp.icon('scroll') : '') + region.storyTitle + '</span>'
        : '') +
      '<span class="wm-pl-meta">Bölüm ' + region.from + '-' + region.to + ' · ★ ' + stars + '</span>' +
      '<i class="wm-pl-bar"><i style="width:' + Math.round(done / levels * 100) + '%"></i></i>' +
      (locked ? '<span class="wm-pl-lock">🔒 Bölüm ' + region.from + ' ile açılır</span>' : '');
    S.els.plaque.classList.toggle('is-locked', locked);
  }

  /* --------------------------------------------------------------- kurulum */
  function collect(wrap) {
    var q = function (sel) { return wrap.querySelector(sel); };
    return {
      sky: q('.wm-sky'), skyMove: q('#wmSkyMove'), farMove: q('#wmFar'), skyA: q('#wmSkyA'), skyB: q('#wmSkyB'),
      panoA: q('#wmPanoA'), panoB: q('#wmPanoB'), skyline: q('#wmSkyline'),
      far: q('#wmFar'), ground: q('#wmGround'), nodes: q('#wmNodes'),
      props: q('#wmProps'), fore: q('#wmFore'), plaque: q('#wmPlaque'), spacer: q('#wmSpacer'),
      bonus: q('#wmBonus'), petals: q('#wmPetals')
    };
  }

  function measure() {
    if (!S) return;
    S.W = global.innerWidth || 440;
    S.H = global.innerHeight || 900;
    S.dpr = Math.min(2, global.devicePixelRatio || 1);
    S.SW = Math.min(S.W, 780);
    S.CX = S.W / 2;
    S.HZ = Math.round(S.H * 0.31);
    S.k = S.SW / 440;
    S.els.ground.width = Math.round(S.W * S.dpr);
    S.els.ground.height = Math.round(S.H * S.dpr);
    S.ctx = S.els.ground.getContext('2d');
    S.camMax = D.maxLevel - AHEAD + 0.55;
    S.maxScroll = Math.max(0, (S.camMax - CAM_MIN) * PX);
    S.els.spacer.style.height = (S.maxScroll + S.H) + 'px';
    S.wrap.style.setProperty('--hz', S.HZ + 'px');
    S.wrap.style.setProperty('--pano-h', Math.round(S.W * 0.5) + 'px');
    S.lastCam = NaN;
    S.lastPalKey = '';
    S.worldKey = '';
    S.plaqueKey = '';
    S.dirty = true;
  }

  WM.measure = measure;

  /* ------------------------------------------------------------ olaylar
     Kaydırma passive; hesap tek rAF'ta. Boşta döngü yok. */
  var scrollBound = false, resizeTimer = 0;

  function bindEvents() {
    if (scrollBound) return;
    scrollBound = true;
    global.addEventListener('scroll', function () {
      if (!S || !WM.ready()) return;
      if (!S.raf) S.raf = global.requestAnimationFrame(function () { S.raf = 0; update(); });
    }, { passive: true });

    global.addEventListener('resize', function () {
      if (!S) return;
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (!S || !WM.ready()) return;
        measure();
        update();
      }, 140);
    });
  }

  /* ----------------------------------------------------- düğüm görünürlük */
  function hideNode(el) {
    el.style.transform = 'translate3d(-9999px,0,0)';
    el.style.pointerEvents = 'none';
    el.setAttribute('aria-hidden', 'true');
    var b = el.querySelector('button');
    if (b) b.tabIndex = -1;
  }
  function showNode(el) {
    el.style.pointerEvents = '';
    el.removeAttribute('aria-hidden');
    var b = el.querySelector('button');
    if (b) b.tabIndex = 0;
  }

  function updateNodes(cam) {
    var seen = {};
    var nStart = Math.max(1, Math.floor(cam + D_NEAR));
    var nEnd = Math.min(D.maxLevel, Math.floor(cam + D_FAR));
    for (var n = nStart; n <= nEnd; n++) {
      var d = n - cam;
      if (d < D_NEAR - 0.12) continue;
      var s = WM.scaleAt(d);
      var el = S.nodeEls[n];
      if (!el) continue;
      var sx = WM.roadX(n, d);
      var sy = S.HZ + (S.H - S.HZ) * (Q / (d + Q)) - (d < 1.4 ? 18 * s * (1.4 - d) : 0);
      if (sy > S.H - 74) { continue; }
      var vs = clamp(s, 0.3, 1.12) * (d > 3.4 ? clamp(1 - (d - 3.4) * 0.075, 0.55, 1) : 1);
      el.style.opacity = d > 4.4 ? clamp(1 - (d - 4.4) / 3.4, 0, 1).toFixed(2) : '1';
      el.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) scale(' + vs.toFixed(3) + ')';
      el.style.zIndex = String(600 - Math.round(d * 10));
      showNode(el);
      seen[n] = 1;
    }
    var old = S.visSet || {};
    for (var kk in old) {
      if (!seen[kk]) {
        var o = S.nodeEls[+kk];
        if (o) hideNode(o);
      }
    }
    S.visSet = seen;
  }

  /* ------------------------------------------- süs (1.0x) + ön plan (1.3x)
     Sanal havuz: DOM'da yalnız sabit sayıda eleman; görünen dilim doldurulur. */
  function lowerBound(defs, pos) {
    var lo = 0, hi = defs.length - 1, ans = defs.length;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (defs[mid].pos >= pos) { ans = mid; hi = mid - 1; } else lo = mid + 1;
    }
    return ans;
  }

  function updatePools(cam) {
    var i, def, d, s, x, y, sc, slot, used;

    /* --- yol kenarı süsleri --- */
    used = 0;
    var defs = S.propDefs;
    var from = lowerBound(defs, cam + D_NEAR - 0.08);
    var maxPos = cam + D_FAR;
    for (i = from; i < defs.length && defs[i].pos <= maxPos && used < S.propPool.length; i++) {
      def = defs[i];
      d = def.pos - cam;
      if (d < D_NEAR - 0.05) continue;
      s = WM.scaleAt(d);
      var nx = WM.roadX(def.pos, d);
      var roadHalf = ROAD_BASE * s * S.k;
      x = nx + def.side * (roadHalf * (def.big ? 1.95 : 1.55) + (def.big ? 64 : 26) * s * S.k);
      if (x < -70 || x > S.W + 70) continue;
      if (s < 0.24) continue;
      y = S.HZ + (S.H - S.HZ) * (Q / (d + Q)) + (def.big ? 3 : 1) * s;
      sc = clamp(s * S.k, 0.2, 1.35);
      slot = S.propPool[used++];
      if (slot.kind !== def.kind) {
        slot.kind = def.kind;
        slot.el.className = 'wm-prop wm-prop--' + def.kind + (def.big ? ' is-big' : '');
        slot.el.innerHTML = spriteFor(def.kind) || '';
      }
      slot.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-100%) scale(' + sc.toFixed(3) + ')';
      slot.el.style.zIndex = String(420 - Math.round(d * 10));
      slot.el.style.opacity = (d > 11 ? clamp(1 - (d - 11) / 3, 0.25, 1) : 1).toFixed(2);
      slot.shown = true;
    }
    for (; used < S.propPool.length; used++) {
      slot = S.propPool[used];
      if (slot.shown !== false) { slot.el.style.transform = 'translate3d(-9999px,0,0)'; slot.shown = false; }
    }

    /* --- ön plan: dFg = (pos-cam) * 1.3 → yerden ~1.3x hızlı akar --- */
    used = 0;
    var fdefs = S.foreDefs;
    var fFrom = lowerBound(fdefs, cam + D_NEAR / 1.3 - 0.05);
    /* Ön plan yalnız kameranın hemen önünde, ekran kenarlarında görünür;
       merkez koridoru kapatmaz (yol ve düğümler okunaklı kalır). */
    var fMax = cam + 2.2 / 1.3;
    for (i = fFrom; i < fdefs.length && fdefs[i].pos <= fMax && used < S.forePool.length; i++) {
      def = fdefs[i];
      var dFg = (def.pos - cam) * 1.3;
      if (dFg < D_NEAR) continue;
      s = WM.scaleAt(dFg);
      sc = clamp(s * S.k * 0.82, 0.46, 0.86);
      x = def.side < 0 ? Math.max(26, S.W * 0.13 * clamp(s * 1.1, 0.85, 1.1))
                       : Math.min(S.W - 26, S.W * 0.87 * clamp(s * 1.1, 0.85, 1.15));
      y = S.HZ + (S.H - S.HZ) * (Q / (dFg + Q)) + 30;
      slot = S.forePool[used++];
      if (slot.kind !== def.kind) {
        slot.kind = def.kind;
        slot.el.className = 'wm-fore-i wm-fore--' + def.kind + (def.side < 0 ? ' is-left' : ' is-right');
        slot.el.innerHTML = spriteFor(def.kind) || '';
      }
      slot.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-100%) scale(' + sc.toFixed(3) + ')';
      slot.el.style.opacity = clamp(1.25 - dFg * 0.42, 0.3, 0.9).toFixed(2);
      slot.shown = true;
    }
    for (; used < S.forePool.length; used++) {
      slot = S.forePool[used];
      if (slot.shown !== false) { slot.el.style.transform = 'translate3d(-9999px,0,0)'; slot.shown = false; }
    }
  }

  /* ------------------------------------------------------------ bonus düğüm */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function updateBonus(cam) {
    var el = S.els.bonus;
    if (!el) return;
    var hit = null, i;
    for (i = 0; i < D.regions.length; i++) {
      var reg = D.regions[i];
      var bonus = D.bonusFor(reg.to);
      if (!bonus) continue;
      var pos = reg.to + 0.55;
      var d = pos - cam;
      if (d >= D_NEAR && d <= 9.5) { hit = { bonus: bonus, d: d, pos: pos }; break; }
    }
    if (!hit) {
      if (S.bonusShown !== false) {
        el.style.transform = 'translate3d(-9999px,0,0)';
        el.tabIndex = -1;
        el.setAttribute('aria-hidden', 'true');
        S.bonusShown = false;
        S.bonusAfter = null;
      }
      return;
    }
    var s = WM.scaleAt(hit.d);
    var side = (hit.bonus.after % 2 === 0) ? 1 : -1;
    var sx = WM.roadX(hit.pos, hit.d) + side * (ROAD_BASE * s * S.k + 34 * clamp(s, 0.5, 1.1));
    var pad = 66 * clamp(s, 0.5, 1.1) + 10;
    sx = clamp(sx, pad, S.W - pad);
    var sy = S.HZ + (S.H - S.HZ) * (Q / (hit.d + Q)) - (40 * clamp(s, 0.5, 1.1) + 20);
    var vs = clamp(s, 0.45, 1.15);
    var open = !!(A.state.bonusUnlocked && A.state.bonusUnlocked[hit.bonus.id]);
    var st = (A.state.bonusStars && A.state.bonusStars[hit.bonus.id]) || 0;
    var key = hit.bonus.id + '|' + open + '|' + st;
    if (S.bonusKey !== key) {
      S.bonusKey = key;
      el.className = 'wm-bonus' + (open ? '' : ' locked') + (st ? ' done' : '');
      el.dataset.after = String(hit.bonus.after);
      el.innerHTML = '<span class="bn-glyph">✦</span><span class="bn-label">' +
        (open ? esc(hit.bonus.name.replace('Sultan Sevgisi · ', '')) : 'Gizli') + '</span>' +
        (open ? starsHtml(st) : '<span class="bn-lock">🔒</span>');
      el.setAttribute('aria-label', hit.bonus.name);
    }
    el.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + vs.toFixed(3) + ')';
    el.style.zIndex = String(640 - Math.round(hit.d * 10));
    el.style.pointerEvents = '';
    el.tabIndex = 0;
    el.removeAttribute('aria-hidden');
    S.bonusShown = true;
    S.bonusAfter = hit.bonus.after;
  }

  /* -------------------------------------------------------------- kare */
  function update(force) {
    if (!S || !S.wrap || !A.state) return;
    var sy = global.scrollY || global.pageYOffset || 0;
    var cam = clamp(CAM_MIN + sy / PX, CAM_MIN, S.camMax);
    var w = worldAt(cam);
    var pal = w.pal;
    var palKey = w.r1.index + ':' + w.r2.index + ':' + Math.round(w.t * 24);

    /* paralaks: yanal kamera salınımı + dikey kayma (katman hızına göre) */
    var sway = (L.nodeX(cam + 4) - 50) / 100;
    var farTy = -clamp(sy * 0.12, 0, 64);
    /* gökyüzü yalnız yana kayar; dikey kayma ufuk çizgisini bozar */
    S.els.skyMove.style.transform = 'translate3d(' + (-sway * S.SW * 0.10).toFixed(2) + 'px,0,0)';
    S.els.farMove.style.transform = 'translate3d(' + (-sway * S.SW * 0.32).toFixed(2) + 'px,' + farTy.toFixed(2) + 'px,0)';

    /* dünya geçişi: gökyüzü, panorama ve uzak katman çapraz geçer */
    var wk = w.r1.index + '|' + w.r2.index;
    if (wk !== S.worldKey) {
      S.worldKey = wk;
      S.els.far.innerHTML = farSvg(pal);
      fadeSky(S.els.skyA, pal, S.HZ);
      fadeSky(S.els.skyB, basePal(w.r2), S.HZ);
      S.els.panoA.style.backgroundImage = w.r1.bgImage ? 'url("' + w.r1.bgImage + '")' : 'none';
      S.els.panoB.style.backgroundImage = w.r2.bgImage ? 'url("' + w.r2.bgImage + '")' : 'none';
      if (S.els.skyline) S.els.skyline.style.color = mix(pal.haze, pal.gold, 0.55);
      S.plaqueKey = '';
    }
    S.els.panoB.style.opacity = w.t.toFixed(2);
    S.els.skyB.style.opacity = w.t.toFixed(2);
    updatePlaque(w.r1);

    /* zemin canvas: yalnız kamera ya da palet değiştiyse */
    if (force || palKey !== S.lastPalKey || Math.abs(cam - S.lastCam) > 0.003) {
      drawGround(cam, pal);
      S.lastCam = cam;
      S.lastPalKey = palKey;
    }

    updateNodes(cam);
    updatePools(cam);
    updateBonus(cam);
    S.cam = cam;
  }

  /* ------------------------------------------------------------ yaprak */
  function buildPetals() {
    if (!S.els.petals) return;
    var h = '';
    for (var i = 0; i < 9; i++) {
      var left = Math.round(hash(i + 1, 7) * 100);
      var dur = (11 + hash(i, 3) * 10).toFixed(1);
      var delay = (-hash(i, 5) * 18).toFixed(1);
      var size = (5 + hash(i, 9) * 5).toFixed(1);
      h += '<i class="wm-petal" style="left:' + left + '%;animation-duration:' + dur + 's;animation-delay:' + delay +
        's;--ps:' + size + 'px"></i>';
    }
    S.els.petals.innerHTML = h;
  }

  /* --------------------------------------------------------------- API */
  WM.mount = function (wrap) {
    if (!wrap) return;
    var els = collect(wrap);
    if (!els.ground || !els.nodes) return;
    var first = !S || S.wrap !== wrap;
    if (first) {
      S = { wrap: wrap, els: els, nodesEl: els.nodes, raf: 0, visSet: {}, bonusKey: '', bonusShown: false };
      S.propDefs = buildProps();
      S.foreDefs = buildFore();
    } else {
      S.els = els;
      S.nodesEl = els.nodes;
      S.ctx = els.ground.getContext('2d');
    }
    measure();
    buildNodes();
    for (var n = 1; n <= D.maxLevel; n++) if (S.nodeEls[n]) hideNode(S.nodeEls[n]);
    if (!S.propPool) {
      S.propPool = makePool(els.props || els.nodes, 30, 'wm-prop');
      S.forePool = makePool(els.fore, 9, 'wm-fore-i');
      buildPetals();
    }
    bindEvents();
    if (!wrap._wmClicks) {
      wrap._wmClicks = true;
      var pick = function (e, sel) {
        var t = e.target;
        return t && t.closest ? t.closest(sel) : null;
      };
      wrap.addEventListener('click', function (e) {
        var btn = pick(e, '.lvl-btn');
        if (btn) {
          var host = pick(e, '.lvl');
          if (host) {
            if (A.Sound) A.Sound.click();
            if (WM.onLevel) WM.onLevel(parseInt(host.dataset.level, 10));
          }
          return;
        }
        var b = pick(e, '#wmBonus');
        if (b && !b.classList.contains('locked')) {
          if (A.Sound) A.Sound.click();
          if (WM.onBonus) WM.onBonus(parseInt(b.dataset.after, 10));
        }
      });
      wrap.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var b = pick(e, '#wmBonus');
        if (b && !b.classList.contains('locked')) {
          e.preventDefault();
          if (A.Sound) A.Sound.click();
          if (WM.onBonus) WM.onBonus(parseInt(b.dataset.after, 10));
        }
      });
    }
    S.visSet = {};
    S.worldKey = '';
    S.plaqueKey = '';
    S.bonusKey = '';
    S.lastCam = NaN;
    update(true);
  };

  WM.refresh = function () { if (S) update(true); };
  WM.cam = function () { return S ? S.cam : CAM_MIN; };

  WM.scrollToLevel = function (n, smooth) {
    if (!S) return;
    var target = clamp(n - AHEAD - FOCUS_BIAS, CAM_MIN, S.camMax);
    var top = Math.round((target - CAM_MIN) * PX);
    try {
      if (smooth) global.scrollTo({ top: top, behavior: 'smooth' });
      else global.scrollTo(0, top);
    } catch (e) { global.scrollTo(0, top); }
  };

  WM.focusWorld = function (index) {
    if (!S) return;
    var reg = D.regions[clamp(index, 1, D.regions.length) - 1];
    if (!reg) return;
    WM.scrollToLevel(reg.from + 1.9, false);
  };

  WM.onLevel = null;    /* map.js bağlar */
  WM.onBonus = null;

  WM._spriteFor = spriteFor;
  WM._farSvg = farSvg;

  global.BaklavaWorldMap = WM;
})(window);
