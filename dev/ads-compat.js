/* ==========================================================================
   dev/ads-compat.js — AdMob uyumluluk denetimi (statik + sahte-eklenti simülasyonu)
   --------------------------------------------------------------------------
   İki bölüm:
   A) STATİK: js/ads-mobile.js'in çağırdığı her eklenti metodu, olay adı,
      seçenek alanı ve enum üyesi, kurulu @capacitor-community/admob v7
      tip tanımlarında (dist/esm altındaki .d.ts dosyaları) gerçekten var mı? Ayrıca
      ads-mobile-config ↔ Info.plist ↔ app-ads.txt ↔ PrivacyInfo ↔ Podfile ↔
      www/ios kopyaları birbiriyle tutarlı mı?
   B) SİMÜLASYON (Playwright, nativePreview=1 + addInitScript ile sahte
      Capacitor.Plugins.AdMob): gerçek native yaşam döngüsü — init (test
      bayrağı false), ATT, UMP, harita banner'ı (ilk açılışta init tetikleme),
      ödüllü reklam (ödül ver / kullanıcı kapattı / dolmadı → sahneye düşüş),
      oyun içinde banner gizleme, ayarlardan gizlilik tercihleri, geçiş
      reklamı (kurallar: her 3. galibiyet, ilk 3 bölüm hariç, 45 sn ara,
      hazırlanamazsa sessiz atlama), ATT reddi + UMP gerekli → npa:true.
   Ön koşul: önizleme sunucusu (node dev/server.js 8788). Çalıştır: node dev/ads-compat.js
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { chromium } = require('playwright-core');
const { playwrightChrome } = require('./chrome-path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 220) });
  console.log((ok ? '  ✓ ' : '  ✗ ') + name + (detail ? '  — ' + String(detail).slice(0, 150) : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------ A) STATİK */
console.log('\nA) Statik uyumluluk: eklenti API uyumu & yapılandırma tutarlılığı');
const cfgSrc = read('js/ads-mobile-config.js');
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(cfgSrc, ctx);
const mob = ctx.window.BAKLAVA_ADS_MOBILE || {};
const adsMobileSrc = read('js/ads-mobile.js');

/* eklenti tip tanımlarının tamamı */
const esm = path.join(ROOT, 'node_modules', '@capacitor-community', 'admob', 'dist', 'esm');
const dtsFiles = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.d.ts')) dtsFiles.push(p);
  }
})(esm);
const dts = dtsFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const dtsJs = (function allJs(dir, acc) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) allJs(p, acc);
    else if (e.name.endsWith('.js')) acc.push(fs.readFileSync(p, 'utf8'));
  }
  return acc;
})(esm, []).join('\n');

