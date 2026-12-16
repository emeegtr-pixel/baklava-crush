/* ==========================================================================
   dev/make-catalog-art.js — katalog için oyun içi görsel kırpmaları
   --------------------------------------------------------------------------
   dev/catalog-studio.html'i gerçek oyun CSS'i + render.js ile açar ve
   engel / özel tatlı / joker plakalarını şeffaf PNG olarak kırpar:
     assets/catalog/goal-<key>.png   (jelly1, jelly2, chain, rock2, rock1, caramel, ing)
     assets/catalog/special-<key>.png (row, col, burst, color)
     assets/catalog/booster-<id>.png  (merdane, kahve, serbet, tepsi, havan, kahve5)
   Kullanım: node dev/make-catalog-art.js
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright-core');
const { playwrightChrome } = require('./chrome-path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'catalog');
const PORT = 8796;

const SHOTS = [
  ['t-jelly1', 'goal-jelly1'], ['t-jelly2', 'goal-jelly2'], ['t-chain', 'goal-chain'],
  ['t-rock2', 'goal-rock2'], ['t-rock1', 'goal-rock1'], ['t-caramel', 'goal-caramel'],
  ['t-ing', 'goal-ing'],
  ['t-sp-row', 'special-row'], ['t-sp-col', 'special-col'],
  ['t-sp-burst', 'special-burst'], ['t-sp-square', 'special-square'], ['t-sp-color', 'special-color'],
  ['b-merdane', 'booster-merdane'], ['b-kahve', 'booster-kahve'], ['b-serbet', 'booster-serbet'],
  ['b-tepsi', 'booster-tepsi'], ['b-havan', 'booster-havan'], ['b-kahve5', 'booster-kahve5']
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = spawn(process.execPath, [path.join(__dirname, 'server.js'), String(PORT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 700));
  const browser = await chromium.launch({ executablePath: playwrightChrome(), args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('http://localhost:' + PORT + '/dev/catalog-studio.html', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__studioReady === true, null, { timeout: 15000 });

  let n = 0;
  for (const [id, name] of SHOTS) {
    const el = page.locator('#' + id);
    const file = path.join(OUT, name + '.png');
    await el.screenshot({ path: file, omitBackground: true });
    n++;
  }
  console.log('katalog görselleri: ' + n + ' dosya → assets/catalog/');
  if (errs.length) console.log('hatalar:', errs);
  await browser.close();
  try { srv.kill(); } catch (e) {}
})();
