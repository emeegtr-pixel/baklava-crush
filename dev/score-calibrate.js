'use strict';
/* ==========================================================================
   dev/score-calibrate.js — puan hedeflerini ölçer
   --------------------------------------------------------------------------
   Sorun: tek bir uzun kaskad 3000-6000 puan üretebiliyor; puan hedefi
   `hamle × 215 + 1200` ile hesaplanınca 3-4 hamlede bitiyor.

   Bu araç, referans oyuncuyla her bölümde "hamle başına gerçek puan"ı
   ölçer ve mevcut hedefle karşılaştırır. Çıktı: hedefin kaç katı puan
   üretildiği (medyan/p10/p90) — yeni çarpan buradan seçilir.
   ========================================================================== */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const win = {};
for (const rel of ['js/data.js', 'js/board.js']) {
  new Function('window', 'document', fs.readFileSync(path.join(ROOT, rel), 'utf8'))(win, {});
}
const D = win.BaklavaData;
const B = win.BaklavaBoard;

function cloneBoard(b) {
  const nb = Object.create(B.prototype);
  Object.assign(nb, {
    cfg: b.cfg, rows: b.rows, cols: b.cols, mask: b.mask,
    types: b.types.slice(), seed: b.seed, rnd: b.rnd, counter: b.counter,
    goals: Object.assign({}, b.goals),
    jellyMap: Object.assign({}, b.jellyMap),
    caramelMax: b.caramelMax, caramelLeft: b.caramelLeft
  });
  nb.grid = b.grid.map((row) => row.map((c) => (c ? Object.assign({}, c) : null)));
  return nb;
}
function quietRnd(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function jellyLayers(b) {
  let sum = 0;
  Object.keys(b.jellyMap || {}).forEach((k) => { sum += b.jellyMap[k] || 0; });
  return sum;
}
function applyMove(nb, p, state) {
  nb.swap(p.a, p.b);
  let res = nb.resolve([p.a, p.b]);
  let combo = 0;
  while (res) {
    const keys = Object.keys(res.clear);
    if (!keys.length && !res.specials.length) break;
    combo++;
    state.score += keys.length * 50 * Math.min(combo, 5) + res.specials.length * 120;
    nb.applyClear(res.clear);
    res.specials.forEach((sp) => {
      const cell = nb.grid[sp.r] && nb.grid[sp.r][sp.c];
      if (cell) cell.special = sp.special;
      else nb.grid[sp.r][sp.c] = nb.newCandy(sp.special);
    });
    nb.collapse();
    state.ing += nb.collectIngredients();
    res = nb.resolve(null);
  }
}
function candidates(b) {
  const out = [];
  const dirs = [[0, 1], [1, 0]];
  for (let r = 0; r < b.rows; r++) {
    for (let c = 0; c < b.cols; c++) {
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (!b.playable(nr, nc)) continue;
        const a = { r, c }, bb = { r: nr, c: nc };
        if (!b.canSwap(a, bb)) continue;
        out.push({ a, b: bb });
      }
    }
  }
  return out;
}