/* 1) ads-mobile.js içinde P.<metot>( çağrıları */
const methods = [...new Set([...adsMobileSrc.matchAll(/\bP\.([A-Za-z_]\w*)\s*(?:\(|\?\.\()/g)].map((m) => m[1]))];
const gameSrc = read('js/game.js');
['initialize', 'addListener', 'requestTrackingAuthorization', 'trackingAuthorizationStatus',
 'requestConsentInfo', 'showConsentForm',
 'showBanner', 'prepareRewardVideoAd', 'showRewardVideoAd',
 'prepareInterstitial', 'showInterstitial'].forEach((need) => {
  check('ads-mobile.js eklenti metodunu kullanıyor: ' + need, methods.includes(need), '');
});
check('ads-mobile.js hideBanner çağırıyor (plugin.hideBanner)', /plugin\.hideBanner\s*\(/.test(adsMobileSrc));
check('game.js ayarlardan showPrivacyOptionsForm çağırıyor (UMP tercih değiştirme)', /showPrivacyOptionsForm/.test(gameSrc) && /\bshowPrivacyOptionsForm\s*\(/.test(dts));
const missingMethods = methods.filter((m) => !new RegExp('\\b' + m + '\\s*\\(').test(dts));
check('Kullanılan tüm eklenti metotları v7 tiplerinde var (' + methods.length + ' metot)', missingMethods.length === 0, missingMethods.join(', '));

/* 2) olay adları (safe('olay', ...)) */
const events = [...new Set([...adsMobileSrc.matchAll(/safe\('([A-Za-z]\w+)'/g)].map((m) => m[1]))];
const missingEvents = events.filter((ev) => !dtsJs.includes(ev) && !dts.includes(ev));
check('Dinlenen tüm eklenti olayları v7 paketinde var (' + events.length + ' olay)', events.length >= 6 && missingEvents.length === 0, missingEvents.join(', ') || events.join(', '));
check('Banner boyut değişimi olayı (bannerAdSizeChanged) dinleniyor', events.includes('bannerAdSizeChanged'));
['onRewardedVideoAdReward', 'onRewardedVideoAdDismissed', 'onRewardedVideoAdFailedToLoad', 'onRewardedVideoAdFailedToShow'].forEach((ev) => {
  check('Ödüllü olay bağlı: ' + ev, events.includes(ev));
});

/* 3) enum üyeleri + seçenek alanları */
check('BannerAdSize.ADAPTIVE_BANNER v7 enumunda tanımlı', /ADAPTIVE_BANNER\s*=/.test(dts));
check('BannerAdPosition.BOTTOM_CENTER v7 enumunda tanımlı', /BOTTOM_CENTER\s*=/.test(dts));
['adId', 'isTesting', 'npa', 'margin', 'adSize', 'position', 'initializeForTesting', 'testingDevices'].forEach((field) => {
  check('Seçenek alanı v7 tipinde var: ' + field, new RegExp('\\b' + field + '\\??\\s*:').test(dts));
});
check('ATT durum dizeleri plugin ile uyumlu (authorized/denied/restricted/notDetermined)',
  /case Authorized = "authorized"/.test(read('node_modules/@capacitor-community/admob/ios/Sources/AdMobPlugin/Helper/AuthorizationStatusEnum.swift')) &&
  /case Denied = "denied"/.test(read('node_modules/@capacitor-community/admob/ios/Sources/AdMobPlugin/Helper/AuthorizationStatusEnum.swift')) &&
  /AuthorizationStatusEnum\.Denied\.rawValue/.test(read('node_modules/@capacitor-community/admob/ios/Sources/AdMobPlugin/AdMobPlugin.swift')));
check('UMP durum değerleri plugin enumu ile uyumlu (REQUIRED / UNKNOWN)', /REQUIRED\s*=/.test(dts) && /UNKNOWN\s*=/.test(dts));

/* 4) yapılandırma */
check('config: enabled true, testMode false', mob.enabled === true && mob.testMode === false, 'enabled=' + mob.enabled + ' testMode=' + mob.testMode);
const APP_RE = /^ca-app-pub-(\d{16})~(\d{10})$/;
const UNIT_RE = /^ca-app-pub-(\d{16})\/(\d{10})$/;
const appM = APP_RE.exec(mob.appId || '');
const uR = UNIT_RE.exec((mob.units || {}).rewarded || '');
const uB = UNIT_RE.exec((mob.units || {}).banner || '');
const uI = UNIT_RE.exec((mob.units || {}).interstitial || '');
check('appId biçimi geçerli (ca-app-pub-…~…)', !!appM, mob.appId);
check('Ödüllü birim biçimi geçerli ve yayıncı appId ile aynı', !!uR && !!appM && uR[1] === appM[1], (mob.units || {}).rewarded);
check('Banner birimi biçimi geçerli ve yayıncı aynı', !!uB && !!appM && uB[1] === appM[1], (mob.units || {}).banner);
check('Geçiş birimi biçimi geçerli ve yayıncı aynı', !!uI && !!appM && uI[1] === appM[1], (mob.units || {}).interstitial);
const TEST_IDS = ['3940256099942544'];
const testIds = [mob.appId, (mob.units || {}).rewarded, (mob.units || {}).banner, (mob.units || {}).interstitial].join(' ');
check('Hiçbir canlı alanda Google test kimliği kalmamış', !TEST_IDS.some((t) => testIds.includes(t)), '');

const plist = read('ios/App/App/Info.plist');
const gad = /<key>GADApplicationIdentifier<\/key>\s*<string>([^<]+)<\/string>/.exec(plist);
check('Info.plist GADApplicationIdentifier = config.appId', !!gad && gad[1].trim() === mob.appId, gad && gad[1]);
const attM = /<key>NSUserTrackingUsageDescription<\/key>\s*<string>([^<]+)<\/string>/.exec(plist);
check('Info.plist ATT izin metni (NSUserTrackingUsageDescription) dolu', !!attM && attM[1].trim().length > 20, attM && attM[1].slice(0, 60));
const skCount = (plist.match(/<key>SKAdNetworkIdentifier<\/key>/g) || []).length;
check('Info.plist SKAdNetworkItems ≥ 30 ve Google ağı (cstr6suwn9) içeriyor', skCount >= 30 && plist.includes('cstr6suwn9.skadnetwork'), 'adet=' + skCount);
check('Info.plist ITSAppUsesNonExemptEncryption beyanı var (App Store şifreleme sorusu)', /ITSAppUsesNonExemptEncryption/.test(plist));

const adsTxt = read('app-ads.txt');
const line = 'google.com, pub-' + (appM ? appM[1] : '?') + ', DIRECT, f08c47fec0942fa0';
check('app-ads.txt yayıncı satırı appId yayıncı numarasıyla aynı', adsTxt.includes(line), line);

const priv = read('ios/App/App/PrivacyInfo.xcprivacy');
check('PrivacyInfo: cihaz kimliği + reklam verisi "tracking: true" ve "ThirdPartyAdvertising" olarak beyanlı',
  /NSPrivacyCollectedDataTypeDeviceID[\s\S]{0,200}NSPrivacyCollectedDataTypeTracking<\/key>\s*<true\/>/.test(priv) &&
  /NSPrivacyCollectedDataTypeAdvertisingData[\s\S]{0,200}NSPrivacyCollectedDataTypeTracking<\/key>\s*<true\/>/.test(priv) &&
  /NSPrivacyCollectedDataTypePurposeThirdPartyAdvertising/.test(priv));

const podfile = read('ios/App/Podfile');
check('Podfile: CapacitorCommunityAdmob podu var', /pod 'CapacitorCommunityAdmob'/.test(podfile));
const pkg = JSON.parse(read('package.json'));
const admobVer = JSON.parse(read('node_modules/@capacitor-community/admob/package.json')).version;
check('package.json @capacitor-community/admob v7 bağımlılığı (kurulu ' + admobVer + ')', /^\^?7\./.test(pkg.dependencies['@capacitor-community/admob'] || '') && /^7\./.test(admobVer));

/* 5) kopya senkronizasyonu: www ve ios/App/App/public güncel mi? */
[['www/js/ads-mobile-config.js', 'js/ads-mobile-config.js'],
 ['www/js/ads-mobile.js', 'js/ads-mobile.js'],
 ['www/js/ads.js', 'js/ads.js'],
 ['ios/App/App/public/js/ads-mobile-config.js', 'js/ads-mobile-config.js'],
 ['ios/App/App/public/js/ads-mobile.js', 'js/ads-mobile.js']].forEach(([copyRel, srcRel]) => {
  let ok = false, note = '';
  try { ok = read(copyRel) === read(srcRel); } catch (e) { note = 'kopya yok'; }
  check('Senkron kopya güncel: ' + copyRel, ok, note);
});

/* ------------------------------------------------------ B) SİMÜLASYON */
const BASE = 'http://127.0.0.1:8788/index.html?nativePreview=1';
const FAKE = (opts) => `(function(){
  window.__ad = { calls: [], listeners: {}, att: ${JSON.stringify(opts.att)}, consent: ${JSON.stringify(opts.consent)}, canRequestAds: ${opts.canRequestAds ? 'true' : 'false'}, failReward: ${opts.failReward ? 'true' : 'false'}, failInter: false, reward: ${opts.reward === false ? 'false' : 'true'} };
  var A = window.__ad;
  function rec(name, o) { A.calls.push({ name: name, args: o === undefined ? null : JSON.parse(JSON.stringify(o)) }); }
  var P = {
    initialize: function (o) { rec('initialize', o); return Promise.resolve(); },
    addListener: function (ev, fn) { (A.listeners[ev] = A.listeners[ev] || []).push(fn); return Promise.resolve({ remove: function () {} }); },
    requestTrackingAuthorization: function () { rec('requestTrackingAuthorization'); return Promise.resolve(); },
    trackingAuthorizationStatus: function () { rec('trackingAuthorizationStatus'); return Promise.resolve({ status: A.att }); },
    requestConsentInfo: function () { rec('requestConsentInfo'); return Promise.resolve({ status: A.consent, isConsentFormAvailable: A.consent === 'REQUIRED', canRequestAds: A.canRequestAds, privacyOptionsRequirementStatus: 'REQUIRED' }); },
    showConsentForm: function () { rec('showConsentForm'); return Promise.resolve({ status: 'OBTAINED', canRequestAds: A.canRequestAds }); },
    showPrivacyOptionsForm: function () { rec('showPrivacyOptionsForm'); return Promise.resolve(); },
    showBanner: function (o) { rec('showBanner', o); return Promise.resolve(); },
    hideBanner: function () { rec('hideBanner'); return Promise.resolve(); },
    prepareRewardVideoAd: function (o) { rec('prepareRewardVideoAd', o); return A.failReward ? Promise.reject(new Error('no fill')) : Promise.resolve({ adUnitId: o.adId }); },
    showRewardVideoAd: function () { rec('showRewardVideoAd'); return new Promise(function () {}); },
    prepareInterstitial: function (o) { rec('prepareInterstitial', o); return A.failInter ? Promise.reject(new Error('no fill')) : Promise.resolve({ adUnitId: o.adId }); },
    showInterstitial: function () { rec('showInterstitial'); return Promise.resolve(); }
  };
  window.__emit = function (ev, data) { (A.listeners[ev] || []).slice().forEach(function (f) { f(data || {}); }); };
  window.__calls = function (name) { return A.calls.filter(function (c) { return c.name === name; }); };
  if (!window.Capacitor) {
    window.Capacitor = { isNativePlatform: function () { return true; }, getPlatform: function () { return 'ios'; }, Plugins: { AdMob: P } };
  } else {
    window.Capacitor.isNativePlatform = function () { return true; };
    window.Capacitor.getPlatform = function () { return 'ios'; };
    window.Capacitor.Plugins = window.Capacitor.Plugins || {};
    window.Capacitor.Plugins.AdMob = P;
  }
})();`;

(async () => {
  console.log('\nB) Sahte native eklenti ile yaşam döngüsü simülasyonu');
  const browser = await chromium.launch({ executablePath: playwrightChrome(), args: ['--no-sandbox'] });

  async function newPage(opts, extraQuery) {
    const context = await browser.newContext({ viewport: { width: 410, height: 932 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/*', (route) => {
      const u = route.request().url();
      return (u.startsWith('http://127.0.0.1:8788') || u.startsWith('data:') || u.startsWith('blob:')) ? route.continue() : route.abort();
    });
    await page.addInitScript(FAKE(opts));
    await page.goto(BASE + (extraQuery || '') + '&t=' + Date.now(), { waitUntil: 'load' });
    await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state && window.BaklavaAdMob, null, { timeout: 12000 });
    await page.evaluate(() => {
      const A = window.BaklavaApp;
      A.el.welcomeScreen.classList.add('hidden'); A.closeModal();
      A.state.seenIntro = true; A.state.seenWelcome = true; A.state.tutorialDone = true;
      A.state.lives = 2; A.state.coins = 500; A.state.streak = 0; A.state.taught = { jelly: 1, chain: 1, caramel: 1, rock: 1, ingredient: 1 };
      A.state.adDaily = null; A.state.adMovesUsedFor = -1; A.Map.render();
    });
    await sleep(900);
    return { context, page, errors };
  }

  /* ---------- Senaryo 1: mutlu yol ---------- */
  console.log('\nB1) Mutlu yol: ATT izinli + UMP gerekmiyor → init, harita bannerı, ödüllü can, oyun içi banner gizleme');
  {
    const { context, page, errors } = await newPage({ att: 'authorized', consent: 'NOT_REQUIRED', canRequestAds: true });
    const init = await page.evaluate(() => window.__calls('initialize'));
    check('Harita açılırken eklenti init edildi (banner ilk ödüllü reklamı beklemiyor)', init.length === 1 && init[0].args && init[0].args.initializeForTesting === false, JSON.stringify(init[0] && init[0].args));
    const attCalls = await page.evaluate(() => ({ req: window.__calls('requestTrackingAuthorization').length, status: window.__calls('trackingAuthorizationStatus').length, consent: window.__calls('requestConsentInfo').length, form: window.__calls('showConsentForm').length }));
    check('ATT izni istendi + durum okundu; UMP sorgulandı, gerekmediği için form gösterilmedi', attCalls.req === 1 && attCalls.status === 1 && attCalls.consent === 1 && attCalls.form === 0, JSON.stringify(attCalls));
    const ban = await page.evaluate(() => window.__calls('showBanner'));
    const bo = ban[0] && ban[0].args || {};
    check('Harita banner\'ı gerçek birimle istendi (ADAPTIVE_BANNER, BOTTOM_CENTER, isTesting:false, npa:false)',
      ban.length === 1 && bo.adId === mob.units.banner && bo.adSize === 'ADAPTIVE_BANNER' && bo.position === 'BOTTOM_CENTER' && bo.isTesting === false && bo.npa === false && bo.margin === 0, JSON.stringify(bo));
    const space = await page.evaluate(() => ({ h: document.documentElement.style.getPropertyValue('--ad-banner-h'), has: document.body.classList.contains('has-banner') }));
    check('Banner alanı içerik için ayrıldı (--ad-banner-h 56px, has-banner)', space.h === '56px' && space.has === true, JSON.stringify(space));
    const status = await page.evaluate(() => window.BaklavaAdMob.status());
    check('Durum: native, configured, initialized, testMode:false, plugin ready', status.native && status.configured && status.initialized && status.testMode === false && status.plugin === 'ready', JSON.stringify(status));

    /* ödüllü can — gerçek arayüzden: canı 0 yap, bölümü başlat → "Canın Tükendi" → "Reklam İzle +1 Can" */
    await page.evaluate(() => { const A = window.BaklavaApp; A.state.lives = 0; A.startLevel(2); });
    await page.waitForFunction(() => document.querySelector('.modal.lives #adLife'), null, { timeout: 4000 });
    await page.click('#adLife');
    await sleep(350);
    const prep = await page.evaluate(() => window.__calls('prepareRewardVideoAd'));
    const po = prep[0] && prep[0].args || {};
    check('Ödüllü reklam gerçek birimle hazırlandı (isTesting:false, npa:false)', prep.length === 1 && po.adId === mob.units.rewarded && po.isTesting === false && po.npa === false, JSON.stringify(po));
    check('showRewardVideoAd çağrıldı', await page.evaluate(() => window.__calls('showRewardVideoAd').length === 1));
    await page.evaluate(() => { window.__emit('onRewardedVideoAdLoaded'); window.__emit('onRewardedVideoAdReward', { amount: 1, type: 'Odul' }); window.__emit('onRewardedVideoAdDismissed'); });
    await sleep(700);
    const after = await page.evaluate(() => ({ lives: window.BaklavaApp.state.lives, used: (window.BaklavaApp.state.adDaily || {}).used, overlay: !document.getElementById('overlay').hidden, inGame: document.body.classList.contains('in-game'), level: window.BaklavaApp.state.level }));
    check('Ödül verildi: can 0→1, günlük hak 1, bölüm yeniden başladı, ek sahne açılmadı', after.lives === 1 && after.used === 1 && after.overlay === false && after.inGame && after.level === 2, JSON.stringify(after));

    /* oyun içi (ödül sonrası bölüm yeniden başladı) → banner gizli */
    const hidden = await page.evaluate(() => ({ hide: window.__calls('hideBanner').length, h: document.documentElement.style.getPropertyValue('--ad-banner-h'), has: document.body.classList.contains('has-banner'), inGame: document.body.classList.contains('in-game') }));
    check('Oyun içinde banner gizlendi, alan 0 (tahta kapanmaz)', hidden.hide >= 1 && (hidden.h === '0px' || hidden.h === '') && hidden.has === false && hidden.inGame, JSON.stringify(hidden));
    /* haritaya dön → banner yeniden */
    const banBefore = await page.evaluate(() => window.__calls('showBanner').length);
    await page.evaluate(() => { window.BaklavaApp.closeModal(); window.BaklavaApp.Map.show(); });
    await sleep(700);
    const banAfter = await page.evaluate(() => ({ shown: window.__calls('showBanner').length, h: document.documentElement.style.getPropertyValue('--ad-banner-h') }));
    check('Haritaya dönünce banner yeniden gösterildi', banAfter.shown === banBefore + 1 && banAfter.h === '56px', JSON.stringify({ banBefore, banAfter }));

    /* ayarlar → reklam tercihleri */
    await page.evaluate(() => window.BaklavaApp.openSettings());
    await page.waitForFunction(() => document.querySelector('.modal.settings'), null, { timeout: 4000 });
    const clicked = await page.evaluate(() => { const b = document.getElementById('setAdPrefs'); if (!b) return false; b.click(); return true; });
    await sleep(300);
    const pref = await page.evaluate(() => ({ form: window.__calls('showPrivacyOptionsForm').length, toast: document.getElementById('toast').textContent }));
    check('Ayarlar → "Reklam Tercihleri" UMP gizlilik formunu açıyor', clicked && pref.form === 1 && /Reklam tercihleri güncellendi/.test(pref.toast), JSON.stringify(pref));
    await page.evaluate(() => window.BaklavaApp.closeModal());

    /* geçiş reklamı: ödüllü reklamdan hemen sonra (45 sn kuralı) → atlanır, akış devam */
    const gap = await page.evaluate(() => new Promise((res) => { let done = 0; window.BaklavaAds.maybeInterstitial(function () { done++; setTimeout(() => res({ done: done }), 80); }); }));
    check('45 sn kuralı: ödüllü reklamın hemen ardından geçiş reklamı istenmedi, akış tek kez devam etti', gap.done === 1 && (await page.evaluate(() => window.__calls('prepareInterstitial').length)) === 0, JSON.stringify(gap));

    check('B1: sayfa hatası yok', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  /* ---------- Senaryo 2: ATT reddi + UMP gerekli, izin yok ---------- */
  console.log('\nB2) ATT reddedildi + UMP formu "reklam istenemez" dedi → sonraki tüm istekler npa:true');
  {
    const { context, page, errors } = await newPage({ att: 'denied', consent: 'REQUIRED', canRequestAds: false });
    const c = await page.evaluate(() => ({ req: window.__calls('requestTrackingAuthorization').length, status: window.__calls('trackingAuthorizationStatus').length, form: window.__calls('showConsentForm').length, ban: window.__calls('showBanner')[0] && window.__calls('showBanner')[0].args }));
    check('UMP formu gösterildi (REQUIRED) ve banner npa:true ile istendi', c.form === 1 && c.req === 1 && c.status === 1 && c.ban && c.ban.npa === true, JSON.stringify(c));
    await page.evaluate(() => { window.__lifeDone = 0; window.BaklavaAds.rewardedLife(function () { window.__lifeDone++; window.BaklavaApp.addLife(1); }); });
    await sleep(350);
    const po = await page.evaluate(() => window.__calls('prepareRewardVideoAd')[0] && window.__calls('prepareRewardVideoAd')[0].args);
    check('Ödüllü reklam da kişiselleştirilmemiş (npa:true)', po && po.npa === true && po.adId === mob.units.rewarded, JSON.stringify(po));
    await page.evaluate(() => { window.__emit('onRewardedVideoAdReward', { amount: 1, type: 'Odul' }); window.__emit('onRewardedVideoAdDismissed'); });
    await sleep(350);
    check('npa ile de ödül verildi (reklam gösterilebiliyor, callback 1)', await page.evaluate(() => window.__lifeDone === 1 && window.BaklavaApp.state.lives === 3 && (window.BaklavaApp.state.adDaily || {}).used === 1));
    check('B2: sayfa hatası yok', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  /* ---------- Senaryo 3: kullanıcı ödülü almadan kapattı ---------- */
  console.log('\nB3) Kullanıcı reklamı ödül almadan kapattı → ödül yok, uyarı var, can değişmez');
  {
    const { context, page, errors } = await newPage({ att: 'authorized', consent: 'NOT_REQUIRED', canRequestAds: true });
    await page.evaluate(() => { window.__lifeDone = 0; window.BaklavaAds.rewardedLife(function () { window.__lifeDone++; }); });
    await sleep(300);
    await page.evaluate(() => { window.__emit('onRewardedVideoAdDismissed'); });
    await sleep(400);
    const r = await page.evaluate(() => ({ lives: window.BaklavaApp.state.lives, done: window.__lifeDone, used: (window.BaklavaApp.state.adDaily || {}).used || 0, toast: document.getElementById('toast').textContent, overlay: !document.getElementById('overlay').hidden }));
    check('Ödül verilmedi, can 2 olarak kaldı, günlük hak azalmadı, "Reklam tamamlanmadı" uyarısı', r.lives === 2 && r.done === 0 && r.used === 0 && /Reklam tamamlanmadı/.test(r.toast) && r.overlay === false, JSON.stringify(r));
    check('B3: sayfa hatası yok', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  /* ---------- Senaryo 4: reklam dolmadı → saray sahnesine düşüş ---------- */
  console.log('\nB4) Reklam dolmadı (prepare reddi) → Saray sahnesine düşer, ödül yine verilir (kilitlenme yok)');
  {
    const { context, page, errors } = await newPage({ att: 'authorized', consent: 'NOT_REQUIRED', canRequestAds: true, failReward: true }, '&adSecs=3');
    /* gerçek arayüz: can 0 → bölüm başlat → adLife → AdMob dolmuyor → yedek sahne */
    await page.evaluate(() => { const A = window.BaklavaApp; A.state.lives = 0; A.startLevel(2); });
    await page.waitForFunction(() => document.querySelector('.modal.lives #adLife'), null, { timeout: 4000 });
    await page.click('#adLife');
    await sleep(800);
    const scene = await page.evaluate(() => ({ cls: document.getElementById('modal').className, hasStage: !!document.querySelector('.ad-stage'), overlay: !document.getElementById('overlay').hidden, tried: window.__calls('prepareRewardVideoAd').length }));
    check('AdMob dolmayınca yedek sahne açıldı (modal.ad + .ad-stage)', scene.overlay && /ad/.test(scene.cls) && scene.hasStage && scene.tried === 1, JSON.stringify(scene));
    await page.waitForFunction(() => !!document.getElementById('adClaim'), null, { timeout: 9000 });
    await page.click('#adClaim');
    await sleep(700);
    const r = await page.evaluate(() => ({ lives: window.BaklavaApp.state.lives, used: (window.BaklavaApp.state.adDaily || {}).used, overlay: !document.getElementById('overlay').hidden, inGame: document.body.classList.contains('in-game') }));
    check('Sahne bitince ödül verildi (can 0→1, günlük hak 1, bölüm başladı)', r.lives === 1 && r.used === 1 && r.overlay === false && r.inGame, JSON.stringify(r));
    check('B4: sayfa hatası yok', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  /* ---------- Senaryo 5: geçiş reklamı kuralları (4. bölüm, her 3. galibiyet, 45 sn) ---------- */
  console.log('\nB5) Geçiş reklamı: 4. bölüm galibiyeti → "Sonraki Bölüm" gerçek birimle gösterir; hemen ikinci istek 45 sn kuralıyla atlanır');
  {
    const { context, page, errors } = await newPage({ att: 'authorized', consent: 'NOT_REQUIRED', canRequestAds: true });
    await page.evaluate(() => {
      const A = window.BaklavaApp;
      A.state.streak = 2; A.state.winsSinceAd = 2; A.state.unlocked = 10; A.startLevel(4);
    });
    await sleep(850);
    await page.evaluate(() => {
      const A = window.BaklavaApp, s = A.state, b = s.board;
      s.score = (s.cfg.target || 0) + 5000; s.ingredientsLeft = 0; s.orderHave = 99; b.jellyMap = {}; b.caramelLeft = 0;
      for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) { const x = b.grid[r][c]; if (x) { x.chain = 0; x.rock = 0; x.jelly = 0; } }
      s.winsSinceAd = 3;
    });
    const mv = await page.evaluate(() => window.BaklavaApp.state.board.findHint());
    const tap = async (p) => { const q = await page.evaluate(({ r, c }) => { const t = document.querySelector('.tile[data-r="' + r + '"][data-c="' + c + '"]'); const b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, p); await page.mouse.click(q.x, q.y); };
    await tap(mv[0]); await sleep(70); await tap(mv[1]);
    await page.waitForFunction(() => !document.getElementById('overlay').hidden, null, { timeout: 15000 }).catch(() => {});
    await sleep(350);
    await page.click('#nextBtn');
    await sleep(800);
    const r = await page.evaluate(() => ({
      prep: window.__calls('prepareInterstitial'), shown: window.__calls('showInterstitial').length,
      level: window.BaklavaApp.state.level, wins: window.BaklavaApp.state.winsSinceAd, inGame: document.body.classList.contains('in-game'), streak: window.BaklavaApp.state.streak
    }));
    check('Geçiş reklamı gerçek birimle hazırlanıp gösterildi (ADAPTIVE değil, standart; isTesting:false)',
      r.prep.length === 1 && r.prep[0].args.adId === mob.units.interstitial && r.prep[0].args.isTesting === false && r.prep[0].args.npa === false && r.shown === 1, JSON.stringify(r.prep[0] && r.prep[0].args));
    check('Reklamdan sonra Bölüm 5 başladı, seri ×3, ara reklam sayacı sıfır', r.level === 5 && r.inGame && r.streak === 3 && r.wins === 0, JSON.stringify(r));
    const again = await page.evaluate(() => new Promise((res) => { let done = 0; window.BaklavaAds.maybeInterstitial(function () { done++; setTimeout(() => res({ done: done }), 80); }); }));
    const prepAfter = await page.evaluate(() => window.__calls('prepareInterstitial').length);
    check('Hemen ardından ikinci geçiş isteği 45 sn kuralıyla atlandı (yeni prepare yok, akış devam)', again.done === 1 && prepAfter === 1, JSON.stringify(again));
    check('B5: sayfa hatası yok', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  /* ---------- Senaryo 6: ilk 3 bölümde geçiş reklamı yok ---------- */
  console.log('\nB6) İlk 3 bölüm: 3. bölüm galibiyetinde bile geçiş reklamı gösterilmez');
  {
    const { context, page, errors } = await newPage({ att: 'authorized', consent: 'NOT_REQUIRED', canRequestAds: true });
    await page.evaluate(() => { const A = window.BaklavaApp; A.state.winsSinceAd = 3; A.state.unlocked = 10; A.startLevel(3); });
    await sleep(850);
    await page.evaluate(() => {
      const A = window.BaklavaApp, s = A.state, b = s.board;
      s.score = (s.cfg.target || 0) + 5000; b.jellyMap = {}; b.caramelLeft = 0;
      for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) { const x = b.grid[r][c]; if (x) { x.chain = 0; x.rock = 0; x.jelly = 0; } }
      s.winsSinceAd = 3;
    });
    const mv = await page.evaluate(() => window.BaklavaApp.state.board.findHint());
    const tap = async (p) => { const q = await page.evaluate(({ r, c }) => { const t = document.querySelector('.tile[data-r="' + r + '"][data-c="' + c + '"]'); const b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, p); await page.mouse.click(q.x, q.y); };
    await tap(mv[0]); await sleep(70); await tap(mv[1]);
    await page.waitForFunction(() => !document.getElementById('overlay').hidden, null, { timeout: 15000 }).catch(() => {});
    await sleep(350);
    const hasNext = await page.evaluate(() => !!document.getElementById('nextBtn'));
    if (hasNext) { await page.click('#nextBtn'); await sleep(800); }
    const r = await page.evaluate(() => ({ prep: window.__calls('prepareInterstitial').length, level: window.BaklavaApp.state.level, inGame: document.body.classList.contains('in-game') }));
    check('İlk 3 bölümde ara reklam istenmedi, Bölüm 4 başladı', r.prep === 0 && r.level === 4 && r.inGame, JSON.stringify(r));
    check('B6: sayfa hatası yok', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  await browser.close();
  const fails = results.filter((r) => !r.ok);
  console.log('\n════════ ÖZET ════════');
  console.log('toplam uyumluluk kontrolü: ' + results.length + '  ✓ ' + (results.length - fails.length) + '  ✗ ' + fails.length);
  if (fails.length) fails.forEach((f) => console.log('  ✗ ' + f.name + ' — ' + f.detail));
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error('Uyumluluk testi çöktü:', e); process.exit(1); });
