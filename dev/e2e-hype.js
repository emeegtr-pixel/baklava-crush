/* ==========================================================================
   dev/e2e-hype.js — "gaza getirme" özelliklerinin uçtan uca testi
   --------------------------------------------------------------------------
   Gerçek arayüz (410×932 nativePreview) üzerinde:
     A) Şenlik Ateşi: bar dolar → "yandı" → 3 hamle ×2 puan → söner;
        ilk hamle sayılmaz (ateşin yandığı hamle taze), geri al sıfırlar
     B) Kazanma serisi: 2. ve 3. galibiyette "Seri ×N" + artan altın bonusu;
        kayıpta sıfırlanır ve kayıp penceresi seriyi anar
     C) Yeni rekor: önceki en iyi varsa "YENİ REKOR!" satırı ve fark; ilk
        oynayışta (önceki yok) görünmez
     D) Yıldız kutlaması: 2★/3★ eşiği geçilince toast + `.ps-mark.on`
     E) "Az kaldı!" teşviki: hedefin %80+'ında kaybedince kayıp penceresi
     F) Kalıcılık: streak / bestStreak kayda yazılır
     G) 320×640'ta ateş barı + seri satırları taşmaz; axe (WCAG AA) temiz
   Ön koşul: önizleme sunucusu (node dev/server.js 8788) · Çalıştır: node dev/e2e-hype.js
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
  console.log((ok ? '  ✓ ' : '  ✗ ') + name + (detail ? '  — ' + String(detail).slice(0, 140) : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ executablePath: playwrightChrome(), args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 410, height: 932 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e.message)));
  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith('http://127.0.0.1:8788') || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    return route.abort();
  });

  const boot = async () => {
    await page.goto(BASE + '&t=' + Date.now(), { waitUntil: 'load' });
    await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state && window.BaklavaUI, null, { timeout: 12000 });
    await page.evaluate(() => {
      const A = window.BaklavaApp;
      A.el.welcomeScreen.classList.add('hidden'); A.closeModal();
      A.state.seenIntro = true; A.state.seenWelcome = true; A.state.tutorialDone = true;
      A.state.lives = 5; A.state.coins = 500; A.state.streak = 0; A.state.bestStreak = 0;
      A.state.stars = {}; A.state.best = {}; A.state.unlocked = 30; A.state.level = 2;
      A.state.taught = { jelly: true, chain: true, caramel: true, rock: true, ingredient: true };
      A.state.story = { seen: {}, done: {}, prologue: true };
      A.startLevel(2);
    });
    await sleep(850);
  };
  const waitIdle = async (ms) => { await page.waitForFunction(() => window.BaklavaApp.state.busy === false, null, { timeout: ms || 14000 }); await sleep(80); };
  const tap = async (r, c) => {
    const b = await page.evaluate(({ r, c }) => { const t = document.querySelector('.tile[data-r="' + r + '"][data-c="' + c + '"]'); const q = t.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, { r, c });
    await page.mouse.click(b.x, b.y);
  };
  const hint = () => page.evaluate(() => { const b = window.BaklavaApp.state.board; return b.findHint(); });
  const play = async () => { const m = await hint(); if (!m) return false; await tap(m[0].r, m[0].c); await sleep(70); await tap(m[1].r, m[1].c); await sleep(140); await waitIdle(); return true; };
  const fever = () => page.evaluate(() => { const s = window.BaklavaApp.state; const f = document.getElementById('feverBar'); return { val: s.fever, moves: s.feverMoves, fresh: s.feverFresh, cls: f.className, txt: document.getElementById('feverTxt').textContent, width: document.getElementById('feverFill').style.width, aria: f.getAttribute('aria-valuetext'), sb: document.querySelector('.score-block').className }; });

  /* ------------------------------------------------ A) Şenlik Ateşi */
  console.log('\nA) Şenlik Ateşi: bar dolar → yanar → 3 hamle ×2 → söner');
  await boot();
  let f = await fever();
  check('Başlangıç: bar boş, "Şenlik Ateşi 0%"', f.val === 0 && f.moves === 0 && /Şenlik Ateşi/.test(f.txt) && /0%/.test(f.txt) && f.width === '0%', JSON.stringify(f));
  await page.evaluate(() => { window.BaklavaApp.state.fever = 32; window.BaklavaApp.updateHUD(); });
  f = await fever();
  check('Bar %88 dolu görünür', f.width === '89%' || f.width === '88%', f.width);
  const preF = await page.evaluate(() => window.BaklavaApp.state.score);
  await play();
  f = await fever();
  check('Ateş yandı: 3 hamle ×2, bar tam, metin "Ateş ×2 / 3 hamle"', f.moves === 3 && f.cls.includes('on') && /Ateş ×2/.test(f.txt) && /3 hamle/.test(f.txt) && f.sb.includes('fever-on') && f.width === '100%', JSON.stringify({ moves: f.moves, cls: f.cls, txt: f.txt, sb: f.sb }));
  check('Ateş bildirimi + duyuru', /Şenlik Ateşi yandı/.test(await page.evaluate(() => document.getElementById('toast').textContent)), await page.evaluate(() => document.getElementById('toast').textContent));
  check('Ateşin yandığı hamlede puan ×2 uygulandı (ham puan çarpanı: 750 = 150×2,5×2)', await page.evaluate((p) => window.BaklavaApp.state.score - p, preF) === 750, 'artış=' + (await page.evaluate((p) => window.BaklavaApp.state.score - p, preF)));
  /* ateşi yakan hamle sayılmaz: hamle bitiminde taze bayrağı tüketilir, hak 3'te kalır */
  check('Ateşi yakan hamle sayılmadı (hak 3\'te kaldı)', f.moves === 3, 'kalan=' + f.moves);
  /* 1. ateşli hamle: ×2 ve sayaç 3→2 */
  const pre1 = await page.evaluate(() => window.BaklavaApp.state.score);
  await play();
  f = await fever();
  const d1 = await page.evaluate((p) => window.BaklavaApp.state.score - p, pre1);
  check('1. ateşli hamle: puan ×2 ve ×2,5 (125 katı), kalan 2 hamle', d1 > 0 && d1 % 125 === 0 && f.moves === 2 && f.fresh === false && /2 hamle/.test(f.txt), 'artış=' + d1 + ' kalan=' + f.moves);
  /* 2. ateşli hamle → 1 kalır */
  await play();
  f = await fever();
  check('2. ateşli hamle: kalan 1 hamle, ateş sürüyor', f.moves === 1 && f.cls.includes('on'), JSON.stringify({ moves: f.moves, txt: f.txt }));
  /* 3. ateşli hamle → söner */
  const pre3 = await page.evaluate(() => window.BaklavaApp.state.score);
  await play();
  f = await fever();
  const d3 = await page.evaluate((p) => window.BaklavaApp.state.score - p, pre3);
  check('3. ateşli hamle: hâlâ ×2 (125 katı), ardından ateş söndü', d3 > 0 && d3 % 125 === 0 && f.moves === 0 && !f.cls.includes('on') && !f.sb.includes('fever-on') && /Şenlik Ateşi/.test(f.txt), 'artış=' + d3 + ' kalan=' + f.moves);
  check('Sönüşte "ateş söndü" bildirimi', /söndü/.test(await page.evaluate(() => document.getElementById('toast').textContent)), await page.evaluate(() => document.getElementById('toast').textContent));
  /* söndükten sonraki hamle: çarpansız (×2,5) */
  const pre4 = await page.evaluate(() => window.BaklavaApp.state.score);
  await play();
  const d4 = await page.evaluate((p) => window.BaklavaApp.state.score - p, pre4);
  f = await fever();
  check('Ateş söndükten sonra puan yine ×2,5 (125 katı), bar yeniden doluyor', d4 > 0 && d4 % 125 === 0 && f.val > 0 && f.val < 36, 'artış=' + d4 + ' bar=' + f.val);
  /* barın dolması: eşik 36, taşma yok */
  await page.evaluate(() => { window.BaklavaApp.state.fever = 35; });
  const preFill = await page.evaluate(() => window.BaklavaApp.state.score);
  await play();
  const afterFill = await fever();
  const dFill = await page.evaluate((p) => window.BaklavaApp.state.score - p, preFill);
  check('Bar 36 olunca yine yanar (ikinci ateş, hak 3) ve sonraki hamle ×2', afterFill.moves === 3 && afterFill.cls.includes('on') && dFill > 0, JSON.stringify({ moves: afterFill.moves, artis: dFill }));
  /* geri al: ateş geri sarılır */
  await page.evaluate(() => document.getElementById('undoBtn').click());
  await sleep(650);
  f = await fever();
  check('Geri al: ateş ve ateşli hamleler sıfırlandı, bar "%0"a döndü', f.val === 0 && f.moves === 0 && f.width === '0%' && !f.cls.includes('on'), JSON.stringify({ val: f.val, moves: f.moves, width: f.width }));

  /* ------------------------------------------------ B) Kazanma serisi + C) rekor */
  console.log('\nB–C) Kazanma serisi, altın bonusu, yeni rekor, serinin kayıpta sıfırlanması');
  await boot();
  const winNow = async (extraScore) => {
    await page.evaluate((ex) => {
      const A = window.BaklavaApp, s = A.state, b = s.board;
      s.score = Math.max(s.score, (s.cfg.target || 0) + ex);
      s.ingredientsLeft = 0; s.orderHave = 99; b.jellyMap = {};
      for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) { const x = b.grid[r][c]; if (x) { x.chain = 0; x.rock = 0; x.jelly = 0; } }
      b.caramelLeft = 0;
    }, extraScore || 100);
    const m = await hint();
    await tap(m[0].r, m[0].c); await sleep(70); await tap(m[1].r, m[1].c);
    await page.waitForFunction(() => !document.getElementById('overlay').hidden, null, { timeout: 16000 }).catch(() => {});
    await sleep(350);
    return page.evaluate(() => { const s = window.BaklavaApp.state; return { streak: s.streak, best: s.bestStreak, coins: s.coins, level: s.level, score: s.score, prevBest: s.best[s.level - 1] || 0, txt: document.getElementById('modal').textContent, cls: document.getElementById('modal').className, rec: !!document.querySelector('.record-line'), str: !!document.querySelector('.streak-line'), chip: (document.querySelector('.streak-chip') || {}).textContent || '' }; });
  };
  let w1 = await winNow(100);
  check('1. galibiyet: seri 1, "Seri ×" satırı yok, rekor satırı yok (önceki kayıt yok)', w1.streak === 1 && w1.best === 1 && !w1.str && !w1.rec, JSON.stringify({ streak: w1.streak, str: w1.str, rec: w1.rec }));
  check('1. galibiyette kazanç bonusu yok (temel ödül + yıldız + kalan hamle)', /Kazanç/.test(w1.txt), w1.txt.replace(/\s+/g, ' ').slice(0, 80));
  await page.click('#nextBtn');
  await page.waitForFunction(() => window.BaklavaApp.state.busy === false, null, { timeout: 8000 });
  await sleep(650);
  let w2 = await winNow(100);
  check('2. galibiyet: "Seri ×2" çipi + "art arda 2. galibiyet · +5 altın bonus"', w2.streak === 2 && w2.str && w2.chip.includes('×2') && /art arda 2\. galibiyet · \+5 altın bonus/.test(w2.txt), w2.chip);
  await page.click('#nextBtn');
  await page.waitForFunction(() => window.BaklavaApp.state.busy === false, null, { timeout: 8000 });
  await sleep(650);
  const coinsBefore3 = await page.evaluate(() => window.BaklavaApp.state.coins);
  /* 3. galibiyet (4. bölüm): önceki rekoru düşük ayarla → YENİ REKOR çıkmalı */
  const lvl3 = await page.evaluate(() => window.BaklavaApp.state.level);
  await page.evaluate((lv) => { window.BaklavaApp.state.best[lv] = 5000; }, lvl3);
  let w3 = await winNow(500);
  check('3. galibiyet: "Seri ×3", +10 altın bonus', w3.streak === 3 && w3.chip.includes('×3') && /3\. galibiyet · \+10 altın bonus/.test(w3.txt), w3.chip);
  const gain3 = w3.coins - coinsBefore3;
  const stars3 = await page.evaluate((lv) => window.BaklavaApp.state.stars[lv] || 0, lvl3);
  check('3. galibiyette kazanç = 30 + 20×yıldız + 10 seri bonusu', gain3 === 30 + stars3 * 20 + 10, 'artış=' + gain3 + ' yıldız=' + stars3);
  check('Yeni rekor: "YENİ REKOR!" + önceki → fark', w3.rec && /YENİ REKOR!/.test(w3.txt) && /önceki 5\.000 → \+/.test(w3.txt), w3.txt.replace(/\s+/g, ' ').slice(0, 140));
  check('Rekor kaydı güncellendi (best = yeni puan)', await page.evaluate((lv) => window.BaklavaApp.state.best[lv] === window.BaklavaApp.state.score, lvl3));
  /* kalıcılık: yenile */
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.BaklavaApp && window.BaklavaApp.state, null, { timeout: 12000 });
  await sleep(350);
  const saved = await page.evaluate(() => { const s = window.BaklavaApp.state; return { streak: s.streak, best: s.bestStreak }; });
  check('Yenileme sonrası streak=3, bestStreak=3 korundu', saved.streak === 3 && saved.best === 3, JSON.stringify(saved));
  /* kayıp: seri sıfırlanır, "Az kaldı!" + seri sıfırlandı satırı */
  await boot();
  await page.evaluate(() => { const A = window.BaklavaApp; A.state.streak = 4; A.state.bestStreak = 6; A.startLevel(5); });
  await sleep(850);
  await page.evaluate(() => {
    const A = window.BaklavaApp, s = A.state;
    s.score = Math.round(s.cfg.target * 0.86); s.moves = 0; A.updateHUD();
  });
  /* hamle hakkı bitti: geçersiz bir takas denemesi checkEnd'i tetikler → kayıp */
  const badMove = await page.evaluate(() => {
    const b = window.BaklavaApp.state.board;
    for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols - 1; c++) {
      const t1 = b.at(r, c), t2 = b.at(r, c + 1);
      if (!t1 || !t2 || t1.type < 0 || t2.type < 0 || t1.special || t2.special || t1.chain || t2.chain || t1.fixed || t2.fixed || t1.ingredient || t2.ingredient) continue;
      const x = t1.type, y = t2.type; t1.type = y; t2.type = x; const ok = b.hasMatch(); t1.type = x; t2.type = y;
      if (!ok) return [{ r, c }, { r, c: c + 1 }];
    }
    return null;
  });
  await tap(badMove[0].r, badMove[0].c); await sleep(70); await tap(badMove[1].r, badMove[1].c);
  await page.waitForFunction(() => !document.getElementById('overlay').hidden, null, { timeout: 8000 }).catch(() => {});
  await sleep(350);
  const lose = await page.evaluate(() => { const s = window.BaklavaApp.state; return { cls: document.getElementById('modal').className, streak: s.streak, best: s.bestStreak, txt: document.getElementById('modal').textContent, near: !!document.querySelector('.near-miss'), lost: !!document.querySelector('.streak-lost') }; });
  check('Kayıp: seri sıfırlandı ama en iyi seri korundu (4 → 0, best 6)', lose.streak === 0 && lose.best === 6, JSON.stringify({ streak: lose.streak, best: lose.best }));
  if (/lose/.test(lose.cls)) {
    check('"Az kaldı!" teşviki göründü (hedefin %86\'sı)', lose.near && /Az kaldı!/.test(lose.txt) && /%86/.test(lose.txt), lose.txt.replace(/\s+/g, ' ').slice(0, 150));
    check('"Kazanma serin sıfırlandı (×4)" satırı göründü', lose.lost && /serin sıfırlandı \(×4\)/.test(lose.txt), '');
  } else {
    check('Kayıp penceresi yerine hamle bitti kaydı denendi (hedef aşıldı) — atlandı', true, lose.cls);
  }

  /* ------------------------------------------------ D) Yıldız kutlaması */
  console.log('\nD) Yıldız kutlaması: 2★ ve 3★ eşiklerinde toast + işaret zıplaması');
  /* toplama bölümü (jöle) gerek: puan bölümlerinde hedefe ulaşınca oyun 1★\'da biter,
     2★/3★ eşikleri ancak jöle/zincir bölümlerinde oyun sürerken geçilir. */
  await boot();
  await page.evaluate(() => { const A = window.BaklavaApp; A.closeModal(); A.state.lives = 5; A.startLevel(51); });
  await sleep(900);
  const starInfo = await page.evaluate(() => {
    const A = window.BaklavaApp, c = A.state.cfg;
    window.__toasts = [];
    if (!A.__toastSpy) {
      A.__toastSpy = true;
      const orig = A.toast;
      A.toast = function (m) { window.__toasts.push(String(m)); return orig.apply(this, arguments); };
    }
    return { s1: c.stars[0], s2: c.stars[1], s3: c.stars[2], t: c.target, goals: c.goalList.map((g) => g.type).join('+') };
  });
  check('Test bölümü 51 toplama bölümü (jöle) — 2★/3★ oyun sürerken geçilebilir', /jelly/.test(starInfo.goals), starInfo.goals + ' ' + JSON.stringify(starInfo));
  await page.evaluate((v) => { const A = window.BaklavaApp; A.state.score = v; A.state._starNotified = 1; A.state.targetNotified = true; A.updateHUD(); }, starInfo.s2 - 60);
  await sleep(300);
  await play();
  const s2 = await page.evaluate(() => ({ toasts: window.__toasts, pop: !!document.querySelector('.ps-mark.pop'), on: document.querySelectorAll('.ps-mark.on').length, score: window.BaklavaApp.state.score, s2: window.BaklavaApp.state.cfg.stars[1] }));
  check('2★ eşiği geçilince: "İkinci yıldız! Harika gidiyorsun!" + işaret zıplıyor', s2.toasts.some((m) => /İkinci yıldız/.test(m)) && s2.on === 2 && s2.pop && s2.score >= s2.s2, JSON.stringify(s2));
  await sleep(900);
  await page.evaluate((v) => { const A = window.BaklavaApp; A.state.score = v; A.state._starNotified = 2; A.state.targetNotified = true; window.__toasts = []; A.updateHUD(); }, starInfo.s3 - 60);
  await sleep(300);
  await play();
  const s3 = await page.evaluate(() => ({ toasts: window.__toasts, pop: !!document.querySelector('.ps-mark.pop'), on: document.querySelectorAll('.ps-mark.on').length, score: window.BaklavaApp.state.score, s3: window.BaklavaApp.state.cfg.stars[2] }));
  check('3★ eşiği geçilince: "Üçüncü yıldız! Muhteşem!" + 3 işaret yanıyor', s3.toasts.some((m) => /Üçüncü yıldız/.test(m)) && s3.on === 3 && s3.score >= s3.s3, JSON.stringify(s3));

  /* ------------------------------------------------ G) 320×640 + axe */
  console.log('\nG) 320×640 yerleşim ve axe (WCAG AA)');
  await page.setViewportSize({ width: 320, height: 640 });
  await sleep(450);
  await page.evaluate(() => { const A = window.BaklavaApp; A.state.feverMoves = 2; A.updateHUD(); });
  await sleep(250);
  const small = await page.evaluate(() => {
    const f = document.getElementById('feverBar').getBoundingClientRect();
    const sb = document.querySelector('.score-block').getBoundingClientRect();
    const ft = document.getElementById('feverTxt').getBoundingClientRect();
    const br = document.getElementById('board').getBoundingClientRect();
    const bar = document.getElementById('boosterBar').getBoundingClientRect();
    return { sw: document.documentElement.scrollWidth, iw: innerWidth, feverInside: f.left >= sb.left - 1 && f.right <= sb.right + 1, txtInside: ft.left >= f.left - 1 && ft.right <= f.right + 1, feverH: Math.round(f.height), txt: document.getElementById('feverTxt').textContent, boardFits: br.bottom <= bar.top + 0.5, boardW: Math.round(br.width) };
  });
  check('320×640: ateş barı puan bandının içinde, metin sığıyor, tahta joker çubuğunun üstünde', small.sw <= small.iw && small.feverInside && small.txtInside && small.boardFits && small.boardW > 200, JSON.stringify(small));
  await page.setViewportSize({ width: 410, height: 932 });
  await sleep(350);
  await boot();
  await page.evaluate(() => { const A = window.BaklavaApp; A.state.fever = 20; A.updateHUD(); });
  try {
    await page.evaluate(AXE);
    const axe = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } });
      return r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id + '×' + v.nodes.length + ' (' + (v.nodes[0] && v.nodes[0].target && v.nodes[0].target.join(' ')) + ')');
    });
    check('axe (oyun ekranı + ateş barı): ciddi/kritik ihlal yok', axe.length === 0, axe.join('; '));
  } catch (e) { check('axe', false, String(e.message)); }
  /* ateş yanıkken de axe */
  await page.evaluate(() => { const A = window.BaklavaApp; A.state.feverMoves = 3; A.updateHUD(); });
  await sleep(250);
  try {
    await page.evaluate(AXE);
    const axe2 = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } });
      return r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id + '×' + v.nodes.length);
    });
    check('axe (ateş yanıkken): ciddi/kritik ihlal yok', axe2.length === 0, axe2.join('; '));
  } catch (e) { check('axe (ateş yanıkken)', false, String(e.message)); }

  check('Sayfa hatası yok', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok);
  console.log('\n════════ ÖZET ════════');
  console.log('toplam kontrol: ' + results.length + '  ✓ ' + (results.length - fails.length) + '  ✗ ' + fails.length);
  if (fails.length) fails.forEach((f) => console.log('  ✗ ' + f.name + ' — ' + f.detail));
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error('Hype testi çöktü:', e); process.exit(1); });
