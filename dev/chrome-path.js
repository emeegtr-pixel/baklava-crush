/* ==========================================================================
   dev/chrome-path.js — tarayıcı çalıştırılabilir yolunu bulur
   --------------------------------------------------------------------------
   Sıra:
     1) CHROME_PATH ortam değişkeni (kullanıcı açıkça söylediyse)
     2) Kurulu Chrome / Edge
     3) Playwright'ın indirdiği Chromium (playwright-core varsa)

   Neden? Sistem Chrome'u bazen güncelleme sonrası başsız modda çökebiliyor
   (Windows'ta 0xC0000005). Playwright Chromium bağımsız bir kopyadır ve
   tüm araçlar onunla çalışmaya devam eder.
   ========================================================================== */
'use strict';

const fs = require('fs');

function candidates() {
  const out = [];
  if (process.env.CHROME_PATH) out.push(process.env.CHROME_PATH);
  out.push(
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  );
  return out.filter(Boolean);
}

function playwrightChrome() {
  try {
    const { chromium } = require('playwright-core');
    const p = chromium.executablePath();
    return p && fs.existsSync(p) ? p : null;
  } catch (e) {
    return null;
  }
}

/* Döndürür: { path, source } — bulunamazsa null
   Sıra: CHROME_PATH → Playwright Chromium → sistem Chrome/Edge.
   Playwright önce gelir çünkü sistem Chrome'u güncelleme sonrası bozuk
   olabiliyor (başsız modda çöküyor); Playwright'ın kopyası bağımsızdır. */
function find() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return { path: process.env.CHROME_PATH, source: 'CHROME_PATH' };
  }
  const pw = playwrightChrome();
  if (pw) return { path: pw, source: 'playwright' };
  for (const p of candidates()) {
    if (fs.existsSync(p)) return { path: p, source: 'sistem' };
  }
  return null;
}

function findChromeOrThrow() {
  const hit = find();
  if (!hit) throw new Error('Chrome/Edge bulunamadı — CHROME_PATH ver.');
  return hit.path;
}

module.exports = { find, findChromeOrThrow, playwrightChrome };
