/* ==========================================================================
   Baklava Crush — oyun verisi
   Tatlılar, bölge haritası, 500 bölümün üreteci ve ilk 50 bölümün şablonları.
   Her şey tohumdan (seed) deterministik üretilir; aynı bölüm her açılışta aynıdır.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------------------------------------------------------------- tatlılar
     SADECE kullanıcının Tatlı klasöründeki 7 render kullanılır (1–7).
     photo: assets/sweets içindeki şeffaf PNG (başka hiçbir taş yoktur)
     fx: patlama parçacığının rengi / dokusu                              */
  var SWEETS = [
    {
      id: 'baklava', name: 'Baklava Dilimi', short: 'Baklava', note: 'Kırk kat yufka',
      photo: 'baklava', fx: '#ffca72', fx2: '#fff0c4', shard: 'flake',
      special: 'Baklava Yağması'
    },
    {
      id: 'fistikLokum', name: 'Fıstıklı Lokum', short: 'Lokum', note: 'Antep fıstığı',
      photo: 'fistikLokum', fx: '#b7dc82', fx2: '#e9f9c6', shard: 'pistachio',
      special: 'Fıstık Patlaması'
    },
    {
      id: 'fistikEzmesi', name: 'Fıstık Ezmesi', short: 'Ezme', note: 'Rulo fıstıklı',
      photo: 'fistikEzmesi', fx: '#a9cd6c', fx2: '#e6f7c0', shard: 'pistachio',
      special: 'Ezme Sağanağı'
    },
    {
      id: 'kunefe', name: 'Künefe', short: 'Künefe', note: 'Peynirli künefe',
      photo: 'kunefe', fx: '#ffc873', fx2: '#fff0c8', shard: 'thread',
      special: 'Künefe Kasırgası'
    },
    {
      id: 'kestane', name: 'Kestane Şekeri', short: 'Kestane', note: 'Karamel kahve',
      photo: 'kestane', fx: '#c98a52', fx2: '#f0d3ae', shard: 'crumb',
      special: 'Kestane Kasırgası'
    },
    {
      id: 'tulumba', name: 'Tulumba Tatlısı', short: 'Tulumba', note: 'Şerbetli halka',
      photo: 'tulumba', fx: '#e8a95f', fx2: '#ffe0b4', shard: 'gloss',
      special: 'Tulumba Fırtınası'
    },
    {
      id: 'revani', name: 'Revani', short: 'Revani', note: 'Şerbetli irmik',
      photo: 'revani', fx: '#ffd27a', fx2: '#fff3cf', shard: 'crumb',
      special: 'Revani Rüzgârı'
    }
  ];

  /* ---------------------------------------------------------- 10 dünya
     Her dünya tam 50 bölüm. key: temel kimlik, index: 1..10,
     sweetStart: o dünyada tahtaya giren ilk tatlı (palet kayması),
     sky1/sky2: harita gökyüzü, land: zemin tonu, accent: vurgu rengi.   */
  var REGIONS = [
    {
      key: 'bahce', index: 1, from: 1, to: 50,
      name: 'Saray Bahçesi', subtitle: 'Eğitim ve giriş',
      desc: 'Mermer havuzlar, gül bahçeleri ve altın çeşmeler.',
      sweetStart: 0,
      sky1: '#cfeaf7', sky2: '#eaf7ef', land: '#a9cf9a', accent: '#2f8f6a',
      mapStart: '#f8e0c4', mapEnd: '#f5c9a4',
      bgImage: 'assets/map/world-01.jpg'
    },
    {
      key: 'baklava', index: 2, from: 51, to: 100,
      name: 'Baklava Avlusu', subtitle: 'Fıstık ve şerbet',
      desc: 'Baklava kuleleri, fıstık bahçeleri, şerbet çeşmeleri.',
      sweetStart: 1,
      sky1: '#fbe9c4', sky2: '#fdf4e0', land: '#d8bf86', accent: '#9a6a1e',
      mapStart: '#fbe9c4', mapEnd: '#e8c88d',
      bgImage: 'assets/map/world-02.jpg'
    },
    {
      key: 'kunefe', index: 3, from: 101, to: 150,
      name: 'Künefe Bahçesi', subtitle: 'Kadayıf ve peynir',
      desc: 'Künefe platformları, fıstık ağaçları, şerbet havuzları.',
      sweetStart: 2,
      sky1: '#ffe6c7', sky2: '#fff5e6', land: '#e0b884', accent: '#b46b21',
      mapStart: '#ffe6c7', mapEnd: '#eec39a',
      bgImage: 'assets/map/world-03.jpg'
    },
    {
      key: 'serbet', index: 4, from: 151, to: 200,
      name: 'Şerbetli Tatlılar Çarşısı', subtitle: 'Geleneksel çarşı',
      desc: 'Tulumba, şöbiyet, revani ve lokma tezgâhları.',
      sweetStart: 3,
      sky1: '#f7dfe8', sky2: '#fdf1f5', land: '#dcaec0', accent: '#8e3f61',
      mapStart: '#f7dfe8', mapEnd: '#e7bccd',
      bgImage: 'assets/map/world-04.jpg'
    },
    {
      key: 'lokum', index: 5, from: 201, to: 250,
      name: 'Lokum ve Helva Sarayı', subtitle: 'Renkli şekerler',
      desc: 'Rengârenk lokum kuleleri, helva tepsileri, şeker bahçeleri.',
      sweetStart: 4,
      sky1: '#e5dcf6', sky2: '#f4effc', land: '#b9a8dd', accent: '#5b47a8',
      mapStart: '#e5dcf6', mapEnd: '#c9b9e8',
      bgImage: 'assets/map/world-05.png'
    },
    {
      key: 'sofra', index: 6, from: 251, to: 300,
      name: 'Sultan Sofrası', subtitle: 'Büyük ziyafet',
      desc: 'Altın tabaklar, tatlı tepsileri, saray mutfağı.',
      sweetStart: 5,
      sky1: '#ffe4c0', sky2: '#fff7e8', land: '#c9a05a', accent: '#8a5a13',
      mapStart: '#ffe9c8', mapEnd: '#dfbd82',
      bgImage: 'assets/map/world-06.png'
    },
    {
      key: 'istanbul', index: 7, from: 301, to: 350,
      name: 'İstanbul Sarayları', subtitle: 'Boğaz kıyısı',
      desc: 'Dolmabahçe esintisi, yalılar, köprüler ve deniz.',
      sweetStart: 6,
      sky1: '#cbe6f7', sky2: '#eef8fd', land: '#8fbcd4', accent: '#1f6f9c',
      mapStart: '#d5eaf6', mapEnd: '#a9cfe3',
      bgImage: 'assets/map/world-07.png'
    },
    {
      key: 'sekerleme', index: 8, from: 351, to: 400,
      name: 'Şekerleme Diyarı', subtitle: 'Masalsı dünya',
      desc: 'Şeker kuleleri, meyveli tatlılar, eğlenceli dekorlar.',
      sweetStart: 0,
      sky1: '#ffd9e8', sky2: '#fff0f6', land: '#e9a8c4', accent: '#b83d74',
      mapStart: '#ffd9e8', mapEnd: '#f3b6cf',
      bgImage: 'assets/map/world-08.png'
    },
    {
      key: 'harem', index: 9, from: 401, to: 450,
      name: 'Harem Bahçeleri', subtitle: 'Lale ve çini',
      desc: 'Çini süslemeleri, lale bahçeleri, altın kameriyeler.',
      sweetStart: 2,
      sky1: '#f0e2ee', sky2: '#fbf3fa', land: '#c2a6c4', accent: '#6c3f7a',
      mapStart: '#f0e2ee', mapEnd: '#d3bcd6',
      bgImage: 'assets/map/world-09.png'
    },
    {
      key: 'ulusaray', index: 10, from: 451, to: 500,
      name: 'Büyük Sultan Sarayı', subtitle: 'Final dünyası',
      desc: 'Altın kubbeler, mermer merdivenler, muhteşem ziyafet salonu.',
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

  /* --------------------------------------------------------------- yardımcı */
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------------------------------------------------- tahta şekilleri
     Maske: 1 = oynanabilir kare, 0 = boşluk.                            */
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

  /* ------------------------------------------------------- ilk 50 bölüm şablonu
     Her satır: [hamle, hedef puan, tahta, tipSayısı, hedefler, engeller]
     hedefler: {jelly:n, chain:n, caramel:n, rock:n, ingredient:n}
     engeller:  {jelly:'all|edges|center|half', chain:'rows|cols|random',
                 caramel:'patches', rock:'corners|random'}                    */
  var TEMPLATES = [
    /* 1-10 : saf eşleştirme, bol hamle */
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

    /* 11-20 : jöle (pudra şekeri) tanıtımı — bitişik bölgeler, bol hamle */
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

    /* 21-30 : zincir (tarihi kilit) — zincir ~3.5 hamle/adet */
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

    /* 31-40 : çift kat jöle + kaya şekeri — kaya 2 vuruş: ~5.5 hamle/adet */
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

    /* 41-50 : ilk bölgenin finali — malzeme düşürme (az renk = bol eşleşme) */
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

  /* ---------------------------------------------------- 51-500 için üreteç */
  var HARD_EVERY = 10;   /* her 10. bölüm kurukafalı */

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

    /* Zorluk 0..1 arasında bölge içinde artar */
    var k = span > 0 ? idx / span : 0;
    var hard = (n % HARD_EVERY === 0);
    var boss = (n === 500);

    /* Tahta boyutu ve şekli — dünya ilerledikçe büyür ve çetrefilleşir */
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

    /* Hamle bütçesi modeli: her engelin empirik hamle maliyeti bilinir
       (jöle katmanı ~2.5/hamle, zincir ~0.5/hamle, karamel ~0.9/hamle,
       kaya 2 vuruş ~0.35/hamle, malzeme ~0.3/hamle). Bölge içinde
       "gevşeklik" (slack) 1.6'dan 1.1'e iner; zor bölümler daha dardır. */

    /* Zamanlı bölümler: 351+ içinde her 7. bölüm — sadece puan hedefi,
       süre baskısı başlı başına zorluktur. */
    var timed = n >= 351 && n % 7 === 0;

    /* Hedefler */
    var types = w <= 2 ? 5 : (w <= 5 ? 6 : 7);
    var goals = {};
    var obstacles = {};
    var moves, target, seconds = 0;

    if (timed) {
      seconds = Math.max(60, 105 - Math.round(k * 30) - (hard ? 10 : 0));
      /* deneyimli oyuncu saniyede ~80 puan üretir; hedef bunun %85'i */
      target = Math.round(seconds * 68 / 100) * 100;
      moves = Math.max(15, Math.round(seconds / 3.2));
    } else {
      /* Hamle bütçesi modeli — maliyetler simülasyonla kalibre edildi:
         jöle katmanı ~1.6 hamle, zincir ~3.5, karamel ~2.2,
         kaya (2 vuruş) ~5.5, malzeme ~9 hamle. Dar tahtalarda
         eşleşmeler seyreldiği için tahta faktörü uygulanır. */
      var M = Math.max(18, Math.min(42, 20 + Math.round(k * 10) + (boss ? 6 : 0) - (hard ? 2 : 0)));
      if (boss) M = Math.max(M, 36);
      var diff = 0.68 + k * 0.25 + (hard ? 0.04 : 0) + (boss ? -0.05 : 0);
      /* bölge eşiği: yeni bölgenin ilk bölümleri soluklanma noktasıdır */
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

      /* örtüşme indirimi: tek hamle birden çok hedefe değer */
      var kinds = Object.keys(goals).length;
      if (kinds === 2) cost *= 0.85;
      else if (kinds === 3) cost *= 0.74;
      else if (kinds >= 4) cost *= 0.64;
      cost *= bf;

      /* bütçeye sığdır */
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
      /* minimum sayılar bütçeyi aşıyorsa hedef türlerini bırak:
         malzeme → kaya → zincir sırasıyla */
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

      /* malzemeli bölümlerde az renk: bol eşleşme = bol düşüş.
         Dar tahtalarda da renk azalt: eşleşme seçeneği çoğalsın. */
      if (goals.ingredient) types = Math.min(types, 5);
      if (bf >= 1.4) types = Math.min(types, 6);

      moves = M;
      /* dar tahtalarda kaskadlar küçülür; puan hedefi buna göre ölçeklenir */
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
    var names = ['Gül Kapısı', 'Fıstık Çarşısı', 'Kadayıf Köşkü', 'Nazar Kulesi', 'Boğaz Yalısı',
      'Kapalıçarşı', 'Sultan Sofrası', 'Tulumba Çeşmesi', 'Kestane Hanı', 'Revani Bahçesi',
      'Şerbet Çeşmesi', 'Baklava Sofrası', 'Künefe Ocağı', 'Gül Bahçesi', 'Saray Mutfağı'];

    var name = names[(n - 1) % names.length];
    if (cfg.boss) name = 'Son Ziyafet';
    else if (cfg.hard) name = name + ' · Kurukafa';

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

  /* Dunyaya gore hangi tatlılar kullanılır? (palet kayması) */
  function sweetsForLevel(cfg) {
    var region = cfg.region || regionOf(cfg.number || 1);
    var start = (typeof region.sweetStart === 'number') ? region.sweetStart : 0;
    /* 7 tatlı var; tür sayısı 7'yi geçemez ve tekrar etmez */
    var n = Math.max(3, Math.min(cfg.types || 5, SWEETS.length));
    var out = [];
    for (var i = 0; i < n; i++) out.push((start + i) % SWEETS.length);
    /* aynı renk iki kez girmesin (modulo taşması olursa) */
    out = out.filter(function (v, i) { return out.indexOf(v) === i; });
    /* ilk dünyada baklava ve fıstıklı lokum mutlaka bulunsun */
    if (region.index === 1) {
      if (out.indexOf(0) === -1) out[out.length - 1] = 0;
      if (out.indexOf(1) === -1) out[out.length - 2] = 1;
    }
    return out;
  }

  /* ------------------------------------------------- gizli "Sultan Sevgisi"
     Belgedeki gizli bonus bölümleri: 50, 100, 200, 350 ve 500. bölüm
     3 yıldızla bitirilirse açılır. Haritada altın madalyon olarak görünür. */
  var BONUS_LEVELS = [
    { id: 'b50', after: 50, name: 'Sultan Sevgisi · Gül Ziyafeti' },
    { id: 'b100', after: 100, name: 'Sultan Sevgisi · Fıstık Şöleni' },
    { id: 'b200', after: 200, name: 'Sultan Sevgisi · Şerbet Gecesi' },
    { id: 'b350', after: 350, name: 'Sultan Sevgisi · Boğaz Sofrası' },
    { id: 'b500', after: 500, name: 'Sultan Sevgisi · Ebedi Ziyafet' }
  ];

  function bonusFor(after) {
    for (var i = 0; i < BONUS_LEVELS.length; i++) {
      if (BONUS_LEVELS[i].after === after) return BONUS_LEVELS[i];
    }
    return null;
  }

  /* Bonus bölüm: kaynak bölümün tahtası, daha yüksek puan hedefi,
     daha az hamle. Yıldızlar cömerttir (ödül bölümü).
     Engeller tahtada kalır ama HEDEF yalnızca puandır — ödül bölümü. */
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
    /* yalnızca puan hedefi */
    cfg.goals = { score: true };
    cfg.goalList = [{ type: 'score' }];
    cfg.timed = false;
    cfg.seconds = 0;
    return cfg;
  }
  /* ------------------------------------------------------- metinler / övgüler */
  var PRAISES = [
    'MÜKEMMEL!', 'ŞERBETLİ!', 'SULTANLARA LAYIK!', 'ELHAMDÜLİLLAH!',
    'Aman ne güzel!', 'Tatlı bir hamle!', 'Maşallah!', 'Bereket geldi!',
    'Ne tatlı tesadüf!', 'Elinize sağlık!'
  ];

  /* Nida türleri (sözsüz; yerelleştirme gerektirmez) */
  var CUES = ['hah', 'ohh', 'oooh', 'hmm', 'hoo', 'aha', 'hey', 'sigh'];

  /* Ekranda beliren övgü yazıları — metin olduğu için yerelleştirilebilir.
     Ses tarafı sözsüzdür; yazı her dilde çevrilebilir. */
  var SHOUTS = {
    big: ['SULTANLARA LAYIK!', 'MAŞALLAH!', 'BÂREKALLAH!', 'AFERİN!'],
    combo: ['ŞİFA OLSUN!', 'ÂLÂ, PEK ÂLÂ!', 'SARAYIN İHTİŞAMI!', 'BEREKET YAĞDI!'],
    win: ['ELHAMDÜLİLLAH!', 'ZAFER BİZİMDİR!', 'ZİYAFET BAŞLASIN!'],
    hardWin: ['ECDADIN GÜCÜ!', 'HÜNKÂR BEĞENDİ!'],
    lose: ['BİR ÇAY MOLASI…'],
    reward: ['AFİYET OLSUN!'],
    cues: CUES
  };

  var COMBO_WORDS = [
    '', 'Tatlı Başlangıç', 'İkinci Kat Baklava', 'Gül Ziyafeti',
    'Baklava Şöleni', 'Sultan Sofrası', 'Lokum Kasırgası'
  ];

  var QUOTES = [
    '“Bir lokum, bin kelamdan tatlıdır.”',
    '“Tatlı yiyelim, tatlı konuşalım.”',
    '“Baklava kırk kat ise, muhabbet bin kattır.”',
    '“Künefe sıcak yenir, dostluk hiç soğumaz.”',
    '“Sabırla dövülen akide, en tatlı şekere döner.”',
    '“Kadayıfın teli ince, dostluğun bağı sıkı.”',
    '“Sofrası şen olanın gönlü de şen olur.”',
    '“Çay demlenmeden tatlı yenmez, âdet böyledir.”',
    '“Her hamlede bir gül, her gülde bir dua.”',
    '“Revani şerbetiyle, sofra bereketiyle güzeldir.”',
    '“Nazar boncuğu kapıda, baklava tepsisi sofrada.”',
    '“Tatlı dil yılanı deliğinden çıkarır, baklava ise kalpten.”'
  ];

  var SWAP_FAIL = [
    'Bu hamle tatlı olmadı…',
    'Tatlılar nazlandı, biraz daha dene.',
    'Burada bereket yok, başka yere bak.'
  ];

  var WIN_LINES = [
    'Tepsi seninle şenlendi!',
    'Tatlılar senin ellerinde gül açtı.',
    'Bereket tepsisi ağzına kadar doldu!'
  ];

  var LOSE_LINES = [
    'Hamle bitti, tepsi dolmadı. Bir daha?',
    'Tatlı bir mola vakti… ama hedefe az kaldı!',
    'Tatlılar seni bekliyor, yeniden dene.'
  ];

  /* ------------------------------------------------------------- jokerler */
  var BOOSTERS = [
    {
      id: 'merdane', name: 'Saray Merdanesi', short: 'Merdane',
      desc: 'Seçtiğin tek tatlıyı ya da engeli kırar.', icon: '🪵', cost: 90, uses: 1
    },
    {
      id: 'kahve', name: 'Közde Kahve', short: 'Kahve',
      desc: 'İki komşu tatlıyı hamle harcamadan yer değiştirir.', icon: '☕', cost: 120, uses: 2
    },
    {
      id: 'serbet', name: 'Şerbet Yağmuru', short: 'Şerbet',
      desc: 'Seçtiğin satır ya da sütunu temizler.', icon: '💧', cost: 150, uses: 1
    },
    {
      id: 'tepsi', name: 'Altın Tepsi', short: 'Tepsi',
      desc: 'Tahtaya bir renk bombası yerleştirir.', icon: '🥮', cost: 200, uses: 1
    },
    {
      id: 'havan', name: 'Fıstık Havanı', short: 'Havan',
      desc: 'Seçtiğin 3×3 alanı patlatır.', icon: '⚱️', cost: 170, uses: 1
    },
    {
      id: 'kahve5', name: 'Ekstra Hamle Kahvesi', short: '+5',
      desc: 'Bitince 5 ekstra hamle verir.', icon: '➕', cost: 110, uses: 1
    }
  ];

  /* ------------------------------------------------------------ dışa açılan */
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
