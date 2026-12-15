/* ==========================================================================
   dev/smoke-native.js — uygulama kabuğu duman testi
   ---------------------------------------------------------------------------
   iOS derlemesi Windows'ta yapılamaz; ama uygulamanın JS tarafının native
   kabukta ÇÖKMEDİĞİNİ burada kanıtlayabiliriz. Betik:

     1. Gerçek Capacitor global'ini ve eklenti yüzeylerini taklit eden bir
        ön betik üretir (AdMob v7, Haptics, LocalNotifications, StatusBar,
        App, GameCenter, SplashScreen).
     2. index.html'in bir kopyasını bu ön betik enjekte edilmiş olarak
        kökte oluşturur (göreli yollar bozulmasın diye).
     3. Bölüm açar, hamle yapar, ödüllü reklamı tetikler, ayarları ve
        gizlilik penceresini açar, haritaya döner, ilerlemeyi kaydeder.
     4. Konsolda hata veya işlenmemiş promise reddi olursa 1 ile çıkar.

   Böylece "App Store'da ilk açılışta çöküyor" sınıfı hatalar CI'da yakalanır.

   Kullanım:  node dev/smoke-native.js
   ========================================================================== */
'use strict';

const path = require('path');
const http = require('http');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.SMOKE_PORT || 8793);
const PAGE = 'smoke-index.html';
const PAGE_PATH = path.join(ROOT, PAGE);

/* ------------------------------------------------------------------ shim */
const SHIM = `
/* ==== SAHTE CAPACITOR (yalnızca duman testi) ========================== */
(function () {
  var calls = [];
  window.__nativeCalls = calls;
  function rec(name) { return function (arg) { calls.push(name); return Promise.resolve(arg || {}); }; }

  var AdMob = {
    initialize: rec('admob.initialize'),
    requestTrackingAuthorization: function () { calls.push('admob.att'); return Promise.resolve(); },
    trackingAuthorizationStatus: function () { return Promise.resolve({ status: 'authorized' }); },
    requestConsentInfo: function () { return Promise.resolve({ status: 'OBTAINED', canRequestAds: true }); },
    showConsentForm: rec('admob.consentForm'),
    showPrivacyOptionsForm: rec('admob.privacyForm'),
    prepareRewardVideoAd: function (o) {
      calls.push('admob.prepare' + (o && o.adId ? ':' + o.adId.split('/').pop() : ''));
      return Promise.resolve({});
    },
    showRewardVideoAd: function () {
      calls.push('admob.showReward');
      setTimeout(function () {
        fire('onRewardedVideoAdReward', { amount: 1, type: 'life' });
        setTimeout(function () { fire('onRewardedVideoAdDismissed', {}); }, 120);
      }, 160);
      return Promise.resolve({});
    },
    showBanner: rec('admob.banner'),
    hideBanner: rec('admob.hideBanner'),
    BannerAdPosition: { BOTTOM_CENTER: 'BOTTOM_CENTER' },
    BannerAdSize: { ADAPTIVE_BANNER: 'ADAPTIVE_BANNER' },
    addListener: function (ev, fn) {
      window.__admobListeners = window.__admobListeners || {};
      (window.__admobListeners[ev] = window.__admobListeners[ev] || []).push(fn);
      return Promise.resolve({ remove: function () {} });
    }
  };
  function fire(ev, data) {
    var list = (window.__admobListeners || {})[ev] || [];
    list.forEach(function (fn) {
      try { fn(data); } catch (e) { console.error('ADMOB_LISTENER_ERROR ' + e.message); }
    });
  }

  var haptics = {
    impact: function (o) { calls.push('haptics.' + (o && o.style)); return Promise.resolve(); },
    notification: function (o) { calls.push('haptics.notify.' + (o && o.type)); return Promise.resolve(); },
    vibrate: rec('haptics.vibrate')
  };
  var localNotif = {
    requestPermissions: function () { return Promise.resolve({ display: 'granted' }); },
    schedule: rec('notify.schedule'),
    cancel: rec('notify.cancel')
  };
  var statusBar = {
    setStyle: rec('status.style'),
    setBackgroundColor: rec('status.bg'),
    setOverlaysWebView: rec('status.overlay')
  };
  var appPlugin = {
    addListener: function (ev, fn) {
      window.__appListeners = window.__appListeners || {};
      (window.__appListeners[ev] = window.__appListeners[ev] || []).push(fn);
      return Promise.resolve({ remove: function () {} });
    }
  };
  var gameCenter = {
    authenticate: function () { return Promise.resolve({ authenticated: true, displayName: 'Test Oyuncu', playerID: 'G:123' }); },
    isAuthenticated: function () { return Promise.resolve({ authenticated: true }); },
    load: function () { return Promise.resolve({ snapshot: null }); },
    save: function (o) { calls.push('gc.save'); return Promise.resolve({ saved: true, bytes: ((o && o.snapshot) || '').length }); },
    submitScore: function () { calls.push('gc.score'); return Promise.resolve({ submitted: true }); },
    showBoard: function () { return Promise.resolve({ shown: true }); },
    addListener: function () { return Promise.resolve({ remove: function () {} }); }
  };

  window.Capacitor = {
    isNativePlatform: function () { return true; },
    getPlatform: function () { return 'ios'; },
    Plugins: {
      AdMob: AdMob,
      Haptics: haptics,
      LocalNotifications: localNotif,
      StatusBar: statusBar,
      App: appPlugin,
      GameCenter: gameCenter,
      SplashScreen: { hide: rec('splash.hide') }
    }
  };

  /* hata toplayıcı */
  window.__errors = [];
  window.addEventListener('error', function (e) { window.__errors.push('ERROR ' + (e.message || e.type)); });
  window.addEventListener('unhandledrejection', function (e) {
    window.__errors.push('REJECTION ' + ((e.reason && (e.reason.message || e.reason)) || '?'));
  });
})();
`;

