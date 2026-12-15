'use strict';
/* IPA bütünlüğünü denetler: zip yapısı, Payload/App.app, Info.plist
   değerleri, ikili mimari ve boyut. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const file = process.argv[2] || path.join(__dirname, '..', 'dist', 'BaklavaCrush-test.ipa');
const size = fs.statSync(file).size;
console.log('IPA: ' + file);
console.log('boyut: ' + (size / 1048576).toFixed(2) + ' MB');

/* zip içeriğini listele (7z yoksa .NET). .ipa uzantısını Expand-Archive
   tanımıyor; geçici kopyayı .zip yap. */
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ipa-'));
const zipCopy = path.join(tmp, 'app.zip');
fs.copyFileSync(file, zipCopy);
execFileSync('powershell', ['-NoProfile', '-Command',
  `Expand-Archive -Path "${zipCopy}" -DestinationPath "${tmp}" -Force`], { stdio: 'ignore' });

const app = path.join(tmp, 'Payload', 'App.app');
const must = ['App', 'Info.plist', 'AppDelegate.class', 'Assets.car', 'Base.lproj', 'www', 'public'];
const entries = fs.readdirSync(app);
console.log('App.app içeriği: ' + entries.length + ' öğe');
console.log('  ' + entries.slice(0, 20).join(', ') + (entries.length > 20 ? ' …' : ''));

const infoPath = path.join(app, 'Info.plist');
const rawInfo = fs.readFileSync(infoPath);
let info;
if (rawInfo.slice(0, 6).toString() === 'bplist') {
  /* derleme sonrası Info.plist ikili plist olarak gelir */
  const bp = require('bplist-parser');
  const arr = bp.parseBuffer(rawInfo);
  info = arr[0];
} else {
  info = require('plist').parse(rawInfo.toString('utf8'));
}
console.log('\nInfo.plist (' + (rawInfo.slice(0, 6).toString() === 'bplist' ? 'ikili' : 'XML') + '):');
console.log('  CFBundleIdentifier      : ' + info.CFBundleIdentifier);
console.log('  CFBundleShortVersionString: ' + info.CFBundleShortVersionString);
console.log('  CFBundleVersion         : ' + info.CFBundleVersion);
console.log('  CFBundleDisplayName     : ' + info.CFBundleDisplayName);
console.log('  MinimumOSVersion        : ' + info.MinimumOSVersion);
console.log('  UIDeviceFamily          : ' + JSON.stringify(info.UIDeviceFamily));
console.log('  UISupportedInterfaceOrientations: ' + JSON.stringify(info.UISupportedInterfaceOrientations));
console.log('  NSUserTrackingUsageDescription: ' + (info.NSUserTrackingUsageDescription ? 'var' : 'yok'));
console.log('  GADApplicationIdentifier: ' + (info.GADApplicationIdentifier || 'yok'));

/* ikili: arm64 / 64-bit mi? (Mach-O başlığı) */
const bin = fs.readFileSync(path.join(app, 'App'));
const magic = bin.readUInt32LE(0);
const cpu = magic === 0xfeedfacf ? bin.readUInt32LE(4) : 0;
console.log('\nMach-O: magic=0x' + magic.toString(16) + '  cputype=0x' + cpu.toString(16) +
  (cpu === 0x0100000c ? ' (arm64 ✓)' : ' (BEKLENEN arm64 DEĞİL)'));
console.log('ikili boyutu: ' + (bin.length / 1048576).toFixed(2) + ' MB');

/* www içeriği var mı (oyun) */
const www = path.join(app, 'www');
if (fs.existsSync(www)) {
  const files = fs.readdirSync(www);
  console.log('www/ : ' + files.length + ' öğe  → ' + files.slice(0, 8).join(', '));
  const idx = path.join(www, 'index.html');
  if (fs.existsSync(idx)) console.log('index.html: ' + fs.statSync(idx).size + ' B');
}
/* imza var mı? (App.app/_CodeSignature yoksa imzasız) */
console.log('_CodeSignature: ' + (fs.existsSync(path.join(app, '_CodeSignature')) ? 'var' : 'yok (imzasız — Sideloadly imzalayacak)'));

fs.rmSync(tmp, { recursive: true, force: true });
