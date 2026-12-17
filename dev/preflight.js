/* ==========================================================================
   Yayın öncesi doğrulama:  node dev/preflight.js
   Zorunlu dosyalar, AdSense kimliği tutarlılığı, şablon değer artıkları,
   JS sözdizimi, tatlı görselleri ve robots kurallarını denetler.
   Çıkış kodu 0 = yayına hazır, 1 = düzeltilecek madde var.
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const exists = f => fs.existsSync(path.join(ROOT, f));

let errors = 0, warns = 0;
const ok = m => console.log('  \x1b[32m✓\x1b[0m ' + m);
const bad = m => { errors++; console.log('  \x1b[31m✗\x1b[0m ' + m); };
const warn = m => { warns++; console.log('  \x1b[33m!\x1b[0m ' + m); };
const head = m => console.log('\n\x1b[1m' + m + '\x1b[0m');

/* ---------------------------------------------------------- 1. dosyalar */
head('1) Zorunlu dosyalar');
['index.html', 'privacy.html', 'ads.txt', 'robots.txt', 'sitemap.xml',
 'vercel.json', 'favicon.svg', 'css/style.css', 'css/worldmap.css', 'css/ui.css',
 'js/data.js', 'js/render.js', 'js/board.js', 'js/fx.js', 'js/ui-icons.js', 'js/app.js',
 'js/ads.js', 'js/adsense.js', 'js/adsense-config.js', 'js/worldmap.js', 'js/map.js', 'js/meta.js', 'js/game.js'
].forEach(f => exists(f) ? ok(f) : bad('eksik: ' + f));

/* ------------------------------------------------------ 2. AdSense kimliği */
head('2) AdSense yapılandırması');

const cfgSrc = read('js/adsense-config.js');
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(cfgSrc, ctx);
const cfg = ctx.window.BAKLAVA_ADS || {};

const client = String(cfg.client || '');
const clientOk = /^ca-pub-\d{16}$/.test(client) && !/^ca-pub-0{16}$/.test(client);

const adsTxt = read('ads.txt');
const adsMatch = adsTxt.match(/google\.com,\s*(pub-\d{16})/);
const pubNum = adsMatch ? adsMatch[1] : null;

if (clientOk) ok('client biçimi geçerli: ' + client);
else if (/^ca-pub-0{16}$/.test(client)) {
  warn('AdSense yayıncı kimliği henüz girilmedi (ca-pub-000…0) — ' +
    'başvuru onaylanınca js/adsense-config.js + ads.txt güncelle');
} else bad('client geçersiz: ' + (client || '(boş)') + ' — js/adsense-config.js');

if (!pubNum) bad('ads.txt içinde "google.com, pub-XXXXXXXXXXXX, DIRECT, ..." satırı yok');
else if (/^pub-0{16}$/.test(pubNum)) warn('ads.txt hâlâ şablon değerde: ' + pubNum);
else ok('ads.txt yayıncı numarası: ' + pubNum);

if (pubNum && clientOk && client.replace('ca-', '') !== pubNum) {
  bad('ads.txt (' + pubNum + ') ile config client (' + client + ') farklı!');
} else if (pubNum && clientOk) {
  ok('ads.txt ile client aynı yayıncıyı gösteriyor');
}

if (cfg.enabled === true && clientOk && cfg.testMode === false) {
  ok('reklamlar açık (enabled:true, testMode:false)');
} else if (cfg.enabled === true && !clientOk) {
  bad('enabled:true ama geçerli pub ID yok — reklam istenmez');
} else {
  warn('reklamlar kapalı (enabled:' + cfg.enabled + ', testMode:' + cfg.testMode +
    ') — AdSense onayından sonra aç');
}

