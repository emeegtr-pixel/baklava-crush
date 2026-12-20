'use strict';
const path = require('path');
const { chromium } = require('playwright-core');
const { playwrightChrome } = require('./chrome-path');
const out = (n) => path.join(__dirname, '..', 'dist', n);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: playwrightChrome(), args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('http://127.0.0.1:8788/index.html?nativePreview=1&t=' + Date.now(), { waitUntil: 'load' });
  await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 9000 });
  await page.evaluate(() => {
    const A = window.BaklavaApp;
    A.el.welcomeScreen.classList.add('hidden'); A.closeModal();
    A.state.seenIntro = true; A.state.seenWelcome = true;
    A.state.story = { seen: {}, done: {}, prologue: true };
    A.state.lives = 5; A.state.unlocked = 3;
    A.Map.render();
  });
  await sleep(600);
  // bölüm 1 penceresi
  await page.click('.lvl[data-level="1"] .lvl-btn');
  await page.waitForFunction(() => document.querySelector('.modal.level'), null, { timeout: 4000 });
  await sleep(350);
  await page.screenshot({ path: out('tt0-sheet.png') });
  await page.click('#lsStart');
  await page.waitForFunction(() => document.body.classList.contains('in-game'), null, { timeout: 6000 });
  await sleep(900);
  const read = () => page.evaluate(() => {
    const A = window.BaklavaApp, s = A.state, T = window.BaklavaTutorial;
    const card = document.getElementById('tutorialCard');
    const hints = Array.from(document.querySelectorAll('.tile.tut-hint')).map((e) => e.dataset.r + ',' + e.dataset.c);
    const specials = [];
    for (let r = 0; r < s.board.rows; r++) for (let c = 0; c < s.board.cols; c++) { const x = s.board.grid[r][c]; if (x && x.special) specials.push(x.special + '@' + r + ',' + c); }
    return {
      cardHidden: card.hidden, step: document.getElementById('tutStep').textContent, title: document.getElementById('tutTitle').textContent,
      text: document.getElementById('tutText').textContent.slice(0, 70), hints, flags: T ? T.flags() : null, active: T && T.active(),
      moves: s.moves, score: s.score, boost: (document.getElementById('scoreBoost') || {}).textContent, boostHidden: (document.getElementById('scoreBoost') || {}).hidden,
      specials, done: s.tutorialDone
    };
  });
  const tapTile = async (r, c) => {
    const b = await page.evaluate(({ r, c }) => {
      const t = document.querySelector('.tile[data-r="' + r + '"][data-c="' + c + '"]');
      const q = t.getBoundingClientRect();
      return { x: q.left + q.width / 2, y: q.top + q.height / 2 };
    }, { r, c });
    await page.mouse.click(b.x, b.y);
  };
  const waitIdle = async () => { await page.waitForFunction(() => !window.BaklavaApp.state.busy, null, { timeout: 12000 }); await sleep(350); };
  console.log('START', JSON.stringify(await read()));
  await page.screenshot({ path: out('tt1-step1.png') });
  let st = await read();
  const h1 = st.hints.map((k) => k.split(',').map(Number));
  await tapTile(h1[0][0], h1[0][1]); await sleep(80); await tapTile(h1[1][0], h1[1][1]);
  await sleep(400);
  await page.screenshot({ path: out('tt2-special.png') });
  await waitIdle();
  console.log('AFTER1', JSON.stringify(await read()));
  await page.screenshot({ path: out('tt3-step3.png') });
  st = await read();
  const h3 = st.hints.map((k) => k.split(',').map(Number));
  if (h3.length === 2) {
    await tapTile(h3[0][0], h3[0][1]); await sleep(80); await tapTile(h3[1][0], h3[1][1]);
    await sleep(500);
    await page.screenshot({ path: out('tt4-use.png') });
    await sleep(1600);
    await waitIdle();
  }
  console.log('AFTER3', JSON.stringify(await read()));
  await page.screenshot({ path: out('tt5-done.png') });
  // 320px kontrolü (yeni oyun gibi)
  await page.setViewportSize({ width: 320, height: 640 });
  await page.evaluate(() => {
    const A = window.BaklavaApp; A.closeModal();
    A.state.tutorialDone = false; A.startLevel(1);
  });
  await sleep(1000);
  await page.screenshot({ path: out('tt6-320.png') });
  console.log('errs', errs);
  await browser.close();
})();
