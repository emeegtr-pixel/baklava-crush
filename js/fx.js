/* ==========================================================================
   Baklava Crush — görsel efekt motoru (altın & gümüş reformu)
   ---------------------------------------------------------------------------
   Her tatlı kendi dokusuna uygun parçacık saçar. Üstüne lüks katman eklenir:
   altın/gümüş simler, ışık hüzmeleri, şerbet dalgası, fırın buharı, közler,
   gümüş zincir kırıkları, pudra tozu ve büyük kombolarda varak konfeti.
   ========================================================================== */
(function (global) {
  'use strict';

  var FX = {};
  var canvas = null, ctx = null;
  var parts = [], rings = [], beams = [];
  /* Üst sınırlar — çerçeve başına maliyeti sabit tutar (mobil ısınma/GC) */
  var MAX_PARTS = 420, MAX_RINGS = 64;
  var w = 1, h = 1, dpr = 1;
  var running = false, lastT = 0;

  /* Hareket azaltma tercihi: sistem ayarında "hareketi azalt" açıksa
     parçacık sayısı kısılır. Efekt kaybolmaz, sadeleşir. */
  var REDUCE = (function () {
    try {
      return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  })();

  var GOLD = '#e8c766';
  var GOLD_DEEP = '#c9a227';
  var GOLD_LIGHT = '#fff4cf';
  var SILVER = '#dfe6ef';
  var SILVER_DEEP = '#aab5c3';

  function boardEl() { return document.getElementById('board'); }

  function ensure() {
    if (canvas && canvas.parentNode === boardEl()) return true;
    var board = boardEl();
    if (!board) return false;
    var stale = board.querySelector('.fx-layer');
    if (stale) stale.parentNode.removeChild(stale);
    canvas = document.createElement('canvas');
    canvas.className = 'fx-layer';
    canvas.setAttribute('aria-hidden', 'true');
    board.appendChild(canvas);
    ctx = canvas.getContext('2d');
    FX.resize();
    return true;
  }

  FX.resize = function () {
    if (!canvas) return;
    var board = boardEl();
    if (!board) return;
    var rect = board.getBoundingClientRect();
    dpr = Math.min(2, global.devicePixelRatio || 1);
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  FX.clear = function () {
    parts.length = 0; rings.length = 0; beams.length = 0;
    if (ctx) ctx.clearRect(0, 0, w, h);
  };

  FX.reset = function () {
    parts.length = 0; rings.length = 0; beams.length = 0;
    running = false; lastT = 0;
    canvas = null; ctx = null;
  };

  function center(r, c) {
    var A = global.BaklavaApp;
    var b = A && A.state.board;
    var rows = b ? b.rows : 8, cols = b ? b.cols : 8;
    return { x: ((c + 0.5) / cols) * w, y: ((r + 0.5) / rows) * h, size: w / cols };
  }

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  function sweetOf(i) {
    var D = global.BaklavaData;
    return (D && D.sweets[i]) || { fx: '#ffd37a', fx2: '#fff3cf', shard: 'crumb' };
  }

  /* ------------------------------------------------------------- parçacık */
  function spark(x, y, size, color) {
    return {
      kind: 'spark', x: x, y: y,
      vx: rand(-3.4, 3.4), vy: rand(-5.2, -0.8),
      size: size || rand(2, 4.4), color: color || GOLD_LIGHT,
      life: rand(0.5, 1), t: 0, a: 1
    };
  }

  /* dört uçlu yıldız — altın/gümüş sim */
  function sparkle(x, y, size, color, rot) {
    return {
      kind: 'sparkle', x: x, y: y,
      vx: rand(-2.6, 2.6), vy: rand(-4.4, -0.6),
      size: size || rand(4, 8), color: color || pick([GOLD, GOLD_LIGHT, SILVER]),
      rot: rot == null ? rand(0, Math.PI) : rot,
      vr: rand(-3.4, 3.4),
      g: 0.12,
      life: rand(0.6, 1.05), t: 0, a: 1
    };
  }

  function dust(x, y, size, color) {
    return {
      kind: 'dust', x: x, y: y,
      vx: rand(-1.1, 1.1), vy: rand(-1.6, -0.2),
      size: size || rand(4, 11), color: color || 'rgba(255,255,255,.95)',
      g: -0.02,
      life: rand(0.9, 1.7), t: 0, a: 1
    };
  }

  function ember(x, y, size) {
    return {
      kind: 'ember',
      x: x, y: y,
      vx: rand(-1.2, 1.2), vy: rand(-3.4, -1.1),
      size: size || rand(1.6, 3.4),
      color: pick(['#ffcf70', '#ffb347', '#ff8f3a', GOLD_LIGHT]),
      g: -0.03,
      life: rand(0.7, 1.3), t: 0, a: 1
    };
  }

  function steam(x, y, size) {
    return {
      kind: 'steam', x: x, y: y,
      vx: rand(-0.7, 0.7), vy: rand(-2.2, -0.9),
      size: size || rand(10, 22),
      color: 'rgba(255,255,255,.85)',
      g: -0.05,
      life: rand(0.9, 1.6), t: 0, a: 1
    };
  }

  function foil(x, y) {
    return {
      kind: 'foil', x: x, y: y,
      vx: rand(-2.6, 2.6), vy: rand(-1.2, 1.6),
      size: rand(4, 9),
      color: Math.random() > 0.45 ? GOLD : SILVER,
      rot: rand(0, Math.PI * 2), vr: rand(-6, 6),
      g: 0.05,
      life: rand(1.4, 2.6), t: 0
    };
  }

  function spawnShards(candy, cx, cy, tile, power) {
    var n = Math.round((6 + power * 2.5) * (tile / 64));
    if (REDUCE) n = Math.min(3, Math.round(n * 0.3));
    for (var i = 0; i < n; i++) {
      var ang = rand(0, Math.PI * 2);
      var spd = rand(1.6, 4.8) * (0.72 + power * 0.2);
      parts.push({
        kind: 'shard',
        shape: candy.shard,
        size: rand(tile * 0.055, tile * 0.115),
        color: Math.random() > 0.32 ? candy.fx : candy.fx2,
        x: cx + Math.cos(ang) * tile * 0.16,
        y: cy + Math.sin(ang) * tile * 0.16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.8,
        g: 0.24,
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.22, 0.22),
        life: rand(0.7, 1.2),
        t: 0,
        a: 1
      });
    }
  }

  /* metal parıltı yağmuru */
  function metalRain(cx, cy, tile, power) {
    var n = Math.round(6 + power * 3);
    if (REDUCE) n = Math.round(n * 0.35);
    for (var i = 0; i < n; i++) {
      var steel = Math.random() > 0.55;
      parts.push(sparkle(
        cx + rand(-tile * 0.42, tile * 0.42),
        cy + rand(-tile * 0.42, tile * 0.42),
        rand(tile * 0.06, tile * 0.13),
        steel ? pick([SILVER, '#ffffff']) : pick([GOLD, GOLD_LIGHT]),
        rand(0, Math.PI)
      ));
    }
  }

  /* ışık hüzmesi */
  function addBeam(x, y, len, width, color, life) {
    if (beams.length > 26) return;
    beams.push({
      x: x, y: y,
      angle: rand(0, Math.PI * 2),
      len: len, width: width,
      color: color || GOLD_LIGHT,
      life: life || 0.5, t: 0
    });
  }

  /* ------------------------------------------------------------ efektler */
  FX.burst = function (r, c, typeIndex, power) {
    if (!ensure()) return;
    var candy = sweetOf(typeIndex);
    var pos = center(r, c);
    var tile = pos.size;
    var p = power == null ? 1 : power;

    spawnShards(candy, pos.x, pos.y, tile, p);
    metalRain(pos.x, pos.y, tile, p);

    var n = Math.round(4 + p * 1.6) + (tile > 70 ? 3 : 0);
    for (var i = 0; i < n; i++) {
      parts.push(spark(pos.x + rand(-tile * 0.3, tile * 0.3), pos.y + rand(-tile * 0.3, tile * 0.3),
        rand(1.8, 3.8) * (tile / 62)));
    }

    rings.push({
      x: pos.x, y: pos.y,
      r: tile * 0.12,
      rMax: tile * (0.52 + p * 0.08),
      width: Math.max(1.4, tile * 0.045),
      color: candy.fx, t: 0, life: 0.38, kind: 'glow'
    });
    rings.push({
      x: pos.x, y: pos.y,
      r: tile * 0.2,
      rMax: tile * 0.85,
      width: Math.max(1.2, tile * 0.03),
      color: GOLD_LIGHT, t: 0, life: 0.42, kind: 'ring'
    });
    addBeam(pos.x, pos.y, tile * 1.5, Math.max(2, tile * 0.05), GOLD, 0.36);
    addBeam(pos.x, pos.y, tile * 1.2, Math.max(1.5, tile * 0.035), SILVER, 0.3);
  };

  /* Şerbet dalgası: altın bant + gümüş çekirdek */
  FX.line = function (r, c, dir, typeIndex) {
    if (!ensure()) return;
    var candy = sweetOf(typeIndex);
    var pos = center(r, c);
    rings.push({
      x: pos.x, y: pos.y, r: 0,
      rMax: Math.max(w, h) * 1.1,
      width: Math.max(6, pos.size * 0.26),
      color: candy.fx, t: 0, life: 0.5,
      kind: dir === 'row' ? 'lineH' : 'lineV'
    });
    rings.push({
      x: pos.x, y: pos.y, r: 0,
      rMax: Math.max(w, h) * 1.1,
      width: Math.max(2, pos.size * 0.07),
      color: SILVER, t: 0.05, life: 0.42,
      kind: dir === 'row' ? 'lineH' : 'lineV'
    });

    for (var i = 0; i < 26; i++) {
      var kk = rand(-0.45, 0.45);
      var px = dir === 'row' ? pos.x + kk * w : pos.x + rand(-pos.size * 0.3, pos.size * 0.3);
      var py = dir === 'row' ? pos.y + rand(-pos.size * 0.3, pos.size * 0.3) : pos.y + kk * h;
      if (i % 3 === 0) {
        parts.push(sparkle(px, py, rand(5, 10), pick([GOLD, GOLD_LIGHT, SILVER]), rand(0, Math.PI)));
      } else {
        var s = spark(px, py, rand(1.6, 3.6), GOLD_LIGHT);
        s.vx = dir === 'row' ? rand(-2.4, 2.4) : rand(-1.2, 1.2);
        s.vy = dir === 'row' ? rand(-1.2, 1.2) : rand(-2.4, 2.4);
        parts.push(s);
      }
    }
    addBeam(pos.x, pos.y, Math.max(w, h) * 0.8, Math.max(2, pos.size * 0.06), GOLD, 0.34);
    spawnShards(candy, pos.x, pos.y, pos.size * 1.15, 1.6);
  };

  /* Kare şerbet: genişleyen çift kare dalga + altın kıvılcımlar (5×5) */
  FX.square = function (r, c, typeIndex) {
    if (!ensure()) return;
    var candy = sweetOf(typeIndex);
    var pos = center(r, c);
    var tile = pos.size;

    rings.push({
      x: pos.x, y: pos.y, r: tile * 0.55, rMax: tile * 2.75,
      width: Math.max(3, tile * 0.12), color: GOLD_LIGHT,
      t: 0, life: 0.48, kind: 'square'
    });
    rings.push({
      x: pos.x, y: pos.y, r: tile * 0.4, rMax: tile * 2.45,
      width: Math.max(1.5, tile * 0.05), color: 'rgba(255,250,228,.95)',
      t: 0.04, life: 0.42, kind: 'square'
    });
    rings.push({
      x: pos.x, y: pos.y, r: tile * 0.3, rMax: tile * 1.5,
      width: tile * 0.42, color: candy.fx,
      t: 0, life: 0.34, kind: 'glow'
    });

    /* kare halka üzerinde kıvılcım ve fıstık tozu */
    for (var i = 0; i < 28; i++) {
      var side = i % 4;
      var u = (Math.floor(i / 4) / 6.5) * 2 - 1;
      var d2 = tile * 1.9 * (0.55 + 0.45 * Math.random());
      var px = pos.x + (side < 2 ? u * d2 : (side === 2 ? -d2 : d2));
      var py = pos.y + (side < 2 ? (side === 0 ? -d2 : d2) : u * d2);
      if (i % 3 === 0) {
        parts.push(sparkle(px, py, rand(5, 10), pick([GOLD, GOLD_LIGHT, SILVER]), rand(0, Math.PI)));
      } else {
        parts.push(spark(px, py, rand(1.8, 3.8), i % 2 ? GOLD_LIGHT : candy.fx));
      }
    }
    for (var d = 0; d < 10; d++) {
      parts.push(dust(pos.x + rand(-tile * 1.4, tile * 1.4), pos.y + rand(-tile * 1.4, tile * 1.4),
        rand(3, 7), pick(['rgba(255,248,220,.95)', 'rgba(233,249,198,.9)'])));
    }
    addBeam(pos.x, pos.y, tile * 2.6, Math.max(2, tile * 0.05), GOLD, 0.4);
    spawnShards(candy, pos.x, pos.y, tile * 1.2, 1.5);
  };

  /* Künefe bombası: fırın buharı, közler, fıstık tozu */
  FX.boom = function (r, c, typeIndex) {
    if (!ensure()) return;
    var candy = sweetOf(typeIndex);
    var pos = center(r, c);
    var tile = pos.size;

    rings.push({
      x: pos.x, y: pos.y, r: tile * 0.55, rMax: tile * 1.55,
      width: Math.max(2.5, tile * 0.1), color: GOLD_LIGHT,
      t: 0, life: 0.4, kind: 'ring'
    });
    rings.push({
      x: pos.x, y: pos.y, r: tile * 0.2, rMax: tile * 1.25,
      width: tile * 0.38, color: candy.fx,
      t: 0, life: 0.34, kind: 'glow'
    });
    rings.push({
      x: pos.x, y: pos.y, r: tile * 0.1, rMax: tile * 1.05,
      width: tile * 0.5, color: 'rgba(255,255,255,.8)',
      t: 0.03, life: 0.55, kind: 'steam'
    });

    /* sıcak buhar */
    for (var st = 0; st < 9; st++) {
      parts.push(steam(pos.x + rand(-tile * 0.55, tile * 0.55), pos.y + rand(-tile * 0.4, tile * 0.4), rand(tile * 0.16, tile * 0.34)));
    }
    /* közler */
    for (var e = 0; e < 16; e++) {
      parts.push(ember(pos.x + rand(-tile * 0.45, tile * 0.45), pos.y + rand(-tile * 0.45, tile * 0.45), rand(1.6, 3.6) * (tile / 60)));
    }
    /* fıstık tozu */
    for (var d = 0; d < 10; d++) {
      parts.push(dust(pos.x + rand(-tile * 0.5, tile * 0.5), pos.y + rand(-tile * 0.5, tile * 0.5),
        rand(3, 7), pick(['rgba(233,249,198,.95)', 'rgba(255,255,255,.9)'])));
    }
    /* kıvılcım */
    for (var i = 0; i < 22; i++) {
      var a = rand(0, Math.PI * 2);
      parts.push(spark(pos.x + Math.cos(a) * tile * 0.22, pos.y + Math.sin(a) * tile * 0.22, rand(2, 4.4),
        Math.random() > 0.45 ? GOLD_LIGHT : candy.fx));
    }
    for (var k = 0; k < 12; k++) {
      var ang = (Math.PI * 2 / 12) * k + rand(-0.1, 0.1);
      parts.push({
        kind: 'streak',
        x: pos.x + Math.cos(ang) * tile * 0.3,
        y: pos.y + Math.sin(ang) * tile * 0.3,
        vx: Math.cos(ang) * rand(2.4, 4.2),
        vy: Math.sin(ang) * rand(2.4, 4.2),
        size: rand(2.2, 4), color: GOLD,
        life: rand(0.3, 0.55), t: 0,
        rot: ang + Math.PI / 2, a: 1
      });
    }
    for (var b = 0; b < 5; b++) addBeam(pos.x, pos.y, tile * (1.6 + b * 0.2), Math.max(1.5, tile * 0.04), b % 2 ? SILVER : GOLD, 0.5);
    spawnShards(candy, pos.x, pos.y, tile * 1.05, 2);
  };

  /* Gümüş zincir kırıldı */
  FX.chainBreak = function (r, c) {
    if (!ensure()) return;
    var pos = center(r, c);
    var tile = pos.size;
    for (var i = 0; i < 8; i++) {
      var ang = rand(0, Math.PI * 2);
      parts.push({
        kind: 'link',
        x: pos.x, y: pos.y,
        vx: Math.cos(ang) * rand(1.6, 3.4),
        vy: Math.sin(ang) * rand(1.6, 3.4) - 1.2,
        g: 0.22,
        size: rand(tile * 0.07, tile * 0.13),
        color: pick([SILVER, '#ffffff', SILVER_DEEP]),
        rot: rand(0, Math.PI * 2), vr: rand(-4, 4),
        life: rand(0.55, 0.95), t: 0, a: 1
      });
    }
    for (var s = 0; s < 10; s++) {
      parts.push(sparkle(pos.x + rand(-tile * 0.4, tile * 0.4), pos.y + rand(-tile * 0.4, tile * 0.4),
        rand(4, 8), pick([SILVER, '#ffffff']), rand(0, Math.PI)));
    }
    rings.push({
      x: pos.x, y: pos.y, r: tile * 0.2, rMax: tile * 0.95,
      width: Math.max(1.4, tile * 0.04), color: SILVER,
      t: 0, life: 0.4, kind: 'ring'
    });
  };

  /* Pudra şekeri dağıldı */
  FX.powder = function (r, c) {
    if (!ensure()) return;
    var pos = center(r, c);
    var tile = pos.size;
    for (var i = 0; i < 14; i++) {
      parts.push(dust(pos.x + rand(-tile * 0.4, tile * 0.4), pos.y + rand(-tile * 0.4, tile * 0.4),
        rand(tile * 0.08, tile * 0.2), 'rgba(255,255,255,.95)'));
    }
    rings.push({
      x: pos.x, y: pos.y, r: tile * 0.15, rMax: tile * 1.0,
      width: tile * 0.4, color: 'rgba(255,255,255,.9)',
      t: 0, life: 0.62, kind: 'steam'
    });
    for (var s = 0; s < 6; s++) {
      parts.push(sparkle(pos.x + rand(-tile * 0.35, tile * 0.35), pos.y + rand(-tile * 0.35, tile * 0.35),
        rand(4, 7), '#ffffff', rand(0, Math.PI)));
    }
  };

  /* Büyük kombo: varak konfeti + havai fişek + tahta ışığı */
  FX.celebrate = function (typeIndex, power) {
    if (!ensure()) return;
    var candy = sweetOf(typeIndex);
    var n = Math.min(46, 14 + power * 6);
    for (var i = 0; i < n; i++) {
      parts.push(foil(rand(0, w), rand(-h * 0.25, h * 0.15)));
    }
    /* havai fişekler */
    var bursts = Math.min(3, 1 + Math.floor(power / 3));
    for (var b = 0; b < bursts; b++) {
      var bx = rand(w * 0.15, w * 0.85);
      var by = rand(h * 0.15, h * 0.5);
      rings.push({
        x: bx, y: by, r: 4, rMax: rand(38, 68),
        width: 2.4, color: b % 2 ? SILVER : GOLD,
        t: 0, life: 0.7, kind: 'ring'
      });
      for (var k = 0; k < 16; k++) {
        var ang = (Math.PI * 2 / 16) * k;
        parts.push({
          kind: 'spark',
          x: bx, y: by,
          vx: Math.cos(ang) * rand(2, 4.6),
          vy: Math.sin(ang) * rand(2, 4.6),
          size: rand(1.6, 3.4),
          color: k % 3 === 0 ? SILVER : GOLD_LIGHT,
          life: rand(0.5, 0.9), t: 0, a: 1
        });
      }
    }
    for (var s = 0; s < Math.min(26, 8 + power * 4); s++) {
      var p = spark(rand(0, w), rand(h * 0.05, h * 0.6), rand(2, 5),
        Math.random() > 0.5 ? GOLD_LIGHT : SILVER);
      p.vy = rand(-3, -0.6);
      p.vx = rand(-1.4, 1.4);
      parts.push(p);
    }
    for (var i2 = 0; i2 < 4; i2++) {
      addBeam(w / 2, h / 2, Math.max(w, h) * 0.85, w * 0.02, i2 % 2 ? SILVER : GOLD, 0.6);
    }
    FX.flash();
  };

  FX.bless = function (r, c, typeIndex) {
    if (!ensure()) return;
    var candy = sweetOf(typeIndex);
    var pos = center(r, c);
    rings.push({
      x: pos.x, y: pos.y, r: pos.size * 0.1, rMax: pos.size * 1.2,
      width: pos.size * 0.36, color: candy.fx,
      t: 0, life: 0.5, kind: 'glow'
    });
    rings.push({
      x: pos.x, y: pos.y, r: pos.size * 0.2, rMax: pos.size * 1.0,
      width: Math.max(1.2, pos.size * 0.03), color: GOLD_LIGHT,
      t: 0, life: 0.5, kind: 'ring'
    });
    for (var i = 0; i < 12; i++) {
      parts.push(spark(pos.x + rand(-pos.size * 0.35, pos.size * 0.35), pos.y + rand(-pos.size * 0.35, pos.size * 0.35), rand(2, 4.6)));
    }
    for (var s = 0; s < 7; s++) {
      parts.push(sparkle(pos.x + rand(-pos.size * 0.4, pos.size * 0.4), pos.y + rand(-pos.size * 0.4, pos.size * 0.4),
        rand(5, 9), pick([GOLD, GOLD_LIGHT, SILVER])));
    }
    addBeam(pos.x, pos.y, pos.size * 1.4, Math.max(1.5, pos.size * 0.04), GOLD, 0.45);
  };

  /* ------------------------------------------------- dinamiK oyunculuk efektleri */
  /* Takas izi: iki karo arasında süzülen altın tozlar + varış halkası */
  FX.swap = function (r1, c1, r2, c2, typeIndex) {
    if (!ensure()) return;
    var a = center(r1, c1), b = center(r2, c2);
    var candy = sweetOf(typeIndex);
    var n = REDUCE ? 3 : 8;
    for (var i = 0; i < n; i++) {
      var k = (i + 0.5) / n;
      var p = spark(a.x + (b.x - a.x) * k + rand(-4, 4), a.y + (b.y - a.y) * k + rand(-4, 4),
        rand(1.6, 3) * (a.size / 62), i % 3 === 0 ? (candy.fx2 || GOLD_LIGHT) : GOLD_LIGHT);
      p.vy = rand(-0.8, 0.4); p.vx = rand(-0.8, 0.8); p.g = 0.02;
      p.life = rand(0.28, 0.5);
      parts.push(p);
    }
    rings.push({
      x: b.x, y: b.y, r: a.size * 0.12, rMax: a.size * 0.66,
      width: Math.max(1.4, a.size * 0.035), color: candy.fx2 || GOLD_LIGHT,
      t: 0, life: 0.26, kind: 'ring'
    });
  };

  /* Geçersiz hamle: iki taşın ortasında kısa gri-pembe "yok" tozu */
  FX.nope = function (r1, c1, r2, c2) {
    if (!ensure()) return;
    var a = center(r1, c1), b = center(r2, c2);
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    var n = REDUCE ? 3 : 7;
    for (var i = 0; i < n; i++) {
      parts.push(dust(mx + rand(-a.size * 0.32, a.size * 0.32), my + rand(-a.size * 0.32, a.size * 0.32),
        rand(3, 6), 'rgba(196,170,176,.8)'));
    }
  };

  /* İniş tozu: yere oturan karonun altından ince bulut (+ güçlü inişte kıvılcım) */
  FX.land = function (r, c, strength) {
    if (!ensure() || REDUCE) return;
    var pos = center(r, c);
    var tile = pos.size;
    var n = strength > 1 ? 5 : 3;
    for (var i = 0; i < n; i++) {
      var p = dust(pos.x + rand(-tile * 0.32, tile * 0.32), pos.y + tile * 0.32 + rand(-2, 3),
        rand(3, 6) * (tile / 62), 'rgba(255,246,222,.85)');
      p.vy = rand(-0.5, -0.1); p.vx = rand(-0.7, 0.7); p.g = 0.01; p.life = rand(0.3, 0.55);
      parts.push(p);
    }
    if (strength > 1) {
      parts.push(spark(pos.x + rand(-tile * 0.2, tile * 0.2), pos.y - tile * 0.2, rand(1.6, 2.6), GOLD_LIGHT));
    }
  };

  /* Mega komboların imza efektleri (board.activate mega değerine göre):
     her kombin yalnız adıyla değil, ışık imzasıyla da ayrılır. */
  FX.mega = function (kind, r, c) {
    if (!ensure()) return;
    var pos = center(r || 0, c || 0);
    var tile = pos.size;
    var cx = pos.x, cy = pos.y;
    var big = Math.max(w, h);

    if (kind === 'cross') {
      /* altın haç: satır + sütun tek vuruşta */
      beams.push({ x: 0, y: cy, angle: 0, len: w, width: Math.max(4, tile * 0.14), color: GOLD_LIGHT, life: 0.55, t: 0 });
      beams.push({ x: cx, y: 0, angle: Math.PI / 2, len: h, width: Math.max(4, tile * 0.14), color: GOLD_LIGHT, life: 0.55, t: 0 });
      rings.push({ x: cx, y: cy, r: tile * 0.3, rMax: tile * 1.7, width: tile * 0.36, color: GOLD, t: 0, life: 0.45, kind: 'glow' });
      rings.push({ x: cx, y: cy, r: tile * 0.5, rMax: tile * 1.4, width: 0, color: GOLD_LIGHT, t: 0, life: 0.55, kind: 'rays' });
    }
    if (kind === 'double' || kind === 'flood') {
      /* ikiz / üçüz şerbet hatları: hem yatay hem dikey */
      var lines = kind === 'double' ? 2 : 3;
      for (var l = 0; l < lines; l++) {
        var off = (l - (lines - 1) / 2) * tile * 0.95;
        beams.push({ x: 0, y: cy + off, angle: 0, len: w, width: Math.max(5, tile * 0.12), color: l === 1 ? GOLD_LIGHT : GOLD, life: 0.5 + l * 0.04, t: 0 });
        beams.push({ x: cx + off, y: 0, angle: Math.PI / 2, len: h, width: Math.max(4, tile * 0.1), color: l === 1 ? GOLD_LIGHT : SILVER, life: 0.5 + l * 0.04, t: 0 });
      }
      rings.push({ x: cx, y: cy, r: tile * 0.3, rMax: tile * 1.9, width: tile * 0.34, color: GOLD, t: 0, life: 0.5, kind: 'glow' });
    }
    if (kind === 'grand' || kind === 'feast' || kind === 'royal' || kind === 'baklava' ||
        kind === 'striped' || kind === 'bomb' || kind === 'square' || kind === 'board') {
      var rad = kind === 'feast' ? 3.4 : ((kind === 'grand' || kind === 'royal') ? 2.6 : 2.2);
      rings.push({ x: cx, y: cy, r: tile * 0.4, rMax: tile * rad, width: Math.max(3, tile * 0.1), color: GOLD_LIGHT, t: 0, life: 0.55, kind: 'ring' });
      rings.push({ x: cx, y: cy, r: tile * 0.2, rMax: tile * rad * 0.8, width: tile * 0.5, color: kind === 'board' ? '#ffe08a' : GOLD, t: 0.02, life: 0.5, kind: 'glow' });
      rings.push({ x: cx, y: cy, r: tile * 0.8, rMax: tile * rad * 1.25, width: 0, color: GOLD_LIGHT, t: 0, life: 0.7, kind: 'rays' });
      var spokes = REDUCE ? 10 : 28;
      for (var s = 0; s < spokes; s++) {
        var ang = (Math.PI * 2 / spokes) * s + rand(-0.08, 0.08);
        var sp = rand(2.6, 6) * (tile / 62);
        parts.push({
          kind: 'streak',
          x: cx + Math.cos(ang) * tile * 0.4, y: cy + Math.sin(ang) * tile * 0.4,
          vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
          size: rand(2, 4) * (tile / 62),
          color: s % 3 === 0 ? SILVER : GOLD_LIGHT,
          life: rand(0.35, 0.65), t: 0, rot: ang + Math.PI / 2, a: 1
        });
      }
    }
    if (kind === 'board') {
      for (var i = 0; i < 8; i++) addBeam(cx, cy, big * 0.95, Math.max(3, tile * 0.08), i % 2 ? SILVER : GOLD, 0.7);
      FX.celebrate(0, 6);
      FX.flash('white');
    } else if (kind === 'feast' || kind === 'royal') {
      FX.celebrate(0, 4);
      FX.flash('white');
    }
  };

  /* tahtayı ışıkla yıka (DOM sınıfı): 'gold' (varsayılan) | 'white' */
  FX.flash = function (variant) {
    var board = boardEl();
    if (!board) return;
    var cls = variant === 'white' ? 'flash-white' : 'flash-gold';
    board.classList.remove('flash-gold', 'flash-white');
    /* yeniden tetiklemek için reflow */
    void board.offsetWidth;
    board.classList.add(cls);
    setTimeout(function () { board.classList.remove(cls); }, 680);
  };

  /* -------------------------------------------------------------- çizim */
  function drawShard(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.a * Math.min(1, (p.life - p.t) * 4);
    var s = p.size;

    switch (p.shape) {
      case 'petal':
        var g = ctx.createLinearGradient(-s, -s, s, s);
        g.addColorStop(0, '#ffe4ef'); g.addColorStop(0.55, p.color); g.addColorStop(1, '#a8355f');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(0, 0, s * 1.15, s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.5)';
        ctx.beginPath(); ctx.ellipse(-s * 0.25, -s * 0.14, s * 0.4, s * 0.18, 0, 0, Math.PI * 2); ctx.fill();
        break;

      case 'pistachio':
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.ellipse(0, 0, s * 1.1, s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(240,255,190,.9)';
        ctx.beginPath(); ctx.ellipse(-s * 0.2, -s * 0.14, s * 0.45, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
        break;

      case 'flake':
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-s, s * 0.5); ctx.lineTo(0, -s * 0.8); ctx.lineTo(s, s * 0.35); ctx.lineTo(s * 0.15, s * 0.15);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.4)';
        ctx.beginPath(); ctx.moveTo(-s, s * 0.5); ctx.lineTo(0, -s * 0.8); ctx.lineTo(0, s * 0.1); ctx.closePath(); ctx.fill();
        break;

      case 'gloss':
        var rg = ctx.createRadialGradient(-s * 0.3, -s * 0.35, s * 0.05, 0, 0, s);
        rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.45, p.color); rg.addColorStop(1, 'rgba(90,20,30,.9)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.85, 0, 0, Math.PI * 2); ctx.fill();
        break;

      case 'coconut':
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.1, s * 0.34);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-s * 1.1, 0); ctx.quadraticCurveTo(0, -s * 0.7, s * 1.1, s * 0.1); ctx.stroke();
        break;

      case 'thread':
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, s * 0.28);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, s * 0.95, 0.3, 2.6); ctx.stroke();
        break;

      case 'puff':
        var pg = ctx.createRadialGradient(-s * 0.2, -s * 0.25, s * 0.05, 0, 0, s);
        pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.7, 'rgba(255,253,247,.95)');
        pg.addColorStop(1, 'rgba(220,208,190,.5)');
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.fill();
        break;

      default:
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-s, s * 0.6); ctx.lineTo(-s * 0.2, -s * 0.9); ctx.lineTo(s, s * 0.15); ctx.lineTo(s * 0.2, s * 0.7);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ctx.fillRect(-s * 0.35, -s * 0.35, s * 0.5, s * 0.28);
    }
    ctx.restore();
  }

  function drawSpark(p) {
    var a = p.a * Math.min(1, (p.life - p.t) * 5);
    ctx.save();
    ctx.globalAlpha = a;
    var rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.2);
    rg.addColorStop(0, p.color);
    rg.addColorStop(0.35, 'rgba(255,236,180,.5)');
    rg.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffdf4';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* dört uçlu yıldız */
  function drawSparkle(p) {
    var a = p.a * Math.min(1, (p.life - p.t) * 4);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = a;
    var s = p.size;
    var g = ctx.createLinearGradient(-s, -s, s, s);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, p.color);
    g.addColorStop(1, 'rgba(255,255,255,.15)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.16, -s * 0.16, s, 0);
    ctx.quadraticCurveTo(s * 0.16, s * 0.16, 0, s);
    ctx.quadraticCurveTo(-s * 0.16, s * 0.16, -s, 0);
    ctx.quadraticCurveTo(-s * 0.16, -s * 0.16, 0, -s);
    ctx.fill();
    ctx.globalAlpha = a * 0.9;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------- yumuşak sprite önbelleği
     Radyal gradyanlar çerçeve başına yeniden üretiliyordu; her parçacık için
     createRadialGradient ayırmak mobilde GC baskısı ve ısınma yapıyordu.
     Artık her renk için bir kez 64×64 sprite üretilir, kare başına yalnızca
     drawImage çağrılır. */
  var SPRITE = 64;
  var spriteCache = {};

  function softSprite(key, stops) {
    if (spriteCache[key]) return spriteCache[key];
    if (!global.document || !global.document.createElement) return null;
    var c = global.document.createElement('canvas');
    c.width = SPRITE; c.height = SPRITE;
    var g = c.getContext('2d');
    if (!g) return null;
    var rg = g.createRadialGradient(SPRITE / 2, SPRITE / 2, 0, SPRITE / 2, SPRITE / 2, SPRITE / 2);
    for (var i = 0; i < stops.length; i++) rg.addColorStop(stops[i][0], stops[i][1]);
    g.fillStyle = rg;
    g.fillRect(0, 0, SPRITE, SPRITE);
    spriteCache[key] = c;
    return c;
  }

  function blitSprite(sprite, x, y, r) {
    if (!sprite) return false;
    ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
    return true;
  }

  function drawDust(p) {
    var a = p.a * Math.min(1, (p.life - p.t) * 3);
    ctx.save();
    ctx.globalAlpha = a * 0.85;
    var sp = softSprite('dust:' + p.color, [[0, p.color], [1, 'rgba(255,255,255,0)']]);
    if (!blitSprite(sp, p.x, p.y, p.size)) {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawEmber(p) {
    var a = p.a * Math.min(1, (p.life - p.t) * 4);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.globalCompositeOperation = 'screen';
    var sp = softSprite('ember:' + p.color, [
      [0, '#fff3cf'], [0.35, p.color], [1, 'rgba(255,140,60,0)']
    ]);
    blitSprite(sp, p.x, p.y, p.size * 2.6);
    ctx.restore();
  }

  function drawSteam(p) {
    var k = p.t / p.life;
    var a = (1 - k) * 0.55;
    ctx.save();
    ctx.globalAlpha = a;
    var rr = p.size * (1 + k * 1.1);
    var sp = softSprite('steam', [
      [0, 'rgba(255,255,255,.95)'], [0.6, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']
    ]);
    blitSprite(sp, p.x, p.y, rr);
    ctx.restore();
  }

  function drawFoil(p) {
    var a = Math.min(1, (p.life - p.t) * 2);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = a;
    var g = ctx.createLinearGradient(-p.size, -p.size, p.size, p.size);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, p.color);
    g.addColorStop(1, '#8a7b45');
    ctx.fillStyle = g;
    var s = p.size;
    ctx.fillRect(-s * 0.5, -s * 0.28, s, s * 0.56);
    ctx.globalAlpha = a * 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-s * 0.5, -s * 0.28, s * 0.5, s * 0.2);
    ctx.restore();
  }

  function drawLink(p) {
    var a = p.a * Math.min(1, (p.life - p.t) * 4);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = a;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = Math.max(1.4, p.size * 0.28);
    ctx.beginPath(); ctx.arc(0, 0, p.size * 0.7, 0.4, 5.0); ctx.stroke();
    ctx.restore();
  }

  function drawStreak(p) {
    var a = p.a * Math.min(1, (p.life - p.t) * 5);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size * 0.25, -p.size, p.size * 0.5, p.size * 2);
    ctx.restore();
  }

  function drawRing(ring) {
    var k = ring.t / ring.life;
    var ease = 1 - Math.pow(1 - k, 2.2);
    var r = ring.r + (ring.rMax - ring.r) * ease;
    var alpha = Math.max(0, 1 - k);

    ctx.save();
    if (ring.kind === 'lineH' || ring.kind === 'lineV') {
      ctx.globalAlpha = alpha * 0.95;
      ctx.globalCompositeOperation = 'screen';
      var len = ring.rMax * ease;
      var band;
      if (ring.kind === 'lineH') {
        band = ctx.createLinearGradient(ring.x - len / 2, 0, ring.x + len / 2, 0);
        band.addColorStop(0, 'rgba(255,200,110,0)');
        band.addColorStop(0.24, 'rgba(232,199,102,.55)');
        band.addColorStop(0.5, 'rgba(255,252,232,.98)');
        band.addColorStop(0.76, 'rgba(232,199,102,.55)');
        band.addColorStop(1, 'rgba(255,200,110,0)');
        ctx.fillStyle = band;
        ctx.fillRect(ring.x - len / 2, ring.y - ring.width, len, ring.width * 2);
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.fillRect(ring.x - len / 2, ring.y - ring.width * 0.26, len, ring.width * 0.52);
      } else {
        band = ctx.createLinearGradient(0, ring.y - len / 2, 0, ring.y + len / 2);
        band.addColorStop(0, 'rgba(255,200,110,0)');
        band.addColorStop(0.24, 'rgba(232,199,102,.55)');
        band.addColorStop(0.5, 'rgba(255,252,232,.98)');
        band.addColorStop(0.76, 'rgba(232,199,102,.55)');
        band.addColorStop(1, 'rgba(255,200,110,0)');
        ctx.fillStyle = band;
        ctx.fillRect(ring.x - ring.width, ring.y - len / 2, ring.width * 2, len);
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.fillRect(ring.x - ring.width * 0.26, ring.y - len / 2, ring.width * 0.52, len);
      }
    } else if (ring.kind === 'square') {
      /* kare dalga: kenarı yuvarlatılmış içi boş kare */
      ctx.globalAlpha = alpha * 0.95;
      ctx.globalCompositeOperation = 'screen';
      ctx.strokeStyle = ring.color;
      ctx.lineJoin = 'round';
      ctx.lineWidth = ring.width * (1 - k * 0.6);
      var hs = Math.max(1, r);
      var rad = hs * 0.18;
      ctx.beginPath();
      ctx.moveTo(ring.x - hs + rad, ring.y - hs);
      ctx.lineTo(ring.x + hs - rad, ring.y - hs);
      ctx.quadraticCurveTo(ring.x + hs, ring.y - hs, ring.x + hs, ring.y - hs + rad);
      ctx.lineTo(ring.x + hs, ring.y + hs - rad);
      ctx.quadraticCurveTo(ring.x + hs, ring.y + hs, ring.x + hs - rad, ring.y + hs);
      ctx.lineTo(ring.x - hs + rad, ring.y + hs);
      ctx.quadraticCurveTo(ring.x - hs, ring.y + hs, ring.x - hs, ring.y + hs - rad);
      ctx.lineTo(ring.x - hs, ring.y - hs + rad);
      ctx.quadraticCurveTo(ring.x - hs, ring.y - hs, ring.x - hs + rad, ring.y - hs);
      ctx.closePath();
      ctx.stroke();
    } else if (ring.kind === 'glow') {
      ctx.globalAlpha = alpha * 0.75;
      ctx.globalCompositeOperation = 'screen';
      var r2 = Math.max(1, r);
      var gsp = softSprite('glow:' + ring.color, [
        [0, 'rgba(255,255,255,.95)'], [0.45, ring.color], [1, 'rgba(255,200,120,0)']
      ]);
      blitSprite(gsp, ring.x, ring.y, r2);
    } else if (ring.kind === 'steam') {
      ctx.globalAlpha = alpha * 0.55;
      var ssp = softSprite('steam', [
        [0, 'rgba(255,255,255,.9)'], [0.55, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']
      ]);
      blitSprite(ssp, ring.x, ring.y, Math.max(1, r));
    } else if (ring.kind === 'rays') {
      /* mega ışın demeti: dönen çok uçlu yıldız patlaması */
      var rn = REDUCE ? 8 : 12;
      ctx.globalAlpha = alpha * 0.8;
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = ring.color;
      ctx.translate(ring.x, ring.y);
      ctx.rotate(k * 0.9);
      for (var q = 0; q < rn; q++) {
        ctx.rotate(Math.PI * 2 / rn);
        var rl = Math.max(1, r) * (q % 2 ? 0.62 : 0.95);
        var rw = Math.max(1.2, rl * 0.075);
        ctx.beginPath();
        ctx.moveTo(0, -rw);
        ctx.lineTo(rl, 0);
        ctx.lineTo(0, rw);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = 'screen';
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.width * (1 - k * 0.6);
      ctx.beginPath(); ctx.arc(ring.x, ring.y, Math.max(1, r), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBeam(b) {
    var k = b.t / b.life;
    var a = Math.sin((1 - k) * Math.PI) * 0.55;
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.globalCompositeOperation = 'screen';
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    var len = b.len * (0.55 + k * 0.75);
    var half = b.width * (1 - k * 0.4);
    var g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.25, b.color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, -half);
    ctx.lineTo(len, half);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    if (!ctx) { running = false; return; }
    if (!lastT) lastT = now;
    var dt = Math.min(0.045, (now - lastT) / 1000);
    lastT = now;

    /* Parçacık tavanı: büyük kombolarda binlerce parçacık birikip
       çerçeve süresini ve bellek çöpünü şişiriyordu. En eski parçacıklar
       atılır; görsel yoğunluk korunur, maliyet sabitlenir. */
    if (parts.length > MAX_PARTS) parts.splice(0, parts.length - MAX_PARTS);
    if (rings.length > MAX_RINGS) rings.splice(0, rings.length - MAX_RINGS);

    ctx.clearRect(0, 0, w, h);

    var i, p;
    for (i = parts.length - 1; i >= 0; i--) {
      p = parts[i];
      p.t += dt;
      if (p.t >= p.life) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.vy += (p.g || 0.16) * dt * 60;
      p.vx *= 0.985;
      if (p.vr) p.rot += p.vr * dt;
      if (p.kind === 'shard') drawShard(p);
      else if (p.kind === 'sparkle') drawSparkle(p);
      else if (p.kind === 'dust') drawDust(p);
      else if (p.kind === 'ember') drawEmber(p);
      else if (p.kind === 'steam') drawSteam(p);
      else if (p.kind === 'foil') drawFoil(p);
      else if (p.kind === 'link') drawLink(p);
      else if (p.kind === 'streak') drawStreak(p);
      else drawSpark(p);
    }

    for (i = rings.length - 1; i >= 0; i--) {
      var ring = rings[i];
      ring.t += dt;
      if (ring.t >= ring.life) { rings.splice(i, 1); continue; }
      drawRing(ring);
    }

    for (i = beams.length - 1; i >= 0; i--) {
      var beam = beams[i];
      beam.t += dt;
      if (beam.t >= beam.life) { beams.splice(i, 1); continue; }
      drawBeam(beam);
    }

    if (parts.length || rings.length || beams.length) {
      global.requestAnimationFrame(frame);
    } else {
      running = false; lastT = 0;
      ctx.clearRect(0, 0, w, h);
    }
  }

  function kick() {
    if (running) return;
    if (global.document && global.document.hidden) return;   /* sekme gizliyse boşuna çalışma */
    running = true; lastT = 0;
    global.requestAnimationFrame(frame);
  }

  /* Sekme gizlenince döngüyü durdur, geri gelince kaldığı yerden sürdür */
  if (global.document && global.document.addEventListener) {
    global.document.addEventListener('visibilitychange', function () {
      if (global.document.hidden) {
        running = false;
        lastT = 0;
      } else if (parts.length || rings.length || beams.length) {
        kick();
      }
    });
  }

  ['burst', 'line', 'boom', 'square', 'celebrate', 'bless', 'chainBreak', 'powder', 'swap', 'nope', 'land', 'mega', 'flash'].forEach(function (name) {
    var orig = FX[name];
    FX[name] = function () {
      var out = orig.apply(null, arguments);
      kick();
      return out;
    };
  });

  FX.kick = kick;
  global.BaklavaFX = FX;
})(window);
