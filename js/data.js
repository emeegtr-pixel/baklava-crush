/* ==========================================================================
   Baklava Crush â€” oyun verisi
   TatlÄ±lar, bÃ¶lge haritasÄ±, 500 bÃ¶lÃ¼mÃ¼n Ã¼reteci ve ilk 50 bÃ¶lÃ¼mÃ¼n ÅŸablonlarÄ±.
   Her ÅŸey tohumdan (seed) deterministik Ã¼retilir; aynÄ± bÃ¶lÃ¼m her aÃ§Ä±lÄ±ÅŸta aynÄ±dÄ±r.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------------------------------------------------------------- tatlÄ±lar
     SADECE kullanÄ±cÄ±nÄ±n TatlÄ± klasÃ¶rÃ¼ndeki 7 render kullanÄ±lÄ±r (1â€“7).
     photo: assets/sweets iÃ§indeki ÅŸeffaf PNG (baÅŸka hiÃ§bir taÅŸ yoktur)
     fx: patlama parÃ§acÄ±ÄŸÄ±nÄ±n rengi / dokusu                              */
  var SWEETS = [
    {
      id: 'baklava', name: 'Baklava Dilimi', short: 'Baklava', note: 'KÄ±rk kat yufka',
      photo: 'baklava', fx: '#ffca72', fx2: '#fff0c4', shard: 'flake',
      special: 'Baklava YaÄŸmasÄ±'
    },
    {
      id: 'fistikLokum', name: 'FÄ±stÄ±klÄ± Lokum', short: 'Lokum', note: 'Antep fÄ±stÄ±ÄŸÄ±',
      photo: 'fistikLokum', fx: '#b7dc82', fx2: '#e9f9c6', shard: 'pistachio',
      special: 'FÄ±stÄ±k PatlamasÄ±'
    },
    {
      id: 'fistikEzmesi', name: 'FÄ±stÄ±k Ezmesi', short: 'Ezme', note: 'Rulo fÄ±stÄ±klÄ±',
      photo: 'fistikEzmesi', fx: '#a9cd6c', fx2: '#e6f7c0', shard: 'pistachio',
      special: 'Ezme SaÄŸanaÄŸÄ±'
    },
    {
      id: 'kunefe', name: 'KÃ¼nefe', short: 'KÃ¼nefe', note: 'Peynirli kÃ¼nefe',
      photo: 'kunefe', fx: '#ffc873', fx2: '#fff0c8', shard: 'thread',
      special: 'KÃ¼nefe KasÄ±rgasÄ±'
    },
    {
      id: 'kestane', name: 'Kestane Åekeri', short: 'Kestane', note: 'Karamel kahve',
      photo: 'kestane', fx: '#c98a52', fx2: '#f0d3ae', shard: 'crumb',
      special: 'Kestane KasÄ±rgasÄ±'
    },
    {
      id: 'tulumba', name: 'Tulumba TatlÄ±sÄ±', short: 'Tulumba', note: 'Åerbetli halka',
      photo: 'tulumba', fx: '#e8a95f', fx2: '#ffe0b4', shard: 'gloss',
      special: 'Tulumba FÄ±rtÄ±nasÄ±'
    },
    {
      id: 'revani', name: 'Revani', short: 'Revani', note: 'Åerbetli irmik',
      photo: 'revani', fx: '#ffd27a', fx2: '#fff3cf', shard: 'crumb',
      special: 'Revani RÃ¼zgÃ¢rÄ±'
    }
  ];

  /* ---------------------------------------------------------- 10 dÃ¼nya
     Her dÃ¼nya tam 50 bÃ¶lÃ¼m. key: temel kimlik, index: 1..10,
     sweetStart: o dÃ¼nyada tahtaya giren ilk tatlÄ± (palet kaymasÄ±),
     sky1/sky2: harita gÃ¶kyÃ¼zÃ¼, land: zemin tonu, accent: vurgu rengi.   */
  var REGIONS = [
    {
      key: 'bahce', index: 1, from: 1, to: 50,
      name: 'Saray BahÃ§esi', subtitle: 'EÄŸitim ve giriÅŸ',
      desc: 'Mermer havuzlar, gÃ¼l bahÃ§eleri ve altÄ±n Ã§eÅŸmeler.',
      sweetStart: 0,
      sky1: '#cfeaf7', sky2: '#eaf7ef', land: '#a9cf9a', accent: '#2f8f6a',
      mapStart: '#f8e0c4', mapEnd: '#f5c9a4',
      bgImage: 'assets/map/world-01.jpg'
    },
    {
      key: 'baklava', index: 2, from: 51, to: 100,
      name: 'Baklava Avlusu', subtitle: 'FÄ±stÄ±k ve ÅŸerbet',
      desc: 'Baklava kuleleri, fÄ±stÄ±k bahÃ§eleri, ÅŸerbet Ã§eÅŸmeleri.',
      sweetStart: 1,
      sky1: '#fbe9c4', sky2: '#fdf4e0', land: '#d8bf86', accent: '#9a6a1e',
      mapStart: '#fbe9c4', mapEnd: '#e8c88d',
      bgImage: 'assets/map/world-02.jpg'
    },
    {
      key: 'kunefe', index: 3, from: 101, to: 150,
      name: 'KÃ¼nefe BahÃ§esi', subtitle: 'KadayÄ±f ve peynir',
      desc: 'KÃ¼nefe platformlarÄ±, fÄ±stÄ±k aÄŸaÃ§larÄ±, ÅŸerbet havuzlarÄ±.',
      sweetStart: 2,
      sky1: '#ffe6c7', sky2: '#fff5e6', land: '#e0b884', accent: '#b46b21',
      mapStart: '#ffe6c7', mapEnd: '#eec39a',
      bgImage: 'assets/map/world-03.jpg'
    },
    {
      key: 'serbet', index: 4, from: 151, to: 200,
      name: 'Åerbetli TatlÄ±lar Ã‡arÅŸÄ±sÄ±', subtitle: 'Geleneksel Ã§arÅŸÄ±',
      desc: 'Tulumba, ÅŸÃ¶biyet, revani ve lokma tezgÃ¢hlarÄ±.',
      sweetStart: 3,
      sky1: '#f7dfe8', sky2: '#fdf1f5', land: '#dcaec0', accent: '#8e3f61',
      mapStart: '#f7dfe8', mapEnd: '#e7bccd',
      bgImage: 'assets/map/world-04.jpg'
    },
    {
      key: 'lokum', index: 5, from: 201, to: 250,
      name: 'Lokum ve Helva SarayÄ±', subtitle: 'Renkli ÅŸekerler',
      desc: 'RengÃ¢renk lokum kuleleri, helva tepsileri, ÅŸeker bahÃ§eleri.',
      sweetStart: 4,
      sky1: '#e5dcf6', sky2: '#f4effc', land: '#b9a8dd', accent: '#5b47a8',
      mapStart: '#e5dcf6', mapEnd: '#c9b9e8',
      bgImage: 'assets/map/world-05.png'
    },
    {
      key: 'sofra', index: 6, from: 251, to: 300,
      name: 'Sultan SofrasÄ±', subtitle: 'BÃ¼yÃ¼k ziyafet',
      desc: 'AltÄ±n tabaklar, tatlÄ± tepsileri, saray mutfaÄŸÄ±.',
      sweetStart: 5,
      sky1: '#ffe4c0', sky2: '#fff7e8', land: '#c9a05a', accent: '#8a5a13',
      mapStart: '#ffe9c8', mapEnd: '#dfbd82',
      bgImage: 'assets/map/world-06.png'
    },
    {
      key: 'istanbul', index: 7, from: 301, to: 350,
      name: 'Ä°stanbul SaraylarÄ±', subtitle: 'BoÄŸaz kÄ±yÄ±sÄ±',
      desc: 'DolmabahÃ§e esintisi, yalÄ±lar, kÃ¶prÃ¼ler ve deniz.',
      sweetStart: 6,
      sky1: '#cbe6f7', sky2: '#eef8fd', land: '#8fbcd4', accent: '#1f6f9c',
      mapStart: '#d5eaf6', mapEnd: '#a9cfe3',
      bgImage: 'assets/map/world-07.png'
    },
    {
      key: 'sekerleme', index: 8, from: 351, to: 400,
      name: 'Åekerleme DiyarÄ±', subtitle: 'MasalsÄ± dÃ¼nya',
      desc: 'Åeker kuleleri, meyveli tatlÄ±lar, eÄŸlenceli dekorlar.',
      sweetStart: 0,
      sky1: '#ffd9e8', sky2: '#fff0f6', land: '#e9a8c4', accent: '#b83d74',
      mapStart: '#ffd9e8', mapEnd: '#f3b6cf',
      bgImage: 'assets/map/world-08.png'
    },
    {
      key: 'harem', index: 9, from: 401, to: 450,
      name: 'Harem BahÃ§eleri', subtitle: 'Lale ve Ã§ini',
      desc: 'Ã‡ini sÃ¼slemeleri, lale bahÃ§eleri, altÄ±n kameriyeler.',
      sweetStart: 2,
      sky1: '#f0e2ee', sky2: '#fbf3fa', land: '#c2a6c4', accent: '#6c3f7a',
      mapStart: '#f0e2ee', mapEnd: '#d3bcd6',
      bgImage: 'assets/map/world-09.png'
    },
    {
      key: 'ulusaray', index: 10, from: 451, to: 500,
      name: 'BÃ¼yÃ¼k Sultan SarayÄ±', subtitle: 'Final dÃ¼nyasÄ±',
      desc: 'AltÄ±n kubbeler, mermer merdivenler, muhteÅŸem ziyafet salonu.',
      sweetStart: 4,
      sky1: '#ffe8b8', sky2: '#fff9e6', land: '#d7b463', accent: '#8a6010',
      mapStart: '#ffe9bf', mapEnd: '#dcb96f',
      bgImage: 'assets/map/world-10.png'
    }
  ];

  function regionOf(level) {
    for (var i = 0; i < REGIONS.length; i++) {
      if (level >= REGIONS[i].from && level <= REGIONS[i].to) return REGIONS[i];
    }
    return REGIONS[REGIONS.length - 1];
  }

  /* --------------------------------------------------------------- yardÄ±mcÄ± */
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------------------------------------------------- tahta ÅŸekilleri
     Maske: 1 = oynanabilir kare, 0 = boÅŸluk.                            */
  var SHAPES = {
    full: function (r, c, R, C) { return 1; },
    cross: function (r, c, R, C) {
      var mR = Math.floor(R / 2), mC = Math.floor(C / 2);
      return (Math.abs(r - mR) <= 1 || Math.abs(c - mC) <= 1) ? 1 : 0;
    },
    diamond: function (r, c, R, C) {
      var dr = Math.abs(r - (R - 1) / 2) / ((R - 1) / 2);
      var dc = Math.abs(c - (C - 1) / 2) / ((C - 1) / 2);
      return (dr + dc) <= 1.28 ? 1 : 0;
    },
    donut: function (r, c, R, C) {
      var dr = Math.abs(r - (R - 1) / 2) / ((R - 1) / 2);
      var dc = Math.abs(c - (C - 1) / 2) / ((C - 1) / 2);
      var d = Math.sqrt(dr * dr + dc * dc);
      return d <= 1.05 && d >= 0.42 ? 1 : 0;
    },
    towers: function (r, c, R, C) {
      var mC = (C - 1) / 2;
      return (Math.abs(c - mC) > 1) ? 1 : 0;
    },
    hourglass: function (r, c, R, C) {
      var t = r / (R - 1);
      var half = 0.52 - Math.abs(t - 0.5) * 0.9;
      var mC = (C - 1) / 2;
      return Math.abs(c - mC) <= half * C / 2 + 0.2 ? 1 : 0;
    },
    gates: function (r, c, R, C) {
      var mR = Math.floor(R / 2);
      if (r === mR && (c === 1 || c === C - 2)) return 0;
      return (c >= 1 && c <= C - 2) ? 1 : 0;
    },
    ring: function (r, c, R, C) {
      var onEdge = r === 0 || c === 0 || r === R - 1 || c === C - 1;
      return onEdge ? 0 : 1;
    }
  };

  function makeMask(name, rows, cols) {
    var fn = SHAPES[name] || SHAPES.full;
    var mask = [];
    for (var r = 0; r < rows; r++) {
      var row = [];
      for (var c = 0; c < cols; c++) row.push(fn(r, c, rows, cols) ? 1 : 0);
      mask.push(row);
    }
    return mask;
  }

  /* ------------------------------------------------------- ilk 50 bÃ¶lÃ¼m ÅŸablonu
     Her satÄ±r: [hamle, hedef puan, tahta, tipSayÄ±sÄ±, hedefler, engeller]
     hedefler: {jelly:n, chain:n, caramel:n, rock:n, ingredient:n}
     engeller:  {jelly:'all|edges|center|half', chain:'rows|cols|random',
                 caramel:'patches', rock:'corners|random'}                    */
  var TEMPLATES = [
    /* 1-10 : saf eÅŸleÅŸtirme, bol hamle */
    { moves: 22, target: 3000, board: ['full', 8, 8], types: 5, goals: {} },
    { moves: 22, target: 3200, board: ['full', 8, 8], types: 5, goals: {} },
    { moves: 21, target: 3400, board: ['full', 8, 8], types: 5, goals: {} },
    { moves: 21, target: 3600, board: ['full', 8, 8], types: 5, goals: {} },
    { moves: 20, target: 3800, board: ['full', 8, 8], types: 5, goals: {} },
    { moves: 20, target: 4000, board: ['full', 8, 8], types: 5, goals: {} },
    { moves: 20, target: 4200, board: ['diamond', 8, 8], types: 5, goals: {} },
    { moves: 19, target: 4400, board: ['full', 9, 8], types: 5, goals: {} },
    { moves: 19, target: 4600, board: ['full', 9, 8], types: 5, goals: {} },
    { moves: 19, target: 4800, board: ['full', 9, 8], types: 6, goals: {} },

    /* 11-20 : jÃ¶le (pudra ÅŸekeri) tanÄ±tÄ±mÄ± â€” bitiÅŸik bÃ¶lgeler, bol hamle */
    { moves: 20, target: 3600, board: ['full', 8, 8], types: 5, goals: { jelly: 10 }, obstacles: { jelly: 'center' } },
    { moves: 20, target: 3600, board: ['full', 8, 8], types: 5, goals: { jelly: 11 }, obstacles: { jelly: 'center' } },
    { moves: 20, target: 3800, board: ['full', 8, 8], types: 5, goals: { jelly: 12 }, obstacles: { jelly: 'half' } },
    { moves: 20, target: 3800, board: ['full', 8, 8], types: 6, goals: { jelly: 13 }, obstacles: { jelly: 'half' } },
    { moves: 20, target: 3800, board: ['diamond', 8, 8], types: 6, goals: { jelly: 10 }, obstacles: { jelly: 'center' } },
    { moves: 20, target: 4000, board: ['full', 8, 8], types: 6, goals: { jelly: 14 }, obstacles: { jelly: 'all' } },
    { moves: 21, target: 4000, board: ['full', 9, 8], types: 6, goals: { jelly: 15 }, obstacles: { jelly: 'all' } },
    { moves: 21, target: 4200, board: ['full', 9, 8], types: 6, goals: { jelly: 16 }, obstacles: { jelly: 'all' }, hard: true },
    { moves: 22, target: 4200, board: ['cross', 9, 9], types: 6, goals: { jelly: 10 }, obstacles: { jelly: 'all' } },
    { moves: 24, target: 4400, board: ['cross', 9, 9], types: 6, goals: { jelly: 12 }, obstacles: { jelly: 'all' }, hard: true },

    /* 21-30 : zincir (tarihi kilit) â€” zincir ~3.5 hamle/adet */
    { moves: 22, target: 4000, board: ['full', 8, 8], types: 6, goals: { jelly: 8, chain: 3 }, obstacles: { jelly: 'center', chain: 'random' } },
    { moves: 22, target: 4000, board: ['full', 8, 8], types: 6, goals: { jelly: 9, chain: 3 }, obstacles: { jelly: 'center', chain: 'random' } },
    { moves: 24, target: 4400, board: ['full', 8, 8], types: 6, goals: { jelly: 9, chain: 4 }, obstacles: { jelly: 'half', chain: 'rows' } },
    { moves: 24, target: 4400, board: ['full', 9, 8], types: 6, goals: { jelly: 10, chain: 4 }, obstacles: { jelly: 'half', chain: 'cols' } },
    { moves: 32, target: 4400, board: ['cross', 9, 9], types: 6, goals: { jelly: 5, chain: 2 }, obstacles: { jelly: 'all', chain: 'random' } },
    { moves: 34, target: 4600, board: ['cross', 9, 9], types: 6, goals: { jelly: 5, chain: 3 }, obstacles: { jelly: 'all', chain: 'rows' } },
    { moves: 26, target: 4600, board: ['full', 9, 9], types: 7, goals: { jelly: 11, chain: 5 }, obstacles: { jelly: 'all', chain: 'random' } },
    { moves: 26, target: 4600, board: ['full', 9, 9], types: 7, goals: { jelly: 11, chain: 5 }, obstacles: { jelly: 'all', chain: 'rows' }, hard: true },
    { moves: 34, target: 4600, board: ['towers', 9, 9], types: 7, goals: { jelly: 5, chain: 3 }, obstacles: { jelly: 'all', chain: 'random' } },
    { moves: 34, target: 4600, board: ['towers', 9, 9], types: 7, goals: { jelly: 6, chain: 3 }, obstacles: { jelly: 'all', chain: 'random' }, hard: true },

    /* 31-40 : Ã§ift kat jÃ¶le + kaya ÅŸekeri â€” kaya 2 vuruÅŸ: ~5.5 hamle/adet */
    { moves: 26, target: 4600, board: ['full', 8, 8], types: 6, goals: { jelly: 8 }, obstacles: { jelly: 'all', jellyTier: 2 } },
    { moves: 28, target: 5000, board: ['full', 8, 8], types: 6, goals: { jelly: 8, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'corners' } },
    { moves: 28, target: 5000, board: ['full', 9, 8], types: 6, goals: { jelly: 8, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'random' } },
    { moves: 36, target: 5000, board: ['gates', 9, 8], types: 6, goals: { jelly: 6, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'random' } },
    { moves: 36, target: 5400, board: ['gates', 9, 8], types: 7, goals: { jelly: 4, chain: 2, rock: 1 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'random', rock: 'random' } },
    { moves: 30, target: 5400, board: ['diamond', 9, 9], types: 7, goals: { jelly: 8, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'random' } },
    { moves: 30, target: 5400, board: ['diamond', 9, 9], types: 7, goals: { jelly: 8, chain: 4 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'random' }, hard: true },
    { moves: 36, target: 5400, board: ['hourglass', 9, 9], types: 7, goals: { jelly: 4, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'random' } },
    { moves: 38, target: 5800, board: ['hourglass', 9, 9], types: 7, goals: { jelly: 4, chain: 2, rock: 1 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'rows', rock: 'random' }, hard: true },
    { moves: 32, target: 5800, board: ['full', 9, 9], types: 7, goals: { jelly: 10, chain: 3, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'random', rock: 'random' }, hard: true },

    /* 41-50 : ilk bÃ¶lgenin finali â€” malzeme dÃ¼ÅŸÃ¼rme (az renk = bol eÅŸleÅŸme) */
    { moves: 20, target: 3600, board: ['full', 8, 8], types: 5, goals: { jelly: 6, ingredient: 1 }, obstacles: { jelly: 'center' } },
    { moves: 26, target: 3800, board: ['full', 8, 8], types: 5, goals: { jelly: 4, ingredient: 1 }, obstacles: { jelly: 'half' } },
    { moves: 22, target: 4000, board: ['full', 9, 8], types: 5, goals: { jelly: 6, chain: 2, ingredient: 2 }, obstacles: { jelly: 'half', chain: 'random' } },
    { moves: 24, target: 4200, board: ['gates', 9, 8], types: 5, goals: { jelly: 6, ingredient: 2 }, obstacles: { jelly: 'all' } },
    { moves: 26, target: 4400, board: ['gates', 9, 8], types: 6, goals: { jelly: 4, rock: 1, ingredient: 2 }, obstacles: { jelly: 'all', rock: 'random' }, hard: true },
    { moves: 32, target: 4600, board: ['ring', 9, 9], types: 6, goals: { jelly: 4, chain: 2, ingredient: 1 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'random' } },
    { moves: 34, target: 4800, board: ['ring', 9, 9], types: 6, goals: { jelly: 4, rock: 2, ingredient: 1 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'random' } },
    { moves: 34, target: 5000, board: ['full', 9, 9], types: 6, goals: { jelly: 4, chain: 2, ingredient: 2 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'rows' }, hard: true },
    { moves: 34, target: 5200, board: ['donut', 9, 9], types: 6, goals: { jelly: 4, rock: 2, ingredient: 1 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'random' }, hard: true },
    { moves: 40, target: 6200, board: ['full', 9, 9], types: 7, goals: { jelly: 4, chain: 2, rock: 2, ingredient: 2 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'random', rock: 'random' }, hard: true, boss: true }
  ];

  /* ---------------------------------------------------- 51-500 iÃ§in Ã¼reteÃ§ */
  var HARD_EVERY = 10;   /* her 10. bÃ¶lÃ¼m kurukafalÄ± */

  function generateLevel(n) {
    if (n <= TEMPLATES.length) {
      var t = TEMPLATES[n - 1];
      return finishLevel(n, {
        moves: t.moves,
        target: t.target,
        shape: t.board[0],
        rows: t.board[1],
        cols: t.board[2],
        types: t.types,
        goals: t.goals || {},
        obstacles: t.obstacles || {},
        hard: !!t.hard,
        boss: !!t.boss,
        timed: false
      });
    }

    var region = regionOf(n);
    var rnd = rng(n * 7919 + 13);
    var idx = n - region.from;
    var span = region.to - region.from;

    /* Zorluk 0..1 arasÄ±nda bÃ¶lge iÃ§inde artar */
    var k = span > 0 ? idx / span : 0;
    var hard = (n % HARD_EVERY === 0);
    var boss = (n === 500);

    /* Tahta boyutu ve ÅŸekli â€” dÃ¼nya ilerledikÃ§e bÃ¼yÃ¼r ve Ã§etrefilleÅŸir */
    var w = region.index;
    var sizePool = w <= 2 ? [8, 8, 9] : (w <= 6 ? [8, 9, 9] : [9, 9, 10]);
    var rows = sizePool[Math.floor(rnd() * sizePool.length)];
    var cols = rows;
    var shapePool;
    if (idx <= 2 && n > 50) shapePool = ['full', 'full', 'diamond', 'gates'];
    else if (w <= 2) shapePool = ['full', 'full', 'diamond', 'gates'];
    else if (w <= 4) shapePool = ['full', 'gates', 'diamond', 'hourglass', 'cross'];
    else if (w <= 7) shapePool = ['gates', 'diamond', 'hourglass', 'ring', 'towers', 'cross'];
    else shapePool = ['hourglass', 'ring', 'towers', 'donut', 'gates', 'diamond'];
    var shape = shapePool[Math.floor(rnd() * shapePool.length)];

    /* Hamle bÃ¼tÃ§esi modeli: her engelin empirik hamle maliyeti bilinir
       (jÃ¶le katmanÄ± ~2.5/hamle, zincir ~0.5/hamle, karamel ~0.9/hamle,
       kaya 2 vuruÅŸ ~0.35/hamle, malzeme ~0.3/hamle). BÃ¶lge iÃ§inde
       "gevÅŸeklik" (slack) 1.6'dan 1.1'e iner; zor bÃ¶lÃ¼mler daha dardÄ±r. */

    /* ZamanlÄ± bÃ¶lÃ¼mler: 351+ iÃ§inde her 7. bÃ¶lÃ¼m â€” sadece puan hedefi,
       sÃ¼re baskÄ±sÄ± baÅŸlÄ± baÅŸÄ±na zorluktur. */
    var timed = n >= 351 && n % 7 === 0;

    /* Hedefler */
    var types = w <= 2 ? 5 : (w <= 5 ? 6 : 7);
    var goals = {};
    var obstacles = {};
    var moves, target, seconds = 0;

    if (timed) {
      seconds = Math.max(60, 105 - Math.round(k * 30) - (hard ? 10 : 0));
      /* deneyimli oyuncu saniyede ~80 puan Ã¼retir; hedef bunun %85'i */
      target = Math.round(seconds * 68 / 100) * 100;
      moves = Math.max(15, Math.round(seconds / 3.2));
    } else {
      /* Hamle bÃ¼tÃ§esi modeli â€” maliyetler simÃ¼lasyonla kalibre edildi:
         jÃ¶le katmanÄ± ~1.6 hamle, zincir ~3.5, karamel ~2.2,
         kaya (2 vuruÅŸ) ~5.5, malzeme ~9 hamle. Dar tahtalarda
         eÅŸleÅŸmeler seyreldiÄŸi iÃ§in tahta faktÃ¶rÃ¼ uygulanÄ±r. */
      var M = Math.max(18, Math.min(42, 20 + Math.round(k * 10) + (boss ? 6 : 0) - (hard ? 2 : 0)));
      if (boss) M = Math.max(M, 36);
      var diff = 0.68 + k * 0.25 + (hard ? 0.04 : 0) + (boss ? -0.05 : 0);
      /* bÃ¶lge eÅŸiÄŸi: yeni bÃ¶lgenin ilk bÃ¶lÃ¼mleri soluklanma noktasÄ±dÄ±r */
      if (idx <= 2 && !boss) { diff *= 0.8; M += 2; }
      var budget = M * diff;

      var bf = shape === 'full' ? 1 : (shape === 'diamond' ? 1.3 :
        (shape === 'gates' ? 1.45 : 1.6));
      var area = Math.round(rows * cols * (shape === 'full' ? 0.95 : 0.72));
      var tier = (n > 260 || hard) ? 2 : 1;
      var cost = 0;

      var jellyChance = n < 51 ? 0.35 : (n < 121 ? 0.7 : 0.85);
      if (boss || rnd() < jellyChance) {
        goals.jelly = Math.min(Math.round(area * 0.4), Math.max(4, Math.round(area * (0.12 + k * 0.14) / 2) * 2));
        obstacles.jelly = (hard || n > 200) ? 'all' : (shape === 'full' && rnd() < 0.5 ? 'half' : 'center');
        obstacles.jellyTier = tier;
        cost += goals.jelly * tier * 1.6;
      }
      if (boss || (n > 40 && rnd() < (n < 121 ? 0.45 : 0.6))) {
        goals.chain = Math.min(8, 2 + Math.round(k * 4) + (hard ? 1 : 0));
        obstacles.chain = rnd() < 0.5 ? 'random' : (rnd() < 0.5 ? 'rows' : 'cols');
        cost += goals.chain * 3.5;
      }
      if (boss || (n > 120 && rnd() < 0.5)) {
        goals.caramel = Math.min(8, 3 + Math.round(k * 4));
        obstacles.caramel = 'patches';
        cost += goals.caramel * 2.2;
      }
      if (boss || (n > 120 && rnd() < 0.45)) {
        goals.rock = Math.min(5, 2 + Math.round(k * 2));
        obstacles.rock = rnd() < 0.5 ? 'random' : 'corners';
        cost += goals.rock * 5.5;
      }
      if (boss || (n > 140 && rnd() < 0.4)) {
        goals.ingredient = Math.min(3, 1 + Math.round(k));
        cost += goals.ingredient * 9;
      }

      /* Ã¶rtÃ¼ÅŸme indirimi: tek hamle birden Ã§ok hedefe deÄŸer */
      var kinds = Object.keys(goals).length;
      if (kinds === 2) cost *= 0.85;
      else if (kinds === 3) cost *= 0.74;
      else if (kinds >= 4) cost *= 0.64;
      cost *= bf;

      /* bÃ¼tÃ§eye sÄ±ÄŸdÄ±r */
      var fit = function () {
        if (cost > budget && cost > 0) {
          var f = budget / cost;
          if (goals.jelly) goals.jelly = Math.max(4, Math.round(goals.jelly * f));
          if (goals.chain) goals.chain = Math.max(2, Math.round(goals.chain * f));
          if (goals.caramel) goals.caramel = Math.max(2, Math.round(goals.caramel * f));
          if (goals.rock) goals.rock = Math.max(1, Math.round(goals.rock * f));
          if (goals.ingredient) goals.ingredient = Math.max(1, Math.round(goals.ingredient * f));
        }
      };
      fit();
      /* minimum sayÄ±lar bÃ¼tÃ§eyi aÅŸÄ±yorsa hedef tÃ¼rlerini bÄ±rak:
         malzeme â†’ kaya â†’ zincir sÄ±rasÄ±yla */
      var recalc = function () {
        cost = (goals.jelly ? goals.jelly * tier * 1.6 : 0) +
          (goals.chain ? goals.chain * 3.5 : 0) +
          (goals.caramel ? goals.caramel * 2.2 : 0) +
          (goals.rock ? goals.rock * 5.5 : 0) +
          (goals.ingredient ? goals.ingredient * 9 : 0);
        var kk = Object.keys(goals).length;
        if (kk === 2) cost *= 0.85;
        else if (kk === 3) cost *= 0.74;
        else if (kk >= 4) cost *= 0.64;
        cost *= bf;
      };
      recalc();
      var guardDrop = 0;
      while (cost > budget * 1.05 && guardDrop++ < 4) {
        if (goals.ingredient && Object.keys(goals).length > 2) delete goals.ingredient;
        else if (goals.rock && Object.keys(goals).length > 2) delete goals.rock;
        else if (goals.chain && Object.keys(goals).length > 2) delete goals.chain;
        else break;
        recalc();
      }
      fit();
      recalc();

      /* malzemeli bÃ¶lÃ¼mlerde az renk: bol eÅŸleÅŸme = bol dÃ¼ÅŸÃ¼ÅŸ.
         Dar tahtalarda da renk azalt: eÅŸleÅŸme seÃ§eneÄŸi Ã§oÄŸalsÄ±n. */
      if (goals.ingredient) types = Math.min(types, 5);
      if (bf >= 1.4) types = Math.min(types, 6);

      moves = M;
      /* dar tahtalarda kaskadlar kÃ¼Ã§Ã¼lÃ¼r; puan hedefi buna gÃ¶re Ã¶lÃ§eklenir */
      target = Math.round((moves * 215 / bf + 1200) / 100) * 100;
    }

    return finishLevel(n, {
      moves: moves,
      target: target,
      shape: shape,
      rows: rows,
      cols: cols,
      types: types,
      goals: goals,
      obstacles: obstacles,
      hard: hard,
      boss: boss,
      timed: timed,
      seconds: seconds
    });
  }

  function finishLevel(n, cfg) {
    var region = regionOf(n);
    var mask = makeMask(cfg.shape, cfg.rows, cfg.cols);
    var names = ['GÃ¼l KapÄ±sÄ±', 'FÄ±stÄ±k Ã‡arÅŸÄ±sÄ±', 'KadayÄ±f KÃ¶ÅŸkÃ¼', 'Nazar Kulesi', 'BoÄŸaz YalÄ±sÄ±',
      'KapalÄ±Ã§arÅŸÄ±', 'Sultan SofrasÄ±', 'Tulumba Ã‡eÅŸmesi', 'Kestane HanÄ±', 'Revani BahÃ§esi',
      'Åerbet Ã‡eÅŸmesi', 'Baklava SofrasÄ±', 'KÃ¼nefe OcaÄŸÄ±', 'GÃ¼l BahÃ§esi', 'Saray MutfaÄŸÄ±'];

    var name = names[(n - 1) % names.length];
    if (cfg.boss) name = 'Son Ziyafet';
    else if (cfg.hard) name = name + ' Â· Kurukafa';

    var stars = [
      cfg.target,
      Math.round(cfg.target * 1.25 / 100) * 100,
      Math.round(cfg.target * 1.55 / 100) * 100
    ];

    var goalList = [];
    if (cfg.goals.score || Object.keys(cfg.goals).length === 0) goalList.push({ type: 'score' });
    if (cfg.goals.jelly) goalList.push({ type: 'jelly', count: cfg.goals.jelly });
    if (cfg.goals.chain) goalList.push({ type: 'chain', count: cfg.goals.chain });
    if (cfg.goals.caramel) goalList.push({ type: 'caramel', count: cfg.goals.caramel });
    if (cfg.goals.rock) goalList.push({ type: 'rock', count: cfg.goals.rock });
    if (cfg.goals.ingredient) goalList.push({ type: 'ingredient', count: cfg.goals.ingredient });

    return {
      number: n,
      name: name,
      region: region,
      rows: cfg.rows,
      cols: cfg.cols,
      shape: cfg.shape,
      mask: mask,
      moves: cfg.moves,
      seconds: cfg.seconds || 0,
      timed: !!cfg.timed,
      target: cfg.target,
      stars: stars,
      types: cfg.types,
      goals: cfg.goals || {},
      goalList: goalList,
      obstacles: cfg.obstacles || {},
      hard: !!cfg.hard,
      boss: !!cfg.boss,
      seed: (n * 2654435761) >>> 0
    };
  }

  /* Dunyaya gore hangi tatlÄ±lar kullanÄ±lÄ±r? (palet kaymasÄ±) */
  function sweetsForLevel(cfg) {
    var region = cfg.region || regionOf(cfg.number || 1);
    var start = (typeof region.sweetStart === 'number') ? region.sweetStart : 0;
    /* 7 tatlÄ± var; tÃ¼r sayÄ±sÄ± 7'yi geÃ§emez ve tekrar etmez */
    var n = Math.max(3, Math.min(cfg.types || 5, SWEETS.length));
    var out = [];
    for (var i = 0; i < n; i++) out.push((start + i) % SWEETS.length);
    /* aynÄ± renk iki kez girmesin (modulo taÅŸmasÄ± olursa) */
    out = out.filter(function (v, i) { return out.indexOf(v) === i; });
    /* ilk dÃ¼nyada baklava ve fÄ±stÄ±klÄ± lokum mutlaka bulunsun */
    if (region.index === 1) {
      if (out.indexOf(0) === -1) out[out.length - 1] = 0;
      if (out.indexOf(1) === -1) out[out.length - 2] = 1;
    }
    return out;
  }

  /* ------------------------------------------------- gizli "Sultan Sevgisi"
     Belgedeki gizli bonus bÃ¶lÃ¼mleri: 50, 100, 200, 350 ve 500. bÃ¶lÃ¼m
     3 yÄ±ldÄ±zla bitirilirse aÃ§Ä±lÄ±r. Haritada altÄ±n madalyon olarak gÃ¶rÃ¼nÃ¼r. */
  var BONUS_LEVELS = [
    { id: 'b50', after: 50, name: 'Sultan Sevgisi Â· GÃ¼l Ziyafeti' },
    { id: 'b100', after: 100, name: 'Sultan Sevgisi Â· FÄ±stÄ±k ÅÃ¶leni' },
    { id: 'b200', after: 200, name: 'Sultan Sevgisi Â· Åerbet Gecesi' },
    { id: 'b350', after: 350, name: 'Sultan Sevgisi Â· BoÄŸaz SofrasÄ±' },
    { id: 'b500', after: 500, name: 'Sultan Sevgisi Â· Ebedi Ziyafet' }
  ];

  function bonusFor(after) {
    for (var i = 0; i < BONUS_LEVELS.length; i++) {
      if (BONUS_LEVELS[i].after === after) return BONUS_LEVELS[i];
    }
    return null;
  }

  /* Bonus bÃ¶lÃ¼m: kaynak bÃ¶lÃ¼mÃ¼n tahtasÄ±, daha yÃ¼ksek puan hedefi,
     daha az hamle. YÄ±ldÄ±zlar cÃ¶merttir (Ã¶dÃ¼l bÃ¶lÃ¼mÃ¼).
     Engeller tahtada kalÄ±r ama HEDEF yalnÄ±zca puandÄ±r â€” Ã¶dÃ¼l bÃ¶lÃ¼mÃ¼. */
  function generateBonus(after) {
    var meta = bonusFor(after);
    if (!meta) return null;
    var base = generateLevel(after);
    var cfg = {};
    Object.keys(base).forEach(function (k) { cfg[k] = base[k]; });
    cfg.number = after;
    cfg.bonus = true;
    cfg.bonusId = meta.id;
    cfg.name = meta.name;
    cfg.moves = Math.max(14, base.moves + 4);
    cfg.target = Math.round(base.target * 1.22 / 100) * 100;
    cfg.stars = [cfg.target, Math.round(cfg.target * 1.12 / 100) * 100, Math.round(cfg.target * 1.28 / 100) * 100];
    /* yalnÄ±zca puan hedefi */
    cfg.goals = { score: true };
    cfg.goalList = [{ type: 'score' }];
    cfg.timed = false;
    cfg.seconds = 0;
    return cfg;
  }
  /* ------------------------------------------------------- metinler / Ã¶vgÃ¼ler */
  var PRAISES = [
    'MÃœKEMMEL!', 'ÅERBETLÄ°!', 'SULTANLARA LAYIK!', 'ELHAMDÃœLÄ°LLAH!',
    'Aman ne gÃ¼zel!', 'TatlÄ± bir hamle!', 'MaÅŸallah!', 'Bereket geldi!',
    'Ne tatlÄ± tesadÃ¼f!', 'Elinize saÄŸlÄ±k!'
  ];

  /* Nida tÃ¼rleri (sÃ¶zsÃ¼z; yerelleÅŸtirme gerektirmez) */
  var CUES = ['hah', 'ohh', 'oooh', 'hmm', 'hoo', 'aha', 'hey', 'sigh'];

  /* Ekranda beliren Ã¶vgÃ¼ yazÄ±larÄ± â€” metin olduÄŸu iÃ§in yerelleÅŸtirilebilir.
     Ses tarafÄ± sÃ¶zsÃ¼zdÃ¼r; yazÄ± her dilde Ã§evrilebilir. */
  var SHOUTS = {
    big: ['SULTANLARA LAYIK!', 'MAÅALLAH!', 'BÃ‚REKALLAH!', 'AFERÄ°N!'],
    combo: ['ÅÄ°FA OLSUN!', 'Ã‚LÃ‚, PEK Ã‚LÃ‚!', 'SARAYIN Ä°HTÄ°ÅAMI!', 'BEREKET YAÄDI!'],
    win: ['ELHAMDÃœLÄ°LLAH!', 'ZAFER BÄ°ZÄ°MDÄ°R!', 'ZÄ°YAFET BAÅLASIN!'],
    hardWin: ['ECDADIN GÃœCÃœ!', 'HÃœNKÃ‚R BEÄENDÄ°!'],
    lose: ['BÄ°R Ã‡AY MOLASIâ€¦'],
    reward: ['AFÄ°YET OLSUN!'],
    cues: CUES
  };

  var COMBO_WORDS = [
    '', 'TatlÄ± BaÅŸlangÄ±Ã§', 'Ä°kinci Kat Baklava', 'GÃ¼l Ziyafeti',
    'Baklava ÅÃ¶leni', 'Sultan SofrasÄ±', 'Lokum KasÄ±rgasÄ±'
  ];

  var QUOTES = [
    'â€œBir lokum, bin kelamdan tatlÄ±dÄ±r.â€',
    'â€œTatlÄ± yiyelim, tatlÄ± konuÅŸalÄ±m.â€',
    'â€œBaklava kÄ±rk kat ise, muhabbet bin kattÄ±r.â€',
    'â€œKÃ¼nefe sÄ±cak yenir, dostluk hiÃ§ soÄŸumaz.â€',
    'â€œSabÄ±rla dÃ¶vÃ¼len akide, en tatlÄ± ÅŸekere dÃ¶ner.â€',
    'â€œKadayÄ±fÄ±n teli ince, dostluÄŸun baÄŸÄ± sÄ±kÄ±.â€',
    'â€œSofrasÄ± ÅŸen olanÄ±n gÃ¶nlÃ¼ de ÅŸen olur.â€',
    'â€œÃ‡ay demlenmeden tatlÄ± yenmez, Ã¢det bÃ¶yledir.â€',
    'â€œHer hamlede bir gÃ¼l, her gÃ¼lde bir dua.â€',
    'â€œRevani ÅŸerbetiyle, sofra bereketiyle gÃ¼zeldir.â€',
    'â€œNazar boncuÄŸu kapÄ±da, baklava tepsisi sofrada.â€',
    'â€œTatlÄ± dil yÄ±lanÄ± deliÄŸinden Ã§Ä±karÄ±r, baklava ise kalpten.â€'
  ];

  var SWAP_FAIL = [
    'Bu hamle tatlÄ± olmadÄ±â€¦',
    'TatlÄ±lar nazlandÄ±, biraz daha dene.',
    'Burada bereket yok, baÅŸka yere bak.'
  ];

  var WIN_LINES = [
    'Tepsi seninle ÅŸenlendi!',
    'TatlÄ±lar senin ellerinde gÃ¼l aÃ§tÄ±.',
    'Bereket tepsisi aÄŸzÄ±na kadar doldu!'
  ];

  var LOSE_LINES = [
    'Hamle bitti, tepsi dolmadÄ±. Bir daha?',
    'TatlÄ± bir mola vaktiâ€¦ ama hedefe az kaldÄ±!',
    'TatlÄ±lar seni bekliyor, yeniden dene.'
  ];

  /* ------------------------------------------------------------- jokerler */
  var BOOSTERS = [
    {
      id: 'merdane', name: 'Saray Merdanesi', short: 'Merdane',
      desc: 'SeÃ§tiÄŸin tek tatlÄ±yÄ± ya da engeli kÄ±rar.', icon: 'ğŸªµ', cost: 90, uses: 1
    },
    {
      id: 'kahve', name: 'KÃ¶zde Kahve', short: 'Kahve',
      desc: 'Ä°ki komÅŸu tatlÄ±yÄ± hamle harcamadan yer deÄŸiÅŸtirir.', icon: 'â˜•', cost: 120, uses: 2
    },
    {
      id: 'serbet', name: 'Åerbet YaÄŸmuru', short: 'Åerbet',
      desc: 'SeÃ§tiÄŸin satÄ±r ya da sÃ¼tunu temizler.', icon: 'ğŸ’§', cost: 150, uses: 1
    },
    {
      id: 'tepsi', name: 'AltÄ±n Tepsi', short: 'Tepsi',
      desc: 'Tahtaya bir renk bombasÄ± yerleÅŸtirir.', icon: 'ğŸ¥®', cost: 200, uses: 1
    },
    {
      id: 'havan', name: 'FÄ±stÄ±k HavanÄ±', short: 'Havan',
      desc: 'SeÃ§tiÄŸin 3Ã—3 alanÄ± patlatÄ±r.', icon: 'âš±ï¸', cost: 170, uses: 1
    },
    {
      id: 'kahve5', name: 'Ekstra Hamle Kahvesi', short: '+5',
      desc: 'Bitince 5 ekstra hamle verir.', icon: 'â•', cost: 110, uses: 1
    }
  ];

  /* ------------------------------------------------------------ dÄ±ÅŸa aÃ§Ä±lan */
  global.BaklavaData = {
    sweets: SWEETS,
    regions: REGIONS,
    regionOf: regionOf,
    generateLevel: generateLevel,
    sweetsForLevel: sweetsForLevel,
    shapes: SHAPES,
    makeMask: makeMask,
    templates: TEMPLATES,
    praises: PRAISES,
    shouts: SHOUTS,
    comboWords: COMBO_WORDS,
    quotes: QUOTES,
    swapFail: SWAP_FAIL,
    winLines: WIN_LINES,
    loseLines: LOSE_LINES,
    boosters: BOOSTERS,
    bonusLevels: BONUS_LEVELS,
    bonusFor: bonusFor,
    generateBonus: generateBonus,
    maxLevel: 500
  };
})(window);