/* --------------------------------------------------- 3. şablon artıkları */
head('3) Şablon / örnek değer artıkları');
const templates = [
  ['privacy.html', 'ornek-alan.com', 'iletişim e-postası örnek'],
  ['privacy.html', 'example-domain.com', 'iletişim e-postası örnek (EN)'],
  ['robots.txt', 'baklava-crush.vercel.app', 'eski Vercel adresi'],
  ['sitemap.xml', 'baklava-crush.vercel.app', 'eski Vercel adresi'],
  ['index.html', 'baklava-crush.vercel.app', 'eski Vercel adresi']
];
templates.forEach(([f, needle, label]) => {
  if (read(f).includes(needle)) warn(f + ' → ' + label + ' ("' + needle + '") hâlâ duruyor');
  else ok(f + ' → ' + label + ' temiz');
});

/* alan adı tutarlılığı: canonical / sitemap / robots aynı host'u göstermeli */
const SITE = 'www.baklavacrush.com';
const hostChecks = [
  ['index.html', /<link rel="canonical" href="https:\/\/([^\/"]+)/, 'canonical'],
  ['robots.txt', /Sitemap:\s*https:\/\/([^\/\s]+)/, 'sitemap'],
  ['sitemap.xml', /<loc>https:\/\/([^\/<]+)/, 'loc']
];
hostChecks.forEach(([f, re, label]) => {
  const m = read(f).match(re);
  if (!m) warn(f + ' → ' + label + ' alan adı okunamadı');
  else if (m[1] === SITE) ok(f + ' → ' + label + ' = ' + SITE);
  else warn(f + ' → ' + label + ' = ' + m[1] + ' (' + SITE + ' olmalı)');
});

/* ------------------------------------------------------- 4. JS sözdizimi */
head('4) JavaScript sözdizimi');
fs.readdirSync(path.join(ROOT, 'js'))
  .filter(f => f.endsWith('.js'))
  .forEach(f => {
    const p = path.join(ROOT, 'js', f);
    try {
      new vm.Script(fs.readFileSync(p, 'utf8'), { filename: f });
      ok('js/' + f);
    } catch (e) {
      bad('js/' + f + ' → ' + e.message);
    }
  });

/* ------------------------------------------------------ 5. tatlı görselleri */
head('5) Tatlı görselleri (7 render)');
const dataSrc = read('js/data.js');
const photos = [...dataSrc.matchAll(/photo:\s*'([^']+)'/g)].map(m => m[1]);
if (photos.length === 7) ok('data.js içinde 7 tatlı tanımlı');
else bad('data.js içinde ' + photos.length + ' tatlı var (7 olmalı)');

photos.forEach(name => {
  const p = path.join(ROOT, 'assets', 'sweets', name + '.png');
  if (!fs.existsSync(p)) bad('eksik görsel: assets/sweets/' + name + '.png');
});
if (photos.every(n => exists('assets/sweets/' + n + '.png'))) ok('tüm görseller mevcut');

const extra = fs.readdirSync(path.join(ROOT, 'assets', 'sweets'))
  .filter(f => f.endsWith('.png'))
  .filter(f => photos.indexOf(f.replace('.png', '')) === -1);
if (extra.length) warn('kullanılmayan görsel: ' + extra.join(', '));

/* ------------------------------------------------------ 5b. dünya fonları */
head('5b) Dünya haritası fonları (10 raster)');

/* data.js'teki gerçek yollar (jpg veya png olabilir) */
const bgPath = {};
[...dataSrc.matchAll(/bgImage:\s*'assets\/map\/(world-(\d{2})\.(?:png|jpe?g|webp))'/g)]
  .forEach(m => { bgPath[m[2]] = 'assets/map/' + m[1]; });

/* PNG başlığından boyut */
function pngSize(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const h = Buffer.alloc(24);
    if (fs.readSync(fd, h, 0, 24, 0) !== 24) return null;
    if (h.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return null;
    return { width: h.readUInt32BE(16), height: h.readUInt32BE(20) };
  } finally { fs.closeSync(fd); }
}

