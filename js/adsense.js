/* ==========================================================================
   Baklava Crush — reklam ağı köprüsü (Google AdSense / Ad Placement API)
   ---------------------------------------------------------------------------
   • Reklamlar YALNIZCA js/adsense-config.js içinde enabled=true ve client
     gerçek bir pub ID olduğunda istenir. Aksi halde oyun kendi sahnesini
     oynatır (js/ads.js) — yani hiçbir durumda oyun kilitlenmez.
   • Ödüllü reklam: Ad Placement API (H5 oyunları) "reward" tipi.
   • Onay (consent): AB/EEA için reklam betiği ancak kullanıcı kabul ederse
     yüklenir. Karar localStorage'da tutulur.
   • Yayıncı tarafında kullanılan arayüz:  BaklavaAdNetwork
       ready()                     → ağ istenebilir mi
       ensureConsent()             → gerekirse onay bandını gösterir
       showReward(opts)            → ödüllü reklam; başarılıysa opts.onReward()
       mountSlots(root)            → sayfa içi banner alanlarını doldurur
       status()                    → teşhis bilgisi
   ========================================================================== */
(function (global) {
  'use strict';

  var cfg = global.BAKLAVA_ADS || {};
  var CONSENT_KEY = 'baklavaCrash.consent';
  var SCRIPT_ID = 'baklava-adsense';

  var scriptState = 'idle';     /* idle | loading | loaded | failed */
  var preloadRegistered = false;
  var lastBreakAt = 0;
  var NET = {};

  function client() { return String(cfg.client || ''); }

  function configured() {
    var c = client();
    if (!/^ca-pub-\d{16}$/.test(c)) return false;
    /* şablon değeri (tümü sıfır) gerçek yayıncı sayılmaz */
    if (/^ca-pub-0{16}$/.test(c)) return false;
    return true;
  }

  function active() {
    return !!cfg.enabled && configured() && !cfg.testMode;
  }

  /* ------------------------------------------------------------- onay */
  function consent() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }

  function setConsent(v) {
    try { localStorage.setItem(CONSENT_KEY, v); } catch (e) { /* yoksay */ }
  }

  function consentBanner() {
    if (document.getElementById('consentBar')) return;
    var bar = document.createElement('div');
    bar.id = 'consentBar';
    bar.className = 'consent-bar';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', 'Çerez izni');
    bar.innerHTML =
      '<p>Bu oyun ücretsiz kalsın diye reklam gösteriyoruz. Reklamlar ' +
      'kişiselleştirilmiş olabilir; tercihini istediğin zaman değiştirebilirsin. ' +
      'Ayrıntılar: <a href="/privacy.html">Gizlilik Politikası</a>.</p>' +
      '<div class="consent-actions">' +
        '<button type="button" class="btn small" id="consentYes">Kabul et</button>' +
        '<button type="button" class="btn soft small" id="consentNo">Reddet</button>' +
      '</div>';
    document.body.appendChild(bar);
    var done = function (v) {
      setConsent(v);
      bar.parentNode && bar.parentNode.removeChild(bar);
      if (v === 'granted') loadScript();
    };
    document.getElementById('consentYes').addEventListener('click', function () { done('granted'); });
    document.getElementById('consentNo').addEventListener('click', function () { done('denied'); });
  }

  function ensureConsent() {
    var c = consent();
    if (c === 'granted') { loadScript(); return true; }
    if (c === 'denied') return false;
    consentBanner();
    return false;
  }

  /* ------------------------------------------------------- reklam betiği */
  function loadScript() {
    if (scriptState === 'loaded' || scriptState === 'loading') return;
    if (!active() || consent() !== 'granted') return;
    if (document.getElementById(SCRIPT_ID)) { scriptState = 'loading'; return; }

    scriptState = 'loading';
    var s = document.createElement('script');
    s.id = SCRIPT_ID;
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.setAttribute('data-ad-frequency-hint', cfg.frequencyHint || '45s');
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
      encodeURIComponent(client());
    s.onload = function () {
      scriptState = 'loaded';
      registerAdConfig();
    };
    s.onerror = function () { scriptState = 'failed'; };
    document.head.appendChild(s);
  }

  function push(o) {
    global.adsbygoogle = global.adsbygoogle || [];
    try { global.adsbygoogle.push(o); } catch (e) { /* yoksay */ }
  }

  function registerAdConfig() {
    if (preloadRegistered) return;
    preloadRegistered = true;
    try {
      push({
        preloadAdBreaks: 'on',
        sound: 'off',
        onReady: function () { /* reklam molaları hazır */ }
      });
    } catch (e) { /* yoksay */ }
  }

  /* --------------------------------------------------------- ödüllü reklam */
  function showReward(opts) {
    opts = opts || {};
    var onReward = typeof opts.onReward === 'function' ? opts.onReward : function () {};
    var onFail = typeof opts.onFail === 'function' ? opts.onFail : function () {};

    if (!active() || scriptState !== 'loaded') { onFail('unavailable'); return false; }
    if (!ensureConsent()) { onFail('consent'); return false; }

    var settled = false;
    var rewardGiven = false;
    var finish = function (ok, reason) {
      if (settled) return;
      settled = true;
      if (ok) { lastBreakAt = Date.now(); onReward(); }
      else onFail(reason || 'dismissed');
    };

    try {
      push({
        type: 'reward',
        name: opts.name || 'reward',
        beforeAd: function () {
          if (typeof opts.beforeAd === 'function') opts.beforeAd();
        },
        afterAd: function () {
          if (typeof opts.afterAd === 'function') opts.afterAd();
        },
        /* reklam hazır: oyunu duraklat ve reklamı göster */
        beforeReward: function (showAdFn) {
          try { showAdFn(); } catch (e) { finish(false, 'error'); }
        },
        adViewed: function () { rewardGiven = true; },
        adDismissed: function () { finish(false, 'dismissed'); },
        adBreakDone: function (info) {
          var st = info && info.breakStatus;
          if (rewardGiven && (st === 'viewed' || st === 'other')) finish(true);
          else finish(false, st || 'unknown');
        }
      });
      /* emniyet: 45 sn içinde hiçbir geri çağrı gelmezse serbest bırak */
      setTimeout(function () { if (!settled) finish(false, 'timeout'); }, 45000);
      return true;
    } catch (e) {
      finish(false, 'error');
      return false;
    }
  }

  /* ------------------------------------------------------- sayfa içi reklam */
  function mountSlots(root) {
    if (!active() || !cfg.useOnPageSlots) return 0;
    var slot = (cfg.slots && cfg.slots.banner) || '';
    if (!slot) return 0;
    if (consent() !== 'granted') return 0;
    loadScript();

    var host = root || document;
    var slots = host.querySelectorAll('.ad-slot:not([data-filled])');
    var n = 0;
    Array.prototype.forEach.call(slots, function (el) {
      el.setAttribute('data-filled', '1');
      var ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.setAttribute('data-ad-client', client());
      ins.setAttribute('data-ad-slot', slot);
      ins.setAttribute('data-ad-format', 'auto');
      ins.setAttribute('data-full-width-responsive', 'true');
      el.appendChild(ins);
      try { push({}); n++; } catch (e) { /* yoksay */ }
    });
    return n;
  }

  NET.ready = function () { return active() && scriptState === 'loaded'; };
  NET.configured = configured;
  NET.active = active;
  NET.ensureConsent = ensureConsent;
  NET.loadScript = loadScript;
  NET.showReward = showReward;
  NET.mountSlots = mountSlots;
  NET.status = function () {
    return {
      enabled: !!cfg.enabled, configured: configured(), testMode: !!cfg.testMode,
      active: active(), script: scriptState, consent: consent(),
      lastBreakAgoSec: lastBreakAt ? Math.round((Date.now() - lastBreakAt) / 1000) : null
    };
  };

  global.BaklavaAdNetwork = NET;

  /* sayfa açılışında onay varsa betiği hazırla */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      if (consent() === 'granted') loadScript();
    });
  } else if (consent() === 'granted') {
    loadScript();
  }
})(window);