function play(n) {
  const cfg = D.generateLevel(n);
  const b = new B(cfg, D.sweetsForLevel(cfg), (n * 7919 + 13) >>> 0);
  const state = { score: 0, ing: cfg.goals.ingredient || 0 };
  let moves = 0;

  while (moves < cfg.moves) {
    const g = b.goals;
    const done = (g.jelly || 0) === 0 && (g.chain || 0) === 0 &&
      (g.rock || 0) === 0 && (g.caramel || 0) === 0 && state.ing === 0;
    if (done) break;

    const cs = candidates(b);
    if (!cs.length) { b.shuffle(); continue; }
    let best = null, bestScore = -1e9;
    for (const p of cs) {
      const nb = cloneBoard(b);
      nb.rnd = quietRnd(n * 31 + moves * 7 + 3);
      const before = {
        j: jellyLayers(b), c: b.goals.chain, r: b.goals.rock, k: b.goals.caramel
      };
      const st = { score: 0, ing: 0 };
      applyMove(nb, p, st);
      const v = (before.j - jellyLayers(nb)) * 6000 + (before.c - nb.goals.chain) * 6000 +
        (before.r - nb.goals.rock) * 6000 + (before.k - nb.goals.caramel) * 2500 +
        st.ing * 6000 + Math.min(800, st.score * 0.25);
      if (v > bestScore) { bestScore = v; best = p; }
    }
    /* DİKKAT: applyMove takası kendi yapar; burada ayrıca swap YAPILMAZ
       (çift takas hamleyi geri alır ve puan 0 çıkar). */
    moves++;
    applyMove(b, { a: best.a, b: best.b }, state);
    state.ing = Math.max(0, state.ing);
  }

  const g = b.goals;
  const left = { jelly: g.jelly || 0, chain: g.chain || 0, rock: g.rock || 0, caramel: g.caramel || 0, ing: state.ing };
  return {
    cfg, moves, score: state.score,
    win: left.jelly === 0 && left.chain === 0 && left.rock === 0 && left.caramel === 0 && left.ing === 0,
    left
  };
}

const rows = [];
for (let n = 1; n <= D.maxLevel; n++) {
  const r = play(n);
  const perMove = r.moves ? r.score / r.moves : 0;
  rows.push({
    n, moves: r.moves, budget: r.cfg.moves, score: r.score,
    target: r.cfg.target, perMove,
    ratio: r.cfg.target ? r.score / r.cfg.target : 0,
    win: r.win,
    goals: JSON.stringify(r.cfg.goals)
  });
}

const med = (arr) => {
  const a = arr.slice().sort((x, y) => x - y);
  return a.length ? a[Math.floor(a.length / 2)] : 0;
};
const pct = (arr, q) => {
  const a = arr.slice().sort((x, y) => x - y);
  return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * q))] : 0;
};

const perMove = rows.filter((r) => r.moves > 0).map((r) => r.perMove);
console.log('hamle başına puan (referans oyuncu):');
console.log('  medyan ' + Math.round(med(perMove)) +
  '  p10 ' + Math.round(pct(perMove, 0.1)) +
  '  p90 ' + Math.round(pct(perMove, 0.9)));

const ratios = rows.filter((r) => r.win && r.ratio > 0).map((r) => r.ratio);
console.log('\nmevcut hedefe göre üretilen puan oranı (kazanılan bölümler):');
console.log('  medyan ' + med(ratios).toFixed(2) +
  '  p10 ' + pct(ratios, 0.1).toFixed(2) +
  '  p90 ' + pct(ratios, 0.9).toFixed(2));

/* öneri: 1 yıldız ~medyanın %65'i, 2 yıldız %85, 3 yıldız %110 */
const m = med(ratios);
console.log('\nöneri (mevcut hedefin katı olarak):');
console.log('  1 yıldız ≈ ' + (m / 0.65).toFixed(2) +
  '   2 yıldız ≈ ' + (m / 0.85).toFixed(2) +
  '   3 yıldız ≈ ' + (m / 1.10).toFixed(2));

const fast = rows.filter((r) => r.win && r.moves <= 3).length;
console.log('\n3 hamlede veya kısa biten: ' + fast + ' / 500  (%' + (fast / 5).toFixed(1) + ')');

/* hedef çarpanı: puan hedefini X ile çarpınca kaç bölüm "3 hamlede" kalır */
[1.0, 1.5, 2.0, 2.5, 3.0].forEach((mult) => {
  const stillEasy = rows.filter((r) => r.win && r.moves <= 3 && r.score < r.target * mult).length;
  const wouldWin = rows.filter((r) => r.score >= r.target * mult).length;
  console.log('çarpan ' + mult.toFixed(1) +
    ' → hedefi geçen ' + wouldWin + '/500, ' +
    '3-hamlede-biten ' + stillEasy);
});
