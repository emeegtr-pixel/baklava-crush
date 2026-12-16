/* ==========================================================================
   dev/ui-shots.js — tasarım kontrolü için tüm ekranların görüntüleri
   Kullanım: node dev/ui-shots.js   → dist/ui/*.png
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { playwrightChrome } = require('./chrome-path');

const OUT = path.join(__dirname, '..', 'dist', 'ui');
const BASE = process.env.UI_BASE || 'http://127.0.0.1:8788/index.html?nativePreview=1&adSecs=3';
const ONLY = process.argv.slice(2);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: playwrightChrome(), args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE, { waitUntil: 'load' });
  await p.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 9000 });
  await p.waitForTimeout(700);

  const want = (n) => !ONLY.length || ONLY.includes(n);
  const shot = async (name) => {
    if (!want(name)) return;
    await p.waitForTimeout(120);
    await p.screenshot({ path: path.join(OUT, name + '.png') });
  };

  /* karşılama ekranı (ilk açılış) */
  await shot('00-welcome');

  await p.evaluate(() => {
    const A = window.BaklavaApp;
    A.el.welcomeScreen.classList.add('hidden');
    A.closeModal();
    A.state.seenIntro = true;
    A.state.taught = { jelly: true, chain: true, caramel: true, rock: true, ingredient: true };
    A.state.lives = 4; A.state.coins = 1240;
    A.state.unlocked = 124;
    for (let n = 1; n < 124; n++) { A.state.stars[n] = (n % 3) + 1; A.state.best[n] = 5200; }
    A.Map.show();
  });
  await p.waitForTimeout(900);
  await shot('01-map-current');

  await p.evaluate(() => window.BaklavaWorldMap.focusWorld(1));
  await p.waitForTimeout(600);
  await shot('02-map-w1');

  await p.evaluate(() => window.BaklavaWorldMap.focusWorld(6));
  await p.waitForTimeout(600);
  await shot('03-map-w6');

  await p.evaluate(() => window.BaklavaWorldMap.focusWorld(10));
  await p.waitForTimeout(600);
  await shot('04-map-w10');

  /* seviye penceresi */
  await p.evaluate(() => window.BaklavaWorldMap.focusWorld(3));
  await p.waitForTimeout(400);
  await p.evaluate(() => window.BaklavaMap.openLevel(124));
  await p.waitForTimeout(500);
  await shot('05-level-sheet');
  await p.evaluate(() => window.BaklavaApp.closeModal());

  /* oyun ekranı */
  await p.evaluate(() => window.BaklavaApp.startLevel(124));
  await p.waitForTimeout(1300);
  await shot('06-game');

  /* oyun içi: özel taş + seçili karo */
  await p.evaluate(() => {
    const s = window.BaklavaApp.state, b = s.board;
    for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) {
      const cell = b.grid[r][c];
      if (cell && b.isCandy(cell) && !cell.special) {
        cell.special = ['row', 'col', 'burst', 'square', 'color'][(r + c) % 5];
        window.BaklavaApp.refreshTile(cell.id, cell);
        if (r > 3) return;
      }
    }
  });
  await p.waitForTimeout(400);
  await shot('07-game-specials');

  /* kazanma */
  await p.evaluate(() => {
    const A = window.BaklavaApp, st = A.state;
    st.score = Math.round((st.cfg.stars && st.cfg.stars[2] ? st.cfg.stars[2] : st.cfg.target) * 1.2);
    A.updateHUD();
    A.finishLevel();
  });
  await p.waitForTimeout(600);
  await shot('08-win');
  await p.evaluate(() => window.BaklavaApp.closeModal());

  /* kaybetme */
  await p.evaluate(() => window.BaklavaApp.startLevel(12));
  await p.waitForTimeout(1100);
  await p.evaluate(() => {
    const A = window.BaklavaApp, st = A.state;
    st.moves = 0; A.updateHUD();
    /* hamle 0 iken geçerli bir kaydırma dene: checkEnd tetiklenir */
    const b = st.board;
    outer:
    for (let r = 0; r < b.rows; r++) for (let c = 0; c + 1 < b.cols; c++) {
      const e1 = document.querySelector('.tile[data-r="' + r + '"][data-c="' + c + '"]');
      const e2 = document.querySelector('.tile[data-r="' + r + '"][data-c="' + (c + 1) + '"]');
      if (e1 && e2) {
        const b1 = e1.getBoundingClientRect(), b2 = e2.getBoundingClientRect();
        e1.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 2, clientX: b1.left + 10, clientY: b1.top + 10 }));
        window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 2, clientX: b2.left + 10, clientY: b2.top + 10 }));
        window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 2 }));
        break outer;
      }
    }
  });
  await p.waitForTimeout(700);
  await shot('09-lose');
  await p.evaluate(() => window.BaklavaApp.closeModal());

  /* yardım */
  await p.evaluate(() => window.BaklavaApp.showHelp());
  await p.waitForTimeout(450);
  await shot('10-help');
  await p.evaluate(() => window.BaklavaApp.closeModal());

  /* ayarlar */
  await p.evaluate(() => window.BaklavaApp.openSettings());
  await p.waitForTimeout(450);
  await shot('11-settings');
  await p.evaluate(() => window.BaklavaApp.closeModal());

  /* günlük ödül */
  await p.evaluate(() => { window.BaklavaApp.showScreen('map'); window.BaklavaApp.Map.render({ scroll: false }); });
  await p.waitForTimeout(500);
  await p.evaluate(() => { const btn = document.getElementById('dailyBtn'); if (btn) btn.click(); });
  await p.waitForTimeout(500);
  await shot('12-daily');
  await p.evaluate(() => window.BaklavaApp.closeModal());

  /* dükkân */
  await p.evaluate(() => document.getElementById('mapShopBtn').click());
  await p.waitForTimeout(500);
  await shot('13-shop');
  await p.evaluate(() => window.BaklavaApp.closeModal());

  /* görevler */
  await p.evaluate(() => document.getElementById('questsBtn').click());
  await p.waitForTimeout(500);
  await shot('14-quests');
  await p.evaluate(() => window.BaklavaApp.closeModal());

  /* hesap */
  await p.evaluate(() => document.getElementById('profileChip').click());
  await p.waitForTimeout(500);
  await shot('15-account');
  await p.evaluate(() => window.BaklavaApp.closeModal());

  console.log('görüntüler hazır:', OUT, '| hatalar:', errs.length ? errs : 'yok');
  await b.close();
})();