/* --------------------------------------------------------------- sonda */
const PROBE = `
/* ==== DUMAN TESTİ ADIMLARI ============================================ */
(function () {
  var steps = [];
  function step(name, fn) {
    try { steps.push({ step: name, ok: true, out: fn() }); }
    catch (e) { steps.push({ step: name, ok: false, err: String((e && e.message) || e) }); }
  }

  function boot() {
    var A = window.BaklavaApp;
    var d = document;
    if (!A) { setTimeout(boot, 120); return; }

    step('native sinifi', function () {
      return d.documentElement.classList.contains('native-app') && d.body.classList.contains('native-app');
    });
    step('native.js yuklendi', function () {
      return !!(window.BaklavaNative && window.BaklavaNative.isNative());
    });
    step('AdMob koprusu', function () {
      var s = window.BaklavaAdMob && window.BaklavaAdMob.status();
      return s ? { platform: s.platform, plugin: s.plugin, configured: s.configured, init: s.initialized, test: s.testMode } : 'yok';
    });
    step('acilis penceresi kapat', function () {
      A.state.seenIntro = true;
      A.closeModal();
      return d.getElementById('overlay').hidden;
    });
    step('bolum 12 ac', function () {
      A.state.lives = 5;
      A.startLevel(12);
      return { view: A.state.view, tiles: d.querySelectorAll('.tile').length, board: Math.round(d.querySelector('.board').getBoundingClientRect().height) };
    });
    step('bolge fonu', function () {
      return d.getElementById('gameScreen').style.getPropertyValue('--region-bg');
    });
    step('yatay tasma yok', function () {
      return { docW: d.documentElement.scrollWidth, vw: window.innerWidth, ok: d.documentElement.scrollWidth <= window.innerWidth + 1 };
    });
    step('hamle yap', function () {
      var hint = A.state.board.findHint();
      if (!hint) return 'hamle yok';
      var cells = Array.prototype.slice.call(d.querySelectorAll('.tile'));
      var at = function (rr, cc) {
        return cells.filter(function (el) { return +el.dataset.r === rr && +el.dataset.c === cc; })[0];
      };
      var e1 = at(hint[0].r, hint[0].c), e2 = at(hint[1].r, hint[1].c);
      if (!e1 || !e2) return 'karo yok';
      e1.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 1, clientY: 1, pointerId: 1, isPrimary: true }));
      e1.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 1, clientY: 1, pointerId: 1, isPrimary: true }));
      e2.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 2, clientY: 2, pointerId: 1, isPrimary: true }));
      e2.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 2, clientY: 2, pointerId: 1, isPrimary: true }));
      return 'dokunuldu';
    });
    step('haptic', function () {
      window.BaklavaNative.haptic('light');
      return window.__nativeCalls.filter(function (c) { return c.indexOf('haptics') === 0; }).length;
    });
    step('ayarlar penceresi', function () {
      A.openSettings();
      var m = d.getElementById('modal');
      var ids = Array.prototype.map.call(m.querySelectorAll('button'), function (b) { return b.id; });
      A.closeModal();
      return ids;
    });
    step('gizlilik uygulama icinde', function () {
      A.showPrivacy();
      var m = d.getElementById('modal');
      var out = m.className + ' iframe=' + !!m.querySelector('iframe');
      A.closeModal();
      return out;
    });
    step('can penceresi', function () {
      A.state.lives = 0;
      A.showOutOfLives(12);
      var txt = d.getElementById('modal').textContent.slice(0, 34);
      A.closeModal();
      A.state.lives = 5;
      return txt;
    });
    step('bolum sonu penceresi', function () {
      A.startLevel(12);
      A.state.score = Math.round(A.state.cfg.target * 1.2);
      A.updateHUD();
      A.finishLevel();
      var txt = d.getElementById('modal').textContent.slice(0, 26);
      A.closeModal();
      return txt;
    });
    step('karistirma kilidi acar', function () {
      /* Kilitli tahta senaryosu: tüm tatlıları dama desenine çevir,
         sonra karıştır. Sonuç: eşleşme yok + en az bir hamle var. */
      var b = A.state.board;
      var n = b.types.length;
      for (var r = 0; r < b.rows; r++) {
        for (var c = 0; c < b.cols; c++) {
          var cell = b.grid[r][c];
          if (cell && b.isCandy(cell)) { cell.type = (r + c) % n; cell.special = null; }
        }
      }
      var dead = !b.hasMoves();
      var ok = b.shuffle();
      return { kilitliydi: dead, sonuc: ok, eslesme: b.runs().length, hamle: b.hasMoves() };
    });
    step('joker: havan 3x3 temizler', function () {
      A.startLevel(14);
      var b = A.state.board;
      A.state.inventory.havan = 3;
      A.onBoosterClick('havan');
      var mode = A.state.boosterMode;
      var cells = Array.prototype.slice.call(d.querySelectorAll('.tile'));
      var target = cells.filter(function (el) {
        return +el.dataset.r === 4 && +el.dataset.c === 4;
      })[0];
      if (!target) return { mod: mode, hata: 'karo yok' };
      target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 5, clientY: 5, pointerId: 3, isPrimary: true }));
      target.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 5, clientY: 5, pointerId: 3, isPrimary: true }));
      return { mod: mode, kalanHavan: A.state.inventory.havan };
    });
    step('hedef cubugu tutarli', function () {
      A.startLevel(57);   /* sadece jöle hedefli bölüm: puan hedefi dayatılmaz */
      A.state.score = 10;
      A.updateHUD();
      var sub = d.getElementById('scoreSub');
      var cfg = A.state.cfg;
      var hasScore = cfg.goalList.some(function (g) { return g.type === 'score'; });
      return { puanHedefiVar: hasScore, altYazi: sub ? sub.textContent.trim() : '' };
    });
    step('gunluk gorevler', function () {
      /* Bugünün görevleri: 3 satır, ilerleme güne bağlı, ödül alınabilir */
      A.showScreen('map');
      var dl = A.state.daily;
      var before = { date: dl ? dl.date : null, levels: dl ? Object.keys(dl.levels || {}).length : 0 };
      A.startLevel(15);
      A.state.score = Math.round(A.state.cfg.stars[2] * 1.2);
      A.updateHUD();
      A.finishLevel();
      var modal = document.getElementById('modal');
      var line = modal.querySelector('.daily-line');
      A.closeModal();

      /* görev listesini aç */
      A.state.daily.levels = A.state.daily.levels || {};
      [11, 12, 13, 14, 15].forEach(function (n) { A.state.daily.levels[n] = 3; });
      A.state.daily.hard = A.state.daily.hard || {};
      A.state.daily.claim = A.state.daily.claim || {};
      A.refreshDailyDot();
      var dot = document.getElementById('questsBtn');
      /* openQuests gizli: düğmeye basarak aç */
      if (dot) dot.click();
      var rows = document.querySelectorAll('#modal .ls-goal').length;
      var take = document.querySelectorAll('#modal .q-take').length;
      if (take) document.querySelector('#modal .q-take').click();
      var afterRows = document.querySelectorAll('#modal .ls-goal').length;
      A.closeModal();
      return {
        gun: before.date, onceBolum: before.levels,
        yeniBolum: Object.keys(A.state.daily.levels).length,
        satir: rows, odulDugmesi: take, odulSonrasi: afterRows,
        nokta: dot ? dot.classList.contains('has-dot') : null,
        odulAlindi: !!(A.state.daily.claim && A.state.daily.claim.levels),
        satirMetni: line ? line.textContent.trim().slice(0, 40) : ''
      };
    });
    step('karo tazeleme img korunur', function () {
      /* refreshTile kök <img>'i yeniden yaratmamalı: aynı data-URL'ün
         tekrar çözülmesi mobilde gereksiz maliyet. */
      A.startLevel(16);
      var b = A.state.board;
      var r = 0, c = 0, cell = null;
      for (var rr = 0; rr < b.rows && !cell; rr++) {
        for (var cc = 0; cc < b.cols; cc++) {
          var t = b.grid[rr][cc];
          if (t && b.isCandy(t) && !t.special) { r = rr; c = cc; cell = t; break; }
        }
      }
      if (!cell) return 'karo yok';
      var el = A.tiles[cell.id];
      var img = el.querySelector('img');
      cell.jelly = 2;
      A.refreshTile(cell.id, cell);
      var sameImg = A.tiles[cell.id].querySelector('img') === img;
      var jelly = !!A.tiles[cell.id].querySelector('.jelly');
      cell.jelly = 0;
      A.refreshTile(cell.id, cell);
      return { ayniImg: sameImg, joleEklendi: jelly, joleSilindi: !A.tiles[cell.id].querySelector('.jelly') };
    });
    step('haritaya don', function () {
      A.showScreen('map');
      return { view: A.state.view, gameHidden: d.getElementById('gameScreen').hidden };
    });
    step('kaydet', function () {
      A.save();
      var raw = localStorage.getItem('baklavaCrash.v2');
      return raw ? ('kayit ' + raw.length + ' bayt') : 'kayit yok';
    });
    step('bulut adresi', function () {
      return window.BAKLAVA_SAVE ? window.BAKLAVA_SAVE.endpoint : 'yok';
    });

    /* ödüllü reklam: gerçek AdMob akışını taklit eder.
       Sözleşme: Ads.rewardedLife(onDone) → reklam ödülü gelince onDone()
       çağrılır; canı EKLEYEN taraf oyundur (js/game.js). */
    try {
      A.state.lives = 2;
      window.BaklavaAds.rewardedLife(function () {
        window.__adDone = true;
        A.state.lives = Math.min(A.MAX_LIVES, A.state.lives + 1);
      });
    } catch (e) {
      steps.push({ step: 'odullu reklam baslat', ok: false, err: String((e && e.message) || e) });
    }

    setTimeout(function () {
      var admob = window.__nativeCalls.filter(function (c) { return c.indexOf('admob') === 0; });
      steps.push({
        step: 'odullu reklam â†’ +1 can',
        ok: window.__adDone === true && A.state.lives === 3,
        out: { canBefore: 2, canAfter: A.state.lives, callback: !!window.__adDone, admob: admob }
      });
      steps.push({
        step: 'game center',
        ok: true,
        out: window.__nativeCalls.filter(function (c) { return c.indexOf('gc') === 0; })
      });
      finish(steps, window.__errors);
      
    }, 1600);
  }

  function finish(steps, errs) {
    var failed = steps.filter(function (x) { return !x.ok; });
    document.getElementById('out').textContent = 'SMOKE_RESULT ' +
      JSON.stringify({ steps: steps, errors: errs || [], failed: failed.length });
    document.title = (failed.length || (errs && errs.length)) ? 'FAIL' : 'PASS';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 400); });
  } else {
    setTimeout(boot, 400);
  }
})();
`;

