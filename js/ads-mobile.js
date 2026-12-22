/* ==========================================================================
   Baklava Crush — AdMob köprüsü (iOS / Android, Capacitor)
   ---------------------------------------------------------------------------
   Web'de bu dosya sessizce devre dışıdır; hiçbir hata üretmez.
   Native kabukta @capacitor-community/admob (v7) ile ödüllü reklam, banner
   ve UMP (GDPR) rızasını yönetir.

   Öncelik sırası (js/ads.js içinde):
     1) Native AdMob  → bu dosya
     2) Web AdSense   → js/adsense.js
     3) Saray sahnesi → js/ads.js (her zaman çalışan yedek)

   ATT (App Tracking Transparency): iOS 14.5+ için zorunlu. Kullanıcı izin
   vermezse reklam yine gösterilir, yalnızca kişiselleştirilmez (npa: true).

   KURULUM
     1) npm install
     2) js/ads-mobile-config.js içine AdMob birim kimliklerini yaz
     3) npm run ios:sync
   ========================================================================== */
(function (global) {
  'use strict';

  var conf = global.BAKLAVA_ADS_MOBILE || {};
  var NET = {};

  var plugin = null;             /* AdMob eklentisi */
  var initialized = false;
  var initPromise = null;
  var listenersBound = false;
  var consentDone = false;
  var npa = false;               /* kişiselleştirilmemiş reklam */
  var lastAt = 0;
  var rewardedLoaded = false;
  var bannerVisible = false;
  var bannerRequested = false;

  function isNative() {
    var C = global.Capacitor;
    return !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
  }

  function platform() {
    var C = global.Capacitor;
    try { return C && C.getPlatform ? C.getPlatform() : 'web'; } catch (e) { return 'web'; }
  }

  function pluginRef() {
    var C = global.Capacitor;
    if (C && C.Plugins && C.Plugins.AdMob) return C.Plugins.AdMob;
    return global.CapacitorAdMob || global.AdMob || null;
  }

  /* Gerçek birim kimlikleri yoksa (veya test modundaysak) Google'ın resmî
     test birimleri kullanılır: gerçek reklam isteği atılmaz, hesap riske
     girmez, akışın tamamı yine çalışır. */
  function units() {
    var real = conf.units || {};
    var test = (conf.testUnits || {})[platform() === 'android' ? 'android' : 'ios'] || {};
    if (conf.testMode || !real.rewarded) return test;
    return real;
  }

  function unitFor(kind) {
    var u = units();
    if (kind === 'banner') return u.banner || '';
    if (kind === 'interstitial') return u.interstitial || '';
    return u.rewarded || '';
  }

  /* Reklam istenebilir mi? enabled kapalıysa hiçbir istek atılmaz. */
  function configured() {
    if (!conf.enabled) return false;
    return !!unitFor('rewarded');
  }

  function testing() {
    return !!conf.testMode || !(conf.units && conf.units.rewarded);
  }

  /* ------------------------------------------------------------- eklenti */
  function loadPlugin() {
    if (plugin) return Promise.resolve(plugin);
    var P = pluginRef();
    if (!P) return Promise.reject(new Error('admob-plugin-missing'));
    plugin = P;
    return Promise.resolve(plugin);
  }

  /* --------------------------------------------------------------- UMP
     AB/EEA kullanıcıları için Google onay platformu. Onay gerekiyorsa
     Google'ın kendi formu gösterilir; sonuç npa bayrağını belirler. */
  function requestConsent() {
    if (consentDone) return Promise.resolve(true);
    return loadPlugin().then(function (P) {
      if (!P.requestConsentInfo) { consentDone = true; return true; }
      return P.requestConsentInfo().then(function (info) {
        var status = (info && info.status) || '';
        if (status === 'REQUIRED' || status === 'UNKNOWN') {
          if (!P.showConsentForm) { consentDone = true; return true; }
          return P.showConsentForm().then(function (res) {
            consentDone = true;
            var canAsk = res && res.canRequestAds;
            npa = canAsk === false;
            return true;
          });
        }
        consentDone = true;
        return true;
      }).catch(function () { consentDone = true; return true; });
    });
  }

  function init() {
    if (initialized) return Promise.resolve(true);
    if (initPromise) return initPromise;

    initPromise = loadPlugin()
      .then(function (P) {
        var opts = { initializeForTesting: testing() };
        if (conf.testingDevices && conf.testingDevices.length) {
          opts.testingDevices = conf.testingDevices;
        }
        return Promise.resolve(P.initialize ? P.initialize(opts) : null)
          .then(function () {
            initialized = true;
            bindEvents(P);
            /* ilk reklamdan önce ATT + UMP */
            return askTracking(P).then(function () { return requestConsent(); });
          });
      })
      .then(function () { return true; })
      .catch(function () { initPromise = null; return false; });

    return initPromise;
  }

  /* ---------------------------------------------------------------- ATT */
  function askTracking(P) {
    if (platform() !== 'ios') return Promise.resolve(true);
    if (NET._attAsked) return Promise.resolve(true);
    NET._attAsked = true;
    if (!P.requestTrackingAuthorization) return Promise.resolve(true);
    return Promise.resolve(P.requestTrackingAuthorization())
      .then(function () {
        /* izin verilmediyse kişiselleştirilmemiş reklam istenir */
        if (P.trackingAuthorizationStatus) {
          return P.trackingAuthorizationStatus().then(function (s) {
            var status = (s && s.status) || '';
            npa = status === 'denied' || status === 'restricted';
            return true;
          }).catch(function () { return true; });
        }
        return true;
      })
      .catch(function () { npa = true; return true; });
  }

  /* ------------------------------------------------------------ ödüllü */
  var rewardHandlers = null;

  function bindEvents(P) {
    if (listenersBound || !P.addListener) return;
    listenersBound = true;

    function safe(event, fn) {
      try { P.addListener(event, fn); } catch (e) { /* yoksay */ }
    }

    /* Reklam yüklendi: ödül hazır */
    safe('onRewardedVideoAdLoaded', function () { rewardedLoaded = true; });

    /* Ödül kazanıldı: kullanıcı reklamı kapatana kadar beklenir, ekran
       reklamın arkasında değişmez. */
    safe('onRewardedVideoAdReward', function (reward) {
      rewardedLoaded = false;
      if (!rewardHandlers) return;
      rewardHandlers.earned = true;
      rewardHandlers.reward = reward || {};
    });

    safe('onRewardedVideoAdDismissed', function () {
      rewardedLoaded = false;
      var h = rewardHandlers;
      rewardHandlers = null;
      if (!h) return;
      if (h.earned) {
        h.grant(h.reward || {});
        h.finish();
      } else {
        h.fail('dismissed');
      }
    });

    safe('onRewardedVideoAdFailedToShow', function (err) {
      rewardedLoaded = false;
      var h = rewardHandlers;
      rewardHandlers = null;
      if (h) h.fail((err && err.message) || 'failed-to-show');
    });

    safe('onRewardedVideoAdFailedToLoad', function (err) {
      rewardedLoaded = false;
      var h = rewardHandlers;
      rewardHandlers = null;
      if (h) h.fail((err && err.message) || 'failed-to-load');
    });

    safe('bannerAdSizeChanged', function (size) {
      /* banner yüksekliği kadar içerik aşağı kaydırılır */
      if (global.BaklavaNative && global.BaklavaNative.setBannerSpace) {
        global.BaklavaNative.setBannerSpace((size && size.height) || 50);
      }
    });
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

    var started = false;

    function fire() {
      loadPlugin().then(function (P) {
        var unitId = unitFor('rewarded');
        if (!unitId) { onFail('no-unit'); return; }

        var settled = false;
        var timer = null;

        rewardHandlers = {
          earned: false,
          grant: function (reward) {
            if (settled) return;
            if (typeof opts.onBeforeReward === 'function') opts.onBeforeReward(reward);
            onReward(reward);
          },
          finish: function () {
            settled = true;
            if (timer) clearTimeout(timer);
            lastAt = Date.now();
            /* onReward zaten verildi; yalnızca kapanışı bildir */
            if (typeof opts.onClosed === 'function') opts.onClosed();
          },
          fail: function (reason) {
            if (settled) return;
            settled = true;
            if (timer) clearTimeout(timer);
            onFail(reason);
          }
        };

        var adOpts = { adId: unitId, isTesting: testing(), npa: !!npa };
        var prep = P.prepareRewardVideoAd ? P.prepareRewardVideoAd(adOpts) : Promise.resolve();
        Promise.resolve(prep)
          .then(function () { return P.showRewardVideoAd ? P.showRewardVideoAd() : null; })
          .catch(function (err) {
            if (settled) return;
            settled = true;
            rewardHandlers = null;
            onFail((err && err.message) || 'prepare-failed');
          });

        /* emniyet: 120 sn içinde hiçbir olay gelmezse serbest bırak */
        timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          rewardHandlers = null;
          onFail('timeout');
        }, 120000);
      }).catch(function () { onFail('not-ready'); });
    }

    if (!initialized) {
      started = true;
      init().then(function (ok) {
        if (!ok) { onFail('not-ready'); return; }
        fire();
      });
      return started;
    }

    fire();
    return true;
  }

  /* ------------------------------------------------------------ banner
     Banner yalnızca harita ekranında gösterilir; oyun sırasında tahtayı
     kapatmamak için gizlenir (App Store 3.2.2: reklam oyunu engellemez). */
  function showBanner() {
    if (!configured()) return Promise.resolve(false);
    var unitId = unitFor('banner');
    if (!unitId) return Promise.resolve(false);
    if (bannerVisible) return Promise.resolve(true);
    bannerRequested = true;

    /* Harita ilk açıldığında reklam eklentisi henüz başlatılmamış olabilir;
       banner'ı ilk gösteren çağrı init'i de tetikler (ATT + UMP rızası dahil).
       Böylece ilk ödüllü reklamı beklemeden harita banner'ı yüklenir. */
    var boot = initialized ? Promise.resolve(true) : init();
    return boot.then(function (ok) {
      if (!ok) return false;
      return loadPlugin().then(function (P) {
        if (!P.showBanner) return false;
        var pos = (P.BannerAdPosition && P.BannerAdPosition.BOTTOM_CENTER) || 'BOTTOM_CENTER';
        var size = (P.BannerAdSize && P.BannerAdSize.ADAPTIVE_BANNER) || 'ADAPTIVE_BANNER';
        return Promise.resolve(P.showBanner({
          adId: unitId,
          adSize: size,
          position: pos,
          margin: 0,
          isTesting: testing(),
          npa: !!npa
        })).then(function () {
          bannerVisible = true;
          if (global.BaklavaNative && global.BaklavaNative.setBannerSpace) {
            global.BaklavaNative.setBannerSpace(56);
          }
          return true;
        }).catch(function () { return false; });
      }).catch(function () { return false; });
    });
  }

  function hideBanner() {
    if (!plugin || !plugin.hideBanner) return Promise.resolve();
    if (!bannerVisible) return Promise.resolve();
    bannerVisible = false;
    if (global.BaklavaNative && global.BaklavaNative.setBannerSpace) {
      global.BaklavaNative.setBannerSpace(0);
    }
    return Promise.resolve(plugin.hideBanner()).catch(function () {});
  }

  /* ---------------------------------------------------------- geçiş (interstitial)
     Yalnız bölüm aralarında, sıkılmadan: son gösterimden bu yana en az
     `minGapSeconds` (45 sn) geçmişse ve kullanıcı son 3 dakikada çok fazla
     reklam görmediyse gösterilir. Reklam yüklenemezse sessizce atlanır;
     asla akışı kilitlemez, oyun sırasında gösterilmez. */
  var lastInterstitialAt = 0;
  var interstitialShown = [];
  function showInterstitial(opts) {
    opts = opts || {};
    if (!initialized || !configured()) return Promise.resolve(false);
    var unitId = unitFor('interstitial');
    if (!unitId) return Promise.resolve(false);
    var now = Date.now();
    var gapMs = (conf.minGapSeconds || 45) * 1000;
    if (lastAt && now - lastAt < gapMs) return Promise.resolve(false);
    if (lastInterstitialAt && now - lastInterstitialAt < gapMs) return Promise.resolve(false);
    /* son 3 dakikada en çok 2 geçiş reklamı (frekanstan sıkılmasın) */
    interstitialShown = interstitialShown.filter(function (t) { return now - t < 180000; });
    if (interstitialShown.length >= 2) return Promise.resolve(false);

    return loadPlugin().then(function (P) {
      if (!P.prepareInterstitial || !P.showInterstitial) return false;
      var adOpts = { adId: unitId, isTesting: testing(), npa: !!npa };
      return Promise.resolve(P.prepareInterstitial(adOpts))
        .then(function () { return P.showInterstitial(); })
        .then(function () {
          lastInterstitialAt = Date.now();
          lastAt = Date.now();
          interstitialShown.push(lastInterstitialAt);
          if (typeof opts.onShown === 'function') opts.onShown();
          return true;
        })
        .catch(function () { return false; });
    }).catch(function () { return false; });
  }

  /* --------------------------------------------------------------- API */
  NET.isNative = isNative;
  NET.platform = platform;
  NET.ready = function () { return isNative() && configured() && initialized; };
  NET.configured = configured;
  NET.init = init;
  NET.requestTracking = function () {
    return loadPlugin().then(function (P) { return askTracking(P); })
      .catch(function () { return false; });
  };
  NET.requestConsent = requestConsent;
  NET.showReward = showReward;
  NET.showBanner = showBanner;
  NET.hideBanner = hideBanner;
  NET.showInterstitial = showInterstitial;
  NET.ensureConsent = function () {
    /* Native tarafta rıza ATT + Google UMP ile yönetilir. */
    if (!isNative()) return true;
    requestConsent();
    return true;
  };
  NET.status = function () {
    return {
      native: isNative(),
      platform: platform(),
      configured: configured(),
      enabled: !!conf.enabled,
      plugin: plugin ? 'ready' : 'missing',
      initialized: initialized,
      testMode: testing(),
      nonPersonalized: !!npa,
      rewardedLoaded: rewardedLoaded,
      bannerVisible: bannerVisible,
      lastBreakAgoSec: lastAt ? Math.round((Date.now() - lastAt) / 1000) : null
    };
  };

  global.BaklavaAdMob = NET;

  /* native kabukta açılışta hazırla */
  if (isNative() && configured()) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { init(); });
    } else {
      init();
    }
  }
})(window);
