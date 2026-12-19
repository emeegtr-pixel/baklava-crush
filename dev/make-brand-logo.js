/* ==========================================================================
   dev/make-brand-logo.js — Orijinal "BAKLAVA CRUSH" ambleminden tüm marka
   dosyalarını üretir (kullanıcının kendi logosu).
   --------------------------------------------------------------------------
   Kaynak: assets/brand/logo-upload.png (1254×1254, şeffaf PNG — kullanıcının
   gönderdiği orijinal amblem; dokunulmaz).
   Çıktılar:
     assets/brand/logo-master.png 1024 (şeffaf)
     assets/brand/logo-384.png / logo-192.png (şeffaf)
     assets/icons/*, favicon*.png, favicon.svg, maskable-512.png,
     assets/app-icon-512.png, apple-touch-icon.png
     ios AppIcon-1024.png / AppIcon-512@2x.png (opak zeminli)
     assets/og-cover.png, ios Splash.imageset/splash-portrait.png

   Kullanım: node dev/make-brand-logo.js
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { playwrightChrome } = require('./chrome-path');

const ROOT = path.join(__dirname, '..');
const A = (p) => path.join(ROOT, p);
const IOS = 'ios/App/App/Assets.xcassets';
const SRC = 'assets/brand/logo-upload.png';

const dataUri = (buf) => 'data:image/png;base64,' + buf.toString('base64');

(async () => {
  const srcBuf = fs.readFileSync(A(SRC));
  const srcUri = dataUri(srcBuf);
  const browser = await chromium.launch({ executablePath: playwrightChrome(), args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1 });

  /* --- logosunu yükle, saydam kenar payını (bbox) ölç --- */
  const bbox = await page.evaluate(async (uri) => {
    const img = new Image();
    img.src = uri;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x1 = c.width, y1 = c.height, x2 = 0, y2 = 0;
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        if (d[(y * c.width + x) * 4 + 3] > 12) {
          if (x < x1) x1 = x; if (x > x2) x2 = x;
          if (y < y1) y1 = y; if (y > y2) y2 = y;
        }
      }
    }
    return { w: c.width, h: c.height, x1, y1, x2, y2 };
  }, srcUri);
  console.log('logo bbox:', JSON.stringify(bbox));

  page.on('load', () => {});
  const renderer = await browser.newPage({ deviceScaleFactor: 1 });
  await renderer.setContent('<!DOCTYPE html><html><body></body></html>');

  /* --- canvas ile PNG üret: opts. bg varsa opak zemin + ortalanmış amblem --- */
  async function png(out, size, opts) {
    opts = opts || {};
    const b64 = await renderer.evaluate(async ({ uri, bbox, size, bg, pad, rounded }) => {
      const PAD = pad;
      const img = new Image();
      img.src = uri;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = size; c.height = size;
      const g = c.getContext('2d');
      if (bg) {
        g.save();
        if (rounded) {
          const r = size * 0.225;
          g.beginPath();
          g.moveTo(r, 0); g.lineTo(size - r, 0); g.arcTo(size, 0, size, r, r);
          g.lineTo(size, size - r); g.arcTo(size, size, size - r, size, r);
          g.lineTo(r, size); g.arcTo(0, size, 0, size - r, r);
          g.lineTo(0, r); g.arcTo(0, 0, r, 0, r); g.closePath(); g.clip();
        }
        const rg = g.createRadialGradient(size * 0.5, size * 0.42, size * 0.05, size * 0.5, size * 0.5, size * 0.75);
        rg.addColorStop(0, bg[0]); rg.addColorStop(0.62, bg[1]); rg.addColorStop(1, bg[2]);
        g.fillStyle = rg; g.fillRect(0, 0, size, size);
        g.restore();
      }
      const bw = bbox.x2 - bbox.x1 + 1, bh = bbox.y2 - bbox.y1 + 1;
      const p = PAD != null ? PAD : (bg ? 0.07 : 0.01);
      const avail = size * (1 - p * 2);
      const sc = Math.min(avail / bw, avail / bh);
      const dw = bw * sc, dh = bh * sc;
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(img, bbox.x1, bbox.y1, bw, bh, (size - dw) / 2, (size - dh) / 2, dw, dh);
      return c.toDataURL('image/png').split(',')[1];
    }, { uri: srcUri, bbox, size, bg: opts.bg || null, pad: opts.pad, rounded: !!opts.rounded });
    fs.writeFileSync(A(out), Buffer.from(b64, 'base64'));
    console.log('  ✓', out, size + '×' + size);
  }

  const CREAM = ['#fffdf7', '#f6e8c8', '#e9d3a0'];

  /* --- marka PNG'leri (şeffaf amblem) --- */
  await png('assets/brand/logo-master.png', 1024, { pad: 0.01 });
  await png('assets/brand/logo-768.png', 768, { pad: 0.01 });
  await png('assets/brand/logo-384.png', 384, { pad: 0.01 });
  await png('assets/brand/logo-192.png', 192, { pad: 0.01 });

  /* --- web ikonları (opak krem-altın zemin, ortalanmış amblem) --- */
  await png('assets/icons/icon-512.png', 512, { bg: CREAM, pad: 0.06 });
  await png('assets/app-icon-512.png', 512, { bg: CREAM, pad: 0.06 });
  await png('assets/icons/icon-192.png', 192, { bg: CREAM, pad: 0.06 });
  await png('apple-touch-icon.png', 180, { bg: CREAM, pad: 0.06 });
  await png('assets/icons/icon-96.png', 96, { bg: CREAM, pad: 0.06 });
  await png('assets/icons/favicon-48.png', 48, { bg: CREAM, pad: 0.05 });
  await png('assets/icons/favicon-32.png', 32, { bg: CREAM, pad: 0.05 });
  await png('assets/icons/favicon-16.png', 16, { bg: CREAM, pad: 0.04 });
  await png('assets/icons/maskable-512.png', 512, { bg: CREAM, pad: 0.16 });

  /* --- favicon.svg: 128px amblemi data-URI olarak gömer --- */
  await png('assets/icons/favicon-128.png', 128, { bg: CREAM, pad: 0.06 });
  const favPng = fs.readFileSync(A('assets/icons/favicon-128.png')).toString('base64');
  fs.writeFileSync(A('favicon.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">' +
    '<image width="128" height="128" href="data:image/png;base64,' + favPng + '"/></svg>\n', 'utf8');
  console.log('  ✓ favicon.svg');

  /* --- iOS app icon (alfa yasak → opak RGB PNG) --- */
  await png(IOS + '/AppIcon.appiconset/AppIcon-1024.png', 1024, { bg: CREAM, pad: 0.07 });
  fs.copyFileSync(A(IOS + '/AppIcon.appiconset/AppIcon-1024.png'), A(IOS + '/AppIcon.appiconset/AppIcon-512@2x.png'));
  /* canvas RGBA üretir; App Store alfa kabul etmez → 24 bit RGB'ye çevir */
  const { execFileSync } = require('child_process');
  const icons = [IOS + '/AppIcon.appiconset/AppIcon-1024.png', IOS + '/AppIcon.appiconset/AppIcon-512@2x.png'];
  execFileSync('powershell', ['-NoProfile', '-Command',
    'Add-Type -AssemblyName System.Drawing; ' +
    icons.map((f) => {
      const full = A(f);
      return '$b=[System.Drawing.Bitmap]::FromFile("' + full + '"); $n=New-Object System.Drawing.Bitmap($b.Width,$b.Height,[System.Drawing.Imaging.PixelFormat]::Format24bppRgb); $g=[System.Drawing.Graphics]::FromImage($n); $g.DrawImage($b,0,0,$b.Width,$b.Height); $g.Dispose(); $b.Dispose(); $n.Save("' + full + '",[System.Drawing.Imaging.ImageFormat]::Png); $n.Dispose()';
    }).join('; ')
  ]);
  console.log('  ✓ iOS AppIcon-1024 / 512@2x (RGB, alfasız)');
  fs.copyFileSync(A('assets/icons/icon-512.png'), A('assets/appstore/icon-1024.png'));

  /* --- OG kapak --- */
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.setContent('<!DOCTYPE html><html><head><meta charset="utf-8"><style>' +
    'html,body{margin:0;width:1280px;height:1000px;overflow:hidden;background:#fdf6ec;font-family:"Segoe UI",Arial,sans-serif}' +
    '.bg{position:absolute;inset:0;background:radial-gradient(80% 75% at 50% 42%, #fffdf7 0%, #f7ecd4 46%, #ecd7a8 100%)}' +
    '.pat{position:absolute;inset:0;opacity:.5;background-image:radial-gradient(rgba(185,140,50,.22) 2px, transparent 2.6px);background-size:46px 46px}' +
    'img{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);width:700px;height:700px;object-fit:contain;filter:drop-shadow(0 26px 36px rgba(120,78,24,.3))}' +
    '.tag{position:absolute;left:0;right:0;bottom:64px;text-align:center;font-size:26px;letter-spacing:10px;text-transform:uppercase;color:#8a6a22;font-weight:700}' +
    '</style></head><body><div class="bg"></div><div class="pat"></div>' +
    '<img src="' + srcUri + '"><div class="tag">Sarayın Büyülü Lezzetleri</div></body></html>', { waitUntil: 'load' });
  await page.screenshot({ path: A('assets/og-cover.png'), clip: { x: 0, y: 0, width: 1280, height: 1000 } });
  console.log('  ✓ assets/og-cover.png');

  /* --- iOS açılış (splash) ekranı --- */
  await page.setViewportSize({ width: 1290, height: 2796 });
  await page.setContent('<!DOCTYPE html><html><head><meta charset="utf-8"><style>' +
    'html,body{margin:0;width:1290px;height:2796px;overflow:hidden;background:#fdf6ec;font-family:Georgia,serif;text-align:center;position:relative}' +
    '.bg{position:absolute;inset:0;background:radial-gradient(72% 50% at 50% 40%, #fffdf8 0%, #f8eed8 46%, #ecd9ae 100%)}' +
    '.pat{position:absolute;inset:0;opacity:.5;background-image:radial-gradient(rgba(185,140,50,.2) 4px, transparent 4.8px);background-size:92px 92px}' +
    'img{position:relative;margin-top:640px;width:900px;height:900px;object-fit:contain;filter:drop-shadow(0 36px 54px rgba(120,78,24,.32))}' +
    '.tag{position:relative;margin-top:80px;font-family:"Segoe UI",Arial,sans-serif;font-size:36px;letter-spacing:12px;text-transform:uppercase;color:#8a6a22;font-weight:700}' +
    '.orn{position:absolute;left:0;right:0;bottom:180px;font-size:28px;letter-spacing:8px;color:rgba(150,110,40,.6)}' +
    '</style></head><body><div class="bg"></div><div class="pat"></div>' +
    '<img src="' + srcUri + '"><div class="tag">Sarayın Büyülü Lezzetleri</div>' +
    '<div class="orn">❖ ─── ❖ ─── ❖</div></body></html>', { waitUntil: 'load' });
  await page.screenshot({ path: A(IOS + '/Splash.imageset/splash-portrait.png'), clip: { x: 0, y: 0, width: 1290, height: 2796 } });
  console.log('  ✓ iOS splash-portrait.png');

  await browser.close();
  console.log('Bitti.');
})();