/* ------------------------------------------------- mezun sayfa üretimi */
function buildPage() {
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  /* 1) Capacitor şimini her şeyden ÖNCE çalıştır */
  html = html.replace('<head>', '<head>\n<script>' + SHIM + '</script>');

  /* 2) test adımlarını </body> öncesine ekle */
  html = html.replace('</body>', '<pre id="out">RUNNING</pre>\n<script>' + PROBE + '</script>\n</body>');

  /* 3) ölçüm için iPhone genişliğinde aç */
  fs.writeFileSync(PAGE_PATH, html, 'utf8');
}

/* ------------------------------------------------------------- sunucu */
function startServer() {
  return new Promise((resolve, reject) => {
    const srv = spawn(process.execPath, [path.join(__dirname, 'server.js'), String(PORT)], {
      cwd: ROOT, stdio: 'ignore'
    });
    srv.on('error', reject);
    let tries = 0;
    (function check() {
      http.get({ host: '127.0.0.1', port: PORT, path: '/index.html' }, res => { res.resume(); resolve(srv); })
        .on('error', () => {
          if (++tries > 40) { reject(new Error('sunucu açılmadı')); return; }
          setTimeout(check, 150);
        });
    })();
  });
}

function findChrome() {
  const c = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome'
  ].filter(Boolean).find(p => fs.existsSync(p));
  if (!c) throw new Error('Chrome/Edge bulunamadı — CHROME_PATH ver.');
  return c;
}

