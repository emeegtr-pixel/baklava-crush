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
 'vercel.json', 'favicon.svg', 'css/style.css',
 'js/data.js', 'js/render.js', 'js/board.js', 'js/fx.js', 'js/app.js',
 'js/ads.js', 'js/adsense.js', 'js/adsense-config.js', 'js/map.js', 'js/game.js'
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
else bad('client geçersiz veya şablon: ' + (client || '(boş)') + ' — js/adsense-config.js');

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
  ['robots.txt', 'baklava-crush.vercel.app', 'sitemap alan adı'],
  ['sitemap.xml', 'baklava-crush.vercel.app', 'sitemap alan adı']
];
templates.forEach(([f, needle, label]) => {
  if (read(f).includes(needle)) warn(f + ' → ' + label + ' ("' + needle + '") hâlâ duruyor');
  else ok(f + ' → ' + label + ' güncellenmiş');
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
if (/tryNetwork/.test(adsJs) && /play\(kind, onDone\)/.test(adsJs)) {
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

if (mob.testMode === true) {
  warn('AdMob test modunda (testMode:true) — mağazaya çıkmadan false yap');
} else {
  ok('AdMob canlı modda');
}
if (mob.enabled && mob.units && mob.units.rewarded) ok('ödüllü reklam birimi tanımlı');
else if (mob.enabled) bad('enabled:true ama rewarded birim kimliği boş');
else warn('AdMob kapalı (enabled:false) — hesap hazır olunca aç');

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

/* Xcode projesine Game Center dosyaları ekli mi? */
head('9b) iOS Game Center dosyaları');
const gcFiles = [
  ['ios/App/App/GameCenterPlugin.swift', 'Swift eklentisi'],
  ['ios/App/App/GameCenterPlugin.m', 'Objective-C köprüsü'],
  ['ios/App/App/App.entitlements', 'Game Center + iCloud yetkileri']
];
gcFiles.forEach(([f, label]) => exists(f) ? ok(label) : warn('eksik: ' + f));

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
