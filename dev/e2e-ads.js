/* ==========================================================================
   dev/e2e-ads.js — AdMob entegrasyon kontrolü (gerçek kimlikler + akış)
   --------------------------------------------------------------------------
   Ön koşul: önizleme sunucusu (node dev/server.js 8788). Çalıştır: node dev/e2e-ads.js
     • ads-mobile-config.js: enabled, testMode:false, appId + 3 birim gerçek
     • nativePreview'de eklenti yok → ödüllü reklam Saray sahnesine düşer
     • Ads.maybeInterstitial: web/eklentisiz tek kez onDone; native taklitte
       showInterstitial çağrılır, onDone bir kez
     • Her 3. galibiyette "Sonraki Bölüm": geçiş reklamı çağrılır, sayaç sıfırlanır
   ========================================================================== */
'use strict';
const { chromium } = require('playwright-core');
const { playwrightChrome } = require('./chrome-path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
const check = (n, ok, d) => { out.push(ok); console.log((ok ? '  ✓ ' : '  ✗ ') + n + (d ? '  — ' + String(d).slice(0, 150) : '')); };
(async () => {
  const browser = await chromium.launch({ executablePath: playwrightChrome(), args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 410, height: 932 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.route('**/*', (r) => { const u = r.request().url(); return (u.startsWith('http://127.0.0.1:8788') || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  await page.goto('http://127.0.0.1:8788/index.html?nativePreview=1&t=' + Date.now(), { waitUntil: 'load' });
  await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state && window.BaklavaAds && window.BaklavaAdMob, null, { timeout: 12000 });
  const cfg = await page.evaluate(() => ({ cfg: window.BAKLAVA_ADS_MOBILE, mob: window.BaklavaAdMob.status ? window.BaklavaAdMob.status() : window.BaklavaAdMob, status: window.BaklavaAdMob.status() }));
  console.log('STATUS', JSON.stringify(cfg.status));
  console.log('CFG', JSON.stringify({ enabled: cfg.cfg.enabled, testMode: cfg.cfg.testMode, appId: cfg.cfg.appId, units: cfg.cfg.units }));
  check('config: enabled, testMode false, gerçek kimlikler', cfg.cfg.enabled === true && cfg.cfg.testMode === false && /^ca-app-pub-1349632164694020~2392235638$/.test(cfg.cfg.appId) && cfg.cfg.units.rewarded === 'ca-app-pub-1349632164694020/1889672752' && cfg.cfg.units.banner === 'ca-app-pub-1349632164694020/2631395434' && cfg.cfg.units.interstitial === 'ca-app-pub-1349632164694020/1572455478');
  /* nativePreview=1: isNative=true ve configured=true ama eklenti yok → reklam
     istekleri başarısız olup sahneye düşer (aşağıda ADSCENE ile doğrulanıyor) */
  check('Yapılandırma: enabled, configured, platform ios, eklenti yok (önizleme)', cfg.status.enabled === true && cfg.status.configured === true && cfg.status.platform === 'ios' && cfg.status.plugin === 'missing', JSON.stringify(cfg.status));
  // maybeInterstitial web'de anında ve BİR KEZ
  const mi = await page.evaluate(() => new Promise((res) => {
    let n = 0; window.BaklavaAds.maybeInterstitial(function () { n++; setTimeout(() => res({ calls: n }), 120); });
  }));
  check('Web: maybeInterstitial anında tek kez çağırır', mi.calls === 1, JSON.stringify(mi));
  // ödüllü reklam web'de sahne simülasyonuyla çalışır (ödül adSecs kısa)
  await page.evaluate(() => {
    const A = window.BaklavaApp;
    A.el.welcomeScreen.classList.add('hidden'); A.closeModal();
    A.state.seenIntro = true; A.state.seenWelcome = true; A.state.tutorialDone = true; A.state.lives = 5; A.state.streak = 0; A.state.bestStreak = 0;
    A.state.taught = { jelly: 1, chain: 1, caramel: 1, rock: 1, ingredient: 1 };
    A.state.adDaily = null; A.state.adMovesUsedFor = -1; A.state.lives = 2; A.startLevel(2);
  });
  await sleep(800);
  // can reklamı: rewardedLife → web'de sahne
  const adStarted = await page.evaluate(() => { window.__gotLife = 0; return window.BaklavaAds.rewardedLife(function () { window.__gotLife++; }); });
  await sleep(600);
  const scene = await page.evaluate(() => ({ overlay: !document.getElementById('overlay').hidden, cls: document.getElementById('modal').className, hasAd: !!document.querySelector('.ad-stage'), click: !!document.getElementById('adClaim') || !!document.getElementById('adSkip') }));
  console.log('ADSCENE', JSON.stringify(scene));
  check('Web: ödüllü can reklamı Saray sahnesiyle açıldı', adStarted === true && scene.overlay === true && scene.hasAd === true, JSON.stringify(scene));
  // sahneyi hızlandır: adSecs=3 parametresi yok; ilerletmek için claim/skip varsa tıkla
  const skipBtn = await page.evaluate(() => { const b = document.querySelector('#adSkip, .ad-skip'); if (b) { b.click(); return true; } return false; });
  if (skipBtn) { await sleep(500); console.log('skip tıklandı'); }
  // maybeInterstitial'ın native yolunu taklit et (stub AdMob)
  const nativeSim = await page.evaluate(() => new Promise((res) => {
    const A = window.BaklavaApp;
    const real = window.BaklavaAdMob;
    let shown = 0, done = 0;
    window.BaklavaAdMob = {
      isNative: () => true, configured: () => true,
      showInterstitial: (o) => new Promise((r) => setTimeout(() => { shown++; if (o && o.onShown) o.onShown(); r(true); }, 60))
    };
    window.BaklavaAds.maybeInterstitial(function () { done++; });
    setTimeout(() => { window.BaklavaAdMob = real; res({ shown, done }); }, 300);
  }));
  check('Native taklit: showInterstitial gösterildi, onDone bir kez çağrıldı', nativeSim.shown === 1 && nativeSim.done === 1, JSON.stringify(nativeSim));
  // her 3. galibiyette tetiklenir: winsSinceAd=2 → kazan → nextBtn → maybeInterstitial çağrılır
  const hook = await page.evaluate(() => {
    const A = window.BaklavaApp; A.closeModal(); A.state.lives = 5; A.state.winsSinceAd = 2; A.startLevel(5);
    return { lvl: A.state.level, w: A.state.winsSinceAd };
  });
  await sleep(800);
  // hedefleri doldur, hamle yap
  await page.evaluate(() => {
    const A = window.BaklavaApp, s = A.state, b = s.board;
    s.score = (s.cfg.target || 0) + 5000; s.ingredientsLeft = 0; s.orderHave = 99; b.jellyMap = {};
    b.caramelLeft = 0;
    for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) { const x = b.grid[r][c]; if (x) { x.chain = 0; x.rock = 0; x.jelly = 0; } }
    window.__adCalls = 0;
    const real = A.Ads.maybeInterstitial;
    A.Ads.maybeInterstitial = function (fn) { window.__adCalls++; fn(); };
    s.winsSinceAd = 3;
  });
  const mv = await page.evaluate(() => window.BaklavaApp.state.board.findHint());
  const tap = async (p) => { const q = await page.evaluate(({ r, c }) => { const t = document.querySelector('.tile[data-r="' + r + '"][data-c="' + c + '"]'); const b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, p); await page.mouse.click(q.x, q.y); };
  await tap(mv[0]); await sleep(70); await tap(mv[1]);
  await page.waitForFunction(() => !document.getElementById('overlay').hidden, null, { timeout: 15000 }).catch(() => {});
  await sleep(350);
  const winState = await page.evaluate(() => ({ cls: document.getElementById('modal').className, wins: window.BaklavaApp.state.winsSinceAd, hasNext: !!document.getElementById('nextBtn') }));
  console.log('WIN', JSON.stringify(winState));
  if (winState.hasNext) {
    await page.click('#nextBtn');
    await sleep(900);
    const after = await page.evaluate(() => ({ calls: window.__adCalls, wins: window.BaklavaApp.state.winsSinceAd, level: window.BaklavaApp.state.level, inGame: document.body.classList.contains('in-game') }));
    check('3. galibiyette "Sonraki Bölüm" geçiş reklamını çağırır, sayaç sıfırlanır, oyun devam eder', after.calls === 1 && after.wins === 0 && after.level === 6 && after.inGame, JSON.stringify(after));
  } else check('Kazanma penceresi açıldı', false, JSON.stringify(winState));
  // 1. bölüm / eğitim: geçiş reklamı eşiği cur>3 koşuluyla korunur
  check('Sayfa hatası yok', errs.length === 0, errs.slice(0, 3).join(' | '));
  await browser.close();
  const fails = out.filter((x) => !x).length;
  console.log('\nÖZET: ' + out.length + ' kontrol, ' + fails + ' hata');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
