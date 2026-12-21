/* ==========================================================================
   dev/ads-setup.js — AdMob gerçek kimliklerini tek komutla yaz
   --------------------------------------------------------------------------
   AdMob konsolundan aldığın kimlikleri şu dosyalara işler:
     • js/ads-mobile-config.js  → appId, units.rewarded / banner / interstitial, testMode: false
     • ios/App/App/Info.plist   → GADApplicationIdentifier (appId)
     • app-ads.txt              → yayıncı satırı (appId'nin pub-... kısmı)
   Sonra doğrulamak için: node dev/preflight.js && node dev/e2e.js

   Kullanım (örnek):
     node dev/ads-setup.js --app=ca-app-pub-1111111111111111~2222222222 \
       --rewarded=ca-app-pub-1111111111111111/3333333333 \
       --banner=ca-app-pub-1111111111111111/4444444444 \
       --interstitial=ca-app-pub-1111111111111111/5555555555

   Seçenekler:
     --keep-test   testMode: true kalsın (kimlikleri yaz ama test birimleriyle çalış)
     --dry-run     hiçbir dosyayı yazma, ne değişeceğini göster
   Doğrulama: appId "ca-app-pub-<sayı>~<sayı>", birimler "ca-app-pub-<sayı>/<sayı>".
   appId'deki yayıncı numarası ile birimlerdeki yayıncı numarası aynı olmalı.
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

function arg(name, def) {
  const hit = process.argv.find((a) => a.startsWith('--' + name + '='));
  return hit ? hit.split('=').slice(1).join('=').trim() : def;
}
const has = (name) => process.argv.includes('--' + name);

const APP_RE = /^ca-app-pub-(\d{16})~(\d{10})$/;
const UNIT_RE = /^ca-app-pub-(\d{16})\/(\d{10})$/;

function fail(msg) {
  console.error('HATA: ' + msg);
  process.exit(1);
}

const appId = arg('app', '');
const rewarded = arg('rewarded', '');
const banner = arg('banner', '');
const interstitial = arg('interstitial', '');
const dry = has('dry-run');
const keepTest = has('keep-test');

if (!appId && !rewarded && !banner && !interstitial) {
  fail('hiçbir kimlik verilmedi. Örnek: node dev/ads-setup.js --app=ca-app-pub-...~... --rewarded=ca-app-pub-.../...');
}

/* ---- doğrulama ---- */
let pub = null;
if (appId) {
  const m = APP_RE.exec(appId);
  if (!m) fail('appId biçimi yanlış (beklenen ca-app-pub-16hane~10hane): ' + appId);
  pub = m[1];
}
[['rewarded', rewarded], ['banner', banner], ['interstitial', interstitial]].forEach(([k, v]) => {
  if (!v) return;
  const m = UNIT_RE.exec(v);
  if (!m) fail(k + ' biçimi yanlış (beklenen ca-app-pub-16hane/10hane): ' + v);
  if (pub && m[1] !== pub) fail(k + ' yayıncı numarası appId ile aynı değil (' + m[1] + ' ≠ ' + pub + ')');
});
if (!rewarded) fail('--rewarded zorunlu: oyunun ödüllü reklamı (+can / +3 hamle) bu birime dayanır.');

/* ---- js/ads-mobile-config.js ---- */
const cfgPath = path.join(ROOT, 'js', 'ads-mobile-config.js');
let cfg = fs.readFileSync(cfgPath, 'utf8');
const before = cfg;

function setTopLevel(src, key, value) {
  const re = new RegExp('(\\n  ' + key + ":\\s*)'[^']*'(\\s*,)");
  if (!re.test(src)) fail('ads-mobile-config.js içinde üst düzey "' + key + '" alanı bulunamadı');
  return src.replace(re, "$1'" + value + "'$2");
}
function setUnit(src, key, value) {
  const m = /(units:\s*\{)([\s\S]*?)(\n  \})/.exec(src);
  if (!m) fail('ads-mobile-config.js içinde "units" bloğu bulunamadı');
  let body = m[2];
  const re = new RegExp('(\\n    ' + key + ":\\s*)'[^']*'(\\s*,?)");
  if (!re.test(body)) fail('units.' + key + ' alanı bulunamadı');
  body = body.replace(re, "$1'" + value + "'$2");
  return src.slice(0, m.index) + m[1] + body + m[3] + src.slice(m.index + m[0].length);
}

if (appId) cfg = setTopLevel(cfg, 'appId', appId);
cfg = setUnit(cfg, 'rewarded', rewarded);
if (banner) cfg = setUnit(cfg, 'banner', banner);
if (interstitial) cfg = setUnit(cfg, 'interstitial', interstitial);
if (!keepTest) {
  if (!/\n  testMode:\s*true,/.test(cfg)) {
    if (!/\n  testMode:\s*false,/.test(cfg)) fail('testMode alanı bulunamadı');
  } else cfg = cfg.replace(/\n  testMode:\s*true,/, '\n  testMode: false,');
}
if (cfg !== before) {
  console.log((dry ? '[dry] ' : '') + 'js/ads-mobile-config.js → appId=' + (appId || '(değişmedi)') +
    ', rewarded=' + rewarded + (banner ? ', banner=' + banner : '') + (interstitial ? ', interstitial=' + interstitial : '') +
    ', testMode=' + (keepTest ? 'true (korundu)' : 'false'));
  if (!dry) fs.writeFileSync(cfgPath, cfg, 'utf8');
}

/* ---- ios/App/App/Info.plist ---- */
const plistPath = path.join(ROOT, 'ios', 'App', 'App', 'Info.plist');
if (appId && fs.existsSync(plistPath)) {
  let plist = fs.readFileSync(plistPath, 'utf8');
  const re = /(<key>GADApplicationIdentifier<\/key>\s*<string>)([^<]*)(<\/string>)/;
  if (!re.test(plist)) fail('Info.plist içinde GADApplicationIdentifier bulunamadı');
  const old = re.exec(plist)[2];
  if (old !== appId) {
    plist = plist.replace(re, '$1' + appId + '$3');
    console.log((dry ? '[dry] ' : '') + 'ios/App/App/Info.plist → GADApplicationIdentifier: ' + old + ' → ' + appId);
    if (!dry) fs.writeFileSync(plistPath, plist, 'utf8');
  } else console.log('ios/App/App/Info.plist → GADApplicationIdentifier zaten güncel');
}

/* ---- app-ads.txt ---- */
const adsTxt = path.join(ROOT, 'app-ads.txt');
if (pub && fs.existsSync(adsTxt)) {
  let txt = fs.readFileSync(adsTxt, 'utf8');
  const line = 'google.com, pub-' + pub + ', DIRECT, f08c47fec0942fa0';
  if (/^google\.com,\s*pub-\d+,\s*DIRECT,\s*f08c47fec0942fa0\s*$/m.test(txt)) {
    txt = txt.replace(/^google\.com,\s*pub-\d+,\s*DIRECT,\s*f08c47fec0942fa0\s*$/m, line);
  } else {
    txt = txt.replace(/\s*$/, '\n') + line + '\n';
  }
  console.log((dry ? '[dry] ' : '') + 'app-ads.txt → ' + line);
  if (!dry) fs.writeFileSync(adsTxt, txt, 'utf8');
}

if (!dry) console.log('\nTamam. Şimdi: node dev/preflight.js && node dev/e2e.js — sonra npm run build && npx cap sync ios');
