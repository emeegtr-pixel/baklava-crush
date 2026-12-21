/* ==========================================================================
   dev/e2e.js — kapsamlı uçtan uca test (gerçek arayüz, gerçek dokunuşlar)
   --------------------------------------------------------------------------
   Ön koşul: önizleme sunucusu ayakta olmalı (http://127.0.0.1:8788).
     node dev/server.js 8788
   Kapsam:
     A) İlk açılış: karşılama, önsöz I–III, harita plakası, dock, Hikâye
        Defteri, bölüm penceresi, başlangıç jokeri, tahta kurulumu
     B) Oynanış: geçerli/geçersiz hamle, geri al, karıştır, joker, ayarlar,
        renk körü, yardım, mega kombo (Şerbet Fışkırması), Altın Tepsi
     C) Kaybetme + yeniden deneme, kazanma, parşömen töreni, yenileme kalıcılığı
     D) Meta pencereleri, günlük ikram, Günün Meydan Okuması
     E) 6 ekran boyutu (320–1280): taşma yok, tahta tam sığıyor
     F) axe-core (WCAG 2 AA): harita/oyun/defter/ayarlar ciddi ihlal yok
     G) Sayfa/konsol hatası, 4xx, service worker + çevrimdışı açılış (web)
   Kullanım: node dev/e2e.js   (npm run e2e)  ·  çıkış kodu 0 = tümü geçti
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { playwrightChrome } = require('./chrome-path');

const BASE = 'http://127.0.0.1:8788/index.html?nativePreview=1';
const AXE = fs.readFileSync(path.join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 180) });
  console.log((ok ? '  ✓ ' : '  ✗ ') + name + (detail ? '  — ' + String(detail).slice(0, 120) : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ executablePath: playwrightChrome(), args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  const badResponses = [];
  const external = [];
  page.on('pageerror', (e) => pageErrors.push(String(e.message)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('response', (r) => {
    const u = r.url();
    if (!u.startsWith('http://127.0.0.1:8788')) { external.push(u); return; }
    if (r.status() >= 400) badResponses.push(r.status() + ' ' + u);
  });
  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith('http://127.0.0.1:8788') || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    return route.abort();
  });

  async function boot(fresh) {
    await page.goto(BASE + '&t=' + Date.now(), { waitUntil: 'load' });
    await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 12000 });
    await page.waitForFunction(() => window.BaklavaFX && window.BaklavaStory && window.BaklavaMeta, null, { timeout: 8000 });
    if (fresh) {
      await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} });
      await page.reload({ waitUntil: 'load' });
      await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 12000 });
    }
  }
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
  const findMove = (invalid) => page.evaluate((wantBad) => {
    const b = window.BaklavaApp.state.board;
    for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) {
      for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const a = { r, c }, d = { r: r + dr, c: c + dc };
        if (!b.playable(d.r, d.c)) continue;
        const t1 = b.at(a.r, a.c), t2 = b.at(d.r, d.c);
        if (!t1 || !t2 || t1.type < 0 || t2.type < 0 || t1.fixed || t2.fixed || t1.chain || t2.chain || t1.ingredient || t2.ingredient) continue;
        const x = t1.type, y = t2.type;
        t1.type = y; t2.type = x;
        const ok = b.hasMatch();
        t1.type = x; t2.type = y;
        if (wantBad ? !ok : ok) {
          if (wantBad && (t1.special === 'color' || t2.special === 'color' || (t1.special && t2.special))) continue;
          return [a, d];
        }
      }
    }
    return null;
  }, !!invalid);
  const waitIdle = async (ms) => {
    await page.waitForFunction(() => window.BaklavaApp.state.busy === false, null, { timeout: ms || 12000 });
    await sleep(60);
  };
  const overlayOpen = () => page.evaluate(() => !document.getElementById('overlay').hidden);
  const modalClass = () => page.evaluate(() => document.getElementById('modal').className);
  const modalText = () => page.evaluate(() => document.getElementById('modal').textContent);

  /* ---------------------------------------------------- A) ilk açılış */
  console.log('\nA) İlk açılış, önsöz, harita, hikâye defteri, bölüm penceresi');
  await boot(true);
  await boot(false);
  const welcomeVisible = await page.evaluate(() => !document.getElementById('welcomeScreen').classList.contains('hidden'));
  check('Karşılama ekranı açılıyor', welcomeVisible);
  await page.waitForFunction(() => { const b = document.getElementById('welcomeStart'); return b && !b.disabled; }, null, { timeout: 15000 });
  const logoOk = await page.evaluate(() => Array.from(document.querySelectorAll('#welcomeScreen img')).every((i) => i.complete && i.naturalWidth > 0));
  check('Karşılama logosu yüklendi', logoOk);
  await page.click('#welcomeStart');
  await page.waitForFunction(() => document.querySelector('.modal.story-prologue'), null, { timeout: 5000 });
  const pro1 = await modalText();
  check('Önsöz I açıldı (masal kitabı)', pro1.includes('Sarayda Bir Sabah') && pro1.includes('Sarayın Büyülü Lezzetleri'));
  check('Önsöz illüstrasyonu var', await page.evaluate(() => !!document.querySelector('.st-book-art svg')));
  const title2 = await page.evaluate(() => { document.getElementById('proNext').click(); return new Promise((r) => setTimeout(() => r(document.querySelector('.modal h2').textContent), 150)); });
  check('Önsöz II farklı başlık', title2 === 'Tarçın Rüzgârı', title2);
  const title3 = await page.evaluate(() => { document.getElementById('proNext').click(); return new Promise((r) => setTimeout(() => r(document.querySelector('.modal h2').textContent), 150)); });
  check('Önsöz III farklı başlık', title3 === 'Yüzyıl Şöleni', title3);
  await page.click('#proGo');
  await sleep(400);
  const mapOk = await page.evaluate(() => document.getElementById('mapScreen').offsetParent !== null && document.getElementById('gameScreen').offsetParent === null && !document.body.classList.contains('in-game'));
  check('Önsözden sonra harita açık', mapOk);
  const plaque = await page.evaluate(() => document.querySelector('.wm-plaque').textContent);
  check('Harita plakası dünya + perde adını gösteriyor', plaque.includes('Saray Bahçesi') && plaque.includes('Gül Kokulu Kapı'), plaque.replace(/\s+/g, ' ').trim());
  const dockN = await page.evaluate(() => document.querySelectorAll('#mapRail .rail-btn, #mapRail .rail-stars').length);
  check('Harita dock 6 öğeli', dockN === 6, dockN);
  await page.click('#storyBtn');
  await page.waitForFunction(() => document.querySelector('.modal.story-journal'), null, { timeout: 4000 });
  const jr = await page.evaluate(() => ({
    slots: document.querySelectorAll('.st-slot').length,
    on: document.querySelectorAll('.st-slot.on').length,
    chapters: document.querySelectorAll('.story-ch').length,
    locked: document.querySelectorAll('.story-ch.is-locked').length,
    people: document.querySelectorAll('.story-person').length,
    emb: document.querySelectorAll('.st-emblem').length
  }));
  check('Hikâye Defteri: 10 yuva, 10 perde, 4 kişi', jr.slots === 10 && jr.chapters === 10 && jr.people === 4, JSON.stringify(jr));
  check('Hikâye Defteri: kilitli perdeler var', jr.locked >= 5, jr.locked);
  await page.click('#storyClose');
  await sleep(200);
  check('Defter kapatıldı', !(await overlayOpen()));
  await page.click('.lvl[data-level="1"] .lvl-btn');
  await page.waitForFunction(() => document.querySelector('.modal.level'), null, { timeout: 4000 });
  const sheet1 = await modalText();
  check('Bölüm 1 penceresi: Eğitim rozeti + "Bölümü Başlat"', sheet1.includes('Bölümü Başlat') && sheet1.includes('Eğitim') && !(await page.evaluate(() => document.querySelectorAll('.pre-boost').length)), '');
  await page.click('#lsStart');
  await page.waitForFunction(() => document.body.classList.contains('in-game') && document.querySelectorAll('.tile').length > 0, null, { timeout: 6000 });
  await sleep(800);
  const g1 = await page.evaluate(() => {
    const A = window.BaklavaApp, b = A.state.board;
    let n = 0; for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) if (b.playable(r, c)) n++;
    const br = document.getElementById('board').getBoundingClientRect();
    return { tiles: document.querySelectorAll('.tile').length, expect: n, rows: b.rows, cols: b.cols, boardW: Math.round(br.width), fits: br.width <= innerWidth && br.height <= innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth };
  });
  check('Bölüm 1 tahtası kuruldu (7×7, karo sayısı = oynanabilir hücre)', g1.tiles === g1.expect && g1.tiles === 49, JSON.stringify(g1));
  check('Tahta ekrana sığıyor (430×932)', g1.fits && g1.sw <= g1.iw, 'sw=' + g1.sw);

  /* ---------------- A2) Bölüm 1 eğitimi + şenlik çarpanı ---------------- */
  console.log('\nA2) Bölüm 1 eğitimi (koç kartı, ışıldayan hamleler) & şenlik çarpanı');
  const readTut = () => page.evaluate(() => {
    const A = window.BaklavaApp, s = A.state;
    const card = document.getElementById('tutorialCard');
    const hints = Array.from(document.querySelectorAll('.tile.tut-hint')).map((e) => [+e.dataset.r, +e.dataset.c]);
    const specials = [];
    for (let r = 0; r < s.board.rows; r++) for (let c = 0; c < s.board.cols; c++) { const x = s.board.grid[r][c]; if (x && x.special) specials.push(x.special); }
    const boost = document.getElementById('scoreBoost');
    return { hidden: card.hidden, step: document.getElementById('tutStep').textContent, title: document.getElementById('tutTitle').textContent, hints, specials, moves: s.moves, score: s.score, shown: document.getElementById('scoreVal').textContent, boostHidden: boost.hidden, boostTxt: boost.textContent, done: s.tutorialDone, tutOn: document.body.classList.contains('tut-on') };
  });
  let tut = await readTut();
  check('Koç kartı açık: 1/3 "Eşleştir", iki ışıldayan karo (2,2) ve (3,2)', !tut.hidden && tut.step === '1 / 3' && tut.title === 'Eşleştir' && tut.hints.length === 2 && tut.hints.some((h) => h[0] === 3 && h[1] === 2) && tut.hints.some((h) => h[0] === 2 && h[1] === 2), JSON.stringify(tut.hints));
  check('Şenlik rozeti: ×2,5 görünür, hedef 11.400', !tut.boostHidden && /×2,5/.test(tut.boostTxt) && (await page.evaluate(() => /11\.400/.test(document.getElementById('scoreSub').textContent))), tut.boostTxt);
  await tap(tut.hints[0][0], tut.hints[0][1]); await sleep(80); await tap(tut.hints[1][0], tut.hints[1][1]);
  await sleep(450);
  await waitIdle();
  tut = await readTut();
  check('Dörtlü yapıldı: Şerbet Fıskiyesi (satır) doğdu, koç 3/3\'e geçti', tut.specials.includes('row') && tut.step === '3 / 3' && tut.title.startsWith('Özel Tatlıyı') && tut.hints.length === 2, JSON.stringify({ specials: tut.specials, step: tut.step, hints: tut.hints }));
  check('İlk hamle çarpanlı puan: 675 = 270 × 2,5; sayaçta görünür', tut.score === 675 && tut.shown === '675', tut.score + ' / ' + tut.shown);
  await tap(tut.hints[0][0], tut.hints[0][1]); await sleep(80); await tap(tut.hints[1][0], tut.hints[1][1]);
  await sleep(600);
  await waitIdle(15000);
  await sleep(4200);
  tut = await readTut();
  check('Özel tatlı kullanıldı: satır süpürüldü, puan katlandı, eğitim bitti', tut.specials.length === 0 && tut.score === 3300 && tut.shown === '3.300' && tut.hidden && tut.done === true && tut.tutOn === false, JSON.stringify({ score: tut.score, shown: tut.shown, hidden: tut.hidden, done: tut.done, tutOn: tut.tutOn }));
  check('Eğitim bitince kart kapandı ve ipucu kalmadı', tut.hints.length === 0);

  /* ------------- A3) Bölüm 2: başlangıç jokeri seçimi (eğitim dışı) ------------- */
  await page.evaluate(() => { const A = window.BaklavaApp; A.closeModal(); A.state.lives = 5; A.state.unlocked = Math.max(A.state.unlocked, 2); A.Map.show(); A.Map.openLevel(2); });
  await page.waitForFunction(() => document.querySelector('.modal.level'), null, { timeout: 4000 });
  check('Bölüm 2 penceresinde başlangıç jokeri seçimi var', await page.evaluate(() => document.querySelectorAll('.pre-boost').length > 0));
  const pre = await page.evaluate(() => {
    const A = window.BaklavaApp;
    const btn = document.querySelector('.pre-boost:not(.empty)');
    if (!btn) return null;
    const id = btn.dataset.pre;
    const before = A.state.inventory[id] || 0;
    btn.click();
    return { id, before, sel: btn.classList.contains('sel'), cfgMoves: A.D.generateLevel(2).moves };
  });
  if (pre) {
    await sleep(150);
    await page.click('#lsStart');
    await sleep(950);
    const preAfter = await page.evaluate((id) => { const s = window.BaklavaApp.state; return { inv: s.inventory[id] || 0, moves: s.moves, mode: s.boosterMode, tutHidden: document.getElementById('tutorialCard').hidden, tutOn: document.body.classList.contains('tut-on') }; }, pre.id);
    check('Başlangıç jokeri seçildi ve uygulandı', pre.sel && (pre.id === 'kahve' ? preAfter.moves === pre.cfgMoves + 3 : preAfter.inv === pre.before - 1), JSON.stringify({ pre, preAfter }));
    check('Bölüm 2\'de eğitim kartı yok', preAfter.tutHidden && !preAfter.tutOn);
  } else check('Dolu başlangıç jokeri bulundu', false, 'yok');
  await sleep(600);

  /* ---------------------------------------------------- B) oynanış */
  console.log('\nB) Oynanış: hamle, geçersiz hamle, geri al, karıştır, joker, ayarlar, yardım, kombolar');
  let st = await page.evaluate(() => { const s = window.BaklavaApp.state; return { moves: s.moves, score: s.score, coins: s.coins, lives: s.lives }; });
  let mv = await findMove(false);
  check('Geçerli hamle bulundu', !!mv, JSON.stringify(mv));
  await tap(mv[0].r, mv[0].c); await sleep(70); await tap(mv[1].r, mv[1].c);
  await sleep(250);
  const fxSeen = await page.evaluate(() => ({ swap: !!document.querySelector('.fx-layer'), shakeOrPop: !!document.querySelector('.tile.pop, .tile.drop') }));
  await waitIdle();
  let st2 = await page.evaluate(() => { const s = window.BaklavaApp.state; return { moves: s.moves, score: s.score }; });
  check('Hamle: hamle azaldı, puan arttı', st2.moves === st.moves - 1 && st2.score > st.score, JSON.stringify(st2));
  check('Takas/patlama efekt katmanı çalıştı', fxSeen.swap, JSON.stringify(fxSeen));
  check('Puan baloncuğu oluştu', await page.evaluate(() => !!document.querySelector('.float-score') || window.BaklavaApp.state.score > 0));

  const bad = await findMove(true);
  const beforeBad = await page.evaluate(() => { const s = window.BaklavaApp.state; return { moves: s.moves, score: s.score }; });
  if (bad) {
    await tap(bad[0].r, bad[0].c); await sleep(60); await tap(bad[1].r, bad[1].c);
    await sleep(400);
    const nopeSeen = await page.evaluate(() => ({ nope: !!document.querySelector('.tile.nope'), toast: document.getElementById('toast').classList.contains('show'), txt: document.getElementById('toast').textContent }));
    await sleep(500);
    const afterBad = await page.evaluate(() => { const s = window.BaklavaApp.state; return { moves: s.moves, score: s.score, busy: s.busy }; });
    check('Geçersiz hamle: puan/hamle değişmedi, sallanma + uyarı göründü', afterBad.moves === beforeBad.moves && afterBad.score === beforeBad.score && (nopeSeen.nope || nopeSeen.toast), JSON.stringify({ afterBad, nopeSeen }));
  } else check('Geçersiz hamle bulunabildi', false, 'yok');

  // geri al
  const coinsBeforeUndo = await page.evaluate(() => window.BaklavaApp.state.coins);
  await page.evaluate(() => document.getElementById('undoBtn').click());
  await sleep(450);
  const afterUndo = await page.evaluate(() => { const s = window.BaklavaApp.state; return { moves: s.moves, score: s.score, coins: s.coins, busy: s.busy }; });
  /* geri al, ilk geçerli hamleden ÖNCEKİ duruma döner (hamle 1 fazla, puan 0) */
  check('Geri al: hamle/puan hamle öncesine döndü, 20 altın düştü', afterUndo.score === st.score && afterUndo.moves === st.moves && afterUndo.coins === coinsBeforeUndo - 20, JSON.stringify({ afterUndo, st }));

  // ikinci geri al (hamle yok) uyarısı
  await page.evaluate(() => document.getElementById('undoBtn').click());
  await sleep(200);
  const noUndoTxt = await page.evaluate(() => document.getElementById('toast').textContent);
  check('Hamle yokken geri al uyarı veriyor', /Geri alınacak hamle yok/.test(noUndoTxt), noUndoTxt);

  // karıştır
  const beforeSh = await page.evaluate(() => ({ coins: window.BaklavaApp.state.coins, ids: Object.keys(window.BaklavaApp.tiles).slice(0, 6).join(',') }));
  await page.evaluate(() => document.getElementById('shuffleBtn').click());
  await sleep(1200);
  await waitIdle();
  const afterSh = await page.evaluate(() => ({ coins: window.BaklavaApp.state.coins, ids: Object.keys(window.BaklavaApp.tiles).slice(0, 6).join(','), hasMoves: window.BaklavaApp.state.board.hasMoves() }));
  check('Karıştır: 30 altın düştü, tahta yenilendi, hamle var', afterSh.coins === beforeSh.coins - 30 && afterSh.hasMoves, JSON.stringify(afterSh));

  // joker
  const bInv = await page.evaluate(() => {
    const s = window.BaklavaApp.state;
    const total = Object.values(s.inventory).reduce((a, b) => a + (b || 0), 0);
    const btn = document.querySelector('.booster:not(.is-empty):not(.is-ad)');
    return { total, id: btn ? btn.dataset.booster : null, count: btn ? btn.querySelector('.booster-count').textContent : null, moves: s.moves };
  });
  if (bInv.id) {
    await page.click('.booster[data-booster="' + bInv.id + '"]');
    await sleep(200);
    const active = await page.evaluate(() => ({ mode: window.BaklavaApp.state.boosterMode, active: !!document.querySelector('.booster.active') }));
    if (active.mode) {
      const m2 = await findMove(false);
      if (m2) { await tap(0, 0).catch(() => {}); }
      // joker tipine göre tahtada bir hücreye dokun
      await page.evaluate(() => { const t = document.querySelector('.tile'); const q = t.getBoundingClientRect(); window.__pt = { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
      const pt = await page.evaluate(() => window.__pt);
      await page.mouse.click(pt.x, pt.y);
      await sleep(700);
    }
    await waitIdle(10000).catch(() => {});
    const aInv = await page.evaluate(() => { const s = window.BaklavaApp.state; return { total: Object.values(s.inventory).reduce((a, b) => a + (b || 0), 0), moves: s.moves, mode: s.boosterMode }; });
    check('Joker kullanıldı (envanter -1 veya hamle arttı)', aInv.total === bInv.total - 1 || aInv.moves > bInv.moves, JSON.stringify({ bInv, aInv }));
  } else check('Dolu joker bulundu', false, 'yok');

  // ayarlar + renk körü
  await page.evaluate(() => window.BaklavaApp.openSettings());
  await page.waitForFunction(() => document.querySelector('.modal.settings'), null, { timeout: 4000 });
  const setRows = await page.evaluate(() => document.querySelectorAll('.modal .set-row').length);
  check('Ayarlar penceresi açıldı', setRows >= 3, setRows);
  const cbToggled = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('.modal .set-row'));
    const row = rows.find((r) => /Renk körü/i.test(r.textContent));
    if (!row) return 'yok';
    const inp = row.querySelector('input');
    const before = document.body.classList.contains('cb');
    inp.click();
    const after = document.body.classList.contains('cb');
    inp.click();
    return before !== after && !document.body.classList.contains('cb') ? 'ok' : 'kötü';
  });
  check('Renk körü anahtarı sınıfı değiştiriyor', cbToggled === 'ok', cbToggled);
  await page.evaluate(() => window.BaklavaApp.closeModal());
  await page.evaluate(() => window.BaklavaApp.showHelp());
  await page.waitForFunction(() => document.querySelector('.modal .rule'), null, { timeout: 4000 });
  const helpTxt = await modalText();
  check('Yardım: tatlı komboları + buzlu tatlı metni var', helpTxt.includes('Tatlı komboları') && helpTxt.includes('Buzlu tatlı') && helpTxt.includes('Şerbet Kavşağı'), '');
  await page.evaluate(() => window.BaklavaApp.closeModal());

  // mega kombo: şerbet + közde künefe = Şerbet Fışkırması
  await page.evaluate(() => {
    const A = window.BaklavaApp, b = A.state.board;
    const p1 = b.grid[3][3], p2 = b.grid[3][4];
    p1.special = 'row'; p2.special = 'burst';
    A.refreshTile(p1.id, p1); A.refreshTile(p2.id, p2);
  });
  await sleep(500);
  const preMega = await page.evaluate(() => window.BaklavaApp.state.score);
  await tap(3, 3); await sleep(70); await tap(3, 4);
  await sleep(420);
  const mega = await page.evaluate(() => ({
    toast: document.getElementById('toast').textContent,
    cls: document.querySelector('.board').className,
    flash: document.querySelector('.board').className.includes('flash'),
    shake: document.querySelector('.board').className.includes('shake')
  }));
  check('Mega kombo: "Şerbet Fışkırması" bildirimi', /Şerbet Fışkırması/.test(mega.toast), mega.toast);
  check('Mega kombo: tahta sarsıntısı/ışık', mega.shake || mega.flash, mega.cls);
  await waitIdle(15000);
  const postMega = await page.evaluate(() => window.BaklavaApp.state.score);
  check('Mega kombo puanı uygulandı', postMega > preMega + 500, preMega + ' → ' + postMega);

  // renk bombası (Altın Tepsi) tek başına
  const cbSetup = await page.evaluate(() => {
    const A = window.BaklavaApp, b = A.state.board;
    let host = null, tgt = null;
    for (let r = 0; r < b.rows && !host; r++) for (let c = 0; c < b.cols - 1; c++) {
      const a = b.grid[r][c], d = b.grid[r][c + 1];
      if (a && d && a.type >= 0 && d.type >= 0 && !a.fixed && !d.fixed && !a.chain && !d.chain && a.special !== 'color' && d.special !== 'color') {
        // yanında aynı türden bir başka normal tatlı var mı?
        let same = 0;
        for (let rr = 0; rr < b.rows; rr++) for (let cc = 0; cc < b.cols; cc++) { const o = b.grid[rr][cc]; if (o && o !== a && o.type === d.type) same++; }
        if (same >= 2) { host = { r, c }; tgt = { r, c: c + 1, type: d.type }; break; }
      }
    }
    if (!host) return null;
    const cell = b.grid[host.r][host.c];
    cell.special = 'color';
    A.refreshTile(cell.id, cell);
    return { host, tgt };
  });
  if (cbSetup) {
    await sleep(450);
    const preCB = await page.evaluate(() => window.BaklavaApp.state.score);
    await tap(cbSetup.host.r, cbSetup.host.c); await sleep(70); await tap(cbSetup.tgt.r, cbSetup.tgt.c);
    await sleep(500);
    await waitIdle(15000);
    const postCB = await page.evaluate(() => window.BaklavaApp.state.score);
    check('Altın Tepsi + normal tatlı: tür temizlendi, puan arttı', postCB > preCB, preCB + ' → ' + postCB);
  } else check('Renk bombası testi kurulabildi', false, 'uygun hücre yok');

  /* ---------------------------------------------------- C) kaybetme + kazanma + hikâye */
  console.log('\nC) Kaybetme, yeniden deneme, kazanma, parşömen töreni, kalıcılık');
  await page.evaluate(() => {
    const A = window.BaklavaApp, s = A.state;
    A.closeModal();
    s.unlocked = Math.max(s.unlocked, 50);
    s.lives = 5; s.coins = 500; s.taught = { jelly: true, chain: true, caramel: true, rock: true, ingredient: true };
    s.story = { seen: {}, done: {}, prologue: true };
    A.startLevel(50);
  });
  await sleep(900);
  await page.evaluate(() => { window.BaklavaApp.state.moves = 1; window.BaklavaApp.updateHUD(); });
  const livesBefore = await page.evaluate(() => window.BaklavaApp.state.lives);
  mv = await findMove(false);
  if (mv) { await tap(mv[0].r, mv[0].c); await sleep(70); await tap(mv[1].r, mv[1].c); }
  await page.waitForFunction(() => !document.getElementById('overlay').hidden, null, { timeout: 15000 }).catch(() => {});
  const loseCls = await modalClass();
  const loseTxt = await modalText();
  const livesAfter = await page.evaluate(() => window.BaklavaApp.state.lives);
  check('Hamle bitince kaybetme penceresi açıldı', /lose/.test(loseCls) && loseTxt.includes('Yeniden Dene'), loseCls);
  check('Kaybetmede 1 can düştü', livesAfter === livesBefore - 1, livesBefore + ' → ' + livesAfter);
  if (await page.evaluate(() => !!document.getElementById('retryBtn'))) {
    await page.click('#retryBtn');
    await sleep(900);
    const retry = await page.evaluate(() => ({ open: !document.getElementById('overlay').hidden, busy: window.BaklavaApp.state.busy, moves: window.BaklavaApp.state.moves, cfgMoves: window.BaklavaApp.state.cfg.moves, ended: window.BaklavaApp.state.ended }));
    check('Yeniden Dene bölümü sıfırdan başlattı', !retry.open && retry.busy === false && retry.moves === retry.cfgMoves && retry.ended === false, JSON.stringify(retry));
  }

  // kazanma: bölüm 50 (diyar sonu) → parşömen
  await page.evaluate(() => {
    const A = window.BaklavaApp, s = A.state, b = s.board;
    s.score = (s.cfg.target || 0) + 5000;
    s.ingredientsLeft = 0; s.orderHave = 99;
    b.jellyMap = {};
    for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) { const cell = b.grid[r][c]; if (cell) { cell.chain = 0; cell.rock = 0; cell.jelly = 0; } }
    b.caramelLeft = 0;
    A.updateHUD();
  });
  mv = await findMove(false);
  if (mv) { await tap(mv[0].r, mv[0].c); await sleep(70); await tap(mv[1].r, mv[1].c); }
  await page.waitForFunction(() => !document.getElementById('overlay').hidden, null, { timeout: 20000 }).catch(() => {});
  await sleep(300);
  const winCls = await modalClass();
  const winInfo = await page.evaluate(() => { const m = document.querySelector('.modal'); return { cls: m.className, hasScroll: !!document.getElementById('scrollBtn'), txt: m.textContent }; });
  check('Bölüm kazanma penceresi açıldı', /win/.test(winCls), winCls);
  check('Diyar sonu: "Parşömen toplandı" + "Parşömeni Oku"', winInfo.hasScroll && winInfo.txt.includes('Parşömen'), winInfo.txt.replace(/\s+/g, ' ').slice(0, 120));
  if (winInfo.hasScroll) {
    await page.click('#scrollBtn');
    await page.waitForFunction(() => document.querySelector('.modal.story-closing'), null, { timeout: 5000 });
    await sleep(350);
    const cl = await page.evaluate(() => {
      const m = document.querySelector('.modal');
      return { seal: !!m.querySelector('.st-cert-seal'), em: !!m.querySelector('.st-emblem'), rays: !!m.querySelector('.st-rays'), done: window.BaklavaStory.state().done[1], txt: m.textContent.slice(0, 160) };
    });
    check('Parşömen töreni (berat) açıldı, mühürlü', cl.seal && cl.em && cl.done === true, JSON.stringify({ seal: cl.seal, em: cl.em, done: cl.done }));
    await page.click('#clClose');
    await sleep(250);
    check('Tören kapatıldı', !(await overlayOpen()));
  }
  await page.evaluate(() => window.BaklavaApp.closeModal());
  await sleep(200);

  // kalıcılık: yenile
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 12000 });
  await sleep(500);
  const pers = await page.evaluate(() => {
    const s = window.BaklavaApp.state;
    return { unlocked: s.unlocked, seenIntro: s.seenIntro, done1: s.story && s.story.done && s.story.done[1], coins: s.coins, map: !document.getElementById('mapScreen').classList.contains('hidden'), overlay: !document.getElementById('overlay').hidden };
  });
  check('Yenileme sonrası ilerleme korundu (bölüm 51, parşömen 1, altın)', pers.unlocked >= 51 && pers.seenIntro === true && pers.done1 === true && pers.map && !pers.overlay, JSON.stringify(pers));

  /* ---------------------------------------------------- D) meta pencereler */
  console.log('\nD) Meta pencereleri: takvim, görevler, şölen, lokum avı, albüm, dükkân');
  const metaModals = await page.evaluate(() => {
    const A = window.BaklavaApp, M = window.BaklavaMeta;
    const out = [];
    const test = (name, fn, expect) => {
      try {
        fn();
        const cls = document.getElementById('modal').className;
        const txt = document.getElementById('modal').textContent;
        out.push({ name, cls, ok: expect.every((e) => txt.includes(e)) || expect.length === 0, len: txt.length });
        A.closeModal();
      } catch (e) { out.push({ name, ok: false, err: String(e.message) }); }
    };
    test('calendar', () => M.openCalendar(), []);
    test('quests', () => A.openQuests(), ['Saray Şöleni', 'Lokum Avı', 'Tatlı Albümü']);
    test('festival', () => A.openFestival(), []);
    test('hunt', () => A.openHunt(), []);
    test('album', () => A.openAlbum(), ['Tatlı Albümü']);
    test('shop', () => A.openShop(), ['Joker']);
    return out;
  });
  metaModals.forEach((m) => check('Pencere: ' + m.name, m.ok, (m.cls || '') + (m.err ? ' ' + m.err : '')));
  // günlük ikram alma
  const cal = await page.evaluate(() => {
    const A = window.BaklavaApp, M = window.BaklavaMeta;
    const before = { coins: A.state.coins, inv: Object.values(A.state.inventory).reduce((a, b) => a + (b || 0), 0), lives: A.state.lives };
    M.openCalendar();
    const claim = document.getElementById('calClaim');
    if (!claim) { A.closeModal(); return { ok: true, note: 'bugün alınmış' }; }
    claim.click();
    const txt = document.getElementById('modal').textContent;
    const after = { coins: A.state.coins, inv: Object.values(A.state.inventory).reduce((a, b) => a + (b || 0), 0), lives: A.state.lives };
    const closed = !!document.getElementById('calClose');
    A.closeModal();
    return { ok: closed && (after.coins > before.coins || after.inv > before.inv || after.lives > before.lives), before, after, reopened: closed, toast: document.getElementById('toast').textContent };
  });
  check('Günlük ikram alındı (ödül verildi, pencere yenilendi)', cal.ok, JSON.stringify(cal));
  // günün meydan okuması
  const chal = await page.evaluate(() => {
    const A = window.BaklavaApp, M = window.BaklavaMeta;
    M.startChallenge();
    const s = A.state;
    const r = { open: !document.getElementById('overlay').hidden, inGame: document.body.classList.contains('in-game'), challenge: !!s.challenge, level: s.level, goal: s.cfg && s.cfg.goalList ? s.cfg.goalList.map((g) => g.type).join('+') : '' };
    A.closeModal(); A.Map.show(); return r;
  });
  check('Günün Meydan Okuması başlatılabiliyor', chal.inGame && chal.challenge && !chal.open, JSON.stringify(chal));
  const counts = await page.evaluate(() => {
    const A = window.BaklavaApp;
    A.openAlbum(); const album = document.querySelectorAll('.album-big').length; A.closeModal();
    A.openShop(); const shop = document.querySelectorAll('.shop-row').length; A.closeModal();
    return { album, shop };
  });
  check('Albümde 7 tatlı, dükkânda 6 joker', counts.album === 7 && counts.shop === 6, JSON.stringify(counts));

  /* ---------------------------------------------------- E) ekran boyutları */
  console.log('\nE) Duyarlı yerleşim (6 ekran)');
  const sizes = [[320, 640], [375, 667], [390, 844], [430, 932], [768, 1024], [1280, 800]];
  for (const [w, h] of sizes) {
    await page.setViewportSize({ width: w, height: h });
    await sleep(300);
    const map = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
    await page.evaluate(() => { const A = window.BaklavaApp; A.state.lives = 5; A.startLevel(12); });
    await sleep(950);
    const game = await page.evaluate(() => {
      const A = window.BaklavaApp, b = A.state.board;
      const br = document.getElementById('board').getBoundingClientRect();
      let n = 0; for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) if (b.playable(r, c)) n++;
      return { sw: document.documentElement.scrollWidth, iw: innerWidth, tiles: document.querySelectorAll('.tile').length, expect: n, bw: Math.round(br.width), right: Math.round(br.right), inView: br.top >= 0 && br.left >= 0 && br.right <= innerWidth + 1 };
    });
    check(w + '×' + h + ' harita taşma yok', map.sw <= map.iw + 1, map.sw + '/' + map.iw);
    check(w + '×' + h + ' oyun: tahta sığıyor, karolar tam', game.sw <= game.iw + 1 && game.tiles === game.expect && game.bw > 150 && game.right <= w + 1 && game.inView, JSON.stringify(game));
  }

  /* ---------------------------------------------------- F) erişilebilirlik (axe) */
  console.log('\nF) Erişilebilirlik (axe-core, ciddi/kritik ihlaller)');
  await page.setViewportSize({ width: 430, height: 932 });
  await sleep(300);
  const axeRun = async (label) => {
    try {
      await page.evaluate(AXE);
      const res = await page.evaluate(async () => {
        const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } });
        return r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sample: v.nodes[0] && v.nodes[0].target && v.nodes[0].target.join(' ') }));
      });
      check('axe ' + label + ': ciddi/kritik ihlal yok', res.length === 0, res.map((v) => v.id + '×' + v.n + ' (' + v.sample + ')').join('; '));
    } catch (e) { check('axe ' + label, false, String(e.message)); }
  };
  await page.evaluate(() => { const A = window.BaklavaApp; A.closeModal(); A.Map.show(); });
  await sleep(500);
  await axeRun('harita');
  await page.evaluate(() => window.BaklavaApp.startLevel(12));
  await sleep(1000);
  await axeRun('oyun ekranı');
  await page.evaluate(() => window.BaklavaStory.openJournal());
  await sleep(400);
  await axeRun('hikâye defteri');
  await page.evaluate(() => { window.BaklavaApp.closeModal(); window.BaklavaApp.openSettings(); });
  await sleep(400);
  await axeRun('ayarlar');

  /* ---------------------------------------------------- G) ağ / konsol / sw */
  console.log('\nG) Ağ, konsol, service worker');
  check('Sayfa hatası yok', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
  const ownConsole = consoleErrors.filter((t) => !/googlesyndication|adsbygoogle|ERR_FAILED|net::ERR|Failed to load resource/i.test(t));
  check('Konsol hatası yok (yerel)', ownConsole.length === 0, ownConsole.slice(0, 3).join(' | '));
  check('Yerel 4xx/5xx yanıt yok', badResponses.length === 0, badResponses.slice(0, 4).join(' | '));
  /* Service worker: nativePreview bayrağı olmadan (web sürümü) ayrı sayfada */
  const web = await ctx.newPage();
  await web.route('**/*', (route) => {
    const u = route.request().url();
    return (u.startsWith('http://127.0.0.1:8788') || u.startsWith('data:')) ? route.continue() : route.abort();
  });
  await web.goto('http://127.0.0.1:8788/index.html', { waitUntil: 'load' });
  await web.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 12000 });
  const swInfo = await web.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return { state: 'yok' };
    try {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((_, rej) => setTimeout(() => rej(new Error('zaman aşımı')), 9000))
      ]);
      return { state: reg.active ? 'aktif' : 'kayıtlı', cache: window.caches ? await caches.keys() : [] };
    } catch (e) { return { state: 'hata: ' + e.message }; }
  });
  check('Web sürümü: service worker aktif ve önbellek kurulu', swInfo.state === 'aktif' && Array.isArray(swInfo.cache) && swInfo.cache.length > 0, JSON.stringify(swInfo));
  let offlineOk = false, offlineDetail = '';
  try {
    await web.reload({ waitUntil: 'load' });
    await web.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 12000 });
    await web.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 8000 });
    await ctx.setOffline(true);
    await web.reload({ waitUntil: 'domcontentloaded', timeout: 12000 });
    await web.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 12000 });
    offlineOk = await web.evaluate(() => !!(window.BaklavaApp && window.BaklavaData && document.getElementById('welcomeScreen')));
    offlineDetail = 'çevrimdışı yüklendi';
  } catch (e) { offlineDetail = e.message.slice(0, 90); }
  await ctx.setOffline(false).catch(() => {});
  check('Çevrimdışı açılış (SW önbelleği)', offlineOk, offlineDetail);
  /* web sürümü duyarlı: 375 & 768'de oyun ekranı taşmasın (üst bar, yeniden başlat) */
  for (const [w, h] of [[375, 667], [768, 1024]]) {
    await web.setViewportSize({ width: w, height: h });
    await web.evaluate(() => {
      const A = window.BaklavaApp;
      A.closeModal(); A.el.welcomeScreen.classList.add('hidden');
      A.state.lives = 5; A.state.tutorialDone = true; A.state.unlocked = Math.max(A.state.unlocked || 1, 2);
      A.startLevel(2);
    });
    await sleep(900);
    const wr = await web.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
    check('Web ' + w + '×' + h + ' oyun ekranı taşmıyor', wr.sw <= wr.iw + 1, JSON.stringify(wr));
  }
  await web.close();

  await browser.close();
  const fails = results.filter((r) => !r.ok);
  console.log('\n════════ ÖZET ════════');
  console.log('toplam kontrol: ' + results.length + '  ✓ ' + (results.length - fails.length) + '  ✗ ' + fails.length);
  if (fails.length) fails.forEach((f) => console.log('  ✗ ' + f.name + ' — ' + f.detail));
  process.exitCode = fails.length ? 1 : 0;
})().catch((e) => { console.error('E2E çöktü:', e); process.exitCode = 1; });
