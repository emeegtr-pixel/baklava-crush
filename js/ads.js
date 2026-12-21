/* ==========================================================================
   Baklava Crush — ödüllü reklam (rewarded ads) modülü
   ---------------------------------------------------------------------------
   Gerçek bir reklam ağı olmadığı için 30 saniyelik "saray reklamı" sahnesi
   oynatılır; süre bitince ödül (1 can ya da +3 hamle) hesaba eklenir.
   Günlük can hakkı 10'dur ve tarihle birlikte saklanır.
   Test için:  ?adSecs=5  (3–60 sn arası)
   ========================================================================== */
(function (global) {
  'use strict';

  var A = global.BaklavaApp;
  var Ads = {};
  var LIFE_LIMIT = 10;
  var DEFAULT_SECONDS = 30;

  var timer = null;
  var busy = false;
  var remaining = 0;

  /* Reklam yaratıcıları — saray temalı sahte kampanyalar */
  var CREATIVES = [
    { glyph: '🫖', brand: 'SARAY ŞERBETİ', title: 'Her yudumda asırlık lezzet', note: 'Gül, tarçın ve bal' },
    { glyph: '🥮', brand: 'ALTIN TEPSİ BAKLAVA', title: 'Kırk kat yufka, bir dilim mutluluk', note: 'Antep fıstığıyla' },
    { glyph: '🍬', brand: 'SARAY LOKUMU', title: 'Gül kokulu ikram, konuksever sofra', note: 'Isparta gülüyle' },
    { glyph: '☕', brand: 'KÖZDE KAHVE', title: 'Sohbetin en tatlı eşlikçisi', note: 'Bakır cezvede' }
  ];

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function daily() {
    var s = A.state;
    if (!s.adDaily || s.adDaily.date !== todayKey()) {
      s.adDaily = { date: todayKey(), used: 0 };
      A.save();
    }
    return s.adDaily;
  }

  function duration() {
    var raw = null;
    try {
      raw = new URLSearchParams(global.location.search).get('adSecs');
    } catch (e) { raw = null; }
    var n = raw ? parseInt(raw, 10) : DEFAULT_SECONDS;
    if (!n || isNaN(n)) n = DEFAULT_SECONDS;
    return Math.max(3, Math.min(60, n));
  }

  Ads.lifeLimit = LIFE_LIMIT;
  Ads.lifeLeft = function () { return Math.max(0, LIFE_LIMIT - daily().used); };
  Ads.canWatchLife = function () { return Ads.lifeLeft() > 0; };
  Ads.duration = duration;
  Ads.isBusy = function () { return busy; };

  /* --------------------------------------------------------------- sahne */
  function adShell(creative, total, kind, opts) {
    var timed = !!(opts && opts.timed);
    var label = kind === 'life' ? 'Yeni bir can için' : (timed ? 'Yirmi saniye daha için' : 'Üç hamle daha için');
    return '' +
      '<div class="ad-stage">' +
        '<div class="ad-top">' +
          '<span class="ad-tag">REKLAM</span>' +
          '<span class="ad-clock"><b id="adClock">' + total + '</b> sn</span>' +
        '</div>' +
        '<div class="ad-creative">' +
          '<span class="ad-glyph" aria-hidden="true">' + creative.glyph + '</span>' +
          '<span class="ad-brand">' + creative.brand + '</span>' +
          '<h3>' + creative.title + '</h3>' +
          '<p>' + creative.note + '</p>' +
        '</div>' +
        '<div class="ad-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">' +
          '<i id="adBar"></i>' +
        '</div>' +
        '<p class="ad-note">' + label + ' — ödül reklam bitince hesabına eklenir.</p>' +
        '<div class="ad-ornament" aria-hidden="true">❖ ─── ❖ ─── ❖</div>' +
      '</div>';
  }

  function doneShell(kind, rewardText, subtitle, opts) {
    var isLife = kind === 'life';
    var timed = !!(opts && opts.timed);
    return '' +
      '<div class="ad-done">' +
        '<div class="ad-burst" aria-hidden="true">' + (isLife ? '❤' : (timed ? '+20 sn' : '+3')) + '</div>' +
        '<div class="eyebrow">Ödül Hazır</div>' +
        '<h2>' + (isLife ? 'Bir Can Kazandın!' : (timed ? 'Yirmi Saniye Kazandın!' : 'Üç Hamle Kazandın!')) + '</h2>' +
        '<p class="lede">' + subtitle + '</p>' +
        '<div class="ad-reward">' + rewardText + '</div>' +
        '<div class="actions">' +
          '<button class="btn reward wide" id="adClaim">Afiyet Olsun</button>' +
        '</div>' +
      '</div>';
  }

  function clearTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function paint(total) {
    var clock = A.$('adClock');
    var bar = A.$('adBar');
    var wrap = A.el.modal && A.el.modal.querySelector('.ad-progress');
    if (clock) clock.textContent = Math.max(0, remaining);
    var pct = Math.min(100, Math.round(((total - remaining) / total) * 100));
    if (bar) bar.style.width = pct + '%';
    if (wrap) wrap.setAttribute('aria-valuenow', String(pct));
  }

  function play(kind, onDone, opts) {
    if (busy) return;
    busy = true;
    clearTimer();

    var total = duration();
    remaining = total;
    var creative = CREATIVES[Math.floor(Math.random() * CREATIVES.length)];

    A.openModal(adShell(creative, total, kind, opts), 'ad');
    A.Sound.booster();
    paint(total);

    timer = setInterval(function () {
      remaining--;
      paint(total);
      if (remaining <= 0) {
        clearTimer();
        finish(kind, onDone, opts);
      } else if (remaining <= 5) {
        A.Sound.click();
      }
    }, 1000);
  }

  function finish(kind, onDone, opts) {
    /* günlük can hakkını burada tüket */
    if (kind === 'life') {
      var d = daily();
      d.used++;
      A.save();
    }
    A.Sound.win();
    var isLife = kind === 'life';
    var timed = !!(opts && opts.timed);
    var rewardText = isLife
      ? '<b>+1</b> Can <span class="ad-hearts">❤</span>'
      : (timed
        ? '<b>+20</b> Saniye <span class="ad-hearts">✦</span>'
        : '<b>+3</b> Hamle <span class="ad-hearts">✦</span>');
    var subtitle = isLife
      ? 'Sarayın kapıları yeniden açıldı. Tatlılar seni bekliyor.'
      : (timed
        ? 'Kum saati yeniden akıyor. Acele et, tatlılar bekliyor!'
        : 'Tepsiye üç hamle daha eklendi. Şerbet bol olsun!');

    A.openModal(doneShell(kind, rewardText, subtitle, opts), 'ad done');
    A.Nida.say('reward');

    A.bindModal('adClaim', function () {
      clearTimer();
      busy = false;
      A.closeModal();
      if (typeof onDone === 'function') onDone();
    });
  }

  /* ---------------------------------------------------- gerçek reklam ağı
     Öncelik: 1) Native AdMob (iOS/Android)  2) Web AdSense  3) saray sahnesi.
     Hazır olmayan katman atlanır; oyun asla kilitlenmez. Ödül yalnızca ağ
     "reklam izlendi" derse verilir. */
  function tryNetwork(kind, onDone, opts) {
    /* 1) Native AdMob */
    var M = global.BaklavaAdMob;
    if (M && M.isNative && M.isNative() && M.configured && M.configured()) {
      if (M.ready && !M.ready()) { M.init && M.init(); }
      var mob = M.showReward({
        kind: kind,
        onReward: function () {
          busy = false;
          grantNetwork(kind, onDone);
        },
        onFail: function (reason) {
          busy = false;
          if (reason === 'dismissed') {
            A.toast('Reklam tamamlanmadı, ödül verilmedi.', 2000);
            return;
          }
          /* AdMob hazır değilse web/sahne katmanına düş */
          if (!tryWeb(kind, onDone, opts)) play(kind, onDone, opts);
        }
      });
      if (mob) return true;
    }

    /* 2) Web AdSense */
    return tryWeb(kind, onDone, opts);
  }

  function tryWeb(kind, onDone, opts) {
    var N = global.BaklavaAdNetwork;
    if (!N || !N.ready()) return false;
    if (!N.ensureConsent()) {
      A.toast('Reklam izni bekleniyor; bu tur saray sahnesi oynatılacak.', 2200);
      return false;
    }
    return !!N.showReward({
      name: 'baklava_' + kind,
      beforeAd: function () { A.Nida.stop(); },
      onReward: function () {
        busy = false;
        grantNetwork(kind, onDone);
      },
      onFail: function (reason) {
        busy = false;
        if (reason === 'dismissed') {
          A.toast('Reklam tamamlanmadı, ödül verilmedi.', 2000);
          return;
        }
        play(kind, onDone, opts);
      }
    });
  }

  /* ağdan gelen ödülü ver (sahne modalı olmadan) */
  function grantNetwork(kind, onDone) {
    if (kind === 'life') {
      var d = daily();
      d.used++;
      A.save();
    }
    A.Sound.win();
    A.Nida.say('reward');
    if (typeof onDone === 'function') onDone();
  }

  /* --------------------------------------------------------------- API */
  Ads.rewardedLife = function (onDone) {
    if (!Ads.canWatchLife()) {
      A.toast('Bugünlük reklam hakkı doldu; yarın yenilenir.', 2200);
      return false;
    }
    if (A.state.lives >= A.MAX_LIVES) {
      A.toast('Canların dolu, maşallah!', 1600);
      return false;
    }
    if (tryNetwork('life', onDone)) return true;
    play('life', onDone);
    return true;
  };

  /* opts.timed: süreli bölümde "üç hamle" yerine "yirmi saniye" metni */
  Ads.rewardedMoves = function (onDone, opts) {
    if (tryNetwork('moves', onDone, opts)) return true;
    play('moves', onDone, opts);
    return true;
  };

  /* sayfa içi banner alanları (harita / oyun ekranı)
     • Haritada: native AdMob banner gösterilir (WebView'in altında).
     • Oyun sırasında: tahtayı kapatmaması için banner gizlenir
       (App Store 3.2.2 — reklam oyunu engellemez). */
  Ads.mountSlots = function (root) {
    var M = global.BaklavaAdMob;
    var isGameSlot = root && root.id === 'adSlotGame';

    if (M && M.isNative && M.isNative() && M.configured && M.configured()) {
      if (isGameSlot) {
        M.hideBanner && M.hideBanner();
      } else {
        M.showBanner && M.showBanner();
      }
      return 1;
    }
    if (isGameSlot) return 0;

    var N = global.BaklavaAdNetwork;
    if (!N || !N.mountSlots) return 0;
    return N.mountSlots(root);
  };

  /* Ödüllü altın: reklam sonrası 40 saray altını */
  Ads.rewardedCoins = function (onDone) {
    function grant() {
      A.addCoins(40);
      A.Sound.reward();
      A.Nida.say('reward');
      if (typeof onDone === 'function') onDone();
    }
    var N = global.BaklavaAdNetwork;
    if (N && N.ready() && N.ensureConsent()) {
      var started = N.showReward({
        name: 'baklava_coins',
        onReward: grant,
        onFail: function (reason) {
          if (reason === 'dismissed') {
            A.toast('Reklam tamamlanmadı, ödül verilmedi.', 2000);
            return;
          }
          grant();
        }
      });
      if (started) return true;
    }
    /* ağ yoksa: sahne yerine doğrudan ikram (altın reklamı hızlı akış) */
    grant();
    return true;
  };

  /* ---------------------------------------------------------- geçiş reklamı
     Yalnız yerel kabukta (AdMob) ve yalnız bölüm aralarında gösterilir.
     Sıklık: her 3. galibiyette bir; asla ilk 3 bölümde, eğitimde, bonus ve
     Günün Meydan Okuması'nda değil. Web'de anında onDone çağrılır. */
  Ads.interstitialEvery = 3;
  Ads.maybeInterstitial = function (onDone) {
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      if (typeof onDone === 'function') onDone();
    }
    var M = global.BaklavaAdMob;
    if (M && M.isNative && M.isNative() && M.configured && M.configured() && M.showInterstitial) {
      /* Emniyet: reklam olayı hiç gelmezse 8 sn sonra akış devam eder */
      var guard = setTimeout(finish, 8000);
      function finishOnce() { clearTimeout(guard); finish(); }
      try {
        var p = M.showInterstitial({
          onShown: finishOnce
        });
        if (p && typeof p.then === 'function') {
          p.then(function (shown) { if (!shown) finishOnce(); }, function () { finishOnce(); });
        } else {
          finishOnce();
        }
        return true;
      } catch (e) { finishOnce(); return false; }
    }
    finish();
    return false;
  };

  Ads.stop = function () {
    clearTimer();
    busy = false;
  };

  global.BaklavaAds = Ads;
})(window);
