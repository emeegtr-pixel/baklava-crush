/* ==========================================================================
   Baklava Crush — arayüz çekirdeği
   Ekranlar, HUD, joker çubuğu, can/altın ekonomisi, ses ve kalıcı kayıt.
   ========================================================================== */
(function (global) {
  'use strict';

  var D = global.BaklavaData;
  var R = global.BaklavaRender;
  var Board = global.BaklavaBoard;
  var SAVE_KEY = 'baklavaCrash.v2';

  var A = {};
  A.D = D;
  A.R = R;
  A.Board = Board;

  /* ------------------------------------------------------------- durum */
  A.state = {
    view: 'map',              /* 'map' | 'game' */
    level: 1,
    cfg: null,
    board: null,
    score: 0,
    moves: 0,
    timeLeft: 0,
    busy: false,
    selected: null,
    combo: 0,
    sound: true,
    stars: {},
    best: {},
    unlocked: 1,
    coins: 250,
    lives: 5,
    lastLifeAt: Date.now(),
    inventory: {},            /* joker id → adet */
    boosterMode: null,
    gen: 0,
    tile: 0,
    startedAt: 0,
    seenIntro: false,
    seenWelcome: false,
    tutorialDone: false,      /* Bölüm 1 eğitimi tamamlandı mı (js/tutorial.js) */
    totalStars: 0,
    dailyGift: null,          /* 'YYYY-M-D' — günlük ödül alındı mı */
    bonusUnlocked: {},        /* bonusId → true */
    bonusStars: {},           /* bonusId → 0..3 */
    voice: true,              /* anlatıcı sesi */
    adDaily: null,            /* { date, used } ödüllü reklam kotası */
    adMovesUsedFor: -1,       /* bu bölümde reklamla hamle alındı mı */
    daily: null,              /* { date, levels, hard, claim } günlük görevler */
    taught: null,             /* hedef türü → tanıtım gösterildi mi */
    meta: null,               /* takvim, şölen, lokum avı, albüm, meydan okuma (js/meta.js) */
    story: null,              /* { seen:{dünya:true}, done:{dünya:true}, prologue } — js/story.js */
    startBooster: null,       /* seviye penceresinde seçilen başlangıç jokeri */
    challenge: false,         /* şu anki bölüm Günün Meydan Okuması mı */
    streak: 0,                /* art arda kazanılan bölüm sayısı (gaza getirme) */
    bestStreak: 0,            /* en uzun kazanma serisi */
    winsSinceAd: 0,           /* son geçiş reklamından beri kazanılan bölüm */
    fever: 0,                 /* Şenlik Ateşi barı (0..FEVER_NEED) — bölüm içi */
    feverMoves: 0,            /* ateş yanıkken kalan ×2 hamlesi */
    feverFresh: false         /* ateş bu hamlede yandı: ilk hamle sayılmaz */
  };

  A.MAX_LIVES = 5;
  A.LIFE_MS = 30 * 60 * 1000;
  /* Şenlik Ateşi: temizlenen karolar barı doldurur; dolunca 3 hamle ×2 puan */
  A.FEVER_NEED = 36;
  A.FEVER_MOVES = 3;
  A.FEVER_MULT = 2;

  /* -------------------------------------------------------------- dom */
  A.$ = function (id) { return document.getElementById(id); };
  A.wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  A.fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  A.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  A.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  A.el = {};
  A.tiles = {};

  A.initElements = function () {
    A.el.board = A.$('board');
    A.el.mapPath = A.$('mapPath');
    A.el.overlay = A.$('overlay');
    A.el.modal = A.$('modal');
    A.el.toast = A.$('toast');
    A.el.welcomeScreen = A.$('welcomeScreen');
    A.el.mapScreen = A.$('mapScreen');
    A.el.gameScreen = A.$('gameScreen');
    A.el.goals = A.$('goalList');
    A.el.boosters = A.$('boosterBar');
    A.el.combo = A.$('comboLabel');
  };

  /* ------------------------------------------------------------- kayıt */
  A.load = function () {
    try {
      var raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem('baklavaCrash.v1');
      if (!raw) return;
      var d = JSON.parse(raw);
      var s = A.state;
      if (d.level) { s.level = d.level; s.unlocked = d.unlocked || d.level; }
      if (d.stars) s.stars = d.stars;
      if (d.best) s.best = d.best;
      if (typeof d.coins === 'number') s.coins = d.coins;
      if (typeof d.lives === 'number') s.lives = d.lives;
      if (d.lastLifeAt) s.lastLifeAt = d.lastLifeAt;
      if (d.inventory) s.inventory = d.inventory;
      if (typeof d.sound === 'boolean') s.sound = d.sound;
      if (typeof d.voice === 'boolean') s.voice = d.voice;
      if (d.adDaily) s.adDaily = d.adDaily;
      if (d.dailyGift) s.dailyGift = d.dailyGift;
      if (d.daily) s.daily = d.daily;
      if (d.meta) s.meta = d.meta;
      if (d.story) s.story = d.story;
      if (d.taught) s.taught = d.taught;
      if (d.bonusUnlocked) s.bonusUnlocked = d.bonusUnlocked;
      if (d.bonusStars) s.bonusStars = d.bonusStars;
      if (typeof d.streak === 'number') s.streak = d.streak;
      if (typeof d.bestStreak === 'number') s.bestStreak = d.bestStreak;
      if (typeof d.winsSinceAd === 'number') s.winsSinceAd = d.winsSinceAd;
      if (d.seenIntro) s.seenIntro = true;
      if (d.seenWelcome) s.seenWelcome = true;
      if (d.tutorialDone) s.tutorialDone = true;
      if (d.unlocked) s.unlocked = Math.max(d.unlocked, d.level || 1);
      s.unlocked = Math.min(500, Math.max(s.unlocked, s.level));
      if (typeof d.totalStars === 'number') s.totalStars = d.totalStars;
    } catch (e) { /* yoksay */ }
    A.regenLives();
  };

  A.save = function () {
    try {
      var s = A.state;
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        level: s.level,
        unlocked: s.unlocked,
        stars: s.stars,
        best: s.best,
        coins: s.coins,
        lives: s.lives,
        lastLifeAt: s.lastLifeAt,
        inventory: s.inventory,
        sound: s.sound,
        voice: s.voice,
        adDaily: s.adDaily,
        dailyGift: s.dailyGift,
        daily: s.daily,
        meta: s.meta,
        story: s.story,
        taught: s.taught,
        bonusUnlocked: s.bonusUnlocked,
        bonusStars: s.bonusStars,
        streak: s.streak,
        bestStreak: s.bestStreak,
        winsSinceAd: s.winsSinceAd,
        seenIntro: s.seenIntro,
        seenWelcome: s.seenWelcome,
        tutorialDone: s.tutorialDone,
        totalStars: s.totalStars,
        savedAt: Date.now()
      }));
    } catch (e) { /* yoksay */ }

    /* bulut kayıt varsa sessizce kuyruğa al */
    if (global.BaklavaSave && global.BaklavaSave.schedulePush) {
      global.BaklavaSave.schedulePush();
    }
  };

  /* Can yenilenmesi: 30 dk'da 1 */
  A.regenLives = function () {
    var s = A.state;
    if (s.lives >= A.MAX_LIVES) { s.lastLifeAt = Date.now(); return; }
    var now = Date.now();
    var gained = Math.floor((now - s.lastLifeAt) / A.LIFE_MS);
    if (gained > 0) {
      s.lives = Math.min(A.MAX_LIVES, s.lives + gained);
      s.lastLifeAt = s.lastLifeAt + gained * A.LIFE_MS;
      if (s.lives >= A.MAX_LIVES) s.lastLifeAt = now;
      A.save();
    }
  };

  A.lifeCountdown = function () {
    var s = A.state;
    if (s.lives >= A.MAX_LIVES) return '';
    var left = A.LIFE_MS - ((Date.now() - s.lastLifeAt) % A.LIFE_MS);
    var m = Math.floor(left / 60000), sec = Math.floor((left % 60000) / 1000);
    return m + ':' + (sec < 10 ? '0' : '') + sec;
  };

  A.addCoins = function (n) {
    A.state.coins += n;
    if (n > 0) A.toast('+' + A.fmt(n) + ' saray altını', 1500);
    A.save();
    A.updateChrome();
  };

  A.spendCoins = function (n) {
    if (A.state.coins < n) return false;
    A.state.coins -= n;
    A.save();
    A.updateChrome();
    return true;
  };

  A.addLife = function (n) {
    A.state.lives = A.clamp(A.state.lives + n, 0, A.MAX_LIVES);
    if (A.state.lives === A.MAX_LIVES) A.state.lastLifeAt = Date.now();
    A.save();
    A.updateChrome();
  };

  /* -------------------------------------------------------------- ses */
  var Sound = (function () {
    var ctx = null;
    var noiseBuf = null;

    function ensure() {
      if (!A.state.sound) return null;
      try {
        if (!ctx) {
          var C = global.AudioContext || global.webkitAudioContext;
          if (!C) return null;
          ctx = new C();
        }
        if (ctx.state === 'suspended') ctx.resume();
      } catch (e) { return null; }
      return ctx;
    }

    function note(freq, dur, type, vol, when, slide, curve) {
      var c = ensure();
      if (!c) return;
      var t0 = c.currentTime + (when || 0);
      var osc = c.createOscillator(), gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (curve) {
        try {
          var pts = new Float32Array(curve.length);
          for (var i = 0; i < curve.length; i++) pts[i] = freq * curve[i];
          osc.frequency.setValueCurveAtTime(pts, t0, dur);
        } catch (e) { /* yoksay */ }
      } else if (slide) {
        try { osc.frequency.exponentialRampToValueAtTime(slide, t0 + dur); } catch (e) {}
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.07, t0 + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.06);
    }

    function noiseBuffer(c) {
      if (noiseBuf) return noiseBuf;
      var len = Math.floor(c.sampleRate * 1.2);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      noiseBuf = buf;
      return buf;
    }

    /* gürültü tabanlı dokular: kadayıf çıtırtısı, lokum pufu, toz */
    function noise(dur, vol, when, type, freq, q) {
      var c = ensure();
      if (!c) return;
      var t0 = c.currentTime + (when || 0);
      var src = c.createBufferSource();
      src.buffer = noiseBuffer(c);
      var filter = c.createBiquadFilter();
      filter.type = type || 'bandpass';
      filter.frequency.setValueAtTime(freq || 2400, t0);
      if (q) filter.Q.value = q;
      /* sert "cızırtı"yı kes: her gürültü katmanına alçak geçiren tavan */
      var cap = c.createBiquadFilter();
      cap.type = 'lowpass';
      cap.frequency.setValueAtTime(4600, t0);
      cap.Q.value = 0.5;
      var gain = c.createGain();
      var v = (vol || 0.05) * 0.7;   /* gürültü, tonların altında kalsın */
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(v, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter); filter.connect(cap); cap.connect(gain); gain.connect(c.destination);
      src.start(t0); src.stop(t0 + dur + 0.03);
    }

    function thud(vol) {
      note(120, 0.22, 'sine', (vol || 0.11), 0, 48);
      noise(0.12, 0.05, 0, 'lowpass', 420, 0.8);
    }

    function chime(vol, when) {
      note(1568, 0.42, 'sine', (vol || 0.05), when || 0, 1174);
      note(2093, 0.34, 'triangle', (vol || 0.04) * 0.8, (when || 0) + 0.03, 1568);
      note(2637, 0.28, 'sine', (vol || 0.03) * 0.7, (when || 0) + 0.06, 2093);
    }

    /* Kanun benzeri pentatonik dizi (makam havası) */
    var SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

    /* tatlı dokusuna göre eşleşme tınısı */
    function taste(type, combo) {
      var sweet = (D.sweets && D.sweets[type]) || null;
      var shard = sweet ? sweet.shard : 'crumb';
      var base = SCALE[(A.clamp(combo, 1, 6) - 1) % SCALE.length];

      if (shard === 'gloss') {                 /* şangır cam */
        note(base * 2.4, 0.18, 'sine', 0.05, 0, base * 1.7);
        noise(0.05, 0.012, 0.01, 'bandpass', 3000, 2.2);
        chime(0.03, 0.02);
      } else if (shard === 'petal') {          /* yumuşak puf */
        note(base, 0.2, 'sine', 0.055, 0, base * 0.94);
        noise(0.16, 0.018, 0, 'lowpass', 700, 0.9);
      } else if (shard === 'thread' || shard === 'flake' || shard === 'crumb') {
        note(base, 0.14, 'triangle', 0.05);   /* yufka/kadayıf çıtırtısı */
        noise(0.09, 0.022, 0, 'bandpass', 1500, 1.5);
        noise(0.06, 0.012, 0.045, 'bandpass', 2300, 2);
      } else {                                 /* fıstık / hindistan cevizi */
        note(base * 1.5, 0.16, 'sine', 0.05);
        noise(0.08, 0.02, 0, 'bandpass', 1300, 1.3);
        noise(0.05, 0.011, 0.05, 'bandpass', 1900, 1.8);
      }
    }

    return {
      unlock: ensure,
      ctx: ensure,
      click: function () { note(760, 0.06, 'triangle', 0.045); },
      swap: function () { note(620, 0.06, 'triangle', 0.04); note(840, 0.06, 'triangle', 0.03, 0.05); },
      fail: function () { note(300, 0.1, 'sine', 0.04); note(230, 0.14, 'sine', 0.035, 0.09); },
      match: function (combo, type) {
        taste(type == null ? 0 : type, combo || 1);
        var base = A.clamp((combo || 1) - 1, 0, 3);
        for (var i = 0; i < 2; i++) note(SCALE[(base + i) % SCALE.length], 0.13, 'sine', 0.032, i * 0.05);
      },
      special: function () {
        note(400, 0.22, 'sawtooth', 0.03, 0, 1400);
        chime(0.045, 0.03);
      },
      /* zincir kademesi yükseldikçe tırmanan kısa kanun arpeji */
      combo: function (n) {
        for (var i = 0; i < 3; i++) {
          note(SCALE[(A.clamp((n || 3) + i, 1, 6) - 1) % SCALE.length] * 2, 0.12, 'sine', 0.026, i * 0.045);
        }
      },
      chime: chime,
      booster: function () { thud(0.12); chime(0.05, 0.06); },
      /* zincir kırıldı: gümüş şakırtısı */
      chain: function () {
        noise(0.14, 0.02, 0, 'bandpass', 2400, 2.2);
        noise(0.09, 0.012, 0.06, 'bandpass', 3200, 3);
        note(1600, 0.18, 'triangle', 0.045, 0, 1200);
        note(2350, 0.12, 'sine', 0.022, 0.03, 1900);
      },
      /* buz kırıldı */
      powder: function () { noise(0.32, 0.028, 0, 'lowpass', 1100, 0.6); note(760, 0.26, 'sine', 0.03, 0.02, 580); },
      win: function () {
        /* darbuka */
        thud(0.13); thud(0.1); note(78, 0.18, 'sine', 0.1, 0.26, 60);
        /* tef */
        for (var i = 0; i < 4; i++) noise(0.06, 0.02, 0.1 + i * 0.09, 'bandpass', 3000, 1.8);
        /* kanun */
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
          note(f, 0.3, 'triangle', 0.055, i * 0.12);
          note(f * 2, 0.22, 'sine', 0.022, i * 0.12 + 0.01);
        });
        chime(0.05, 0.5);
      },
      lose: function () {
        /* hüzünlü ney: portamento + hafif titreşim */
        note(392, 1.3, 'sine', 0.05, 0, null, [1, 0.985, 1.01, 0.96, 0.99, 0.9, 0.93, 0.84]);
        noise(0.9, 0.018, 0, 'bandpass', 900, 0.6);
        /* ud tınısı */
        note(220, 0.5, 'triangle', 0.04, 0.5, 196);
        note(164.8, 0.7, 'sine', 0.035, 0.75, 146.8);
      },
      reward: function () { chime(0.06); note(1046.5, 0.24, 'triangle', 0.04, 0.1); },
      adTick: function () { note(1200, 0.05, 'triangle', 0.03); }
    };
  })();
  A.Sound = Sound;

  /* ==========================================================================
     NİDA — sözsüz, tok erkek vokal nidaları (pazar bağımsız)
     --------------------------------------------------------------------------
     Türkçe (ya da herhangi bir dile bağlı) konuşma yerine, her kültürde aynı
     okunan vokal nidalar sentezlenir: "Hah!", "Ohh!", "Hmm!", "Hoo!", "Aha!".
     Kaynak: glottal testere osilatör + 3 formant bandı + göğüs rezonansı,
     alt oktav gövde, vibrato ve kısa yankı (convolution).
     Ses, "tok" bir Osmanlı/meddah erkeği tınısı verir ama kelime içermez.
     ========================================================================== */
  var Nida = (function () {
    var VOWELS = {
      a: [700, 1180, 2600],
      e: [530, 1840, 2480],
      i: [290, 2200, 2950],
      o: [560, 840, 2400],
      u: [310, 870, 2240],
      m: [260, 1050, 2180]   /* nasal mırıltı */
    };
    var bus = null;
    var noise = null;
    var lastAt = 0;
    var lastKind = '';
    var warmDone = false;

    function ctx() { return Sound.ctx ? Sound.ctx() : null; }

    function noiseBuffer(c) {
      if (noise && noise.ctx === c) return noise.buf;
      var len = Math.floor(c.sampleRate * 0.8);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      noise = { ctx: c, buf: buf };
      return buf;
    }

    /* kısa yapay yankı: hafif kubbeli saray salonu (koyu tınılı) */
    function impulse(c, sec, decay) {
      var rate = c.sampleRate;
      var len = Math.max(1, Math.floor(rate * sec));
      var buf = c.createBuffer(2, len, rate);
      for (var ch = 0; ch < 2; ch++) {
        var d = buf.getChannelData(ch);
        var y = 0;
        /* tek kutuplu alçak geçiren: yankıdan tiz cızırtıyı at */
        var a = Math.exp(-2 * Math.PI * 1800 / rate);
        for (var i = 0; i < len; i++) {
          var k = i / len;
          var white = Math.random() * 2 - 1;
          y = (1 - a) * white + a * y;
          d[i] = y * Math.pow(1 - k, decay) * 1.6;
        }
      }
      return buf;
    }

    function master() {
      var c = ctx();
      if (!c) return null;
      if (bus && bus.ctx === c) return bus;
      var dry = c.createGain(); dry.gain.value = 0.95;
      var conv = c.createConvolver(); conv.buffer = impulse(c, 1.4, 3.0);
      var wetLP = c.createBiquadFilter();
      wetLP.type = 'lowpass'; wetLP.frequency.value = 1900; wetLP.Q.value = 0.5;
      var wet = c.createGain(); wet.gain.value = 0.2;
      /* göğüs/bas rafı: "tok" gövde */
      var shelf = c.createBiquadFilter();
      shelf.type = 'lowshelf';
      shelf.frequency.value = 220;
      shelf.gain.value = 5;
      var comp = c.createDynamicsCompressor();
      try {
        comp.threshold.value = -18;
        comp.ratio.value = 3.6;
        comp.attack.value = 0.004;
        comp.release.value = 0.24;
      } catch (e) { /* yoksay */ }
      var out = c.createGain(); out.gain.value = 0.45;
      dry.connect(comp);
      conv.connect(wetLP); wetLP.connect(wet); wet.connect(comp);
      comp.connect(shelf); shelf.connect(out); out.connect(c.destination);
      bus = { ctx: c, dry: dry, conv: conv, out: out };
      return bus;
    }

    function route(node) {
      var b = master();
      if (!b) return;
      node.connect(b.dry);
      node.connect(b.conv);
    }

    /* nefes/ünsüz: "h", "kh" gibi yumuşak girişler */
    function breath(t0, dur, vol, hp) {
      var c = ctx(); if (!c) return;
      var src = c.createBufferSource();
      src.buffer = noiseBuffer(c);
      var f = c.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = hp || 700;
      f.Q.value = 0.5;
      var lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      lp.Q.value = 0.5;
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.04, t0 + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(lp); lp.connect(g); route(g);
      src.start(t0); src.stop(t0 + dur + 0.04);
    }

    /* tek hece: ünlü + perde eğrisi */
    function syllable(t0, vowel, dur, f0a, f0b, opt) {
      var c = ctx(); if (!c) return;
      opt = opt || {};
      var peak = opt.vol == null ? 0.2 : opt.vol;
      var src = c.createOscillator();
      src.type = opt.wave || 'sawtooth';
      src.frequency.setValueAtTime(f0a, t0);
      src.frequency.exponentialRampToValueAtTime(Math.max(42, f0b), t0 + dur);

      /* vibrato — insan sesi titremesi */
      var vib = opt.vib == null ? f0a * 0.013 : opt.vib;
      if (vib > 0) {
        var lfo = c.createOscillator(), lg = c.createGain();
        lfo.frequency.value = 5.1;
        lg.gain.value = vib;
        lfo.connect(lg); lg.connect(src.frequency);
        lfo.start(t0); lfo.stop(t0 + dur + 0.06);
      }

      var amp = c.createGain();
      var atk = opt.attack == null ? 0.03 : opt.attack;
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.exponentialRampToValueAtTime(peak, t0 + atk);
      amp.gain.setValueAtTime(peak, t0 + dur * 0.6);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      var tone = c.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = opt.tone || 2700;
      tone.Q.value = 0.5;
      tone.connect(amp);

      var F = VOWELS[vowel] || VOWELS.a;
      var gains = opt.gains || [1, 0.6, 0.28];
      for (var i = 0; i < 3; i++) {
        var bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = F[i] * (opt.shift || 1);
        bp.Q.value = i === 0 ? 4.2 : 7.5;
        var g = c.createGain(); g.gain.value = gains[i];
        src.connect(bp); bp.connect(g); g.connect(tone);
      }

      /* göğüs rezonansı: "tok" tını */
      var body = c.createBiquadFilter();
      body.type = 'peaking';
      body.frequency.value = 195;
      body.Q.value = 0.9;
      body.gain.value = 7;
      src.connect(body); body.connect(tone);

      /* alt oktav gövde */
      var sub = c.createOscillator(), sg = c.createGain(), sf = c.createBiquadFilter();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(f0a * 0.5, t0);
      sub.frequency.exponentialRampToValueAtTime(Math.max(30, f0b * 0.5), t0 + dur);
      sf.type = 'lowpass'; sf.frequency.value = 420;
      sg.gain.value = opt.sub == null ? 0.32 : opt.sub;
      sub.connect(sf); sf.connect(sg); sg.connect(amp);
      sub.start(t0); sub.stop(t0 + dur + 0.06);

      route(amp);
      src.start(t0); src.stop(t0 + dur + 0.08);
    }

    /* --- nida sözlüğü (sözsüz, evrensel okunur) --- */
    var CUES = {
      /* kısa onay: "Hah!" */
      hah: function (t) {
        breath(t, 0.07, 0.05, 1100);
        syllable(t + 0.02, 'a', 0.3, 112, 96, { vol: 0.22, tone: 2900 });
      },
      /* beğeni: "Ohh!" */
      ohh: function (t) {
        breath(t, 0.08, 0.045, 800);
        syllable(t + 0.02, 'o', 0.62, 120, 86, { vol: 0.21 });
      },
      /* hayranlık: "Oooh!" (u→o kayması) */
      oooh: function (t) {
        syllable(t, 'u', 0.3, 108, 96, { vol: 0.19, tone: 2400 });
        syllable(t + 0.24, 'o', 0.6, 112, 82, { vol: 0.22 });
      },
      /* onaylayan mırıltı: "Hmm" */
      hmm: function (t) {
        syllable(t, 'm', 0.55, 104, 92, { vol: 0.19, tone: 1500, gains: [1, 0.5, 0.12], vib: 2.4, sub: 0.4 });
      },
      /* güç: "Hoo!" */
      hoo: function (t) {
        breath(t, 0.1, 0.06, 700);
        syllable(t + 0.03, 'u', 0.5, 100, 74, { vol: 0.23, tone: 2200 });
      },
      /* keşif/sevinç: "Aha!" */
      aha: function (t) {
        breath(t, 0.05, 0.04, 1200);
        syllable(t + 0.01, 'a', 0.16, 118, 124, { vol: 0.17, attack: 0.012 });
        syllable(t + 0.17, 'a', 0.34, 132, 108, { vol: 0.21, attack: 0.014 });
      },
      /* dikkat/çağrı: "Hey!" */
      hey: function (t) {
        breath(t, 0.06, 0.045, 1300);
        syllable(t + 0.01, 'e', 0.3, 138, 116, { vol: 0.19 });
      },
      /* hayıflanma: "Hmm..." */
      sigh: function (t) {
        syllable(t, 'm', 0.95, 100, 78, { vol: 0.17, tone: 1200, gains: [1, 0.45, 0.1], vib: 3.2, sub: 0.45 });
      }
    };

    var POOLS = {
      big: ['hah', 'aha', 'hmm', 'hah'],
      combo: ['ohh', 'oooh', 'hoo'],
      win: null,
      hardWin: null,
      lose: ['sigh'],
      reward: ['aha', 'hah'],
      hello: ['hah', 'aha']
    };

    function start() {
      var c = ctx();
      return c ? c.currentTime + 0.02 : 0;
    }

    return {
      supported: true,
      warm: function () {
        if (warmDone) return;
        warmDone = true;
        /* ilk kullanıcı etkileşiminde ses bağlamını hazırla */
        try { if (Sound.unlock) Sound.unlock(); } catch (e) {}
      },
      say: function (kind) {
        if (!A.state.sound || !A.state.voice) return;
        if (!ctx()) return;
        var now = Date.now();
        kind = kind || 'big';
        /* üst üste binmesin */
        var gap = (kind === 'combo' || kind === 'win' || kind === 'hardWin') ? 700 : 1400;
        if (now - lastAt < gap) return;
        if (kind === lastKind && now - lastAt < 3200 && (kind === 'big')) return;
        lastAt = now; lastKind = kind;

        var t = start();
        if (kind === 'win') {
          /* yükselen üç nida: ha-ha-haa! */
          syllable(t, 'a', 0.2, 108, 112, { vol: 0.18 });
          syllable(t + 0.19, 'a', 0.2, 120, 126, { vol: 0.19 });
          syllable(t + 0.38, 'a', 0.62, 134, 118, { vol: 0.23 });
          breath(t + 0.38, 0.14, 0.03, 900);
          if (Sound.chime) Sound.chime(0.05, 0.42);
          return;
        }
        if (kind === 'hardWin') {
          /* derin, ağırbaşlı: hoo — haa! */
          CUES.hoo(t);
          syllable(t + 0.55, 'a', 0.85, 118, 96, { vol: 0.24, tone: 2800 });
          if (Sound.chime) Sound.chime(0.055, 0.6);
          return;
        }
        var pool = POOLS[kind] || POOLS.big;
        var name = pool[(Math.random() * pool.length) | 0];
        if (CUES[name]) CUES[name](t);
      },
      stop: function () {
        /* planlanmış nida yok; yalnızca durum işareti */
        lastAt = 0;
      }
    };
  })();
  A.Nida = Nida;
  A.Narrator = Nida;   /* eski çağrılar için geriye dönük ad */

  /* ------------------------------------------------------------- karolar */
  A.createTile = function (cell) {
    var el = document.createElement('div');
    el.dataset.id = cell.id;
    el.className = 'tile';

    if (cell.fixed && cell.caramel) {
      el.classList.add('blocker', 'caramel');
      el.innerHTML = '<span class="caramel-fill"></span>';
      return el;
    }
    if (cell.fixed && cell.rock) {
      el.classList.add('blocker', 'rock', 'rock-' + cell.rock);
      el.innerHTML = '<span class="rock-shape"></span>';
      return el;
    }
    if (cell.ingredient) {
      el.classList.add('ingredient');
      el.innerHTML = '<span class="ing-shape"></span>';
      return el;
    }

    el.classList.add('candy');
    if (cell.type >= 0) el.dataset.sweet = String(cell.type);
    if (cell.special) el.classList.add('special');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', D.sweets[cell.type] ? D.sweets[cell.type].name : 'Tatlı');

    var img = document.createElement('img');
    img.src = R.sprite(cell.type, cell.special);
    img.alt = '';
    img.draggable = false;
    el.appendChild(img);

    if (cell.jelly > 0) {
      var j = document.createElement('span');
      j.className = 'jelly jelly-' + cell.jelly;
      el.appendChild(j);
    }
    if (cell.chain) {
      var ch = document.createElement('span');
      ch.className = 'chain';
      el.appendChild(ch);
    }
    return el;
  };

  A.placeTile = function (el, r, c) {
    el.style.transform = 'translate3d(' + (c * 100) + '%,' + (r * 100) + '%,0)';
    el.dataset.r = r;
    el.dataset.c = c;
  };

  A.rebuildTiles = function () {
    var b = A.state.board;
    var wrap = A.el.board;
    wrap.innerHTML = '';
    A.tiles = {};
    A.state.selected = null;
    A._shownScore = null;
    A._lastScore = 0;
    if (!b) return;
    if (global.BaklavaFX) global.BaklavaFX.reset();
    wrap.style.setProperty('--cols', b.cols);
    wrap.style.setProperty('--rows', b.rows);

    for (var r = 0; r < b.rows; r++) {
      for (var c = 0; c < b.cols; c++) {
        if (!b.playable(r, c)) {
          /* tahta dışı: oyulmuş yuva görünümü */
          var hole = document.createElement('i');
          hole.className = 'hole';
          A.placeTile(hole, r, c);
          wrap.appendChild(hole);
          continue;
        }
        var cell = b.grid[r][c];
        if (!cell) continue;
        var el = A.createTile(cell);
        A.placeTile(el, r, c);
        wrap.appendChild(el);
        A.tiles[cell.id] = el;
      }
    }
  };

  A.measure = function () {
    var wrap = A.el.board, b = A.state.board;
    if (!wrap || !b) return 0;
    var w = wrap.clientWidth || 480;
    A.state.tile = w / b.cols;
    return A.state.tile;
  };

  A.resizeTiles = function () {
    A.measure();
    if (global.BaklavaFX) global.BaklavaFX.resize();
  };

  /* Model ile DOM'u eşitler; yeni tatlılar üstten düşer.
     land=true (kaskad çöküşü): yer değiştiren karolar yere otururken hafif
     ezilip yaylanır ve altlarından ince toz bulutu kalkar. */
  A.syncTiles = function (land) {
    var b = A.state.board;
    if (!b) return;
    var newPerCol = {}, spawned = [], moved = [], r, c, cell;

    /* Modelde artık olmayan karoları (karamel yayılması, engel dönüşümü) temizle */
    var live = {};
    for (r = 0; r < b.rows; r++) {
      for (c = 0; c < b.cols; c++) {
        cell = b.grid[r][c];
        if (cell) live[cell.id] = true;
      }
    }
    Object.keys(A.tiles).forEach(function (id) {
      if (!live[id]) A.popTile(id);
    });

    for (r = 0; r < b.rows; r++) {
      for (c = 0; c < b.cols; c++) {
        cell = b.grid[r][c];
        if (!cell) continue;
        if (!A.tiles[cell.id]) newPerCol[c] = (newPerCol[c] || 0) + 1;
      }
    }

    for (r = 0; r < b.rows; r++) {
      for (c = 0; c < b.cols; c++) {
        cell = b.grid[r][c];
        if (!cell) continue;
        var el = A.tiles[cell.id];
        if (!el) {
          el = A.createTile(cell);
          A.tiles[cell.id] = el;
          el.style.transition = 'none';
          A.placeTile(el, r - (newPerCol[c] || 1), c);
          A.el.board.appendChild(el);
          spawned.push(el);
        } else {
          var prevPos = el.dataset.r + ',' + el.dataset.c;
          A.placeTile(el, r, c);
          if (land && prevPos !== r + ',' + c) moved.push(el);
        }
      }
    }

    if (land && moved.length) {
      var spots = [];
      moved.forEach(function (node) {
        node.classList.remove('drop');
        void node.offsetWidth;
        node.classList.add('drop');
        setTimeout(function () { node.classList.remove('drop'); }, 300);
        spots.push({ r: +node.dataset.r, c: +node.dataset.c });
      });
      var fxNow = global.BaklavaFX;
      if (fxNow && fxNow.land && spots.length) {
        var stepN = Math.max(1, Math.ceil(spots.length / 9));
        for (var si = 0; si < spots.length; si += stepN) {
          fxNow.land(spots[si].r, spots[si].c, spots.length > 6 ? 1.5 : 1);
        }
      }
    }

    if (spawned.length) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          A.realignTiles(spawned);
          spawned.forEach(function (node) {
            node.style.transition = '';
            node.classList.add('spawn');
            setTimeout(function () { node.classList.remove('spawn'); }, 420);
          });
        });
      });
    }
  };

  A.realignTiles = function (only) {
    var b = A.state.board;
    if (!b) return;
    var r, c, cell, el;
    if (only) {
      /* Tek tek A.cellPos(id) çağırmak O(rows*cols) tarama yapıyordu;
         bir kez dizin kurup O(1) bak. Büyük tahtada doğan taş sayısı
         arttığında kare maliyet oluşuyordu. */
      var index = {};
      for (r = 0; r < b.rows; r++) {
        for (c = 0; c < b.cols; c++) {
          cell = b.grid[r][c];
          if (cell) index[cell.id] = { r: r, c: c };
        }
      }
      for (var i = 0; i < only.length; i++) {
        el = only[i];
        var at = index[el.dataset.id];
        if (at) A.placeTile(el, at.r, at.c);
      }
      return;
    }
    for (r = 0; r < b.rows; r++) {
      for (c = 0; c < b.cols; c++) {
        cell = b.grid[r][c];
        if (!cell) continue;
        el = A.tiles[cell.id];
        if (el) A.placeTile(el, r, c);
      }
    }
  };

  A.cellPos = function (id) {
    var b = A.state.board;
    if (!b || !id) return null;
    for (var r = 0; r < b.rows; r++) {
      for (var c = 0; c < b.cols; c++) {
        if (b.grid[r][c] && b.grid[r][c].id === id) return { r: r, c: c };
      }
    }
    return null;
  };

  A.popTile = function (id) {
    var el = A.tiles[id];
    if (!el) return;
    delete A.tiles[id];
    el.classList.add('pop');
    el.style.pointerEvents = 'none';
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
  };

  /* Bir karoyu yerinde günceller: kök düğüm ve <img> korunur.
     Eskiden her tazelemede yeni bir <img> yaratılıyordu; aynı data-URL
     yeniden çözülüyor, 64 karolu tahtada gereksiz decode/GC oluşuyordu.
     Burada yalnızca değişen sınıf/çocuk düğüm güncellenir. */
  A.refreshTile = function (id, cell) {
    var el = A.tiles[id];
    if (!el) return;

    var isCaramel = !!(cell.fixed && cell.caramel);
    var isRock = !!(cell.fixed && cell.rock);
    var isIng = !!cell.ingredient;
    var cls = 'tile';
    if (isCaramel) cls += ' blocker caramel';
    else if (isRock) cls += ' blocker rock rock-' + cell.rock;
    else if (isIng) cls += ' ingredient';
    else {
      cls += ' candy';
      if (cell.special) cls += ' special';
    }
    if (el.className !== cls) el.className = cls;

    if (isCaramel || isRock || isIng) {
      /* engel/malzeme: tek şekil çocuğu yeter */
      var wantShape = isCaramel ? 'caramel-fill' : (isRock ? 'rock-shape' : 'ing-shape');
      var shape = el.firstElementChild;
      if (!shape || !shape.classList.contains(wantShape) || el.children.length !== 1) {
        el.innerHTML = '<span class="' + wantShape + '"></span>';
      }
      if (isRock) el.classList.add('rock-' + cell.rock);
      return;
    }

    /* tatlı: <img> korunur, yalnızca kaynak değişince yazılır */
    var img = el.querySelector('img');
    if (!img) {
      img = document.createElement('img');
      img.alt = '';
      img.draggable = false;
      el.appendChild(img);
    }
    var src = R.sprite(cell.type, cell.special);
    if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', D.sweets[cell.type] ? D.sweets[cell.type].name : 'Tatlı');

    /* jöle katmanı */
    var jelly = el.querySelector('.jelly');
    if (cell.jelly > 0) {
      if (!jelly) {
        jelly = document.createElement('span');
        el.appendChild(jelly);
      }
      var jcls = 'jelly jelly-' + cell.jelly;
      if (jelly.className !== jcls) jelly.className = jcls;
    } else if (jelly) {
      jelly.parentNode.removeChild(jelly);
    }

    /* zincir katmanı */
    var chain = el.querySelector('.chain');
    if (cell.chain && !chain) {
      chain = document.createElement('span');
      chain.className = 'chain';
      el.appendChild(chain);
    } else if (!cell.chain && chain) {
      chain.parentNode.removeChild(chain);
    }

    if (cell.special) {
      el.classList.remove('spawn');
      void el.offsetWidth;          /* animasyonu yeniden başlat */
      el.classList.add('spawn');
      setTimeout(function () { el.classList.remove('spawn'); }, 420);
    }
  };

  /* ----------------------------------------------------------- efektler */
  A.tileCenter = function (r, c) {
    var b = A.state.board;
    var rows = b ? b.rows : 8, cols = b ? b.cols : 8;
    return { x: ((c + 0.5) / cols) * 100, y: ((r + 0.5) / rows) * 100 };
  };

  A.sparksAt = function (r, c, type, count) {
    if (!global.BaklavaFX) return;
    global.BaklavaFX.burst(r, c, type, count ? Math.min(3, 0.6 + count / 6) : 1);
  };

  A.floatText = function (r, c, text, size, cls) {
    var pos = A.tileCenter(r, c);
    var f = document.createElement('span');
    f.className = 'float-score' + (cls ? ' ' + cls : '');
    f.textContent = text;
    f.style.left = pos.x + '%';
    f.style.top = pos.y + '%';
    if (size) f.style.fontSize = size;
    A.el.board.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 900);
  };

  A.setComboLabel = function (text, level) {
    var el = A.el.combo;
    if (!el) return;
    if (!text) { el.classList.remove('show', 'hot', 'mega'); return; }
    el.textContent = text;
    el.classList.toggle('hot', level >= 3 && level < 5);
    el.classList.toggle('mega', level >= 5);
    /* her kademede zıplayarak yeniden girsin */
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(A._comboT);
    A._comboT = setTimeout(function () { el.classList.remove('show'); }, 1600);
  };

  /* Tahta sarsıntısı: 1 hafif · 2 orta · 3 büyük kombin */
  A.boardShake = function (power) {
    var b = A.el.board;
    if (!b) return;
    var p = Math.max(1, Math.min(3, power || 1));
    b.classList.remove('shake-1', 'shake-2', 'shake-3');
    void b.offsetWidth;
    b.classList.add('shake-' + p);
    clearTimeout(A._shakeT);
    A._shakeT = setTimeout(function () { b.classList.remove('shake-1', 'shake-2', 'shake-3'); }, 540);
  };

  /* Ekran okuyucuya duyuru. Görsel toast'tan bağımsızdır: ses açık/kapalı
     fark etmez, VoiceOver kullanıcısı da oyunu takip edebilir. */
  A.announce = function (msg) {
    if (!msg) return;
    var el = A.$('srStatus');
    if (!el) return;
    /* aynı metin tekrar duyurulsun diye önce boşalt */
    el.textContent = '';
    setTimeout(function () { el.textContent = msg; }, 30);
  };

  A.toast = function (msg, ms) {
    var el = A.el.toast;
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(A._toastT);
    A._toastT = setTimeout(function () { el.classList.remove('show'); }, ms || 2200);
  };

  /* ---------------------------------------------------------------- HUD */
  /* Kalp dizisi: dolu/boş kalpler, can sayısıyla birlikte */
  A.renderHearts = function (el, n) {
    if (!el) return;
    var html = '';
    for (var i = 0; i < A.MAX_LIVES; i++) {
      html += '<span class="heart' + (i < n ? ' full' : '') + '" aria-hidden="true">' +
        (i < n ? '♥' : '♡') + '</span>';
    }
    el.innerHTML = html;
  };

  A.updateChrome = function () {
    var s = A.state;
    var lives = A.$('livesVal');
    var livesG = A.$('livesValGame');
    if (lives) lives.textContent = s.lives;
    if (livesG) livesG.textContent = s.lives;
    A.renderHearts(A.$('heartRow'), s.lives);
    A.renderHearts(A.$('heartRowGame'), s.lives);
    var coins = A.$('coinsVal');
    if (coins) coins.textContent = A.fmt(s.coins);
    var coinsG = A.$('coinsValGame');
    if (coinsG) coinsG.textContent = A.fmt(s.coins);
    var cd = A.lifeCountdown();
    var lt = A.$('lifeTimer');
    var ltg = A.$('lifeTimerGame');
    if (lt) lt.textContent = cd;
    if (ltg) ltg.textContent = cd;
    var st = A.$('starsVal');
    if (st) {
      var total = 0;
      Object.keys(s.stars).forEach(function (key) { total += s.stars[key] || 0; });
      s.totalStars = total;
      st.textContent = total;
    }
    var pc = A.$('pcLevel');
    if (pc) pc.textContent = Math.min(D.maxLevel, s.unlocked);

    /* hesap/senkron durumu profil rozetinde */
    var chip = A.$('profileChip');
    if (chip && global.BaklavaSave) {
      var st = global.BaklavaSave.status();
      chip.classList.toggle('has-sync', !!st.signedIn);
      chip.classList.toggle('offline', st.cloud === 'offline');
      chip.title = st.signedIn
        ? 'Hesap: ' + (st.code || 'bağlı') + ' · ' + (st.cloud === 'ok' ? 'eşitlendi' : 'bekliyor')
        : 'Hesap aç / giriş yap';
    }
    var dg = A.$('dailyBtn');
    if (dg) {
      if (A.Meta && A.Meta.calendarDue) {
        dg.classList.toggle('has-dot', A.Meta.calendarDue());
      } else {
        var today = new Date();
        var key = today.getFullYear() + '-' + (today.getMonth() + 1) + '-' + today.getDate();
        dg.classList.toggle('has-dot', s.dailyGift !== key);
      }
    }
    /* görev düğmesinde alınacak ödül varsa nokta */
    if (A.refreshDailyDot) A.refreshDailyDot();
  };

  A.updateHUD = function () {
    var s = A.state, cfg = s.cfg;
    if (!cfg) return;

    var lvl = A.$('hudLevel');
    if (lvl) lvl.textContent = cfg.number;
    var medal = A.$('hudMedal');
    if (medal) medal.classList.toggle('is-hard', !!(cfg.hard || cfg.boss));
    var hardEl = A.$('hudHard');
    if (hardEl) {
      hardEl.hidden = !(cfg.hard || cfg.boss);
      hardEl.textContent = cfg.boss ? '♛ Patron' : '☠ Zor';
    }
    var nm = A.$('hudName');
    if (nm) {
      var cleanName = (cfg.hard ? cfg.name.replace(/\s*·\s*Kurukafa$/, '') : cfg.name);
      nm.textContent = cleanName;
      /* uzun adlar kırpılmasın: sığmazsa yazı bir kademe küçülür */
      nm.classList.toggle('long', cleanName.length > 16);
      nm.classList.toggle('xlong', cleanName.length > 22);
    }
    var sc = A.$('scoreVal');
    if (sc) {
      if (A._shownScore == null) {
        /* yeni tahta: sayaç doğrudan başlangıç puanına oturur */
        A._shownScore = s.score;
        A._lastScore = s.score;
        sc.textContent = A.fmt(s.score);
      }
      var prevShown = A._shownScore;
      if (s.score !== prevShown) {
        /* puan sayacı hedefe kısa bir yumuşama ile akar (hızlı ama okunur) */
        A._shownScore = s.score;
        if (A._scoreRaf) { global.cancelAnimationFrame(A._scoreRaf); A._scoreRaf = 0; }
        if (s.score < prevShown || !global.requestAnimationFrame) {
          sc.textContent = A.fmt(s.score);
        } else {
          var from = prevShown, to = s.score, t0 = 0;
          var tickScore = function (now) {
            if (!t0) t0 = now;
            var k = Math.min(1, (now - t0) / 260);
            var e = 1 - Math.pow(1 - k, 3);
            var cur = Math.round(from + (to - from) * e);
            sc.textContent = A.fmt(k >= 1 ? to : cur);
            if (k < 1) A._scoreRaf = global.requestAnimationFrame(tickScore);
            else A._scoreRaf = 0;
          };
          A._scoreRaf = global.requestAnimationFrame(tickScore);
        }
        if (s.score > (A._lastScore || 0)) {
          sc.classList.remove('bump');
          void sc.offsetWidth;
          sc.classList.add('bump');
        }
        A._lastScore = s.score;
      }
    }

    /* Puan hedefi yalnızca bölüm tanımında "puan" hedefi varsa gösterilir.
       İlerleme çubuğu ise 3 yıldız ölçeğine (stars[2]) göre akar ve
       üzerinde 1★ / 2★ / 3★ eşik işaretçileri yer alır. */
    var wantScore = false;
    var glist = cfg.goalList || [];
    for (var gi = 0; gi < glist.length; gi++) {
      if (glist[gi].type === 'score') { wantScore = true; break; }
    }
    /* Şenlik çarpanı rozeti: ilk 20 bölümde puanlar katsayıyla gelir */
    var boostEl = A.$('scoreBoost');
    if (boostEl) {
      var bm = (!cfg.bonus && !cfg.challenge && cfg.boost > 1) ? cfg.boost : 1;
      if (bm > 1) {
        boostEl.hidden = false;
        var bt = '×' + String(bm).replace('.', ',');
        if (boostEl.dataset.mult !== bt) {
          boostEl.dataset.mult = bt;
          boostEl.innerHTML = '<span aria-hidden="true">' + bt + '</span><i>Şenlik</i>';
          boostEl.setAttribute('title', 'Şenlik çarpanı: bu bölümde kazandığın her puan ' + bt + ' katına çıkar.');
        }
      } else {
        boostEl.hidden = true;
        boostEl.dataset.mult = '';
      }
    }
    var bar = A.$('scoreBar');
    var sc2 = A.$('scoreSub');
    var prog = A.$('scoreProgress');
    var starsArr = cfg.stars || [cfg.target, Math.round(cfg.target * 1.25), Math.round(cfg.target * 1.55)];
    var top = starsArr[2] || cfg.target || 1;
    var pct = A.clamp((s.score / top) * 100, 0, 100);
    if (bar) bar.style.width = pct + '%';
    if (prog) prog.setAttribute('aria-valuenow', String(Math.round(pct)));
    if (wantScore) {
      if (sc2) sc2.textContent = 'Hedef: ' + A.fmt(cfg.target);
    } else {
      var got = 0;
      if (s.score >= starsArr[0]) got = 1;
      if (s.score >= starsArr[1]) got = 2;
      if (s.score >= starsArr[2]) got = 3;
      if (sc2) sc2.textContent = '★'.repeat(got) + '☆'.repeat(3 - got) + '  ' + A.fmt(s.score);
    }
    var starBox = A.$('scoreStars');
    if (starBox) {
      var marks = starBox.querySelectorAll('.ps-mark');
      for (var si = 0; si < marks.length && si < 3; si++) {
        var pos = A.clamp((starsArr[si] / top) * 100, 8, 100);
        marks[si].style.left = pos + '%';
        var wasOn = marks[si].classList.contains('on');
        var nowOn = s.score >= starsArr[si];
        marks[si].classList.toggle('on', nowOn);
        /* yıldız kazanıldığı anda bir kez zıplar (kutlama) */
        if (nowOn && !wasOn && s.score > 0) {
          marks[si].classList.remove('pop');
          void marks[si].offsetWidth;
          marks[si].classList.add('pop');
          setTimeout(function (el) { return function () { el.classList.remove('pop'); }; }(marks[si]), 820);
        }
      }
    }

    /* Şenlik Ateşi barı: dolar ya da yanıkken kalan ×2 hamlesini gösterir */
    var feverBar = A.$('feverBar');
    if (feverBar) {
      var needF = A.FEVER_NEED || 36;
      var fMoves = Math.max(0, s.feverMoves || 0);
      var fRaw = fMoves > 0 ? 100 : ((s.fever || 0) / needF) * 100;
      var fPct = Math.round(A.clamp(fRaw, 0, 100));
      feverBar.classList.toggle('on', fMoves > 0);
      feverBar.classList.toggle('hot', fMoves === 0 && fRaw >= 75);
      feverBar.setAttribute('aria-valuenow', String(fPct));
      feverBar.setAttribute('aria-valuetext', fMoves > 0
        ? ('Şenlik Ateşi yanıyor: ' + fMoves + ' hamle puanlar iki katı')
        : ('Şenlik Ateşi %' + fPct));
      var fFill = A.$('feverFill');
      if (fFill) fFill.style.width = fPct + '%';
      var fTxt = A.$('feverTxt');
      if (fTxt) {
        var fKey = fMoves > 0 ? 'on:' + fMoves : 'idle';
        if (fTxt.dataset.k !== fKey) {
          fTxt.dataset.k = fKey;
          fTxt.innerHTML = fMoves > 0
            ? '<b>Ateş ×' + (A.FEVER_MULT || 2) + '</b><i>' + fMoves + ' hamle</i>'
            : '<b>Şenlik Ateşi</b><i data-pct="1">' + fPct + '%</i>';
        } else if (fMoves === 0) {
          var pctEl = fTxt.querySelector('i[data-pct]');
          if (pctEl) pctEl.textContent = fPct + '%';
        }
      }
      var sbNode = feverBar.closest ? feverBar.closest('.score-block') : null;
      if (sbNode) sbNode.classList.toggle('fever-on', fMoves > 0);
    }

    var moves = A.$('movesVal');
    var movesLabel = A.$('movesLabel');
    var movesSub = A.$('movesSub');
    if (cfg.timed) {
      if (moves) moves.textContent = Math.max(0, Math.ceil(s.timeLeft));
      if (movesLabel) movesLabel.textContent = 'Süre';
      if (movesSub) movesSub.textContent = 'saniye';
    } else {
      if (moves) moves.textContent = s.moves;
      if (movesLabel) movesLabel.textContent = 'Hamle';
      if (movesSub) movesSub.textContent = 'kalan';
    }
    var card = A.$('movesCard');
    if (card) card.classList.toggle('low', !cfg.timed && s.moves <= 5);

    A.renderGoals();
  };

  A.renderGoals = function () {
    var s = A.state, cfg = s.cfg, el = A.el.goals;
    if (!el || !cfg || !s.board) return;
    var g = s.board.goals;
    var items = [];

    /* Simgeler satır içi SVG: her platformda aynı görünür. */
    var ICONS = D.goalIcons || {};

    function row(kind, label, have, need) {
      var pct = need ? A.clamp(have / need * 100, 0, 100) : 0;
      var done = need > 0 && have >= need;
      return '<li class="goal ' + (done ? 'done' : '') + '">' +
        '<span class="goal-icon ' + kind + '">' + (ICONS[kind] || '') + '</span>' +
        '<span class="goal-body"><b>' + label + '</b>' +
        '<span class="goal-count">' + Math.min(have, need || have) + (need ? '/' + need : '') + '</span>' +
        (need ? '<i class="goal-bar"><span style="width:' + pct + '%"></span></i>' : '') +
        '</span></li>';
    }

    /* Puan hedefi yukarıdaki puan bandında (ilerleme çubuğuyla) gösterilir;
       hedef çiplerinde tekrarlanmaz. Burada yalnızca ek hedefler listelenir. */
    cfg.goalList.forEach(function (goal) {
      if (goal.type === 'score') return;
      if (goal.type === 'jelly') {
        items.push(row('jelly', 'Buzlu', goal.count - g.jelly, goal.count));
      } else if (goal.type === 'chain') {
        items.push(row('chain', 'Zincir', goal.count - g.chain, goal.count));
      } else if (goal.type === 'caramel') {
        items.push(row('caramel', 'Karamel', goal.count - g.caramel, goal.count));
      } else if (goal.type === 'rock') {
        items.push(row('rock', 'Kaya', goal.count - g.rock, goal.count));
      } else if (goal.type === 'ingredient') {
        var left = (s.ingredientsLeft != null ? s.ingredientsLeft : goal.count);
        items.push(row('ingredient', 'Kaymak', goal.count - left, goal.count));
      }
    });

    /* Tatlı siparişi: Günün Meydan Okuması'nda belirli tatlının toplanması */
    if (cfg.order && cfg.order.count) {
      var sw = D.sweets[cfg.order.type];
      if (sw) {
        var have = Math.min(cfg.order.count, s.orderHave || 0);
        var pct = Math.round(have / cfg.order.count * 92);   /* %92'ye kadar ilerler; bitince hedef tamamlanır */
        var doneOrd = have >= cfg.order.count;
        items.push('<li class="goal sweet' + (doneOrd ? ' done' : '') + '">' +
          '<span class="goal-icon sweet" style="color:#a9781f">' +
            '<img src="assets/sweets/' + sw.photo + '.png" alt="" width="18" height="18">' +
          '</span>' +
          '<span class="goal-body"><b>Sipariş · ' + sw.short + '</b>' +
          '<span class="goal-count">' + have + '/' + cfg.order.count + '</span>' +
          '<i class="goal-bar"><span style="width:' + Math.min(100, doneOrd ? 100 : pct) + '%"></span></i>' +
          '</span></li>');
      }
    }

    el.innerHTML = items.join('');
    /* Yalnızca puan hedefi olan bölümlerde hedef çipi kalmaz: satır daralır
       ve tahtaya daha çok yer kalır. */
    var rail = el.parentNode;
    if (rail && rail.classList) {
      rail.classList.toggle('no-goals', items.length === 0);
      /* 1–2 hedefte ad görünür; 3+ hedefte dar ekranda yalnız simge kalır */
      rail.classList.toggle('many-goals', items.length >= 3);
    }
  };

  A.setQuote = function () {
    var q = A.$('quoteText');
    if (!q) return;
    var pool = D.quotes.slice();
    /* bulunduğun diyarın hikâye öğüdü de havuza katılır */
    if (D.story) {
      var r = D.regionOf(A.state.unlocked || 1);
      var ch = D.story.chapters[(r.index || 1) - 1];
      if (ch && ch.quote) pool.push('"' + ch.quote + '"');
    }
    q.textContent = A.pick(pool);
  };

  /* --------------------------------------------------------------- joker */
  A.renderBoosters = function () {
    var el = A.el.boosters;
    if (!el) return;
    var s = A.state;
    el.innerHTML = D.boosters.map(function (b) {
      var n = s.inventory[b.id] || 0;
      var isAd = b.id === 'kahve5';
      var cls = 'booster';
      if (isAd) cls += ' is-ad';
      else if (n <= 0) cls += ' is-empty';
      var badge = isAd ? '+5' : (n > 0 ? n : '+');
      return '<button class="' + cls + '" data-booster="' + b.id + '" type="button"' +
          ' aria-label="' + b.name + (isAd ? '' : ' — ' + n + ' adet') + '"' +
          ' title="' + b.name + ' · ' + b.desc + '">' +
        '<span class="booster-plate">' +
          '<span class="booster-icon" aria-hidden="true">' + b.icon + '</span>' +
          '<span class="booster-count">' + badge + '</span>' +
        '</span>' +
        '<span class="booster-name">' + b.short + '</span>' +
        '</button>';
    }).join('');

    Array.prototype.forEach.call(el.querySelectorAll('.booster'), function (btn) {
      btn.addEventListener('click', function () {
        A.onBoosterClick(btn.dataset.booster);
      });
    });
    A.markBoosterMode();
  };

  A.markBoosterMode = function () {
    if (!A.el.boosters) return;
    Array.prototype.forEach.call(A.el.boosters.querySelectorAll('.booster'), function (btn) {
      btn.classList.toggle('active', A.state.boosterMode === btn.dataset.booster);
    });
    var hint = A.$('boosterHint');
    if (hint) {
      if (A.state.boosterMode) {
        var b = D.boosters.filter(function (x) { return x.id === A.state.boosterMode; })[0];
        hint.textContent = b ? b.desc + ' — tahtada bir yer seç.' : '';
        hint.classList.add('show');
      } else hint.classList.remove('show');
    }
  };

  /* game.js bu fonksiyonu doldurur */
  A.onBoosterClick = function () {};

  /* -------------------------------------------------------------- modal */
  /* Menü başlığı rozeti: Phosphor simgesi altın madalyon içinde */
  A.menuBadge = function (name, variant) {
    var UI = global.BaklavaUI;
    if (!UI || !UI.has(name)) return '';
    return '<span class="menu-badge' + (variant ? ' ' + variant : '') + '" aria-hidden="true">' +
      UI.icon(name) + '</span>';
  };

  /* Reklam pencereleri dışında her modal: sağ üstte kapatma düğmesi,
     karartılmış zemine dokunma ve Esc ile kapanma. */
  A.openModal = function (html, cls) {
    if (!A.el.overlay) return;
    var classes = cls || '';
    var locked = /(^|\s)ad(\s|$)/.test(classes);
    if (!locked) {
      var UI = global.BaklavaUI;
      var x = UI ? UI.icon('close') : '×';
      html = '<button class="modal-x" type="button" aria-label="Kapat" title="Kapat">' + x + '</button>' + html;
      if (html.indexOf('menu-badge') !== -1) classes += ' has-badge';
    }
    A.el.modal.className = 'modal' + (classes ? ' ' + classes : '');
    A.el.modal.innerHTML = html;
    A.el.overlay.hidden = false;
    if (!locked) {
      var btn = A.el.modal.querySelector('.modal-x');
      if (btn) btn.addEventListener('click', function () { A.closeModal(); });
    }
  };

  A.closeModal = function () {
    if (!A.el.overlay) return;
    A.el.overlay.hidden = true;
    A.el.modal.innerHTML = '';
  };

  A.bindModal = function (id, fn) {
    var el = A.el.modal.querySelector('#' + id);
    if (el) el.addEventListener('click', fn);
  };

  (function modalDismiss() {
    var bd = document.querySelector('.overlay-backdrop');
    function lockedOpen() {
      if (!A.el.overlay || A.el.overlay.hidden) return true;
      var c = (A.el.modal && A.el.modal.className) || '';
      return /(^|\s)ad(\s|$)/.test(c);
    }
    if (bd) bd.addEventListener('click', function () {
      if (!lockedOpen()) A.closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !lockedOpen()) A.closeModal();
    });
  })();

  /* ---------------------------------------------------------- gül yaprakları */
  A.initPetals = function () {
    var wrap = A.$('petals');
    if (!wrap || wrap.childNodes.length) return;
    for (var i = 0; i < 14; i++) {
      var p = document.createElement('span');
      p.className = 'petal';
      p.style.left = Math.random() * 100 + '%';
      p.style.animationDuration = (14 + Math.random() * 12) + 's';
      p.style.animationDelay = (-Math.random() * 20) + 's';
      p.style.setProperty('--drift', (Math.random() * 160 - 80) + 'px');
      p.style.opacity = 0.2 + Math.random() * 0.3;
      p.style.transform = 'scale(' + (0.6 + Math.random() * 0.9) + ')';
      wrap.appendChild(p);
    }
  };
  /* ---------------------------------------------------------- ekranlar */
  A.showScreen = function (name) {
    A.state.view = name;
    if (A.el.mapScreen) A.el.mapScreen.hidden = name !== 'map';
    if (A.el.gameScreen) A.el.gameScreen.hidden = name !== 'game';
    document.body.classList.toggle('in-game', name === 'game');
    document.body.classList.toggle('baklava-map-page', name === 'map');
    document.documentElement.classList.toggle('baklava-map-page', name === 'map');
  };

  A.redrawMap = function () {
    if (A.Map) A.Map.render();
  };

  global.BaklavaApp = A;
})(window);
