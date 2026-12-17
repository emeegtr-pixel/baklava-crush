/* ==========================================================================
   dev/make-brand.js — yeni tatlı temalı logodan tüm marka dosyalarını üretir
   --------------------------------------------------------------------------
   Kaynak: dev/brand-svg.js (SVG)
   Çıktılar:
     assets/brand/logo-mark.svg        (tam kare, opak — iOS simgesi kaynağı)
     assets/brand/logo-master.png 1024 (tam kare)
     assets/brand/logo-384.png / logo-192.png (yuvarlatılmış, şeffaf köşe)
     assets/icons/icon-*.png, favicon-*.png, maskable-512.png
     assets/app-icon-512.png, apple-touch-icon.png, favicon.svg
     ios/.../AppIcon-1024.png, AppIcon-512@2x.png
     assets/og-cover.png (1280×1000)
     ios/.../Splash.imageset/splash-portrait.png (1290×2796)

   Kullanım: node dev/make-brand.js
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { playwrightChrome } = require('./chrome-path');
const B = require('./brand-svg');

const ROOT = path.join(__dirname, '..');
const A = (p) => path.join(ROOT, p);
const IOS = 'ios/App/App/Assets.xcassets';

/* ---------------------------------------------------------------- yardımcı */
function dataUri(svg) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

async function shoot(page, html, w, h, out, opts) {
  opts = opts || {};
  await page.setViewportSize({ width: w, height: h });
  await page.setContent('<!DOCTYPE html><html><head><meta charset="utf-8"><style>' +
    'html,body{margin:0;padding:0;background:' + (opts.bg || 'transparent') + ';width:' + w + 'px;height:' + h + 'px;overflow:hidden}' +
    'svg{display:block;width:' + w + 'px;height:' + h + 'px}' +
    (opts.css || '') + '</style></head><body>' + html + '</body></html>', { waitUntil: 'load' });
  await page.screenshot({ path: A(out), omitBackground: !!opts.transparent, clip: { x: 0, y: 0, width: w, height: h } });
  console.log('  ✓', out, w + '×' + h);
}

const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

function ogHtml(markUri) {
  return '<div style="position:relative;width:1280px;height:1000px;overflow:hidden;' +
    'background:radial-gradient(90% 80% at 30% 40%, #1a9a6e 0%, #0e7353 48%, #073a2b 100%);font-family:' + FONT + '">' +
    '<img src="' + markUri + '" style="position:absolute;left:70px;top:150px;width:560px;height:560px;border-radius:150px;box-shadow:0 40px 80px rgba(0,0,0,.35),0 0 0 6px rgba(255,233,160,.35)">' +
    '<div style="position:absolute;left:680px;top:250px;width:540px;color:#fff8e4">' +
      '<div style="font-size:22px;letter-spacing:8px;text-transform:uppercase;color:#ffd977;font-weight:700">Sarayın Büyülü Lezzetleri</div>' +
      '<div style="font-family:' + SERIF + ';font-size:116px;line-height:1.02;font-weight:700;color:#ffe9a0;text-shadow:0 4px 0 #8a4f12,0 14px 30px rgba(0,0,0,.45);margin-top:14px">Baklava<br>Crush</div>' +
      '<div style="font-size:30px;line-height:1.4;margin-top:26px;color:#e6f5e0">500 bölüm · 10 dünya · 7 gerçek Türk tatlısı · tek parmakla eşleştir, patlat, sarayı fethet.</div>' +
    '</div>' +
  '</div>';
}

