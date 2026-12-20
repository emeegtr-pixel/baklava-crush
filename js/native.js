/* ==========================================================================
   Baklava Crush — native his katmanı (iOS / Android, Capacitor)
   ---------------------------------------------------------------------------
   App Store Guideline 4.2 ("minimum functionality"): yalnızca web sitesini
   saran uygulamalar reddedilir. Bu dosya uygulamaya gerçek cihaz davranışı
   katar:

     • HAPTIC  — eşleşme/patlama/buton titreşimleri (dokunsal geri bildirim)
     • NOTIFY  — can dolduğunda yerel bildirim ("Canların doldu!")
     • STATUS  — çentik/güvenli alan uyumu, açık tema durum çubuğu
     • BACK    — Android donanım geri tuşu

   Web'de tümü sessizce devre dışıdır; hiçbir hata üretmez.
   ========================================================================== */
(function (global) {
  'use strict';

  var Native = {};
  var C = global.Capacitor;
  var native = !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
  var P = (C && C.Plugins) || {};

  /* CSS katmanı (css/ios.css) yalnızca native kabukta tam ekran kurallarını
     uygular; sınıf ilk boyamadan önce eklenir. */
  if (native) {
    try {
      document.documentElement.classList.add('native-app');
      document.body.classList.add('native-app');
    } catch (e) { /* yoksay */ }
  }

  function platform() {
    try { return C && C.getPlatform ? C.getPlatform() : 'web'; } catch (e) { return 'web'; }
  }

  /* ------------------------------------------------------------- haptics */
  var Haptics = P.Haptics || null;

  var PATTERNS = {
    light: 'light',
    medium: 'medium',
    heavy: 'heavy',
    success: 'success',
    warning: 'warning',
    error: 'error'
  };

  Native.haptic = function (kind) {
    if (!native || !Haptics || !Haptics.impact) return;
    var style = PATTERNS[kind] || 'light';
    try {
      if (style === 'success' || style === 'warning' || style === 'error') {
        if (Haptics.notification) Haptics.notification({ type: style.toUpperCase() });
        return;
      }
      Haptics.impact({ style: style.toUpperCase() });
    } catch (e) { /* yoksay */ }
  };

  /* oyun olaylarına bağla (BaklavaApp yüklendikten sonra) */
  function wireGame(A) {
    if (!native || !A) return;

    var S = A.Sound;
    var orig = { match: S.match, special: S.special, booster: S.booster, chain: S.chain, win: S.win, lose: S.lose, fail: S.fail, combo: S.combo };

    S.match = function () {
      var combo = arguments[0] || 1;
      Native.haptic(combo >= 3 ? 'medium' : 'light');
      return orig.match.apply(S, arguments);
    };
    S.special = function () { Native.haptic('medium'); return orig.special.apply(S, arguments); };
    S.booster = function () { Native.haptic('heavy'); return orig.booster.apply(S, arguments); };
    S.chain = function () { Native.haptic('light'); return orig.chain.apply(S, arguments); };
    S.win = function () { Native.haptic('success'); return orig.win.apply(S, arguments); };
    S.lose = function () { Native.haptic('error'); return orig.lose.apply(S, arguments); };
    S.fail = function () { Native.haptic('warning'); return (orig.fail || function () {}).apply(S, arguments); };
    S.combo = function (n) { Native.haptic((n || 3) >= 5 ? 'heavy' : 'medium'); return (orig.combo || function () {}).apply(S, arguments); };

    /* buton dokunuşları */
    document.addEventListener('pointerdown', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('.btn, .icon-btn, .booster, .node button')) {
        Native.haptic('light');
      }
    }, { passive: true });
  }

  /* -------------------------------------------------------- notifications */
  var Notif = P.LocalNotifications || null;

  Native.canNotify = function () { return !!(native && Notif); };

  Native.requestNotify = function () {
    if (!Native.canNotify()) return Promise.resolve(false);
    return Notif.requestPermissions()
      .then(function (r) { return r.display === 'granted'; })
      .catch(function () { return false; });
  };

  /* can yenilenmesi bitince haber ver (zaman damgası ms) */
  Native.scheduleLifeReady = function (whenMs) {
    if (!Native.canNotify()) return Promise.resolve(false);
    var at = new Date(whenMs);
    if (at.getTime() <= Date.now()) return Promise.resolve(false);
    return Notif.schedule({
      notifications: [{
        id: 4101,
        title: 'Canların doldu! 🍯',
        body: 'Saray sofrası hazır. Beş canın seni bekliyor.',
        schedule: { at: at, allowWhileIdle: true },
        smallIcon: 'ic_stat_icon',
        sound: null
      }]
    }).then(function () { return true; }).catch(function () { return false; });
  };

  Native.cancelLifeReady = function () {
    if (!Native.canNotify()) return Promise.resolve();
    return Notif.cancel({ notifications: [{ id: 4101 }] }).catch(function () {});
  };

  /* --------------------------------------------------------- durum çubuğu */
  var Status = P.StatusBar || null;

  Native.applyChrome = function () {
    if (!native) return;
    try {
      if (Status) {
        Status.setStyle && Status.setStyle({ style: 'DARK' });
        Status.setBackgroundColor && Status.setBackgroundColor({ color: '#fcfcfe' });
        if (platform() === 'android' && Status.setOverlaysWebView) {
          Status.setOverlaysWebView({ overlay: false });
        }
      }
    } catch (e) { /* yoksay */ }
  };

  /* ------------------------------------------------------------ geri tuşu */
  var AppPlugin = P.App || null;

  Native.onBack = function (handler) {
    if (!AppPlugin || !AppPlugin.addListener) return;
    try {
      AppPlugin.addListener('backButton', function (ev) {
        if (typeof handler === 'function') handler(ev);
      });
    } catch (e) { /* yoksay */ }
  };

  /* ------------------------------------------------- banner yerleşimi
     AdMob banner WebView'in ALTINA bindirilir; içerik onun altında kalmasın
     diye gövdeye ölçü kadar boşluk bırakılır (css/ios.css). */
  Native.setBannerSpace = function (px) {
    if (!native) return;
    var h = Math.max(0, Math.round(px || 0));
    try {
      document.documentElement.style.setProperty('--ad-banner-h', h + 'px');
      document.body.classList.toggle('has-banner', h > 0);
    } catch (e) { /* yoksay */ }
  };

  /* uygulama arka plana geçerken ilerlemeyi kaydet */
  Native.onPause = function (handler) {
    if (!AppPlugin || !AppPlugin.addListener) return;
    try {
      AppPlugin.addListener('appStateChange', function (st) {
        if (!st || st.isActive) return;
        if (typeof handler === 'function') handler();
      });
    } catch (e) { /* yoksay */ }
  };

  Native.isNative = function () { return native; };
  Native.platform = platform;
  Native.wireGame = wireGame;

  /* ------------------------------------------------- karşılama metinleri
     Web sitesinde "Tarayıcıda çalışır · Kurulum gerekmez" doğru; uygulamada
     anlamsız (hatta yanıltıcı). Uygulama metnini tazeler. */
  function polishWelcome() {
    if (!native) return;
    var foot = document.querySelector('.welcome-foot');
    if (foot) foot.textContent = 'Saray sofrası hazır · 500 bölüm';
    var tag = document.querySelector('.welcome-tagline');
    if (tag) tag.textContent = 'Sarayın Büyülü Lezzetleri';
    var start = document.getElementById('welcomeStart');
    if (start && !start.dataset.bcHaptic) {
      start.dataset.bcHaptic = '1';
      start.addEventListener('pointerup', function () { Native.haptic('medium'); });
    }
  }

  if (native) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', polishWelcome);
    } else {
      polishWelcome();
    }
  }

  /* iOS'ta donanım geri tuşu yok: oyun içindeyken haritaya dönüşü
     sol üstteki düğme sağlar. Android'de sistem tuşu bağlanır. */
  Native.bindSystem = function (api) {
    if (!native || !api) return;
    Native.applyChrome();
    if (platform() === 'android') {
      Native.onBack(function () {
        if (api.el && api.el.overlay && !api.el.overlay.hidden) { api.closeModal(); return; }
        if (api.state && api.state.view === 'game') { api.showScreen('map'); }
      });
    }
    Native.onPause(function () {
      try { if (api.save) api.save(); } catch (e) { /* yoksay */ }
    });
  };

  global.BaklavaNative = Native;
})(window);