(async function main() {
  buildPage();
  const server = await startServer();
  const chrome = findChrome();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-smoke-'));

  let dom = '';
  const outFile = path.join(os.tmpdir(), 'bc-smoke-dom-' + process.pid + '.html');
  try {
    /* --dump-dom çıktısı büyük olabilir; stdout yerine dosyaya yaz */
    execFileSync(chrome, [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--virtual-time-budget=30000',
      '--window-size=430,932',
      '--user-data-dir=' + profile,
      '--dump-dom',
      'http://localhost:' + PORT + '/' + PAGE
    ], { stdio: ['ignore', fs.openSync(outFile, 'w'), 'ignore'], timeout: 240000 });
    dom = fs.readFileSync(outFile, 'utf8');
  } finally {
    try { server.kill(); } catch (e) {}
    try { fs.unlinkSync(PAGE_PATH); } catch (e) {}
    try { fs.unlinkSync(outFile); } catch (e) {}
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  }

  const m = dom.match(/SMOKE_RESULT ([\s\S]*?)<\/pre>/);
  if (!m) {
    console.error('✗ duman testi çalışmadı (çıktı yok)');
    process.exit(1);
  }

  const json = m[1]
    .replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'");
  const res = JSON.parse(json);

  res.steps.forEach(s => {
    const mark = s.ok ? '\x1b[32mâœ“\x1b[0m' : '\x1b[31mâœ—\x1b[0m';
    const tail = s.ok
      ? (s.out !== undefined ? ' â†’ ' + JSON.stringify(s.out) : '')
      : ' â†’ ' + s.err;
    console.log('  ' + mark + ' ' + s.step + tail);
  });

  if (res.errors.length) {
    console.log('\n\x1b[31mÇalışma zamanı hataları:\x1b[0m');
    res.errors.forEach(e => console.log('  · ' + e));
  }

  console.log('\n' + 'â”€'.repeat(50));
  if (res.failed || res.errors.length) {
    console.log('\x1b[31mDuman testi BAŞARISIZ\x1b[0m (' + res.failed + ' adım, ' + res.errors.length + ' hata)');
    process.exit(1);
  }
  console.log('\x1b[32mDuman testi geçti\x1b[0m — native kabukta çökme yok.');
})().catch(err => {
  console.error('âœ— ' + ((err && err.message) || err));
  process.exit(1);
});

