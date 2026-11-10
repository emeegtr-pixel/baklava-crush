/* ==========================================================================
   Baklava Crush — AdMob köprüsü (iOS / Android, Capacitor)
   ---------------------------------------------------------------------------
   Web'de bu dosya sessizce devre dışıdır; hiçbir hata üretmez.
   Native kabukta (@capacitor-community/admob) ödüllü reklamları yönetir.

   Öncelik sırası (js/ads.js içinde):
     1) Native AdMob  → bu dosya
     2) Web AdSense   → js/adsense.js
     3) Saray sahnesi → js/ads.js (her zaman çalışan yedek)

   ATT (App Tracking Transparency): iOS 14.5+ için zorunlu. Kullanıcı izin
   vermezse reklam yine gösterilir, yalnızca kişiselleştirilmez.

   KURULUM
     1) npm install
     2) js/ads-mobile-config.js içine AdMob birim kimliklerini yaz
     3) npm run ios:sync
   ========================================================================== */
(function (global) {
  'use strict';

  var conf = global.BAKLAVA_ADS_MOBILE || {};
  var NET = {};

  var plugin = null;          /* yüklenen AdMob eklentisi */
  var loadState = 'idle';     /* idle | loading | ready | failed */
  var initialized = false;
  var lastAt = 0;

  function isNative() {
    var C = global.Capacitor;
    return !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
  }

  function platform() {
    var C = global.Capacitor;
    try { return C && C.getPlatform ? C.getPlatform() : 'web'; } catch (e) { return 'web'; }
  }

  function unitFor(kind) {
    var units = conf.units || {};
    if (kind === 'life' || kind === 'moves') return units.rewarded || '';
    if (kind === 'banner') return units.banner || '';
    if (kind === 'interstitial') return units.interstitial || '';
    return '';
  }

  function configured() {
    return !!conf.enabled && !!unitFor('rewarded') && !!(conf.appId || '').trim();
  }

  /* ------------------------------------------------------------- eklenti */
  function loadPlugin() {
    if (loadState === 'ready') return Promise.resolve(plugin);
    if (loadState === 'loading') return pendingPromise || Promise.reject(new Error('loading'));
    loadState = 'loading';

    /* Capacitor eklentisi global olarak kayıtlıdır */
    var P = global.CapacitorAdMob || global.AdMob ||
      (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.AdMob);

    if (!P) {
      loadState = 'failed';
      return Promise.reject(new Error('admob-plugin-missing'));
    }
    plugin = P;
    loadState = 'ready';
    return Promise.resolve(plugin);
  }
  var pendingPromise = null;

  function init() {
    if (initialized) return Promise.resolve(true);
    return loadPlugin().then(function (P) {
      var opts = { initializeForTesting: !!conf.testMode };
      if (conf.appId && platform() === 'android') opts.androidAppId = conf.appId;
      if (conf.appId && platform() === 'ios') opts.iosAppId = conf.appId;

      var p = P.initialize ? P.initialize(opts) : Promise.resolve();
      return Promise.resolve(p).then(function () {
        initialized = true;
        bindEvents(P);
        return true;
      });
    }).catch(function () { return false; });
  }

  /* ---------------------------------------------------------------- ATT */
  function requestTracking() {
    if (platform() !== 'ios') return Promise.resolve('not-ios');
    return loadPlugin().then(function (P) {
      if (!P.requestTrackingAuthorization) return 'unsupported';
      return P.requestTrackingAuthorization().then(function (status) {
        /* 3 = authorized, 2 = denied, 1 = restricted, 0 = notDetermined */
        return status;
      });
    }).catch(function () { return 'error'; });
  }

  /* ------------------------------------------------------------ ödüllü */
  var rewardHandlers = null;

  function bindEvents(P) {
    if (!P.addListener) return;
    try {
      P.addListener('onRewarded', function (reward) {
        if (rewardHandlers && rewardHandlers.onEarned) {
          rewardHandlers.onEarned(reward || {});
        }
      });
      P.addListener('onRewardedDismissed', function () {
        if (!rewardHandlers) return;
        var h = rewardHandlers;
        rewardHandlers = null;
        if (!h.earned) h.onFail('dismissed');
      });
      P.addListener('onRewardedFailedToShow', function (err) {
        if (!rewardHandlers) return;
        var h = rewardHandlers;
        rewardHandlers = null;
        h.onFail((err && err.message) || 'failed-to-show');
      });
      P.addListener('onRewardedFailedToLoad', function (err) {
        if (!rewardHandlers) return;
        var h = rewardHandlers;
        rewardHandlers = null;
        h.onFail((err && err.message) || 'failed-to-load');
      });
    } catch (e) { /* yoksay */ }
  }

  function showReward(opts) {
    opts = opts || {};
    var onReward = typeof opts.onReward === 'function' ? opts.onReward : function () {};
    var onFail = typeof opts.onFail === 'function' ? opts.onFail : function () {};

    /* reklam arası minimum süre (App Store: spam sayılmamalı) */
    var gapMs = (conf.minGapSeconds || 45) * 1000;
    if (lastAt && Date.now() - lastAt < gapMs) {
      onFail('too-soon');
      return false;
    }

    if (!initialized || !plugin) {
      init().then(function (ok) {
        if (!ok) { onFail('not-ready'); return; }
        fire();
      });
      return true;
    }
    fire();
    return true;

    function fire() {
      var P = plugin;
      var unitId = unitFor(opts.kind || 'rewarded');
      if (!unitId) { onFail('no-unit'); return; }

      var settled = false;
      rewardHandlers = {
        earned: false,
        onEarned: function (reward) {
          if (settled) return;
          settled = true;
          rewardHandlers.earned = true;
          lastAt = Date.now();
          if (typeof opts.onBeforeReward === 'function') opts.onBeforeReward(reward);
          /* ödül hemen verilir; kapatma olayı geldiğinde tekrar verilmez */
          onReward(reward);
        },
        onFail: function (reason) {
          if (settled) return;
          settled = true;
          onFail(reason);
        }
      };

      var prep = P.prepareRewardAd ? P.prepareRewardAd({ adId: unitId }) : Promise.resolve();
      Promise.resolve(prep)
        .then(function () { return P.showRewardAd ? P.showRewardAd() : null; })
        .catch(function (err) {
          if (settled) return;
          settled = true;
          rewardHandlers = null;
          onFail((err && err.message) || 'prepare-failed');
        });

      /* emniyet: 90 sn içinde hiçbir olay gelmezse serbest bırak */
      setTimeout(function () {
        if (settled) return;
        settled = true;
        rewardHandlers = null;
        onFail('timeout');
      }, 90000);
    }
  }

  /* ------------------------------------------------------------ banner */
  function showBanner(adPosition) {
    if (!initialized) return Promise.resolve(false);
    var unitId = unitFor('banner');
    if (!unitId) return Promise.resolve(false);
    return loadPlugin().then(function (P) {
      if (!P.showBanner) return false;
      return P.showBanner({
        adId: unitId,
        position: adPosition || (P.BannerAdPosition && P.BannerAdPosition.BOTTOM_CENTER),
        margin: 0
      }).then(function () { return true; }).catch(function () { return false; });
    }).catch(function () { return false; });
  }

  function hideBanner() {
    if (!initialized || !plugin || !plugin.hideBanner) return Promise.resolve();
    return Promise.resolve(plugin.hideBanner()).catch(function () {});
  }

  /* --------------------------------------------------------------- API */
  NET.isNative = isNative;
  NET.platform = platform;
  NET.ready = function () { return isNative() && configured() && initialized; };
  NET.configured = configured;
  NET.init = init;
  NET.requestTracking = requestTracking;
  NET.showReward = showReward;
  NET.showBanner = showBanner;
  NET.hideBanner = hideBanner;
  NET.ensureConsent = function () {
    /* Native tarafta rıza, ATT + App Store gizlilik beyanıyla yönetilir.
       İlk reklamdan önce ATT isteği bir kez tetiklenir. */
    if (platform() !== 'ios') return true;
    if (NET._attAsked) return true;
    NET._attAsked = true;
    requestTracking();
    return true;
  };
  NET.status = function () {
    return {
      native: isNative(),
      platform: platform(),
      configured: configured(),
      enabled: !!conf.enabled,
      plugin: loadState,
      initialized: initialized,
      testMode: !!conf.testMode,
      lastBreakAgoSec: lastAt ? Math.round((Date.now() - lastAt) / 1000) : null
    };
  };

  global.BaklavaAdMob = NET;

  /* native kabukta açılışta hazırla */
  if (isNative()) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        if (configured()) init();
      });
    } else if (configured()) {
      init();
    }
  }
})(window);