function splashHtml(markUri) {
  return '<div style="position:relative;width:1290px;height:2796px;overflow:hidden;' +
    'background:radial-gradient(70% 46% at 50% 38%, #1a9a6e 0%, #0e7353 52%, #083f30 100%);font-family:' + FONT + ';text-align:center">' +
    '<div style="position:absolute;inset:0;opacity:.5;background-image:radial-gradient(rgba(255,233,160,.16) 2px, transparent 2.5px);background-size:64px 64px"></div>' +
    '<img src="' + markUri + '" style="position:relative;margin-top:820px;width:600px;height:600px;border-radius:164px;box-shadow:0 44px 90px rgba(0,0,0,.4),0 0 0 8px rgba(255,233,160,.35)">' +
    '<div style="position:relative;font-family:' + SERIF + ';font-weight:700;font-size:132px;color:#ffe9a0;text-shadow:0 5px 0 #8a4f12,0 18px 36px rgba(0,0,0,.5);margin-top:70px;letter-spacing:1px">Baklava Crush</div>' +
    '<div style="position:relative;font-size:34px;letter-spacing:10px;text-transform:uppercase;color:#ffd977;margin-top:26px;font-weight:700">Sarayın Büyülü Lezzetleri</div>' +
    '<div style="position:absolute;left:0;right:0;bottom:170px;font-size:26px;letter-spacing:6px;color:rgba(255,248,228,.6)">❖ ─── ❖ ─── ❖</div>' +
  '</div>';
}

(async () => {
  console.log('Marka dosyaları üretiliyor…');
  const fullSvg = B.mark({ rounded: false });
  const roundSvg = B.mark({ rounded: true });
  const browser = await chromium.launch({ executablePath: playwrightChrome(), args: ['--no-sandbox'] });
  const page = await browser.newPage({ deviceScaleFactor: 1 });

  /* --- vektör kaynaklar --- */
  fs.writeFileSync(A('assets/brand/logo-mark.svg'), fullSvg + '\n', 'utf8');
  fs.writeFileSync(A('favicon.svg'), roundSvg + '\n', 'utf8');
  console.log('  ✓ assets/brand/logo-mark.svg + favicon.svg');

  const fullUri = dataUri(fullSvg);
  const roundUri = dataUri(roundSvg);

  /* --- marka PNG --- */
  await shoot(page, fullSvg, 1024, 1024, 'assets/brand/logo-master.png');
  await shoot(page, roundSvg, 384, 384, 'assets/brand/logo-384.png', { transparent: true });
  await shoot(page, roundSvg, 192, 192, 'assets/brand/logo-192.png', { transparent: true });

  /* --- web ikonları --- */
  const icon = (size, out, svg) => shoot(page, svg || fullSvg, size, size, out, { bg: '#0e7353' });
  await icon(512, 'assets/icons/icon-512.png');
  await icon(512, 'assets/app-icon-512.png');
  await icon(192, 'assets/icons/icon-192.png');
  await icon(180, 'apple-touch-icon.png');
  await icon(96, 'assets/icons/icon-96.png');
  await icon(48, 'assets/icons/favicon-48.png');
  await icon(32, 'assets/icons/favicon-32.png');
  await icon(16, 'assets/icons/favicon-16.png');

  /* maskable: %18 güvenli alan içinde logoyu küçült */
  await page.setViewportSize({ width: 512, height: 512 });
  const padSvg = fullSvg.replace('<g clip-path="url(#sq)">', '<g clip-path="url(#sq)"><g transform="translate(76 76) scale(0.703)">')
    .replace(/<\/g>\s*<\/svg>$/, '</g></g></svg>');
  await shoot(page, padSvg, 512, 512, 'assets/icons/maskable-512.png', { bg: '#0e7353' });

  /* --- iOS: uygulama simgesi (alfa yok) --- */
  fs.writeFileSync(A(IOS + '/AppIcon.appiconset/AppIcon-1024.png'), fs.readFileSync(A('assets/brand/logo-master.png')));
  fs.writeFileSync(A(IOS + '/AppIcon.appiconset/AppIcon-512@2x.png'), fs.readFileSync(A('assets/brand/logo-master.png')));
  console.log('  ✓ iOS AppIcon-1024 / 512@2x güncellendi');

  /* --- OG kapak --- */
  await shoot(page, ogHtml(fullUri), 1280, 1000, 'assets/og-cover.png', { bg: '#073a2b' });

  /* --- Açılış (splash) ekranı --- */
  await shoot(page, splashHtml(fullUri), 1290, 2796, IOS + '/Splash.imageset/splash-portrait.png', { bg: '#083f30' });

  await browser.close();
  console.log('Bitti.');
})();
