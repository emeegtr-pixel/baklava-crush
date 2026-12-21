/* ==========================================================================
   dev/e2e-deep.js — derinlemesine uçtan uca test (eğitim + çarpan + dayanıklılık)
   --------------------------------------------------------------------------
   dev/e2e.js'in tamamlayıcısı; Bölüm 1 eğitiminin uç durumlarını ve şenlik
   çarpanını gerçek arayüzde sınar:
     A) Bölüm 1'in GERÇEK oynanışla bitirilmesi (eğitim ipuçları + kendi
        ipucuyla devam → kazanma → 3 yıldız → "Sonraki Bölüm · 2" → Bölüm 2)
     B) "Atla" → kalıcılık → yeniden oynayışta eğitim yok, joker seçimi geri
     C) Eğitimde geri al → hedefler geri sarılır, ipucu yeniden doğar
     D) Eğitimde karıştır → ipucu yine geçerli, eğitim kilitlenmeden biter
     E) Eski/bozuk kayıt göçü (tutorialDone alanı olmayan kayıt, bozuk JSON)
     F) Çarpan: rozet kademeleri (×2,5 / ×2 / ×1,6 / ×1,3 / gizli), 21+ ham
        puan, bonus & Günün Meydan Okuması çarpansız
     G) Klavye ile oynama (ok tuşları + Enter) ve sürükle-bırak takas
     H) Hızlı çift dokunuş / busy kilidi; 6 hamlelik rastgele oyun sonrası
        DOM karo sayısı = oynanabilir hücre (artık/eksik karo yok)
     I) Süreli bölüm (357): sayaç işliyor, çarpan rozeti yok
     J) Eğitim kartı açıkken axe-core (WCAG AA) + 320×568 küçük ekran
   Ön koşul: önizleme sunucusu (node dev/server.js 8788). Çalıştır: node dev/e2e-deep.js
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { playwrightChrome } = require('./chrome-path');

const BASE = 'http://127.0.0.1:8788/index.html?nativePreview=1';
const AXE = fs.readFileSync(path.join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');
const SAVE_KEY = 'baklavaCrash.v2';
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 200) });
  console.log((ok ? '  ✓ ' : '  ✗ ') + name + (detail ? '  — ' + String(detail).slice(0, 130) : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ executablePath: playwrightChrome(), args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e.message)));
  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith('http://127.0.0.1:8788') || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    return route.abort();
  });

  const boot = async (opts) => {
    await page.goto(BASE + '&t=' + Date.now(), { waitUntil: 'load' });
    await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state && window.BaklavaTutorial && window.BaklavaMeta, null, { timeout: 12000 });
    await page.evaluate((o) => {
      const A = window.BaklavaApp;
      A.el.welcomeScreen.classList.add('hidden');
      A.closeModal();
      if (o && o.clear) { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} }
      A.state.seenIntro = true; A.state.seenWelcome = true;
      A.state.lives = 5; A.state.coins = 500;
      A.state.taught = { jelly: true, chain: true, caramel: true, rock: true, ingredient: true };
      A.state.story = { seen: {}, done: {}, prologue: true };
      if (o && o.done != null) A.state.tutorialDone = o.done;
      if (o && o.unlocked) A.state.unlocked = o.unlocked;
    }, opts || {});
  };
  const waitIdle = async (ms) => {
    await page.waitForFunction(() => window.BaklavaApp.state.busy === false, null, { timeout: ms || 14000 });
    await sleep(70);
  };
  const tap = async (r, c) => {
    const b = await page.evaluate(({ r, c }) => {
      const t = document.querySelector('.tile[data-r="' + r + '"][data-c="' + c + '"]');
      if (!t) return null;
      const q = t.getBoundingClientRect();
      return { x: q.left + q.width / 2, y: q.top + q.height / 2 };
    }, { r, c });
    if (!b) throw new Error('karo yok ' + r + ',' + c);
    await page.mouse.click(b.x, b.y);
  };
  const state = () => page.evaluate(() => {
    const A = window.BaklavaApp, s = A.state, T = window.BaklavaTutorial;
    const b = s.board;
    let playable = 0, specials = 0;
    if (b) { for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) { if (b.playable(r, c)) playable++; const x = b.grid[r][c]; if (x && x.special) specials++; } }
    return {
      level: s.level, moves: s.moves, cfgMoves: s.cfg ? s.cfg.moves : 0, cfgTarget: s.cfg ? s.cfg.target : 0, score: s.score, ended: s.ended, busy: s.busy, coins: s.coins, stars: s.stars[1] || 0, unlocked: s.unlocked,
      done: s.tutorialDone, tutActive: T.active(), flags: T.flags(),
      cardHidden: document.getElementById('tutorialCard').hidden, tutOn: document.body.classList.contains('tut-on'),
      step: document.getElementById('tutStep').textContent, title: document.getElementById('tutTitle').textContent,
      hints: Array.from(document.querySelectorAll('.tile.tut-hint')).map((e) => [+e.dataset.r, +e.dataset.c]),
      tiles: document.querySelectorAll('.tile').length, playable, specials,
      overlay: !document.getElementById('overlay').hidden, modalCls: document.getElementById('modal').className,
      modalTxt: document.getElementById('modal').textContent.slice(0, 400),
      boostHidden: document.getElementById('scoreBoost').hidden, boostTxt: document.getElementById('scoreBoost').textContent
    };
  });
  const hintMove = () => page.evaluate(() => { const b = window.BaklavaApp.state.board; return b.findHint(); });
  const swapState = (r1, c1, r2, c2) => page.evaluate(({ r1, c1, r2, c2 }) => {
    const b = window.BaklavaApp.state.board;
    return b.canSwap({ r: r1, c: c1 }, { r: r2, c: c2 });
  }, { r1, c1, r2, c2 });
  /* eğitim/ipucu hamlesini gerçek dokunuşlarla oyna */
  const playMove = async (a, b) => {
    await tap(a[0], a[1]); await sleep(70); await tap(b[0], b[1]);
    await sleep(240);
    await waitIdle();
  };

  /* ---------------------------------------------- A) Bölüm 1 gerçek oynanış */
  console.log('\nA) Bölüm 1: eğitim ipuçlarıyla gerçek oynanış → kazanma → Bölüm 2');
  await boot({ clear: true, done: false });
  await page.evaluate(() => window.BaklavaApp.startLevel(1));
  await sleep(950);
  let st = await state();
  check('Başlangıç: koç kartı 1/3, 2 ışıldayan karo, çarpan ×2,5', !st.cardHidden && st.tutActive && st.step === '1 / 3' && st.hints.length === 2 && /×2,5/.test(st.boostTxt), JSON.stringify(st.hints));
  /* adım 1: ilk ışıldayan hamle */
  await playMove(st.hints[0], st.hints[1]);
  st = await state();
  check('1. hamle: dörtlü → Şerbet Fıskiyesi doğdu, kart 3/3', st.specials === 1 && st.step === '3 / 3' && st.hints.length === 2 && st.score === 675, JSON.stringify({ score: st.score, specials: st.specials, step: st.step }));
  /* adım 2: özel tatlıyı kullan */
  await playMove(st.hints[0], st.hints[1]);
  await sleep(300);
  st = await state();
  check('2. hamle: özel tatlı kullanıldı, eğitim bitti, kart kapandı', st.specials === 0 && st.done === true && st.tutActive === false && st.cardHidden && !st.tutOn && st.hints.length === 0, JSON.stringify({ score: st.score, moves: st.moves, done: st.done }));
  check('Eğitim bitiş bildirimi göründü', /Eğitim tamamlandı/.test(await page.evaluate(() => document.getElementById('toast').textContent)), await page.evaluate(() => document.getElementById('toast').textContent));
  /* kalan bölümü uygulamanın kendi ipucuyla oyna */
  let guard = 0, usedHint = 0;
  while (guard++ < 28) {
    st = await state();
    if (st.ended || st.overlay) break;
    const mv = await hintMove();
    if (!mv) { await sleep(600); continue; }
    await playMove([mv[0].r, mv[0].c], [mv[1].r, mv[1].c]);
    usedHint++;
  }
  await sleep(900);
  st = await state();
  check('Bölüm 1 gerçek oynanışla kazanıldı (kalan hamle: ' + st.moves + ', ipucuyla ' + usedHint + ' hamle)', /win/.test(st.modalCls) && st.ended, st.modalCls + ' | ' + st.modalTxt.replace(/\s+/g, ' ').slice(0, 90));
  check('Kazanma: 3 yıldız, puan ≥ 3★ eşiği (16.500)', st.stars === 3 && st.score >= 16500, 'yıldız=' + st.stars + ' puan=' + st.score);
  check('Kazanma penceresi: "Sonraki Bölüm · 2" düğmesi var', /Sonraki Bölüm · 2/.test(st.modalTxt));
  check('Kayıt: tutorialDone, bölüm 2 açıldı', st.done === true && st.unlocked === 2, JSON.stringify({ done: st.done, unlocked: st.unlocked }));
  await page.click('#nextBtn');
  await page.waitForFunction(() => window.BaklavaApp.state.level === 2 && window.BaklavaApp.state.busy === false, null, { timeout: 8000 });
  await sleep(700);
  st = await state();
  check('"Sonraki Bölüm": Bölüm 2 açıldı, eğitim kartı yok, 22 hamle', st.level === 2 && st.moves === 22 && st.cardHidden && !st.tutOn && st.hints.length === 0, JSON.stringify({ level: st.level, moves: st.moves }));
  check('Bölüm 2: çarpan rozeti hâlâ ×2,5', !st.boostHidden && /×2,5/.test(st.boostTxt));

  /* ---------------------------------------------- B) Atla + kalıcılık + yeniden oynayış */
  console.log('\nB) "Atla" → kalıcılık → yeniden oynayışta eğitim yok, joker seçimi geri');
  await boot({ clear: true, done: false });
  await page.evaluate(() => window.BaklavaApp.startLevel(1));
  await sleep(900);
  await page.click('#tutSkip');
  await sleep(350);
  st = await state();
  check('Atla: eğitim kapandı, hedefler kaydedildi', st.done && st.cardHidden && !st.tutOn && st.hints.length === 0 && !st.tutActive, JSON.stringify({ done: st.done, cardHidden: st.cardHidden }));
  check('Atla bildirimi', /Eğitim atlandı/.test(await page.evaluate(() => document.getElementById('toast').textContent)));
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 12000 });
  await sleep(400);
  st = await state();
  check('Yenileme sonrası tutorialDone korundu', st.done === true);
  await page.evaluate(() => {
    const A = window.BaklavaApp; A.closeModal(); A.el.welcomeScreen.classList.add('hidden');
    A.state.lives = 5; A.state.unlocked = 2; A.Map.show(); A.Map.openLevel(1);
  });
  await sleep(400);
  const sheet = await page.evaluate(() => ({ txt: document.getElementById('modal').textContent, pre: document.querySelectorAll('.pre-boost').length, tut: document.querySelectorAll('.ls-tut-badge').length }));
  check('Bölüm 1 tekrar oynanışta: eğitim rozeti yok, joker seçimi geri geldi', sheet.pre > 0 && sheet.tut === 0 && !/Eğitim bölümü/.test(sheet.txt), JSON.stringify({ pre: sheet.pre, tut: sheet.tut }));
  await page.click('#lsStart');
  await sleep(900);
  st = await state();
  check('Bölüm 1 (eğitim bitti) yeniden başlarken kart yok', st.cardHidden && !st.tutOn && !st.tutActive && st.hints.length === 0);

  /* ---------------------------------------------- C) Eğitimde geri al */
  console.log('\nC) Eğitimde geri al → hedefler geri sarılır, ipucu yeniden doğar');
  await boot({ clear: true, done: false });
  await page.evaluate(() => window.BaklavaApp.startLevel(1));
  await sleep(950);
  st = await state();
  await playMove(st.hints[0], st.hints[1]);
  st = await state();
  check('Geri al öncesi: özel tatlı var, 3/3', st.specials === 1 && st.step === '3 / 3', JSON.stringify({ specials: st.specials, step: st.step }));
  const coinsBefore = st.coins;
  await page.evaluate(() => document.getElementById('undoBtn').click());
  await sleep(700);
  st = await state();
  check('Geri al: tahta başa döndü (özel yok, puan 0), 20 altın düştü', st.specials === 0 && st.score === 0 && st.coins === coinsBefore - 20, JSON.stringify({ specials: st.specials, score: st.score, coins: st.coins }));
  check('Geri al sonrası: eğitim 2/3 "Dörtlü Yap"a döndü, 2 ışıldayan karo yeniden doğdu', st.tutActive && !st.cardHidden && st.step === '2 / 3' && st.hints.length === 2, JSON.stringify({ step: st.step, title: st.title, hints: st.hints }));
  const validAfterUndo = st.hints.length === 2 ? await swapState(st.hints[0][0], st.hints[0][1], st.hints[1][0], st.hints[1][1]) : false;
  check('Geri al sonrası ipucu geçerli bir takas', validAfterUndo === true, JSON.stringify(st.hints));
  /* ipucunu izleyerek eğitimi bitir */
  guard = 0;
  while (guard++ < 6) {
    st = await state();
    if (st.done || st.ended) break;
    if (st.hints.length !== 2) { await sleep(400); continue; }
    await playMove(st.hints[0], st.hints[1]);
  }
  st = await state();
  check('Geri al sonrası eğitim ipuçlarıyla sorunsuz bitti', st.done === true && !st.tutActive && st.cardHidden, JSON.stringify({ done: st.done, moves: st.moves, score: st.score }));

  /* ---------------------------------------------- D) Eğitimde karıştır */
  console.log('\nD) Eğitimde karıştır → ipucu yine geçerli, eğitim kilitlenmeden biter');
  await boot({ clear: true, done: false });
  await page.evaluate(() => window.BaklavaApp.startLevel(1));
  await sleep(950);
  await page.evaluate(() => document.getElementById('shuffleBtn').click());
  await sleep(1100);
  await waitIdle();
  await sleep(300);
  st = await state();
  const validShuffled = st.hints.length === 2 ? await swapState(st.hints[0][0], st.hints[0][1], st.hints[1][0], st.hints[1][1]) : false;
  check('Karıştır sonrası: eğitim açık, 2 geçerli ışıldayan karo', st.tutActive && !st.cardHidden && st.hints.length === 2 && validShuffled, JSON.stringify({ step: st.step, hints: st.hints, valid: validShuffled }));
  guard = 0;
  const stepsSeen = [];
  while (guard++ < 8) {
    st = await state();
    if (st.done || st.ended) break;
    stepsSeen.push(st.step);
    if (st.hints.length !== 2) { await sleep(450); continue; }
    const okSwap = await swapState(st.hints[0][0], st.hints[0][1], st.hints[1][0], st.hints[1][1]);
    if (!okSwap) { check('Karıştır sonrası ipucu geçersiz takas önerdi', false, JSON.stringify(st.hints)); break; }
    await playMove(st.hints[0], st.hints[1]);
  }
  st = await state();
  check('Karıştır sonrası eğitim kilitlenmeden bitti (adımlar: ' + stepsSeen.join('→') + ')', st.done === true && !st.tutActive && st.cardHidden, JSON.stringify({ done: st.done, moves: st.moves }));

  /* ---------------------------------------------- E) Kayıt göçü */
  console.log('\nE) Eski/bozuk kayıt göçü');
  await boot({ clear: true });
  await page.evaluate((key) => {
    localStorage.setItem(key, JSON.stringify({ level: 7, unlocked: 9, stars: { 1: 3, 2: 2 }, coins: 123, tutorialDone: true, seenIntro: true }));
  }, SAVE_KEY);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 12000 });
  await sleep(300);
  st = await state();
  check('tutorialDone içeren kayıt yüklendi', st.done === true && st.unlocked === 9 && st.coins === 123, JSON.stringify({ done: st.done, unlocked: st.unlocked, coins: st.coins }));
  await page.evaluate((key) => {
    localStorage.setItem(key, JSON.stringify({ level: 4, unlocked: 4, stars: { 1: 3 }, coins: 77, seenIntro: true }));
  }, SAVE_KEY);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 12000 });
  await sleep(300);
  st = await state();
  check('Eski kayıt (tutorialDone yok) → false kabul edildi, veriler korundu', st.done === false && st.unlocked === 4 && st.coins === 77, JSON.stringify({ done: st.done, unlocked: st.unlocked, coins: st.coins }));
  await page.evaluate((key) => localStorage.setItem(key, '{bozuk-json'), SAVE_KEY);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 12000 });
  await sleep(300);
  const bootOk = await page.evaluate(() => !!(window.BaklavaApp.state && window.BaklavaApp.state.board === null && window.BaklavaApp.state.unlocked >= 1));
  check('Bozuk kayıt: uygulama çökmeden varsayılanlarla açıldı', bootOk);

  /* ---------------------------------------------- F) Çarpan kademeleri */
  console.log('\nF) Şenlik çarpanı: rozet kademeleri, ham puan, bonus/meydan okuma');
  await boot({ clear: true, done: true, unlocked: 400 });
  const tiers = [[1, '×2,5', false], [3, '×2,5', false], [4, '×2', false], [6, '×2', false], [7, '×1,6', false], [10, '×1,6', false], [11, '×1,3', false], [20, '×1,3', false], [21, '', true], [51, '', true]];
  for (const [n, txt, hidden] of tiers) {
    await page.evaluate((n) => { const A = window.BaklavaApp; A.closeModal(); A.state.lives = 5; A.state.stars = {}; A.startLevel(n); }, n);
    await sleep(820);
    st = await state();
    const ok = st.boostHidden === hidden && (hidden || st.boostTxt.replace(/\s/g, '').includes(txt));
    check('Bölüm ' + n + ': rozet ' + (hidden ? 'gizli' : txt), ok, 'hidden=' + st.boostHidden + ' txt=' + st.boostTxt);
  }
  /* 21+ bölümde ham puan çarpansız (50'nin katı ve 125'e tam bölünmüyor) */
  await page.evaluate(() => { const A = window.BaklavaApp; A.startLevel(21); });
  await sleep(820);
  let mv = await hintMove();
  await playMove([mv[0].r, mv[0].c], [mv[1].r, mv[1].c]);
  st = await state();
  check('Bölüm 21: tek hamle puanı çarpansız (50 katı, 125 değil)', st.score > 0 && st.score % 50 === 0 && st.score % 125 !== 0, 'puan=' + st.score);
  /* 2. bölümde (×2,5) aynı tür hamle 125 katı */
  await page.evaluate(() => { const A = window.BaklavaApp; A.startLevel(2); });
  await sleep(820);
  mv = await hintMove();
  await playMove([mv[0].r, mv[0].c], [mv[1].r, mv[1].c]);
  st = await state();
  check('Bölüm 2: aynı hamle ×2,5 → puan 125 katı', st.score > 0 && st.score % 125 === 0, 'puan=' + st.score);
  const metaInfo = await page.evaluate(() => {
    const D = window.BaklavaData, M = window.BaklavaMeta;
    const ch = M.challengeCfg('2026-12-21');
    const bn = D.generateBonus(50);
    return { chBoost: ch.boost, chTut: ch.tutorial, chGrid: ch.grid, chChallenge: ch.challenge, bnBoost: bn.boost, bnTut: bn.tutorial, bnGrid: bn.grid };
  });
  check('Günün Meydan Okuması: boost 1, eğitim değil', metaInfo.chBoost === 1 && metaInfo.chChallenge === true && metaInfo.chTut === false && metaInfo.chGrid === null, JSON.stringify(metaInfo));
  check('Gizli bonus bölüm: boost 1, eğitim değil', metaInfo.bnBoost === 1 && metaInfo.bnTut === false && metaInfo.bnGrid === null);
  /* meydan okuması başlat: rozet gizli */
  await page.evaluate(() => { const A = window.BaklavaApp; A.closeModal(); window.BaklavaMeta.startChallenge(); });
  await sleep(850);
  st = await state();
  check('Günün Meydan Okuması oynanırken şenlik rozeti yok', st.boostHidden === true && st.cardHidden === true, 'hidden=' + st.boostHidden);

  /* ---------------------------------------------- G) Klavye + sürükle-bırak */
  console.log('\nG) Klavye (ok tuşları + Enter) ve sürükle-bırak takas');
  await boot({ clear: true, done: true, unlocked: 30 });
  await page.evaluate(() => window.BaklavaApp.startLevel(3));
  await sleep(850);
  mv = await hintMove();
  /* imleci (0,0)'dan hedefe götür: ilk ok tuşu (0,0) başlangıcından hareket eder */
  const cursorTo = async (r, c) => {
    const cur = await page.evaluate(() => { const e = document.querySelector('.tile.cursor'); return e ? { r: +e.dataset.r, c: +e.dataset.c } : null; });
    let from = cur || { r: 0, c: 0 };
    const presses = [];
    let dRow = r - from.r, dCol = c - from.c;
    if (dRow === 0 && dCol === 0 && !cur) { presses.push('ArrowDown', 'ArrowUp'); }
    while (dRow > 0) { presses.push('ArrowDown'); dRow--; }
    while (dRow < 0) { presses.push('ArrowUp'); dRow++; }
    while (dCol > 0) { presses.push('ArrowRight'); dCol--; }
    while (dCol < 0) { presses.push('ArrowLeft'); dCol++; }
    for (const k of presses) { await page.keyboard.press(k); await sleep(25); }
    await page.keyboard.press('Enter'); await sleep(60);
  };
  const before = await state();
  await cursorTo(mv[0].r, mv[0].c);
  await cursorTo(mv[1].r, mv[1].c);
  await sleep(250);
  await waitIdle();
  st = await state();
  check('Klavye: ok tuşları + Enter ile hamle yapıldı', st.moves === before.moves - 1 && st.score > before.score, JSON.stringify({ moves: st.moves, score: st.score }));

  /* sürükle-bırak: yatay/dikey komşu ipucu hamlesi */
  await page.evaluate(() => window.BaklavaApp.startLevel(3));
  await sleep(850);
  mv = await hintMove();
  const dragRes = await page.evaluate(({ a, b }) => {
    function rect(p) { const t = document.querySelector('.tile[data-r="' + p.r + '"][data-c="' + p.c + '"]'); const q = t.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }
    return { a: rect(a), b: rect(b) };
  }, { a: mv[0], b: mv[1] });
  const beforeDrag = await state();
  await page.mouse.move(dragRes.a.x, dragRes.a.y);
  await page.mouse.down();
  await page.mouse.move((dragRes.a.x + dragRes.b.x) / 2, (dragRes.a.y + dragRes.b.y) / 2, { steps: 4 });
  await page.mouse.move(dragRes.b.x, dragRes.b.y, { steps: 4 });
  await page.mouse.up();
  await sleep(260);
  await waitIdle();
  st = await state();
  check('Sürükle-bırak: komşuya çekince hamle yapıldı', st.moves === beforeDrag.moves - 1 && st.score > beforeDrag.score, JSON.stringify({ moves: st.moves, score: st.score }));

  /* ---------------------------------------------- H) Hızlı çift dokunuş + DOM tutarlılığı */
  console.log('\nH) Hızlı çift dokunuş / busy kilidi + 6 hamlelik oyun sonrası DOM tutarlılığı');
  await page.evaluate(() => window.BaklavaApp.startLevel(4));
  await sleep(850);
  mv = await hintMove();
  const preDouble = await state();
  await tap(mv[0].r, mv[0].c); await sleep(60);
  await tap(mv[1].r, mv[1].c);
  await tap(mv[1].r, mv[1].c);
  await tap(mv[0].r, mv[0].c);
  await sleep(280);
  await waitIdle();
  st = await state();
  check('Hızlı çoklu dokunuş: tek hamle sayıldı, kilit açıldı', st.moves === preDouble.moves - 1 && st.busy === false && st.ended === false, JSON.stringify({ moves: st.moves, busy: st.busy }));
  guard = 0;
  while (guard++ < 6) {
    const h = await hintMove();
    if (!h) { await sleep(500); continue; }
    await playMove([h[0].r, h[0].c], [h[1].r, h[1].c]);
  }
  await sleep(400);
  st = await state();
  check('6 hamle sonrası: DOM karoları = oynanabilir hücre, artık pop/ipucu yok', st.tiles === st.playable && (await page.evaluate(() => document.querySelectorAll('.tile.pop').length === 0)), JSON.stringify({ tiles: st.tiles, playable: st.playable }));
  /* 4. bölüm ×2 çarpanlı: ham puan 50×2 = 100'ün, özel tatlı 120×2 = 240'ın katı → 20'nin katı */
  check('Çift dokunuş (1) + 6 ipucu hamlesi: skor çarpanlı (×2 → 20 katı), hamle = bütçe − 7', st.score > 0 && st.score % 20 === 0 && st.moves === st.cfgMoves - 7, 'puan=' + st.score + ' hamle=' + st.moves + '/' + st.cfgMoves);

  /* ---------------------------------------------- I) Süreli bölüm */
  console.log('\nI) Süreli bölüm (357): sayaç işliyor, çarpan rozeti yok');
  await page.evaluate(() => { const A = window.BaklavaApp; A.closeModal(); A.startLevel(357); });
  await sleep(700);
  const t1 = await page.evaluate(() => window.BaklavaApp.state.timeLeft);
  await sleep(2200);
  const t2 = await page.evaluate(() => ({ timeLeft: window.BaklavaApp.state.timeLeft, timed: window.BaklavaApp.state.cfg.timed, boostHidden: document.getElementById('scoreBoost').hidden, cardHidden: document.getElementById('tutorialCard').hidden }));
  check('Süreli bölüm: süre azalıyor, eğitim kartı yok, rozet yok', t2.timed === true && t2.timeLeft < t1 && t2.boostHidden === true && t2.cardHidden === true, t1.toFixed(1) + ' → ' + t2.timeLeft.toFixed(1));

  /* ---------------------------------------------- J) Eğitim kartı açıkken axe + 320×568 */
  console.log('\nJ) Eğitim kartı açıkken erişilebilirlik (axe) ve 320×568 küçük ekran');
  await boot({ clear: true, done: false });
  await page.setViewportSize({ width: 430, height: 932 });
  await page.evaluate(() => window.BaklavaApp.startLevel(1));
  await sleep(900);
  try {
    await page.evaluate(AXE);
    const res = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } });
      return r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id + '×' + v.nodes.length + ' (' + (v.nodes[0] && v.nodes[0].target && v.nodes[0].target.join(' ')) + ')');
    });
    check('axe (eğitim kartı açık): ciddi/kritik ihlal yok', res.length === 0, res.join('; '));
  } catch (e) { check('axe (eğitim kartı açık)', false, String(e.message)); }
  await page.setViewportSize({ width: 320, height: 568 });
  await sleep(500);
  const small = await page.evaluate(() => {
    const c = document.getElementById('tutorialCard').getBoundingClientRect();
    const b = document.getElementById('board').getBoundingClientRect();
    const bar = document.getElementById('boosterBar').getBoundingClientRect();
    const hintTiles = Array.from(document.querySelectorAll('.tile.tut-hint')).map((e) => { const q = e.getBoundingClientRect(); return q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth; });
    return { cardVisible: c.top >= 0 && c.bottom <= innerHeight && c.left >= 0 && c.right <= innerWidth, boardFits: b.bottom <= bar.top + 0.5, hintsInView: hintTiles.length === 2 && hintTiles.every(Boolean), sw: document.documentElement.scrollWidth, iw: innerWidth, boardW: Math.round(b.width) };
  });
  check('320×568: koç kartı görünür, tahta joker çubuğunun üstünde, ışıldayan karolar ekranda', small.cardVisible && small.boardFits && small.hintsInView && small.sw <= small.iw, JSON.stringify(small));

  check('Sayfa hatası yok (tüm senaryolar)', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));

  await browser.close();
  const fails = results.filter((r) => !r.ok);
  console.log('\n════════ ÖZET ════════');
  console.log('toplam kontrol: ' + results.length + '  ✓ ' + (results.length - fails.length) + '  ✗ ' + fails.length);
  if (fails.length) fails.forEach((f) => console.log('  ✗ ' + f.name + ' — ' + f.detail));
  process.exitCode = fails.length ? 1 : 0;
})().catch((e) => { console.error('Derin test çöktü:', e); process.exitCode = 1; });
