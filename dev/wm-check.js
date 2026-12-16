/* Geçici görsel doğrulama: node dev/wm-check.js */
'use strict';
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright-core');
const { playwrightChrome } = require('./chrome-path');

const PORT = 8791;
const OUT = path.join(__dirname, '..', 'dist', 'wm-check');

(async () => {
  const fs = require('fs');
  fs.mkdirSync(OUT, { recursive: true });
  const srv = spawn(process.execPath, [path.join(__dirname, 'server.js'), String(PORT)], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 700));
  const browser = await chromium.launch({ executablePath: playwrightChrome(), args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 2 });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await page.goto(`http://localhost:${PORT}/index.html?nativePreview=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 8000 });
  await page.evaluate(() => {
    const A = window.BaklavaApp;
    A.el.welcomeScreen.classList.add('hidden');
    A.closeModal();
    A.state.seenIntro = true;
    A.state.taught = { jelly: true, chain: true, caramel: true, rock: true, ingredient: true };
    A.state.unlocked = 14;
    for (let n = 1; n < 14; n++) { A.state.stars[n] = (n % 3) + 1; A.state.best[n] = 4000; }
    A.state.coins = 1240; A.state.lives = 4;
    A.Map.show();
  });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, 'map-w1-current.png') });

  const info = await page.evaluate(() => {
    const WM = window.BaklavaWorldMap;
    return {
      cam: WM.cam(),
      scrollY: window.scrollY,
      scrollH: document.documentElement.scrollHeight,
      nodeCount: document.querySelectorAll('#wmNodes .lvl').length,
      visible: document.querySelectorAll('#wmNodes .lvl:not([aria-hidden="true"])').length,
      props: document.querySelectorAll('#wmProps .wm-prop').length,
      fore: document.querySelectorAll('#wmFore .wm-fore-i').length,
      plaque: document.querySelector('#wmPlaque').textContent.trim().slice(0, 80),
      canvas: !!document.querySelector('#wmGround').getContext('2d')
    };
  });
  console.log(JSON.stringify(info, null, 2));

  for (const [name, world, upTo] of [['w3', 3, 135], ['w6', 6, 275], ['w10', 10, 480]]) {
    await page.evaluate(({ world, upTo }) => {
      const A = window.BaklavaApp;
      A.state.unlocked = upTo;
      for (let n = 1; n < upTo; n++) { A.state.stars[n] = (n % 3) + 1; }
      A.Map.render({ scroll: false });
      window.BaklavaWorldMap.focusWorld(world);
    }, { world, upTo });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT, `map-${name}.png`) });
  }

  /* dikey küçük ekran */
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { window.BaklavaWorldMap.focusWorld(2); });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, 'map-390.png') });

  /* dünya sonu: bonus madalyonu + düğüm tıklaması */
  await page.setViewportSize({ width: 440, height: 956 });
  await page.evaluate(() => {
    const A = window.BaklavaApp;
    A.state.unlocked = 50;
    for (let n = 1; n < 50; n++) A.state.stars[n] = 3;
    A.state.bonusUnlocked = { b50: true };
    A.Map.render();
  });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, 'map-w-end.png') });

  const clickInfo = await page.evaluate(() => {
    const vis = [...document.querySelectorAll('#wmNodes .lvl:not([aria-hidden="true"]) .lvl-btn')];
    const btn = vis.find(x => x.closest('.lvl').dataset.level === '50') || vis[0];
    const b = btn.getBoundingClientRect();
    const bn = document.getElementById('wmBonus');
    const bb = bn.getBoundingClientRect();
    return {
      lvl: btn.closest('.lvl').dataset.level, x: b.left + b.width / 2, y: b.top + b.height / 2,
      bonusCls: bn.className, bonusTxt: bn.textContent.trim(),
      bx: bb.left + bb.width / 2, by: bb.top + bb.height / 2
    };
  });
  await page.mouse.click(clickInfo.x, clickInfo.y);
  await page.waitForTimeout(450);
  const modal1 = await page.evaluate(() => {
    const el = document.querySelector('#modal .ls-title b');
    return el ? el.textContent : '(yok)';
  });
  await page.evaluate(() => window.BaklavaApp.closeModal());
  await page.waitForTimeout(250);
  await page.mouse.click(clickInfo.bx, clickInfo.by);
  await page.waitForTimeout(450);
  const modal2 = await page.evaluate(() => {
    const el = document.querySelector('#modal .ls-title b');
    return el ? el.textContent : '(yok)';
  });
  await page.evaluate(() => window.BaklavaApp.closeModal());
  console.log('tıklama:', JSON.stringify({ lvl: clickInfo.lvl, modal1, bonusCls: clickInfo.bonusCls, bonusTxt: clickInfo.bonusTxt, modal2 }));

  console.log('errors:', errs.length ? errs : 'none');
  await browser.close();
  try { srv.kill(); } catch (e) {}
})();