/* JPEG başlığından boyut (SOF0/SOF2 segmenti) */
function jpegSize(file) {
  const b = fs.readFileSync(file);
  if (b[0] !== 0xFF || b[1] !== 0xD8) return null;
  let i = 2;
  while (i < b.length - 9) {
    if (b[i] !== 0xFF) { i++; continue; }
    const marker = b[i + 1];
    const len = b.readUInt16BE(i + 2);
    if (marker >= 0xC0 && marker <= 0xCF &&
        marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC) {
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

let found = 0;
for (let n = 1; n <= 10; n++) {
  const key = String(n).padStart(2, '0');
  const rel = bgPath[key];
  if (!rel) { warn('data.js içinde dünya ' + n + ' için bgImage tanımsız'); continue; }

  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) {
    warn('henüz yok: ' + rel + ' — bu dünya SVG siluetiyle görünür');
    continue;
  }

  const size = /\.png$/i.test(rel) ? pngSize(abs) : jpegSize(abs);
  if (!size) { bad('okunamayan görsel: ' + rel); continue; }

  const ratio = size.width / size.height;
  const kb = Math.round(fs.statSync(abs).size / 1024);
  const okRatio = Math.abs(ratio - 16 / 9) < 0.02;
  const okSize = size.width >= 1280 && kb <= 600;

  if (okRatio && okSize) {
    found++;
    ok(rel + ' → ' + size.width + '×' + size.height + ' · ' + kb + ' KB');
  } else if (!okRatio) {
    bad(rel + ' → oran ' + ratio.toFixed(2) + ' (16:9 olmalı)');
  } else {
    bad(rel + ' → ' + size.width + '×' + size.height + ' · ' + kb + ' KB (en az 1280px genişlik, en çok 600 KB)');
  }
}
if (found === 10) ok('10 dünya fonu eksiksiz ve optimize');
else warn(found + '/10 dünya fonu hazır — kalanlar SVG siluetiyle görünür');

/* npm script'leri var olan dosyaları mı gösteriyor? */
const pkg = JSON.parse(read('package.json'));
const brokenScripts = Object.entries(pkg.scripts || {})
  .map(([k, v]) => [k, (String(v).match(/node\s+(dev\/[\w.-]+\.js)/) || [])[1]])
  .filter(([, f]) => f && !exists(f));
if (brokenScripts.length) {
  bad('package.json script hedefi yok: ' + brokenScripts.map(([k, f]) => k + ' → ' + f).join(', '));
} else {
  ok('package.json script hedefleri mevcut');
}

/* Harita fonları SW tarafından tembel önbelleğe alınıyor mu? */
const swSrc = read('sw.js');
if (/isAsset/.test(swSrc) && /\/assets\//.test(swSrc) && /cache-first/i.test(swSrc)) {
  ok('service worker assets/map fonlarını cache-first ile tembel önbellekliyor');
} else {
  warn('service worker assets/ önbellek kuralı doğrulanamadı');
}

/* ----------------------------------------------------------- 6. robots */
head('6) robots.txt');
const robots = read('robots.txt');
if (/Disallow:\s*\/dev\//.test(robots)) ok('dev/ kapalı');
else warn('dev/ robots.txt içinde kapalı değil');
if (/Disallow:\s*\/docs\//.test(robots)) ok('docs/ kapalı');
else warn('docs/ robots.txt içinde kapalı değil');

/* --------------------------------------------------------- 7. reklam yolu */
head('7) Reklam entegrasyonu');
const adsJs = read('js/ads.js');
if (/tryNetwork/.test(adsJs) && /play\(kind, onDone/.test(adsJs)) {
  ok('ağ → sahne geri düşüşü tanımlı');
} else {
  bad('ads.js içinde ağ/sahne geri düşüşü bulunamadı');
}
if (/ensureConsent/.test(read('js/adsense.js'))) ok('çerez onayı kapısı var');
else bad('adsense.js içinde onay kapısı yok');
if (/adViewed/.test(read('js/adsense.js'))) ok('ödül yalnızca adViewed ile veriliyor');
else bad('ödül doğrulaması (adViewed) yok');

/* ------------------------------------------------- 7b. mobil (App Store) */
head('7b) iOS / App Store hazırlığı');
[
  ['package.json', 'Capacitor bağımlılıkları'],
  ['capacitor.config.json', 'native kabuk yapılandırması'],
  ['manifest.webmanifest', 'PWA manifesti'],
  ['sw.js', 'çevrimdışı service worker'],
  ['js/ads-mobile.js', 'AdMob köprüsü'],
  ['js/ads-mobile-config.js', 'AdMob birim kimlikleri'],
  ['js/native.js', 'haptic + bildirim katmanı'],
  ['app-ads.txt', 'AdMob uygulama doğrulaması'],
  ['ios/App/App/PrivacyInfo.xcprivacy', 'gizlilik bildirimi (zorunlu)'],
  ['ios/Info.plist.ekler.md', 'ATT + SKAdNetwork anahtarları']
].forEach(([f, label]) => exists(f) ? ok(label) : bad('eksik: ' + f));

const mobCfgSrc = read('js/ads-mobile-config.js');
const mobCtx = { window: {} };
vm.createContext(mobCtx);
vm.runInContext(mobCfgSrc, mobCtx);
const mob = mobCtx.window.BAKLAVA_ADS_MOBILE || {};

/* Reklamlar test birimleriyle de çalışır: gerçek kimlik yoksa veya
   testMode açıksa Google'ın resmî test birimleri kullanılır. */
const testUnits = (mob.testUnits || {}).ios || {};
const effectiveUnit = mob.testMode
  ? testUnits.rewarded
  : (mob.units || {}).rewarded;

if (mob.testMode === true) {
  warn('AdMob test birimleri kullanılıyor — mağazaya çıkmadan gerçek kimlikleri gir');
} else {
  ok('AdMob canlı modda (gerçek birim kimlikleri)');
}

if (!mob.enabled) {
  warn('AdMob kapalı (enabled:false) — reklam istenmez, oyun sahneye düşer');
} else if (effectiveUnit) {
  ok('Ödüllü reklam birimi hazır: ' + effectiveUnit);
  if ((mob.units || {}).rewarded) {
    ok('Gerçek ödüllü birim kimliği girilmiş');
  } else {
    warn('units.rewarded boş — test birimi kullanılıyor (gelir yazmaz)');
  }
} else {
  bad('enabled:true ama kullanılabilir ödüllü birim yok (units + testUnits boş)');
}

const att = read('ios/Info.plist.ekler.md');
if (/NSUserTrackingUsageDescription/.test(att)) ok('ATT izin metni var');
else bad('ATT metni (NSUserTrackingUsageDescription) yok — iOS 14.5+ ret sebebi');
if (/SKAdNetworkItems/.test(att)) ok('SKAdNetwork kimlikleri var');
else warn('SKAdNetwork kimlikleri yok — reklam geliri düşer');

if (exists('ios/App/App/PrivacyInfo.xcprivacy')) ok('Privacy Manifest hazır');
else bad('Privacy Manifest yok — Mayıs 2024ten beri zorunlu');

/* ---- Xcode projesi gerçekten var mı ve zorunlu ayarlar yerinde mi? ---- */
head('7c) Xcode projesi bütünlüğü');
const xcodeChecks = [
  ['ios/App/App.xcodeproj/project.pbxproj', 'Xcode proje dosyası'],
  ['ios/App/App/Info.plist', 'Info.plist'],
  ['ios/App/App/AppDelegate.swift', 'AppDelegate'],
  ['ios/App/App/public/index.html', 'Web varlıkları (public/)'],
  ['ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', 'Uygulama simgesi']
];
xcodeChecks.forEach(([f, label]) => exists(f) ? ok(label) : bad('eksik: ' + f));

/* CocoaPods workspace'i Mac'te `pod install` üretir — burada olmaması normal */
if (exists('ios/App/App.xcworkspace/contents.xcworkspacedata')) {
  ok('CocoaPods workspace hazır');
} else {
  warn('App.xcworkspace yok — Mac\'te `cd ios/App && pod install` üretir (normal)');
}

/* Paylaşılan şema ZORUNLU: Xcode GUI olmadan (CI) `-scheme App` çalışmaz.
   Bu dosya yoksa ne GitHub Actions ne Codemagic derleyebilir. */
const schemePath = 'ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme';
if (exists(schemePath)) {
  const pbxId = (read('ios/App/App.xcodeproj/project.pbxproj')
    .match(/([0-9A-F]{24}) \/\* App \*\/ = \{\s*isa = PBXNativeTarget;/) || [])[1];
  const scheme = read(schemePath);
  if (pbxId && scheme.indexOf(pbxId) !== -1) ok('Paylaşılan Xcode şeması (App) hedefe bağlı');
  else bad('App.xcscheme hedef kimliği projeyle eşleşmiyor — CI derlemesi şemayı bulamaz');
} else {
  bad('Paylaşılan şema yok — CI (GitHub Actions / Codemagic) -scheme App ile derleyemez');
}

if (exists('ios/App/App/Info.plist')) {
  const ip = read('ios/App/App/Info.plist');
  if (/NSUserTrackingUsageDescription/.test(ip)) ok('Info.plist → ATT izin metni');
  else bad('Info.plist → ATT metni yok (iOS ret sebebi)');
  if (/GADApplicationIdentifier/.test(ip)) ok('Info.plist → AdMob uygulama kimliği');
  else bad('Info.plist → GADApplicationIdentifier yok');
  if (/SKAdNetworkItems/.test(ip)) ok('Info.plist → SKAdNetwork listesi');
  else warn('Info.plist → SKAdNetwork yok, reklam geliri düşer');
}

if (exists('ios/App/App.xcodeproj/project.pbxproj')) {
  const pbx = read('ios/App/App.xcodeproj/project.pbxproj');
  if (/PrivacyInfo\.xcprivacy in Resources/.test(pbx)) ok('PrivacyInfo hedefe bağlı (Copy Bundle Resources)');
  else bad('PrivacyInfo.xcprivacy Xcode hedefine eklenmemiş');
  const bid = (pbx.match(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/) || [])[1];
  if (bid) ok('Bundle ID: ' + bid);
}

/* simge alfa kanalı denetimi (App Store şartı) */
try {
  const { execSync } = require('child_process');
  execSync('node "' + path.join(__dirname, 'check-alpha.js') + '" "' +
    path.join(ROOT, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png') + '"',
    { stdio: 'pipe' });
  ok('App Store simgesi alfa kanalı içermiyor');
} catch (e) {
  bad('Uygulama simgesinde alfa kanalı var — App Store reddeder');
}

if (exists('codemagic.yaml')) ok('Codemagic IPA derleme hattı');
else warn('codemagic.yaml yok — bulut IPA derlemesi kuramazsın');

/* ---- Test IPA hattı (GitHub Actions, imzasız sideload derlemesi) ---- */
const ghWf = '.github/workflows/ios-ipa.yml';
if (exists(ghWf)) {
  const wf = read(ghWf);
  if (/CODE_SIGNING_ALLOWED=NO/.test(wf) && /iphoneos/.test(wf)) {
    ok('GitHub Actions test IPA hattı (imzasız, cihaz mimarisi)');
  } else {
    bad('GitHub Actions hattı cihaz (iphoneos) derlemesi üretmiyor — IPA kurulamaz');
  }
  /* Ücretsiz Apple ID Game Center/iCloud yetkisini imzalayamaz → çıkarılmalı */
  if (/CODE_SIGN_ENTITLEMENTS=""/.test(wf)) ok('Sideload derlemesinde yetkiler boşaltılıyor (ücretsiz imza uyumu)');
  else warn('Sideload hattı CODE_SIGN_ENTITLEMENTS boşaltmıyor — ücretsiz Apple ID imzalamayı reddedebilir');
  if (/upload-artifact/.test(wf)) ok('IPA artifact olarak yükleniyor');
  else warn('IPA artifact adımı yok — indirilemez');
} else {
  warn(ghWf + ' yok — test IPA üretimi için Codemagic üyeliği gerekir');
}

if (exists('IPA-TEST.md')) ok('Test IPA kurulum kılavuzu (IPA-TEST.md)');
else warn('IPA-TEST.md yok — Sideloadly adımları belgelenmemiş');

/* ------------------------------------------- 7d. App Store yayın paketi */
head('7d) App Store yayın paketi');

/* iPhone-only olmalı: iPad desteği olmadan tam ekran düzen garanti edilir */
const pbx = read('ios/App/App.xcodeproj/project.pbxproj');
if (/TARGETED_DEVICE_FAMILY = "1";/.test(pbx)) ok('Yalnızca iPhone hedefli (TARGETED_DEVICE_FAMILY = 1)');
else warn('TARGETED_DEVICE_FAMILY hâlâ "1,2" — iPad düzeni test edilmemiş olabilir');

const deploys = [...pbx.matchAll(/IPHONEOS_DEPLOYMENT_TARGET = ([\d.]+);/g)].map(m => m[1]);
if (deploys.length && deploys.every(v => Number(v) >= 15)) ok('Dağıtım hedefi iOS ' + deploys[0] + ' (Capacitor 7 + AdMob 7 için doğru)');
else warn('Dağıtım hedefi ' + [...new Set(deploys)].join('/') + ' — Capacitor 7 en az iOS 15 ister');

const ip2 = read('ios/App/App/Info.plist');
if (/ITSAppUsesNonExemptEncryption/.test(ip2)) ok('Şifreleme beyanı (ITSAppUsesNonExemptEncryption) var');
else warn('ITSAppUsesNonExemptEncryption yok — her yüklemede ek soru çıkar');
if (/LSApplicationCategoryType/.test(ip2)) ok('Kategori: oyun/bulmaca');
else warn('LSApplicationCategoryType yok — App Store kategorisi elle seçilir');
if (/UIInterfaceOrientationLandscape/.test(ip2)) warn('Yatay yönlendirme açık — oyun dikey tasarlandı');
else ok('Yalnızca dikey tutuş');

/* açılış ekranı: portre görsel + güvenli alan */
const splashSet = 'ios/App/App/Assets.xcassets/Splash.imageset';
if (exists(splashSet + '/splash-portrait.png')) ok('Açılış ekranı görseli (portre) hazır');
else warn('Açılış ekranı portre görseli yok — dev/make-brand.ps1 çalıştır');

/* uygulama kabuğu CSS katmanı yalnızca native sınıfla çalışmalı.
   Kural: her üst düzey seçici `html.native-app` ile başlar (veya @media
   içindedir). Böylece web sitesi hiç etkilenmez. */
const iosCss = exists('css/ios.css') ? read('css/ios.css') : '';
if (!iosCss) {
  bad('css/ios.css yok — uygulama tam ekran kuralları uygulanmaz');
} else {
  /* yorumları çıkar, @media bloklarını da düzleştir */
  const flat = iosCss
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@media[^{]*\{/g, '\n');
  const selectors = [];
  let depth = 0, buf = '';
  for (const ch of flat) {
    if (ch === '{') {
      if (depth === 0 && buf.trim()) selectors.push(buf.trim());
      depth++; buf = '';
    } else if (ch === '}') {
      depth = Math.max(0, depth - 1); buf = '';
    } else if (depth === 0) {
      buf += ch;
    }
  }
  const unscoped = selectors.filter(sel =>
    !sel.split(',').every(part => /^html\.native-app\b/.test(part.trim())));
  if (!unscoped.length) ok('css/ios.css yalnızca native-app kapsamında (web etkilenmez)');
  else bad('css/ios.css kapsamsız kural(lar): ' + unscoped.slice(0, 3).join(' | '));
}

/* AdMob köprüsü doğru eklenti API'sini kullanmalı (v7 yöntem adları) */
const mobJs = read('js/ads-mobile.js');
if (/prepareRewardVideoAd/.test(mobJs) && /showRewardVideoAd/.test(mobJs)) {
  ok('AdMob v7 API kullanılıyor (prepareRewardVideoAd/showRewardVideoAd)');
} else {
  bad('AdMob köprüsü v7 API adlarını kullanmıyor — reklamlar yüklenmez');
}
if (/onRewardedVideoAdReward/.test(mobJs)) ok('Ödül olayı doğru: onRewardedVideoAdReward');
else bad('Ödül olayı yanlış ada bağlı — ödül verilmez');

/* bulut kayıt: native kabuk mutlak adres kullanmalı */
const saveCfg = read('js/save-config.js');
if (/native \?/.test(saveCfg) && /api\/save/.test(saveCfg)) ok('Bulut kayıt adresi native/web ayrımı yapıyor');
else warn('save-config.js native kabukta göreli /api/save kullanıyor olabilir');

/* CORS: uygulama kaynağına izin verilmeli */
if (exists('api/save.js')) {
  const api = read('api/save.js');
  if (/capacitor:\/\/localhost/.test(api)) ok('Bulut kayıt ucu uygulama kaynağına CORS izni veriyor');
  else bad('api/save.js CORS başlığı yok — uygulamadan bulut kayıt çalışmaz');
}

/* mağaza görselleri */
const shotsDir = 'assets/appstore/shots';
['6.9', '6.5'].forEach(size => {
  const dir = shotsDir + '/' + size;
  if (!exists(dir)) { warn('ekran görüntüsü yok: ' + dir + ' — node dev/appstore-shots.js'); return; }
  const n = fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.png')).length;
  if (n >= 3) ok(size + '" ekran görüntüleri: ' + n + ' adet');
  else warn(size + '" için yalnızca ' + n + ' görüntü var (en az 3 önerilir)');
});

if (exists('assets/appstore/icon-1024.png')) ok('App Store simgesi (assets/appstore/icon-1024.png)');
else warn('App Store simgesi yok — dev/make-brand.ps1');

/* ------------------------------------------------ 8. yayına giren görseller */
head('8) Paylaşım görselleri (yayında erişilebilir mi?)');
const ignored = read('.vercelignore');
const ignoredDirs = ignored.split(/\r?\n/)
  .map(l => l.trim().replace(/\/$/, ''))
  .filter(l => l && !l.startsWith('#') && !l.includes('*'));

const ogMeta = [...read('index.html').matchAll(/content="https:\/\/[^"]*\/([^"/]+\.(?:png|jpg|svg|webp))"/g)]
  .map(m => m[1]);

if (!ogMeta.length) {
  warn('index.html içinde paylaşım görseli (og:image) tanımlı değil');
} else {
  [...new Set(ogMeta)].forEach(file => {
    const full = ['assets', '', 'img', 'images']
      .map(d => path.join(ROOT, d, file))
      .find(p => fs.existsSync(p));
    if (!full) { bad('paylaşım görseli bulunamadı: ' + file); return; }
    const rel = path.relative(ROOT, full).replace(/\\/g, '/');
    const excluded = ignoredDirs.some(d => rel === d || rel.startsWith(d + '/'));
    if (excluded) bad(rel + ' yayına dahil edilmiyor (.vercelignore) — og:image kırılır');
    else ok(rel + ' yayında erişilebilir');
  });
}

/* ---- hesap / bulut kayıt ---- */
head('9) Hesap ve bulut kayıt');
[
  ['js/save-config.js', 'kayıt yapılandırması'],
  ['js/save.js', 'SaveManager (birleştirme + eşitleme)'],
  ['js/gamecenter.js', 'Game Center köprüsü'],
  ['api/save.js', 'bulut kayıt ucu (Vercel Function)'],
  ['dev/server.js', 'yerel dev sunucu + /api/save taklidi']
].forEach(([f, label]) => exists(f) ? ok(label) : bad('eksik: ' + f));

if (exists('api/save.js')) {
  const api = read('api/save.js');
  if (/UPSTASH_REDIS_REST_URL/.test(api)) ok('Redis ortam değişkenleri okunuyor');
  else warn('api/save.js Redis yapılandırması tanımlı değil');
  if (/503/.test(api)) ok('yapılandırma yoksa 503 + yerel kayda düşüş');
  else warn('sunucu kapalıyken davranış tanımsız');
}

if (exists('js/save.js')) {
  const sv = read('js/save.js');
  if (/S.merge/.test(sv) && /maxMap/.test(sv)) ok('çakışma birleştirme (maks) tanımlı');
  else bad('save.js birleştirme mantığı eksik');
  if (/exportCode|importCode/.test(sv)) ok('çevrimdışı kayıt kodu var');
  else warn('kayıt kodu (export/import) yok');
}

/* Xcode projesine Game Center dosyaları ekli mi?
   Capacitor 7, yerel eklentileri capacitor.config.json listesinden otomatik
   kaydetmez; bu yüzden MainViewController.swift içinde elle kayıt şart.
   (Eski Objective-C köprüsü Swift sınıfıyla çakıştığı için kaldırıldı.) */
head('9b) iOS Game Center dosyaları');
const gcFiles = [
  ['ios/App/App/GameCenterPlugin.swift', 'Swift eklentisi'],
  ['ios/App/App/App.entitlements', 'Game Center + iCloud yetkileri']
];
gcFiles.forEach(([f, label]) => exists(f) ? ok(label) : bad('eksik: ' + f));

if (exists('ios/App/App/MainViewController.swift')) {
  const mvc = read('ios/App/App/MainViewController.swift');
  if (/registerPluginInstance\(GameCenterPlugin\(\)\)/.test(mvc)) {
    ok('Game Center eklentisi köprüde elle kaydediliyor');
  } else {
    bad('MainViewController GameCenterPlugin kaydetmiyor — lider tablosu çalışmaz');
  }
} else {
  bad('MainViewController.swift yok — yerel eklenti kaydedilemez');
}

/* Swift sınıfıyla çakışan eski Objective-C köprüsü kalmamalı */
if (exists('ios/App/App/GameCenterPlugin.m')) {
  bad('GameCenterPlugin.m hâlâ var — Swift sınıfıyla çakışır (derleme hatası)');
} else {
  ok('Çakışan Objective-C köprüsü kaldırılmış');
}
if (/GameCenterPlugin\.m/.test(read('ios/App/App.xcodeproj/project.pbxproj'))) {
  bad('Xcode projesi hâlâ GameCenterPlugin.m referansı içeriyor');
} else {
  ok('Xcode projesi temiz (MainViewController hedefe bağlı)');
}

if (exists('ios/App/App/xcprivacy') === false && exists('ios/App/App/PrivacyInfo.xcprivacy')) {
  const pv = read('ios/App/App/PrivacyInfo.xcprivacy');
  if (/NSPrivacyCollectedDataTypeGameplayContent/.test(pv)) ok('gizlilik: oyun içeriği beyanı');
  else warn('gizlilik bildiriminde Game Center verisi beyan edilmeli (App Store formu)');
}

/* --------------------------------------------------------------- özet */
console.log('\n' + '─'.repeat(52));
if (errors) {
  console.log('\x1b[31m' + errors + ' hata\x1b[0m, ' + warns + ' uyarı — düzeltmeden yayına alma.');
  process.exit(1);
}
console.log('\x1b[32mHata yok\x1b[0m, ' + warns + ' uyarı. ' +
  (warns ? 'Uyarılar yayına engel değil.' : 'Tamamen hazır.'));
process.exit(0);
