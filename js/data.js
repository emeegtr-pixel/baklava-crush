/* ==========================================================================
   Baklava Crush â€” oyun verisi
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
      bgImage: 'assets/map/world-05.jpg'
    },
    {
      key: 'sofra', index: 6, from: 251, to: 300,
      name: 'Sultan Sofrası', subtitle: 'Büyük ziyafet',
      desc: 'Altın tabaklar, tatlı tepsileri, saray mutfağı.',
      sweetStart: 5,
      sky1: '#ffe4c0', sky2: '#fff7e8', land: '#c9a05a', accent: '#8a5a13',
      mapStart: '#ffe9c8', mapEnd: '#dfbd82',
      bgImage: 'assets/map/world-06.jpg'
    },
    {
      key: 'istanbul', index: 7, from: 301, to: 350,
      name: 'İstanbul Sarayları', subtitle: 'Boğaz kıyısı',
      desc: 'Dolmabahçe esintisi, yalılar, köprüler ve deniz.',
      sweetStart: 6,
      sky1: '#cbe6f7', sky2: '#eef8fd', land: '#8fbcd4', accent: '#1f6f9c',
      mapStart: '#d5eaf6', mapEnd: '#a9cfe3',
      bgImage: 'assets/map/world-07.jpg'
    },
    {
      key: 'sekerleme', index: 8, from: 351, to: 400,
      name: 'Şekerleme Diyarı', subtitle: 'Masalsı dünya',
      desc: 'Şeker kuleleri, meyveli tatlılar, eğlenceli dekorlar.',
      sweetStart: 0,
      sky1: '#ffd9e8', sky2: '#fff0f6', land: '#e9a8c4', accent: '#b83d74',
      mapStart: '#ffd9e8', mapEnd: '#f3b6cf',
      bgImage: 'assets/map/world-08.jpg'
    },
    {
      key: 'harem', index: 9, from: 401, to: 450,
      name: 'Harem Bahçeleri', subtitle: 'Lale ve çini',
      desc: 'Çini süslemeleri, lale bahçeleri, altın kameriyeler.',
      sweetStart: 2,
      sky1: '#f0e2ee', sky2: '#fbf3fa', land: '#c2a6c4', accent: '#6c3f7a',
      mapStart: '#f0e2ee', mapEnd: '#d3bcd6',
      bgImage: 'assets/map/world-09.jpg'
    },
    {
      key: 'ulusaray', index: 10, from: 451, to: 500,
      name: 'Büyük Sultan Sarayı', subtitle: 'Final dünyası',
      desc: 'Altın kubbeler, mermer merdivenler, muhteşem ziyafet salonu.',
      sweetStart: 4,
      sky1: '#ffe8b8', sky2: '#fff9e6', land: '#d7b463', accent: '#8a6010',
      mapStart: '#ffe9bf', mapEnd: '#dcb96f',
      bgImage: 'assets/map/world-10.jpg'
    }
  ];

  /* ============================================================== HİKÂYE
     "Sarayın Büyülü Lezzetleri" — on perdelik bir tatlı yolculuğu.
     Yüzyıl Şöleni'ne on gün kala Tarçın Rüzgârı, saray mutfağının on tarif
     parşömenini bahçelere savurur. Oyuncu, sarayın yeni Tatlı Ustası olarak
     Nida'nın rehberliğinde altın yoldan geçip parşömenleri toplar.
     Her dünyanın kendi perdesi (storyTitle), giriş anlatısı (story),
     kapanış sözü (closing) ve Nida'nın öğüdü (quote) vardır. */
  var STORY = {
    title: 'Sarayın Büyülü Lezzetleri',
    hero: 'Tatlı Ustası',
    guide: 'Nida — Sarayın Başşerbetçisi',
    villain: 'Tarçın Rüzgârı',
    sultan: 'Büyük Sultan',
    premise: 'Yüzyıl Şöleni\'ne tam on gün kaldı. Saray mutfağının yeni Tatlı Ustası sensin. ' +
      'Ama şakacı Tarçın Rüzgârı, sarayın on tarif parşömenini kapıp on ayrı diyara savurmuş. ' +
      'Başşerbetçi Nida\'nın rehberliğinde altın yoldan geç, tatlının katlarını eşleştir, ' +
      'parşömenleri topla ve Büyük Sultan Sarayı\'ndaki sofrayı kur.',
    prologue: [
      { title: 'Sarayda Bir Sabah', text: 'Güneş altın kubbelerin ardından doğarken saray mutfağında bakır siniler parlıyordu. Nida, önlüğünü bağlayıp sana gülümsedi: "Hoş geldin Tatlı Ustası. Bugün sabırdan başlıyoruz."' },
      { title: 'Tarçın Rüzgârı', text: 'Tam o sırada pencereden tarçın kokulu bir esinti girdi; raflardaki on parşömen birer birer havalanıp bahçelere, çarşıya, Boğaz\'a ve bulutlara doğru savruldu.' },
      { title: 'Yüzyıl Şöleni', text: 'Büyük Sultan, on gün sonra düzenlenecek Yüzyıl Şöleni\'nin sofrasını sana emanet etti. Nida, tahta kaşığını uzattı: "Her diyar bir tarif; her tarif bir sabır. Yola çıkalım mı?"' }
    ],
    characters: [
      { name: 'Tatlı Ustası', role: 'Sen', icon: 'crown', text: 'Sarayın yeni ustası; eşleştirir, temizler, parşömenleri toplar.' },
      { name: 'Nida', role: 'Başşerbetçi', icon: 'sparkle', text: 'Rehberin; her diyarda öğüt verir, büyük kombinlerde "Hah!" diye bağırır.' },
      { name: 'Büyük Sultan', role: 'Şölenin sahibi', icon: 'castle', text: 'On gün sonra sofraya oturacak; sabırsız, amma tatlıya düşkün.' },
      { name: 'Tarçın Rüzgârı', role: 'Şakacı esinti', icon: 'event', text: 'Hırsız değil, yaramaz; parşömenleri saklar ki oyun uzasın.' }
    ],
    epilogue: 'On parşömen, on diyar, tek bir cümle: "Tatlı yiyelim, tatlı konuşalım." ' +
      'Büyük Sultan kadehini kaldırdı; sofrada artık senin imzan var.',
    chapters: [
      { index: 1, title: 'Gül Kokulu Kapı',
        text: 'Yüzyıl Şöleni\'ne on gün kaldı. İlk günün, gül kokulu bahçe kapısında başlıyor; mermer havuzlar ve altın çeşmeler arasında ilk parşömeni gül yapraklarının altında bulacaksın. Nida elinde tahta kaşıkla bekliyor: "Önce sabır öğreneceksin; tıpkı tatlının katları gibi."',
        closing: 'Bahçe kapısı açıldı; gül yaprakları arasında ilk parşömen parlıyor. Nida başıyla onayladı: "Sabır, ilk tariftir."',
        quote: 'Tatlı, sabırla dövülen gümüş gibidir.' },
      { index: 2, title: 'Kırk Kat Yufka',
        text: 'Tarçın Rüzgârı fıstık bahçelerini dolaşmış, yufkaları havaya savurmuş. Baklava kulelerinin dibinde kırk katın sırrını çözmek için Antep fıstığı toplaman gerekiyor; her kat bir parşömen satırı.',
        closing: 'Kulelerin gölgesinde ikinci parşömen açıldı: "Kırk kat yufka, bir o kadar sabır."',
        quote: 'Baklava kırk kat ise, muhabbet bin kattır.' },
      { index: 3, title: 'Közde Tel Tel',
        text: 'Tel kadayıfın altın telleri rüzgârla düğümlenmiş, peynir tenekeleri güneşte bekliyor. Künefenin sıcaklığını yeniden tutuşturmak senin elinde; ateşi doğru anda yak ki köz tadı kaçmasın.',
        closing: 'Közler yeniden parladı; üçüncü parşömen ateşin kokusunu taşıyor.',
        quote: 'Künefe sıcak yenir, dostluk hiç soğumaz.' },
      { index: 4, title: 'Çarşının Şerbeti',
        text: 'Kapalıçarşı\'nın tatlıcı sokağında tezgâhlar boş kalmış: tulumba, revani, lokma… Tarçın Rüzgârı şerbet kazanlarını devirmiş. Bakırcıların çekiç sesleri arasında çarşının bereketini geri getir.',
        closing: 'Tüm çarşı şerbet kokuyor; dördüncü parşömen bakırcıların ustasından geldi.',
        quote: 'Şerbetle yıkanmış her tatlı, bir sohbetin başlangıcıdır.' },
      { index: 5, title: 'Renklerin Sarayı',
        text: 'Gül suyu, nar, sakız, badem… Lokum kuleleri renk renk yükseliyor ama katmanları karışmış, helva tepsileri yana devrilmiş. Renkleri ayır, kuleleri dengele; bu diyarın tarifi gözle tadılır.',
        closing: 'Lokum kuleleri ışıl ışıl; beşinci parşömen gül suyu kokuyor.',
        quote: 'Lokum paylaştıkça çoğalan bir tattır.' },
      { index: 6, title: 'Altın Tepside Ziyafet',
        text: 'Sofra kurulmuş, kâseler dizilmiş; ama şölenin ana yemeği bir türlü yetişmiyor. Büyük Sultan sabırsız, Nida ise sakin: "Acele eden aşçı, tuzu fazla atar." Altın tepsileri hazırla, ziyafeti dengele.',
        closing: 'Sofranın bereketi yerinde; altıncı parşömen baş köşede, en parlak tepsinin üstünde.',
        quote: 'Sofrası şen olanın gönlü de şen olur.' },
      { index: 7, title: 'Boğaz\'dan Esinti',
        text: 'Tarçın Rüzgârı Boğaz\'a doğru savrulmuş; rıhtımda vapur düdüğü, yalı mutfağında tencereler kaynıyor. Martıların ve dalgaların arasından deniz esintisiyle gelen tarifi yakala.',
        closing: 'Boğaz\'ın iki yakası tatlının kokusunu duydu; yedinci parşömen dalgalardan çıktı.',
        quote: 'Yalının mutfağı, Boğaz\'ın esintisiyle tatlanır.' },
      { index: 8, title: 'Bulutların Şekeri',
        text: 'Sınırda masal başlıyor: pamuk şeker bulutları, lolipop ormanları, çikolata nehirleri. Tarçın Rüzgârı burada şakacı bir çocuğa dönüşmüş; oyunu bozmadan, gülerek şekeri topla.',
        closing: 'Bulutlar şeker gibi gülümsüyor; sekizinci parşömen masalın tam ortasında.',
        quote: 'Hayal kurmak, dünyanın en tatlı şekeridir.' },
      { index: 9, title: 'Lale ve Çini',
        text: 'Çinilerin mavisi, lalelerin kırmızısı… Harem bahçesinde her köşe bir tablo gibi. Tarçın Rüzgârı çini desenlerini üflemiş, renkler birbirine karışmış; tarifi renklerden yeniden onar.',
        closing: 'Laleler eğilip selam verdi; dokuzuncu parşömen çini motifiyle süslendi.',
        quote: 'Haremde her lale bir renk, her çini bir hikâyedir.' },
      { index: 10, title: 'Yüzyıl Sofrası',
        text: 'Son kapı: altın kubbeler, mermer merdivenler, muhteşem ziyafet salonu. On parşömen birleşince Yüzyıl Şöleni başlayacak. Büyük Sultan tahtında, Nida yanında; son tarif seni bekliyor.',
        closing: 'On parşömen tamam! Yüzyıl Şöleni başladı; artık sarayın Tatlı Ustası sensin.',
        quote: 'Tatlıyla taçlanan sofraya, sultan bile oturmayı bekler.' }
    ]
  };
  STORY.chapters.forEach(function (ch) {
    for (var i = 0; i < REGIONS.length; i++) {
      if (REGIONS[i].index === ch.index) {
        REGIONS[i].storyTitle = ch.title;
        REGIONS[i].story = ch.text;
        REGIONS[i].closing = ch.closing;
        REGIONS[i].quote = ch.quote;
      }
    }
  });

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
      /* halka kalınlığı: ince (2 hücrelik) koridorlarda eşleşme kurulamıyor */
      return d <= 1.05 && d >= 0.3 ? 1 : 0;
    },
    towers: function (r, c, R, C) {
      /* İki kule, aralarında tek sütunluk koridor. Her kule en az 3 sütun
         (9 sütunda 4+4). 3 sütunluk dar şeritte eşleşme seçenekleri çok
         kısıtlıydı: aynı hedefler 48 hamlede bile bitmiyordu (ölçüldü). */
      return c === Math.floor(C / 2) ? 0 : 1;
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

  /* ================================================================ EĞİTİM
     Bölüm 1 — "İlk Tarif" eğitim tahtası (7×7, 5 tatlı). Elle dizildi:
       • başlangıçta eşleşme yok, 16 geçerli hamle var
       • (3,2) ↔ (2,2) takası dörtlü sıra kurar → Şerbet Fıskiyesi (satır)
       • ardından (3,2) ↔ (4,2) takası onu bir eşleşmeye sokar → satırı süpürür
     dev/_gen-tut.js ile üretildi ve doğrulandı (test/tutorial.test.js). */
  var TUTORIAL_GRID = [
    [1, 4, 3, 3, 2, 3, 0],
    [0, 3, 3, 4, 1, 0, 2],
    [1, 0, 2, 4, 1, 2, 2],
    [2, 2, 0, 2, 3, 0, 4],
    [1, 2, 0, 0, 2, 3, 2],
    [4, 4, 2, 0, 3, 0, 4],
    [0, 3, 2, 3, 0, 0, 4]
  ];

  /* ============================================================ ŞENLİK ÇARPANI
     İlk bölümlerde puanlar katlanarak gelir: oyuncu "gaza gelir", yüksek
     sayılar görür ve oyunda kalır. Denge bozulmasın diye hedef puan ve yıldız
     eşikleri de AYNI çarpanla büyütülür (aşağıda generateLevel içinde);
     yani zorluk aynı kalır, yalnız sayılar büyür. 21+ bölümde çarpan 1. */
  var SCORE_BOOST_TIERS = [
    { to: 3, mult: 2.5 },    /* 1–3   : ×2,5 */
    { to: 6, mult: 2 },      /* 4–6   : ×2   */
    { to: 10, mult: 1.6 },   /* 7–10  : ×1,6 */
    { to: 20, mult: 1.3 }    /* 11–20 : ×1,3 */
  ];
  function scoreBoost(n) {
    n = Number(n) || 0;
    for (var i = 0; i < SCORE_BOOST_TIERS.length; i++) {
      if (n >= 1 && n <= SCORE_BOOST_TIERS[i].to) return SCORE_BOOST_TIERS[i].mult;
    }
    return 1;
  }

  /* ------------------------------------------------------- ilk 50 bölüm şablonu
     Her satır: [hamle, hedef puan, tahta, tipSayısı, hedefler, engeller]
     hedefler: {jelly:n, chain:n, caramel:n, rock:n, ingredient:n}
     engeller:  {jelly:'all|edges|center|half', chain:'rows|cols|random',
                 caramel:'patches', rock:'corners|random'}                    */
  var TEMPLATES = [
    /* 1 : eğitim bölümü — sabit tahta, koç kartı adım adım öğretir (js/tutorial.js) */
    { moves: 24, target: 3000, board: ['full', 7, 7], types: 5, goals: {}, tutorial: true },
    /* 2-10 : saf eşleştirme, bol hamle */
    { moves: 22, target: 3200, board: ['full', 7, 7], types: 5, goals: {} },
    { moves: 21, target: 3400, board: ['full', 7, 7], types: 5, goals: {} },
    { moves: 21, target: 3600, board: ['full', 7, 7], types: 5, goals: {} },
    { moves: 20, target: 3800, board: ['full', 7, 7], types: 5, goals: {} },
    { moves: 20, target: 4000, board: ['full', 7, 7], types: 5, goals: {} },
    { moves: 20, target: 4200, board: ['diamond', 7, 7], types: 5, goals: {} },
    { moves: 19, target: 4400, board: ['full', 8, 7], types: 5, goals: {} },
    { moves: 19, target: 4600, board: ['full', 8, 7], types: 5, goals: {} },
    { moves: 19, target: 4800, board: ['full', 8, 7], types: 6, goals: {} },

    /* 11-20 : buzlu tatlı (jöle) tanıtımı — bitişik bölgeler, bol hamle */
    { moves: 20, target: 3600, board: ['full', 7, 7], types: 5, goals: { jelly: 10 }, obstacles: { jelly: 'center' } },
    { moves: 20, target: 3600, board: ['full', 7, 7], types: 5, goals: { jelly: 11 }, obstacles: { jelly: 'center' } },
    { moves: 20, target: 3800, board: ['full', 7, 7], types: 5, goals: { jelly: 12 }, obstacles: { jelly: 'half' } },
    { moves: 20, target: 3800, board: ['full', 7, 7], types: 6, goals: { jelly: 13 }, obstacles: { jelly: 'half' } },
    { moves: 20, target: 3800, board: ['diamond', 7, 7], types: 6, goals: { jelly: 10 }, obstacles: { jelly: 'center' } },
    { moves: 20, target: 4000, board: ['full', 7, 7], types: 6, goals: { jelly: 14 }, obstacles: { jelly: 'all' } },
    { moves: 21, target: 4000, board: ['full', 8, 7], types: 6, goals: { jelly: 15 }, obstacles: { jelly: 'all' } },
    { moves: 21, target: 4200, board: ['full', 8, 7], types: 6, goals: { jelly: 16 }, obstacles: { jelly: 'all' }, hard: true },
    { moves: 22, target: 4200, board: ['cross', 8, 8], types: 6, goals: { jelly: 10 }, obstacles: { jelly: 'all' } },
    { moves: 24, target: 4400, board: ['cross', 8, 8], types: 6, goals: { jelly: 12 }, obstacles: { jelly: 'all' }, hard: true },

    /* 21-30 : zincir (tarihi kilit) â€” zincir ~3.5 hamle/adet */
    { moves: 22, target: 4000, board: ['full', 7, 7], types: 6, goals: { jelly: 8, chain: 3 }, obstacles: { jelly: 'center', chain: 'random' } },
    { moves: 22, target: 4000, board: ['full', 7, 7], types: 6, goals: { jelly: 9, chain: 3 }, obstacles: { jelly: 'center', chain: 'random' } },
    { moves: 24, target: 4400, board: ['full', 7, 7], types: 6, goals: { jelly: 9, chain: 4 }, obstacles: { jelly: 'half', chain: 'rows' } },
    { moves: 24, target: 4400, board: ['full', 8, 7], types: 6, goals: { jelly: 10, chain: 4 }, obstacles: { jelly: 'half', chain: 'cols' } },
    { moves: 32, target: 4400, board: ['cross', 8, 8], types: 6, goals: { jelly: 5, chain: 2 }, obstacles: { jelly: 'all', chain: 'random' } },
    { moves: 34, target: 4600, board: ['cross', 8, 8], types: 6, goals: { jelly: 5, chain: 3 }, obstacles: { jelly: 'all', chain: 'rows' } },
    { moves: 26, target: 4600, board: ['full', 8, 8], types: 7, goals: { jelly: 11, chain: 5 }, obstacles: { jelly: 'all', chain: 'random' } },
    { moves: 26, target: 4600, board: ['full', 8, 8], types: 7, goals: { jelly: 11, chain: 5 }, obstacles: { jelly: 'all', chain: 'rows' }, hard: true },
    { moves: 34, target: 4600, board: ['towers', 8, 8], types: 7, goals: { jelly: 9, chain: 2 }, obstacles: { jelly: 'all', chain: 'random' } },
    { moves: 34, target: 4600, board: ['towers', 8, 8], types: 7, goals: { jelly: 6, chain: 3 }, obstacles: { jelly: 'all', chain: 'random' }, hard: true },

    /* 31-40 : çift kat jöle + kaya şekeri — kaya 2 vuruş: ~5.5 hamle/adet */
    { moves: 26, target: 4600, board: ['full', 7, 7], types: 6, goals: { jelly: 8 }, obstacles: { jelly: 'all', jellyTier: 2 } },
    { moves: 28, target: 5000, board: ['full', 7, 7], types: 6, goals: { jelly: 8, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'corners' } },
    { moves: 28, target: 5000, board: ['full', 8, 7], types: 6, goals: { jelly: 8, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'random' } },
    { moves: 36, target: 5000, board: ['gates', 8, 7], types: 6, goals: { jelly: 6, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'random' } },
    { moves: 36, target: 5400, board: ['gates', 8, 7], types: 7, goals: { jelly: 4, chain: 2, rock: 1 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'random', rock: 'random' } },
    { moves: 30, target: 5400, board: ['diamond', 8, 8], types: 7, goals: { jelly: 8, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'random' } },
    { moves: 30, target: 5400, board: ['diamond', 8, 8], types: 7, goals: { jelly: 8, chain: 4 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'random' }, hard: true },
    { moves: 36, target: 5400, board: ['hourglass', 9, 9], types: 7, goals: { jelly: 4, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'random' } },
    { moves: 38, target: 5800, board: ['hourglass', 9, 9], types: 7, goals: { jelly: 4, chain: 2, rock: 1 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'rows', rock: 'random' }, hard: true },
    { moves: 32, target: 5800, board: ['full', 8, 8], types: 7, goals: { jelly: 10, chain: 3, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'random', rock: 'random' }, hard: true },

    /* 41-50 : ilk bölgenin finali — malzeme düşürme (az renk = bol eşleşme) */
    { moves: 20, target: 3600, board: ['full', 7, 7], types: 5, goals: { jelly: 6, ingredient: 1 }, obstacles: { jelly: 'center' } },
    { moves: 26, target: 3800, board: ['full', 7, 7], types: 5, goals: { jelly: 4, ingredient: 1 }, obstacles: { jelly: 'half' } },
    { moves: 22, target: 4000, board: ['full', 8, 7], types: 5, goals: { jelly: 6, chain: 2, ingredient: 2 }, obstacles: { jelly: 'half', chain: 'random' } },
    { moves: 24, target: 4200, board: ['gates', 8, 7], types: 5, goals: { jelly: 6, ingredient: 2 }, obstacles: { jelly: 'all' } },
    { moves: 34, target: 4400, board: ['gates', 8, 7], types: 5, goals: { jelly: 6, ingredient: 2 }, obstacles: { jelly: 'all' }, hard: true },
    { moves: 32, target: 4600, board: ['ring', 8, 8], types: 6, goals: { jelly: 4, chain: 2, ingredient: 1 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'random' } },
    { moves: 34, target: 4800, board: ['ring', 8, 8], types: 6, goals: { jelly: 4, rock: 2, ingredient: 1 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'random' } },
    { moves: 34, target: 5000, board: ['full', 8, 8], types: 6, goals: { jelly: 4, chain: 2, ingredient: 2 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'rows' }, hard: true },
    { moves: 34, target: 5200, board: ['donut', 8, 8], types: 6, goals: { jelly: 4, rock: 2, ingredient: 1 }, obstacles: { jelly: 'all', jellyTier: 2, rock: 'random' }, hard: true },
    { moves: 40, target: 6200, board: ['full', 8, 8], types: 7, goals: { jelly: 8, chain: 2, rock: 2 }, obstacles: { jelly: 'all', jellyTier: 2, chain: 'random', rock: 'random' }, hard: true, boss: true }
  ];

  /* ---------------------------------------------------- 51-500 için üreteç */
  var HARD_EVERY = 10;   /* her 10. bölüm kurukafalı */

  /* --------------------------------------------------------- denge sabitleri
     Bu sayılar ÖLÇÜMLE kalibre edildi (dev/calibrate.js + dev/tune.js):
     aynı tahtada yalnızca hedef sayısı değiştirilip referans oyuncunun kaç
     hamlede bitirdiği ölçülür. Değiştirirsen ikisini de yeniden çalıştır:
       npm run calibrate → gerçek maliyet eğrisi
       npm run tune      → 500 bölüm bitirilebiliyor mu */
  var COST = {
    jelly: 0.75,     /* ölçüldü: bir jöle hücresi ~0.75 hamle (küme halinde) */
    chain: 4.0,      /* zincirli karo kaydırılamaz; eşleşme bekler */
    caramel: 1.3,    /* ayrık karamel bloğu: bir komşu eşleşme yeter */
    rock: 3.0,       /* kaya 2 vuruş; açık hücrede ~3 hamle */
    ingredient: 13   /* malzemeyi aşağı indirme (yol boyu eşleşme ister) */
  };
  /* Hedef bütçesi payı: 1 = hedefler hamle sayısının tamamını ister.
     dev/tune.js referans oyuncusu "gereken hamle / mevcut hamle" medyanını
     1.25 ölçtü; 0.8 pay bırakmak bölümleri bitirilebilir kılar. */
  var GOAL_FIT = 0.78;

  /* Hedeflerin hamle maliyeti: denge simülatörüyle kalibre edildi.
     Hem elle yazılmış bölümler hem üreteç bu tek formülü kullanır. */
  function goalCost(goals, obstacles) {
    var g = goals || {}, obs = obstacles || {};
    var tier = obs.jellyTier || 1;
    var cost = (g.jelly ? g.jelly * tier * COST.jelly : 0) +
      (g.chain ? g.chain * COST.chain : 0) +
      (g.caramel ? g.caramel * COST.caramel : 0) +
      (g.rock ? g.rock * COST.rock : 0) +
      (g.ingredient ? g.ingredient * COST.ingredient : 0);
    /* Örtüşme indirimi: tek hamle birden çok hedefe değer. Ama bir eşleşme
       jöleyi silerken kayaya/zincire her zaman dokunmaz; indirim ölçümle
       yumuşatıldı (4 türde 0.75 fazla iyimserdi: bölüm 174 tek jöle ile
       kaybediliyordu). */
    var kinds = Object.keys(g).filter(function (k) { return g[k] > 0 && k !== 'score'; }).length;
    if (kinds === 2) cost *= 0.93;
    else if (kinds === 3) cost *= 0.88;
    else if (kinds >= 4) cost *= 0.84;
    return cost;
  }

  /* Tahta şekli zorluk çarpanı: delikli/oymalı tahtalarda eşleşme seçeneği
     azalır, aynı hedef daha çok hamle ister. Değerler simülatörle
     kalibre edildi (towers/donut en dar: 1.9). */
  var SHAPE_FACTOR = {
    full: 1, diamond: 1.25, cross: 1.5, gates: 1.5,
    hourglass: 1.75, ring: 1.65, towers: 1.9, donut: 1.9
  };
  function shapeFactor(shape) {
    return SHAPE_FACTOR[shape] || 1.6;
  }

  /* Hedef adetlerini verilen hamle bütçesine sığdır (asgari adetlere saygı). */
  var MIN_GOAL = { jelly: 4, chain: 2, caramel: 2, rock: 1, ingredient: 1 };
  /* Dünya ilerledikçe asgari jöle artar: 4 jöle ile bölüm tek kaskadda
     bitebiliyordu (ölçüldü: bölüm 58/132 = 1-2 dokunma). */
  function minGoalFor(kind, n) {
    if (kind !== 'jelly') return MIN_GOAL[kind];
    if (n > 300) return 7;
    if (n > 150) return 6;
    if (n > 100) return 6;
    if (n > 50) return 6;
    return 4;
  }
  function fitGoals(goals, obstacles, budget, level, protectKinds) {
    var n = level || 1;
    var guard = 0;
    while (goalCost(goals, obstacles) > budget && guard++ < 12) {
      var f = budget / Math.max(1, goalCost(goals, obstacles));
      var changed = false;
      ['jelly', 'chain', 'caramel', 'rock', 'ingredient'].forEach(function (kind) {
        if (!goals[kind]) return;
        var min = minGoalFor(kind, n);
        var next = Math.max(min, Math.round(goals[kind] * f));
        if (next < goals[kind]) { goals[kind] = next; changed = true; }
      });
      if (!changed) break;
    }
    /* hâlâ sığmıyorsa (asgari adetler) en pahalı hedeften başlayarak tür bırak.
       Elle yazılmış bölümlerde türler korunur (protectKinds) — tema bozulmasın. */
    var dropOrder = ['ingredient', 'rock', 'caramel', 'chain'];
    var d = 0;
    while (goalCost(goals, obstacles) > budget * (protectKinds ? 1.35 : 1) && d < dropOrder.length) {
      var kind = dropOrder[d++];
      if (goals[kind] && Object.keys(goals).length > 1) delete goals[kind];
    }
    /* Hedefi düşen türün ENGELİ de düşmeli. Aksi hâlde tahtada hiçbir
       hedefe bağlı olmayan karamel blokları / zincirler kalıyor, tahtayı
       tıkıyor ve bölümü bitirilemez yapıyordu (ölçüldü: towers bölümleri
       48 hamlede bitmiyordu). */
    Object.keys(goals).forEach(function (k) {
      if (!goals[k] && k !== 'score') { delete goals[k]; }
    });
    ['jelly', 'chain', 'caramel', 'rock', 'ingredient'].forEach(function (k) {
      if (!goals[k]) { delete obstacles[k]; delete obstacles[k + 'Tier']; }
    });
    return goals;
  }

  function generateLevel(n) {
    if (n <= TEMPLATES.length) {
      var t = TEMPLATES[n - 1];
      /* Elle yazılmış bölümler bir NİYET taşır (tema + hedef türleri).
         Bu yüzden önce hedeflerin ölçülen maliyetine göre hamle sayısı
         seçilir, sonra ADETLER o bütçeye sığdırılır. Hedef türleri korunur. */
      var goals = {};
      Object.keys(t.goals || {}).forEach(function (k) { goals[k] = t.goals[k]; });
      var obstacles = {};
      Object.keys(t.obstacles || {}).forEach(function (k) { obstacles[k] = t.obstacles[k]; });
      /* Çift kat jöle yalnızca ferah tahtalarda (oylmalı tahtada sürünüyor) */
      if (t.board[0] !== 'full' && t.board[0] !== 'diamond') obstacles.jellyTier = 1;

      /* Elle yazılmış bölümler bir NİYET taşır: tema ve hedef türleri.
         Bu yüzden hedef türleri korunur, yalnızca ADETLER bütçeye sığdırılır.
         Hamle sayısı, hedeflerin ölçülen maliyetine göre 18..42 arasında
         seçilir (tema için gerekiyorsa 42'ye kadar uzar). */
      var bfT = shapeFactor(t.board[0]);
      var need = Math.round(goalCost(goals, obstacles) * bfT / 0.62);
      var moves = Math.max(t.moves, need, 18);
      moves = Math.min(46, moves);
      /* Bütçe yetmiyorsa (46 hamlede bile) hedefler küçülür; türler korunur. */
      fitGoals(goals, obstacles, (moves / bfT) * 0.62, n, true);

      /* Puan hedefi: ölçülen modele göre, ama ilk dünya eğitim olduğu için
         kademeli indirim. (Şablonun elle yazılmış hedefi yalnızca taban.) */
      var trainFactor = n <= 50 ? (0.62 + 0.38 * (n - 1) / 49) : 1;
      var modelTarget = Math.round((moves * 700 / bfT + 800) / 100) * 100 * trainFactor;
      var templateTarget = t.moves > 0 ? t.target * moves / t.moves : t.target;
      var target = Math.round(Math.max(modelTarget, templateTarget * 0.6) / 100) * 100;

      /* Şenlik çarpanı (1–20): puanlar da hedefler de katsayıyla büyür —
         oyuncu yüksek sayılar görür, zorluk (hedef ÷ çarpan) korunur.
         İlk bölümler ayrıca biraz daha cömerttir (ease): 1. bölüm eğitimdir
         ve hedefin %42'siyle 3 yıldız kolayca gelir (ipucuyla oynayan bot bile
         19.350 yapıyor, 3★ eşiği 16.500); 2–10 da ~%10–18 daha kolay. */
      var boost = scoreBoost(n);
      if (boost > 1) {
        var ease = n === 1 ? 0.42 : (n <= 3 ? 0.82 : (n <= 6 ? 0.9 : 0.95));
        target = Math.round(target * boost * ease / 100) * 100;
      }
      return finishLevel(n, {
        moves: moves,
        target: target,
        shape: t.board[0],
        rows: t.board[1],
        cols: t.board[2],
        types: Math.min(t.types, 6),
        goals: goals,
        obstacles: obstacles,
        hard: !!t.hard,
        boss: !!t.boss,
        timed: false,
        tutorial: !!t.tutorial,
        grid: t.tutorial ? TUTORIAL_GRID : null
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
    /* Daha az kare = daha büyük tatlı görselleri: 7'li tahta esastır,
       geç dünyalarda 8'e çıkar (eskiden 8–10 arasıydı). */
    var sizePool = w <= 2 ? [7, 7, 8] : (w <= 6 ? [7, 8, 8] : [8, 8, 9]);
    var rows = sizePool[Math.floor(rnd() * sizePool.length)];
    var cols = rows;
    var shapePool;
    if (idx <= 2 && n > 50) shapePool = ['full', 'full', 'diamond', 'gates'];
    else if (w <= 2) shapePool = ['full', 'full', 'diamond', 'gates'];
    else if (w <= 4) shapePool = ['full', 'gates', 'diamond', 'hourglass', 'cross'];
    else if (w <= 7) shapePool = ['gates', 'diamond', 'hourglass', 'ring', 'towers', 'cross'];
    else shapePool = ['hourglass', 'ring', 'towers', 'donut', 'gates', 'diamond'];
    var shape = shapePool[Math.floor(rnd() * shapePool.length)];
    /* Kum saati dar tahtada (≤8) 20 hücreye düşüp kilitleniyor; yalnız 9'da */
    if (shape === 'hourglass' && rows < 9) shape = 'gates';
    /* Oymalı tahtada renk sayısı 5e iner: delikli tahtada geçerli hamle
       sayısı 5-8e düşüyor, 6 renkle hedefler bitmiyor (ölçüldü). */
    var shapeTypes = shape === 'full' ? 6 : 5;

    /* Hamle bütçesi modeli: her engelin empirik hamle maliyeti bilinir
       (jöle katmanı ~2.5/hamle, zincir ~0.5/hamle, karamel ~0.9/hamle,
       kaya 2 vuruş ~0.35/hamle, malzeme ~0.3/hamle). Bölge içinde
       "gevşeklik" (slack) 1.6'dan 1.1'e iner; zor bölümler daha dardır. */

    /* Zamanlı bölümler: 351+ içinde her 7. bölüm — sadece puan hedefi,
       süre baskısı başlı başına zorluktur. */
    var timed = n >= 351 && n % 7 === 0;

    /* Hedefler
       Renk sayısı 7'ye çıkınca tahtada geçerli hamle sayısı 5-8'e düşüyor
       (ölçüldü): oyuncu sürekli aynı birkaç hamleye sıkışıyor ve toplama
       hedefleri bitmiyor. Bu yüzden üst sınır 6; çeşitlilik renk yerine
       tahta şekli ve hedef türünden gelir. */
    var types = w <= 2 ? 5 : shapeTypes;
    var goals = {};
    var obstacles = {};
    var moves, target, seconds = 0;

    if (timed) {
      seconds = Math.max(60, 105 - Math.round(k * 30) - (hard ? 10 : 0));
      /* deneyimli oyuncu saniyede ~80 puan üretir; hedef bunun %85'i */
      /* Süreli bölümde de aynı ölçüm geçerli: ~1000 puan/hamle ve
         ~3.2 saniye/hamle. Hedef, hamle karşılığına çevrilip hesaplanır;
         böylece süreli ve hamleli bölümler aynı zorlukta olur.
         (Eski 68 puan/sn hedefi 2 hamlede aşılıyordu — ölçüldü.) */
      var eqMoves = Math.max(15, Math.round(seconds / 3.2));
      target = Math.round((eqMoves * 700 + 800) / 100) * 100;
      moves = Math.max(15, Math.round(seconds / 3.2));
    } else {
      /* Hamle bütçesi: dünya ve bölge içi konumla artan bir eğri. Hedefler
         bu bütçeye SIĞDIRILIR (fitGoals), böylece bölüm hiçbir zaman
         "40 hamle ama 60 hamlelik iş" durumuna düşmez. GOAL_FIT, referans
         oyuncunun ölçülen ihtiyacından gelen pay: hedeflerin maliyeti
         bütçenin ~%80'i kadar tutulur (bot medyanı 1.25× idi). */
      var M = Math.max(18, Math.min(46, 24 + Math.round(k * 14) + (boss ? 6 : 0) - (hard ? 2 : 0)));
      if (boss) M = Math.max(M, 42);
      /* bölge eşiği: yeni bölgenin ilk bölümleri soluklanma noktasıdır */
      if (idx <= 2 && !boss) M += 2;

      var bf = shapeFactor(shape);
      var area = Math.round(rows * cols * (shape === 'full' ? 0.95 : 0.72));
      var tier = (n > 380 || hard) ? 2 : 1;
      /* Çift kat jöle yalnızca ferah tahtalarda: oymalı tahtada her kat
         için ayrı vuruş gerekiyor ve bölüm sürünmeye dönüşüyordu. */
      if (shape !== 'full' && shape !== 'diamond') tier = 1;

      /* 1) Hangi hedef türleri var? (dünya/ilerleme ile artan olasılık) */
      var kinds = [];
      var jellyChance = n < 51 ? 0.4 : (n < 121 ? 0.75 : 0.88);
      if (boss || rnd() < jellyChance) kinds.push('jelly');
      if (boss || (n > 40 && rnd() < (n < 121 ? 0.45 : 0.6))) kinds.push('chain');
      if (boss || (n > 120 && rnd() < 0.5)) kinds.push('caramel');
      if (boss || (n > 120 && rnd() < 0.45)) kinds.push('rock');
      if (boss || (n > 140 && rnd() < 0.4)) kinds.push('ingredient');
      if (!kinds.length) kinds.push('jelly');

      /* 2) İş yükü: hamle bütçesinin GOAL_FIT kadarı (tahta faktörüyle) */
      var workload = (M / bf) * GOAL_FIT;

      /* 3) Ağırlıklar — seçilen türler arasında NORMALİZE edilir */
      var W = { jelly: 0.55, chain: 0.22, caramel: 0.13, rock: 0.10, ingredient: 0.12 };
      var wsum = 0;
      kinds.forEach(function (k) { wsum += W[k]; });
      var unitOf = function (k) {
        if (k === 'jelly') return COST.jelly * tier;
        return COST[k];
      };
      var maxOf = function (k) {
        if (k === 'jelly') return Math.max(6, Math.round(area * 0.52));
        if (k === 'chain') return 8;
        if (k === 'caramel') return 10;
        if (k === 'rock') return 5;
        return 3;
      };

      kinds.forEach(function (k) {
        var portion = workload * (W[k] / wsum);
        var count = Math.round(portion / unitOf(k));
        var min = minGoalFor(k, n);
        if (k === 'chain' && bf >= 1.4) min = Math.max(2, Math.round(min * 0.7));
        goals[k] = Math.max(min, Math.min(maxOf(k), count));
      });

      /* 4) Engeller hedeflere göre */
      if (goals.jelly) {
        obstacles.jelly = (hard || n > 200) ? 'all' : (shape === 'full' && rnd() < 0.5 ? 'half' : 'center');
        obstacles.jellyTier = tier;
      }
      if (goals.chain) {
        obstacles.chain = rnd() < 0.5 ? 'random' : (rnd() < 0.5 ? 'rows' : 'cols');
      }
      if (goals.caramel) obstacles.caramel = 'patches';
      if (goals.rock) obstacles.rock = rnd() < 0.5 ? 'random' : 'corners';

      /* hedefleri bütçeye sığdır (tür düşürme + adet küçültme tek yerde) */
      fitGoals(goals, obstacles, (M / bf) * GOAL_FIT * 1.04, n);

      /* malzemeli bölümlerde az renk: bol eşleşme = bol düşüş.
         Dar tahtalarda da renk azalt: eşleşme seçeneği çoğalsın. */
      if (goals.ingredient) types = Math.min(types, 5);
      if (bf >= 1.4) types = Math.min(types, 6);

      /* Hamle bütçesi eğriden gelir (M); hedefler buna sığdırıldı.
         Hamle sayısını hedeflere göre yeniden büyütmek döngüseldi ve
         bölümleri 40+ hamleye şişiriyordu. */
      /* Çoklu hedef (3+ tür) bölümlerde küçük bir nefes payı: her tür ayrı
         eşleşme ister, ölçümde bu bölümler sınıra dayanıyordu. */
      moves = kinds.length >= 3 ? Math.min(46, M + 3) : M;
      /* dar tahtalarda kaskadlar küçülür; puan hedefi buna göre ölçeklenir */
      /* Puan hedefi: ÖLÇÜMLE kalibre edildi (dev/score-model.js).
         Referans ve sıradan oyuncu hamle başına ~1000 puan üretiyor;
         eski model 215 varsayıyordu, bu yüzden puan bölümleri 3-4 hamlede
         bitiyordu (500 bölümün %24'ü). Yeni model: hedef, bütçenin
         ~%78'inde ulaşılacak şekilde kurulur. İlk dünya (1-50) eğitim
         olduğu için hedef kademeli olarak yükselir. */
      target = Math.round((moves * 700 / bf + 800) / 100) * 100;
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
      seconds: seconds,
      tutorial: false,
      grid: null
    });
  }

  /* Bölüm adları DÜNYAYA göre seçilir: HUD'da "Bölüm 132 · Baklava Sofrası"
     yazarken altında "Künefe Bahçesi · Dünya 3" görünmesi kafa karıştırıyordu.
     Artık ad, dünyanın tatlı temasıyla uyumlu. */
  var NAME_POOLS = {
    bahce: [
      'Gül Kapısı', 'Mermer Havuz', 'Altın Çeşme', 'Lale Tarhı', 'Servi Yolu',
      'Gül Bahçesi', 'Fıskıye Avlusu', 'Bülbül Kafesi', 'Çini Köşk', 'Saray Kapısı',
      'Hasbahçe', 'Sarmaşık Yolu', 'Beyaz Köşk', 'Selsebil', 'Gülhane',
      'Kameriye', 'Sofa Çeşmesi', 'Sümbül Tarhı', 'Bülbül Yuvası', 'Nar Kapısı',
      'Yukarı Gül Kapısı', 'Yukarı Mermer Havuz', 'Yukarı Altın Çeşme', 'Yukarı Lale Tarhı', 'Yukarı Servi Yolu',
      'Yukarı Gül Bahçesi', 'Yukarı Fıskıye Avlusu', 'Yukarı Bülbül Kafesi', 'Yukarı Çini Köşk', 'Yukarı Saray Kapısı',
      'Yukarı Hasbahçe', 'Yukarı Sarmaşık Yolu', 'Yukarı Beyaz Köşk', 'Yukarı Selsebil', 'Yukarı Gülhane',
      'Yukarı Kameriye', 'Yukarı Sofa Çeşmesi', 'Yukarı Sümbül Tarhı', 'Yukarı Bülbül Yuvası', 'Yukarı Nar Kapısı',
      'Aşağı Gül Kapısı', 'Aşağı Mermer Havuz', 'Aşağı Altın Çeşme', 'Aşağı Lale Tarhı', 'Aşağı Servi Yolu',
      'Aşağı Gül Bahçesi', 'Aşağı Fıskıye Avlusu', 'Aşağı Bülbül Kafesi', 'Aşağı Çini Köşk', 'Aşağı Saray Kapısı'
    ],
    baklava: [
      'Fıstık Çarşısı', 'Baklava Sofrası', 'Kırk Kat Tepsi', 'Şerbet Çeşmesi', 'Antep Ambarı',
      'Ceviz Ocağı', 'Baklava Kulesi', 'Tepsi Hanı', 'Fıstık Bahçesi', 'Şerbet Teknesi',
      'Börek Hanı', 'Fıstık Değirmeni', 'Baklava Kervanı', 'Gül Suyu Teknesi', 'Tepsi Ustası',
      'Ceviz Sandığı', 'Şerbet Kuyusu', 'Kırk Kat Kule', 'Baklava Pazarı', 'Fıstık Yolu',
      'Yukarı Fıstık Çarşısı', 'Yukarı Baklava Sofrası', 'Yukarı Kırk Kat Tepsi', 'Yukarı Şerbet Çeşmesi', 'Yukarı Antep Ambarı',
      'Yukarı Ceviz Ocağı', 'Yukarı Baklava Kulesi', 'Yukarı Tepsi Hanı', 'Yukarı Fıstık Bahçesi', 'Yukarı Şerbet Teknesi',
      'Yukarı Börek Hanı', 'Yukarı Fıstık Değirmeni', 'Yukarı Baklava Kervanı', 'Yukarı Gül Suyu Teknesi', 'Yukarı Tepsi Ustası',
      'Yukarı Ceviz Sandığı', 'Yukarı Şerbet Kuyusu', 'Yukarı Kırk Kat Kule', 'Yukarı Baklava Pazarı', 'Yukarı Fıstık Yolu',
      'Aşağı Fıstık Çarşısı', 'Aşağı Baklava Sofrası', 'Aşağı Kırk Kat Tepsi', 'Aşağı Şerbet Çeşmesi', 'Aşağı Antep Ambarı',
      'Aşağı Ceviz Ocağı', 'Aşağı Baklava Kulesi', 'Aşağı Tepsi Hanı', 'Aşağı Fıstık Bahçesi', 'Aşağı Şerbet Teknesi'
    ],
    kunefe: [
      'Künefe Ocağı', 'Kadayıf Köşkü', 'Peynir Teknesi', 'Tel Kadayıf Hanı', 'Fıstık Ağacı',
      'Şerbet Havuzu', 'Künefe Platformu', 'Sıcak Tepsi', 'Kadayıf Çardağı', 'Peynir Ambarı',
      'Tel Tel Yolu', 'Közde Tepsi', 'Kadayıf Köprüsü', 'Peynir Kulesi', 'Künefe Sofası',
      'Şerbet Çardağı', 'Kadayıf Değirmeni', 'Sıcak Bakır', 'Fıstık Serası', 'Künefe Kervanı',
      'Yukarı Künefe Ocağı', 'Yukarı Kadayıf Köşkü', 'Yukarı Peynir Teknesi', 'Yukarı Tel Kadayıf Hanı', 'Yukarı Fıstık Ağacı',
      'Yukarı Şerbet Havuzu', 'Yukarı Künefe Platformu', 'Yukarı Sıcak Tepsi', 'Yukarı Kadayıf Çardağı', 'Yukarı Peynir Ambarı',
      'Yukarı Tel Tel Yolu', 'Yukarı Közde Tepsi', 'Yukarı Kadayıf Köprüsü', 'Yukarı Peynir Kulesi', 'Yukarı Künefe Sofası',
      'Yukarı Şerbet Çardağı', 'Yukarı Kadayıf Değirmeni', 'Yukarı Sıcak Bakır', 'Yukarı Fıstık Serası', 'Yukarı Künefe Kervanı',
      'Aşağı Künefe Ocağı', 'Aşağı Kadayıf Köşkü', 'Aşağı Peynir Teknesi', 'Aşağı Tel Kadayıf Hanı', 'Aşağı Fıstık Ağacı',
      'Aşağı Şerbet Havuzu', 'Aşağı Künefe Platformu', 'Aşağı Sıcak Tepsi', 'Aşağı Kadayıf Çardağı', 'Aşağı Peynir Ambarı'
    ],
    serbet: [
      'Tulumba Çeşmesi', 'Şerbet Hanı', 'Kestane Ocağı', 'Revani Bahçesi', 'Kapalıçarşı',
      'Lokum Dükkânı', 'Helva Tezgâhı', 'Şeker Çarşısı', 'Tatlıcı Sokağı', 'Bakırcılar Hanı',
      'Şerbet Kaldırımı', 'Helva Kazanı', 'Tulumba Sokağı', 'Revani Terası', 'Kestane Pazarı',
      'Şeker Ambarı', 'Bakır Sini Hanı', 'Tatlı Su Çeşmesi', 'Helva Dükkânı', 'Şerbet Kervanı',
      'Yukarı Tulumba Çeşmesi', 'Yukarı Şerbet Hanı', 'Yukarı Kestane Ocağı', 'Yukarı Revani Bahçesi', 'Yukarı Kapalıçarşı',
      'Yukarı Lokum Dükkânı', 'Yukarı Helva Tezgâhı', 'Yukarı Şeker Çarşısı', 'Yukarı Tatlıcı Sokağı', 'Yukarı Bakırcılar Hanı',
      'Yukarı Şerbet Kaldırımı', 'Yukarı Helva Kazanı', 'Yukarı Tulumba Sokağı', 'Yukarı Revani Terası', 'Yukarı Kestane Pazarı',
      'Yukarı Şeker Ambarı', 'Yukarı Bakır Sini Hanı', 'Yukarı Tatlı Su Çeşmesi', 'Yukarı Helva Dükkânı', 'Yukarı Şerbet Kervanı',
      'Aşağı Tulumba Çeşmesi', 'Aşağı Şerbet Hanı', 'Aşağı Kestane Ocağı', 'Aşağı Revani Bahçesi', 'Aşağı Kapalıçarşı',
      'Aşağı Lokum Dükkânı', 'Aşağı Helva Tezgâhı', 'Aşağı Şeker Çarşısı', 'Aşağı Tatlıcı Sokağı', 'Aşağı Bakırcılar Hanı'
    ],
    lokum: [
      'Lokum Sarayı', 'Gül Lokumu Odası', 'Helva Köşkü', 'Renkli Şeker Hanı', 'Sakızlı Oda',
      'Meyve Lokumu Sofası', 'Kestane Şekeri Odası', 'Badem Ezmesi Odası', 'Şeker Kulesi', 'Lokum Bahçesi',
      'Gül Suyu Odası', 'Nar Lokumu Sofası', 'Sakız Adası', 'Badem Bahçesi', 'Şeker Fıskiyesi',
      'Meyve Hanı', 'Lokum Kervanı', 'Kestane Kulesi', 'Gül Şekeri Odası', 'Renkli Sofa',
      'Yukarı Lokum Sarayı', 'Yukarı Gül Lokumu Odası', 'Yukarı Helva Köşkü', 'Yukarı Renkli Şeker Hanı', 'Yukarı Sakızlı Oda',
      'Yukarı Meyve Lokumu Sofası', 'Yukarı Kestane Şekeri Odası', 'Yukarı Badem Ezmesi Odası', 'Yukarı Şeker Kulesi', 'Yukarı Lokum Bahçesi',
      'Yukarı Gül Suyu Odası', 'Yukarı Nar Lokumu Sofası', 'Yukarı Sakız Adası', 'Yukarı Badem Bahçesi', 'Yukarı Şeker Fıskiyesi',
      'Yukarı Meyve Hanı', 'Yukarı Lokum Kervanı', 'Yukarı Kestane Kulesi', 'Yukarı Gül Şekeri Odası', 'Yukarı Renkli Sofa',
      'Aşağı Lokum Sarayı', 'Aşağı Gül Lokumu Odası', 'Aşağı Helva Köşkü', 'Aşağı Renkli Şeker Hanı', 'Aşağı Sakızlı Oda',
      'Aşağı Meyve Lokumu Sofası', 'Aşağı Kestane Şekeri Odası', 'Aşağı Badem Ezmesi Odası', 'Aşağı Şeker Kulesi', 'Aşağı Lokum Bahçesi'
    ],
    sofra: [
      'Sultan Sofrası', 'Ziyafet Salonu', 'Altın Tepsi Hanı', 'Büyük Şölen', 'Közde Kahve Odası',
      'Bakır Sini Sofası', 'Saray Mutfağı', 'Aşçıbaşı Odası', 'Tatlı Ziyafeti', 'Misafir Sofası',
      'Kahve Ocağı', 'Şerbet Sini', 'Aşçılar Avlusu', 'Büyük Mutfak', 'Altın Sini',
      'Ziyafet Kervanı', 'Kahve Köşesi', 'Sini Hanı', 'Aşçıbaşı Kulesi', 'Şölen Sofası',
      'Yukarı Sultan Sofrası', 'Yukarı Ziyafet Salonu', 'Yukarı Altın Tepsi Hanı', 'Yukarı Büyük Şölen', 'Yukarı Közde Kahve Odası',
      'Yukarı Bakır Sini Sofası', 'Yukarı Saray Mutfağı', 'Yukarı Aşçıbaşı Odası', 'Yukarı Tatlı Ziyafeti', 'Yukarı Misafir Sofası',
      'Yukarı Kahve Ocağı', 'Yukarı Şerbet Sini', 'Yukarı Aşçılar Avlusu', 'Yukarı Büyük Mutfak', 'Yukarı Altın Sini',
      'Yukarı Ziyafet Kervanı', 'Yukarı Kahve Köşesi', 'Yukarı Sini Hanı', 'Yukarı Aşçıbaşı Kulesi', 'Yukarı Şölen Sofası',
      'Aşağı Sultan Sofrası', 'Aşağı Ziyafet Salonu', 'Aşağı Altın Tepsi Hanı', 'Aşağı Büyük Şölen', 'Aşağı Közde Kahve Odası',
      'Aşağı Bakır Sini Sofası', 'Aşağı Saray Mutfağı', 'Aşağı Aşçıbaşı Odası', 'Aşağı Tatlı Ziyafeti', 'Aşağı Misafir Sofası'
    ],
    istanbul: [
      'Boğaz Yalısı', 'Nazar Kulesi', 'Galata Çıkışı', 'Sultanahmet Meydanı', 'Çırağan Rıhtımı',
      'Kız Kulesi', 'Mısır Çarşısı', 'Boğaz Köprüsü', 'Vapur İskelesi', 'Yalı Bahçesi',
      'Balık Pazarı', 'Çamlıca Tepesi', 'Sarnıç Girişi', 'Sahil Yolu', 'Ada Vapuru',
      'Rıhtım Hanı', 'Fener Yolu', 'Boğaz Sırtı', 'Kayık İskelesi', 'Yalı Sofası',
      'Yukarı Boğaz Yalısı', 'Yukarı Nazar Kulesi', 'Yukarı Galata Çıkışı', 'Yukarı Sultanahmet Meydanı', 'Yukarı Çırağan Rıhtımı',
      'Yukarı Kız Kulesi', 'Yukarı Mısır Çarşısı', 'Yukarı Boğaz Köprüsü', 'Yukarı Vapur İskelesi', 'Yukarı Yalı Bahçesi',
      'Yukarı Balık Pazarı', 'Yukarı Çamlıca Tepesi', 'Yukarı Sarnıç Girişi', 'Yukarı Sahil Yolu', 'Yukarı Ada Vapuru',
      'Yukarı Rıhtım Hanı', 'Yukarı Fener Yolu', 'Yukarı Boğaz Sırtı', 'Yukarı Kayık İskelesi', 'Yukarı Yalı Sofası',
      'Aşağı Boğaz Yalısı', 'Aşağı Nazar Kulesi', 'Aşağı Galata Çıkışı', 'Aşağı Sultanahmet Meydanı', 'Aşağı Çırağan Rıhtımı',
      'Aşağı Kız Kulesi', 'Aşağı Mısır Çarşısı', 'Aşağı Boğaz Köprüsü', 'Aşağı Vapur İskelesi', 'Aşağı Yalı Bahçesi'
    ],
    sekerleme: [
      'Şekerleme Diyarı', 'Lolipop Ormanı', 'Pamuk Şeker Bulutu', 'Karamel Şelalesi', 'Marshmallow Tepesi',
      'Şeker Kamışı Yolu', 'Çikolata Nehri', 'Jöle Mağarası', 'Kraker Kalesi', 'Şeker Fıskiyesi',
      'Nuga Vadisi', 'Şeker Tüneli', 'Karamel Köprüsü', 'Badem Şekeri Yolu', 'Pamuk Bulut',
      'Meyveli Ada', 'Şeker Değirmeni', 'Lolipop Bahçesi', 'Kraker Kulesi', 'Tatlı Rüzgâr',
      'Yukarı Şekerleme Diyarı', 'Yukarı Lolipop Ormanı', 'Yukarı Pamuk Şeker Bulutu', 'Yukarı Karamel Şelalesi', 'Yukarı Marshmallow Tepesi',
      'Yukarı Şeker Kamışı Yolu', 'Yukarı Çikolata Nehri', 'Yukarı Jöle Mağarası', 'Yukarı Kraker Kalesi', 'Yukarı Şeker Fıskiyesi',
      'Yukarı Nuga Vadisi', 'Yukarı Şeker Tüneli', 'Yukarı Karamel Köprüsü', 'Yukarı Badem Şekeri Yolu', 'Yukarı Pamuk Bulut',
      'Yukarı Meyveli Ada', 'Yukarı Şeker Değirmeni', 'Yukarı Lolipop Bahçesi', 'Yukarı Kraker Kulesi', 'Yukarı Tatlı Rüzgâr',
      'Aşağı Şekerleme Diyarı', 'Aşağı Lolipop Ormanı', 'Aşağı Pamuk Şeker Bulutu', 'Aşağı Karamel Şelalesi', 'Aşağı Marshmallow Tepesi',
      'Aşağı Şeker Kamışı Yolu', 'Aşağı Çikolata Nehri', 'Aşağı Jöle Mağarası', 'Aşağı Kraker Kalesi', 'Aşağı Şeker Fıskiyesi'
    ],
    harem: [
      'Harem Bahçesi', 'Lale Sofası', 'Çini Odası', 'Gül Kokusu Avlusu', 'İnci Köşk',
      'Sedef Kapı', 'Mum Işığı Salonu', 'İpek Perde Odası', 'Sultan Hamamı', 'Harem Fıskiyesi',
      'Mermer Hamam', 'Sedef Sofa', 'İnci Kulesi', 'Gül Suyu Odası', 'Lale Kameriyesi',
      'Mum Salonu', 'İpek Yolu', 'Çini Kulesi', 'Sedef Bahçesi', 'Harem Sofası',
      'Yukarı Harem Bahçesi', 'Yukarı Lale Sofası', 'Yukarı Çini Odası', 'Yukarı Gül Kokusu Avlusu', 'Yukarı İnci Köşk',
      'Yukarı Sedef Kapı', 'Yukarı Mum Işığı Salonu', 'Yukarı İpek Perde Odası', 'Yukarı Sultan Hamamı', 'Yukarı Harem Fıskiyesi',
      'Yukarı Mermer Hamam', 'Yukarı Sedef Sofa', 'Yukarı İnci Kulesi', 'Yukarı Gül Suyu Odası', 'Yukarı Lale Kameriyesi',
      'Yukarı Mum Salonu', 'Yukarı İpek Yolu', 'Yukarı Çini Kulesi', 'Yukarı Sedef Bahçesi', 'Yukarı Harem Sofası',
      'Aşağı Harem Bahçesi', 'Aşağı Lale Sofası', 'Aşağı Çini Odası', 'Aşağı Gül Kokusu Avlusu', 'Aşağı İnci Köşk',
      'Aşağı Sedef Kapı', 'Aşağı Mum Işığı Salonu', 'Aşağı İpek Perde Odası', 'Aşağı Sultan Hamamı', 'Aşağı Harem Fıskiyesi'
    ],
    ulusaray: [
      'Büyük Sultan Sarayı', 'Taht Salonu', 'Altın Kubbe', 'Son Ziyafet Sofası', 'Divan Odası',
      'Hazine Kapısı', 'Sultan Kulesi', 'Saltanat Yolu', 'Saray Terası', 'Zafer Salonu',
      'Kubbe Altı', 'Hazine Kulesi', 'Divan Sofası', 'Mermer Merdiven', 'Altın Kapı',
      'Sultan Terası', 'Saltanat Sofası', 'Taht Kulesi', 'Büyük Kubbe', 'Son Zafer',
      'Yukarı Büyük Sultan Sarayı', 'Yukarı Taht Salonu', 'Yukarı Altın Kubbe', 'Yukarı Son Ziyafet Sofası', 'Yukarı Divan Odası',
      'Yukarı Hazine Kapısı', 'Yukarı Sultan Kulesi', 'Yukarı Saltanat Yolu', 'Yukarı Saray Terası', 'Yukarı Zafer Salonu',
      'Yukarı Kubbe Altı', 'Yukarı Hazine Kulesi', 'Yukarı Divan Sofası', 'Yukarı Mermer Merdiven', 'Yukarı Altın Kapı',
      'Yukarı Sultan Terası', 'Yukarı Saltanat Sofası', 'Yukarı Taht Kulesi', 'Yukarı Büyük Kubbe', 'Yukarı Son Zafer',
      'Aşağı Büyük Sultan Sarayı', 'Aşağı Taht Salonu', 'Aşağı Altın Kubbe', 'Aşağı Son Ziyafet Sofası', 'Aşağı Divan Odası',
      'Aşağı Hazine Kapısı', 'Aşağı Sultan Kulesi', 'Aşağı Saltanat Yolu', 'Aşağı Saray Terası', 'Aşağı Zafer Salonu'
    ]
  };;

  function levelName(n, region, cfg) {
    var pool = NAME_POOLS[region.key] || NAME_POOLS.bahce;
    /* Dünya içindeki sıra: 0..49. Havuz 50 addır: her bölümün kendine özgü adı olur. */
    var idx = (n - region.from) % pool.length;
    var name = pool[idx];
    if (cfg.boss) name = 'Son Ziyafet';
    else if (cfg.hard) name = name + ' · Kurukafa';
    return name;
  }

  function finishLevel(n, cfg) {
    var region = regionOf(n);
    var mask = makeMask(cfg.shape, cfg.rows, cfg.cols);
    var name = levelName(n, region, cfg);

    /* Yıldız eşikleri — ölçüme dayalı:
       • Puan bölümü (hedefe ulaşmak = kazanmak): 1★ hedefin kendisi,
         2★ %118, 3★ %145. Oyuncu kalan hamle ödülüyle (hamle × 120)
         üst eşiklere çıkabilir; ölçüm: hamle başına ~1000 puan.
       • Toplama bölümü (kazanmak puan gerektirmez): 1★ hedefin %45'i,
         2★ %75, 3★ %105. Hedef puan referans olduğu için bu oranlar
         "hiç puan kovalamadan bitirse bile en az 1 yıldız" demektir. */
    var hasScore = !!cfg.goals.score || Object.keys(cfg.goals || {}).length === 0;
    var stars = hasScore
      ? [
        cfg.target,
        Math.round(cfg.target * 1.18 / 100) * 100,
        Math.round(cfg.target * 1.45 / 100) * 100
      ]
      : [
        Math.round(cfg.target * 0.45 / 100) * 100,
        Math.round(cfg.target * 0.75 / 100) * 100,
        Math.round(cfg.target * 1.05 / 100) * 100
      ];
    /* yıldız eşikleri kesin artan olmalı */
    stars[1] = Math.max(stars[1], stars[0] + 100);
    stars[2] = Math.max(stars[2], stars[1] + 100);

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
      tutorial: !!cfg.tutorial,
      grid: cfg.grid || null,
      boost: scoreBoost(n),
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
    big: ['SULTANLARA LAYIK!', 'MAÅALLAH!', 'BÃ‚REKALLAH!', 'AFERÄ°N!'],
    combo: ['ÅÄ°FA OLSUN!', 'Ã‚LÃ‚, PEK Ã‚LÃ‚!', 'SARAYIN Ä°HTÄ°ÅAMI!', 'BEREKET YAÄDI!'],
    win: ['ELHAMDÜLİLLAH!', 'ZAFER BİZİMDİR!', 'ZİYAFET BAŞLASIN!'],
    hardWin: ['ECDADIN GÃœCÃœ!', 'HÃœNKÃ‚R BEÄENDÄ°!'],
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
      desc: 'Seçtiğin tek tatlıyı ya da engeli kırar.',
      icon: '<svg class="joker-svg" viewBox="0 0 36 36" aria-hidden="true"><g transform="rotate(-32 18 18)"><rect x="2" y="15.5" width="6" height="5" rx="2.2" fill="#c9932c"/><rect x="28" y="15.5" width="6" height="5" rx="2.2" fill="#c9932c"/><rect x="7" y="12.5" width="22" height="11" rx="3.5" fill="#9a622a"/><rect x="7" y="12.5" width="22" height="4.2" rx="2.5" fill="#dfa564" opacity=".9"/><rect x="8.5" y="12.5" width="2.2" height="11" fill="#e8c766"/><rect x="25.3" y="12.5" width="2.2" height="11" fill="#e8c766"/><ellipse cx="14" cy="15" rx="4" ry="1.1" fill="#fff3d6" opacity=".65"/></g></svg>',
      cost: 90, uses: 1
    },
    {
      id: 'kahve', name: 'Közde Kahve', short: 'Kahve',
      desc: 'İki komşu tatlıyı hamle harcamadan yer değiştirir.',
      icon: '<svg class="joker-svg" viewBox="0 0 36 36" aria-hidden="true"><ellipse cx="18" cy="28.5" rx="11.5" ry="3.2" fill="#c99d3b"/><ellipse cx="18" cy="27.6" rx="9" ry="2.1" fill="#fff4d6"/><path d="M9.5 14h14.5l-1.5 10.5c-.4 2.4-2.6 3.5-5.7 3.5s-5.3-1.1-5.8-3.5z" fill="#f7f2e8" stroke="#8a6812" stroke-width="1.2"/><path d="M10.4 18.2h12.7l-.9 6.1c-.4 2.1-2.3 3.1-5.4 3.1s-5-1-5.4-3.1z" fill="#d9a63a"/><path d="M23.5 15.6c3.2 0 4.2 1.8 4.2 3.4s-1.2 3.3-4.4 3.3" fill="none" stroke="#b88628" stroke-width="2.1" stroke-linecap="round"/><ellipse cx="16.8" cy="14" rx="6.6" ry="2" fill="#5e3419"/><path d="M13.5 10.5c-.8-1.4.8-2.4 0-3.8M18 10c-.8-1.4.8-2.4 0-3.8M21.5 10.8c-.7-1.2.7-2.2 0-3.4" fill="none" stroke="#b88d3a" stroke-width="1.4" stroke-linecap="round" opacity=".75"/></svg>',
      cost: 120, uses: 2
    },
    {
      id: 'serbet', name: 'Şerbet Yağmuru', short: 'Şerbet',
      desc: 'Seçtiğin tatlıdan geçen satırı ve sütunu temizler.',
      icon: '<svg class="joker-svg" viewBox="0 0 36 36" aria-hidden="true"><path d="M18 3v6M18 27v6M3 18h6M27 18h6" stroke="#c9932c" stroke-width="2" stroke-linecap="round" opacity=".78"/><path d="M18 6.5c4.6 6.4 8.2 10.8 8.2 15.3a8.2 8.2 0 1 1-16.4 0c0-4.5 3.6-8.9 8.2-15.3z" fill="#e29a24" stroke="#8a5a10" stroke-width="1.1"/><path d="M18 8.6c3.4 4.9 5.8 8.5 5.8 12.4a5.8 5.8 0 0 1-11.6 0c0-3.9 2.4-7.5 5.8-12.4z" fill="#f7c854" opacity=".65"/><ellipse cx="15.3" cy="19.2" rx="1.8" ry="3.8" transform="rotate(-16 15.3 19.2)" fill="#fff8df" opacity=".9"/></svg>',
      cost: 150, uses: 1
    },
    {
      id: 'tepsi', name: 'Altın Tepsi', short: 'Tepsi',
      desc: 'Seçtiğin tatlının üstüne Altın Tepsi koyar.',
      icon: '<svg class="joker-svg" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="13.5" fill="#d9a536" stroke="#8a6212" stroke-width="1.2"/><circle cx="18" cy="18" r="10.4" fill="#fff4d2" stroke="#c9982c" stroke-width="1.1"/><polygon points="18,9.8 25.8,18 18,26.2 10.2,18" fill="#e8b848" stroke="#9b6f16" stroke-width="1"/><circle cx="18" cy="18" r="2.8" fill="#6ca853"/><circle cx="18" cy="8.2" r="1.4" fill="#d95c4a"/><circle cx="27.8" cy="18" r="1.4" fill="#4f93c9"/><circle cx="18" cy="27.8" r="1.4" fill="#6ca853"/><circle cx="8.2" cy="18" r="1.4" fill="#b86cb8"/><path d="M10.5 11.5a9.5 9.5 0 0 1 8.5-3.2" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".85"/></svg>',
      cost: 200, uses: 1
    },
    {
      id: 'havan', name: 'Fıstık Havanı', short: 'Havan',
      desc: 'Seçtiğin 3×3 alanı patlatır.',
      icon: '<svg class="joker-svg" viewBox="0 0 36 36" aria-hidden="true"><path d="M23.5 5.5l4.2 2.4-5.2 9.4-3.8-1.6z" fill="#b88424" stroke="#785210" stroke-width="1"/><ellipse cx="17.5" cy="14.5" rx="9.5" ry="2.6" fill="#f7da84" stroke="#8a6212" stroke-width="1.1"/><path d="M8 14.5c.6 7.5 3.6 12.2 6 13.6h7c2.4-1.4 5.4-6.1 6-13.6z" fill="#d9a336" stroke="#8a6212" stroke-width="1.1"/><path d="M10.8 16.5c.7 5.2 2.6 8.4 4.2 9.6" fill="none" stroke="#fff6d6" stroke-width="1.8" stroke-linecap="round" opacity=".8"/><rect x="11.5" y="27.5" width="12" height="3.2" rx="1.4" fill="#a8751a"/><circle cx="15" cy="14.3" r="1.6" fill="#73a948"/><circle cx="18.2" cy="14.7" r="1.4" fill="#92c260"/></svg>',
      cost: 170, uses: 1
    },
    {
      id: 'kahve5', name: 'Ekstra Hamle Kahvesi', short: 'Ekstra',
      desc: 'Bitince 5 ekstra hamle verir.',
      icon: '<svg class="joker-svg" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="12.5" fill="#fff5d4" stroke="#c99728" stroke-width="1.8"/><circle cx="18" cy="18" r="9.6" fill="none" stroke="#e2bc5a" stroke-width="1" stroke-dasharray="2.5 2.5"/><path d="M10.5 18h5M13 15.5v5" stroke="#8a5f10" stroke-width="2.3" stroke-linecap="round"/><text x="21.5" y="22.8" text-anchor="middle" font-family="Georgia,serif" font-size="13.5" font-weight="700" fill="#7a510c">5</text></svg>',
      cost: 110, uses: 1
    }
  ];

  /* Hedef simgeleri — 24×24, kalın ve dolgun: 14–28 px'te bile okunur.
     "Buzlu tatlı" (jöle) için kar tanesi: tatlı buz içinde donmuş, eşleşince
     buz çözülür. Diğerleri de tatlı temasına uygun. */
  var GOAL_ICONS = {
    score: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3 6.1 20.4l1.2-6.5L2.5 9.3l6.6-.9z" fill="currentColor"/><path d="M12 6.4l1.5 3.1 3.4.5-2.5 2.4.6 3.3-3-1.6-3 1.6.6-3.3-2.5-2.4 3.4-.5z" fill="#fff" opacity=".45"/></svg>',
    jelly: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8v20.4M2.9 6.9l18.2 10.2M21.1 6.9L2.9 17.1" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M8.6 3.9L12 1.9l3.4 2M8.6 20.1L12 22.1l3.4-2M4.4 8.6l-2 3.4 2 3.4M19.6 8.6l2 3.4-2 3.4M4 5.4l2.4 1M20 18.6l-2.4-1M20 5.4l-2.4 1M4 18.6l2.4-1" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/></svg>',
    chain: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 15.2l6-6.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/><rect x="2.4" y="12.4" width="8.2" height="5.8" rx="2.9" transform="rotate(-45 6.5 15.3)" fill="none" stroke="currentColor" stroke-width="2.1"/><rect x="13.4" y="5.8" width="8.2" height="5.8" rx="2.9" transform="rotate(-45 17.5 8.7)" fill="none" stroke="currentColor" stroke-width="2.1"/><circle cx="5.4" cy="16.4" r="1" fill="currentColor"/><circle cx="18.6" cy="7.6" r="1" fill="currentColor"/></svg>',
    caramel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.4h14a2.2 2.2 0 0 1 2.2 2.2v11.6a2.2 2.2 0 0 1-2.2 2.2H9.4c-.9 0-1.7-.5-2.2-1.3L3 13.1a1.6 1.6 0 0 1 .3-2.1z" fill="currentColor"/><path d="M6.4 8.4c2-2 3.9 1.8 5.9 0s2.9-.8 3.9 0" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".82"/><ellipse cx="8.2" cy="6.3" rx="2.4" ry=".9" fill="#fff" opacity=".55"/></svg>',
    rock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l7.8 4.6v9.2L12 21.2l-7.8-4.6V7.4z" fill="currentColor" opacity=".92"/><path d="M12 2.8l7.8 4.6L12 12 4.2 7.4z" fill="#fff" opacity=".42"/><path d="M12 12l7.8-4.6v9.2L12 21.2z" fill="#000" opacity=".16"/><path d="M12 12v9.2" stroke="#fff" stroke-width="1.2" opacity=".5"/></svg>',
    ingredient: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16.4h16a8 8 0 0 1-16 0z" fill="currentColor" opacity=".55"/><path d="M12 3.2c3.4 0 5.6 2.6 5.6 5.8 0 1-.2 1.9-.5 2.6H6.9c-.3-.7-.5-1.6-.5-2.6 0-3.2 2.2-5.8 5.6-5.8z" fill="currentColor"/><path d="M8.4 8.2c.9-1.6 2.2-2.4 3.6-2.4" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/></svg>'
  };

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
    story: STORY,
    boosters: BOOSTERS,
    goalIcons: GOAL_ICONS,
    scoreBoost: scoreBoost,
    tutorialGrid: TUTORIAL_GRID,
    bonusLevels: BONUS_LEVELS,
    bonusFor: bonusFor,
    generateBonus: generateBonus,
    maxLevel: 500
  };
})(window);
