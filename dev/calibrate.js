/* ==========================================================================
   dev/calibrate.js â€” hedef baÅŸÄ±na GERÃ‡EK hamle maliyetini Ã¶lÃ§er
   --------------------------------------------------------------------------
   Motorun denge modeli (COST sabitleri) bu araÃ§la kalibre edilir: aynÄ±
   tahtada yalnÄ±zca jÃ¶le sayÄ±sÄ±nÄ± deÄŸiÅŸtirip, referans oyuncunun kaÃ§ hamlede
   bitirdiÄŸini Ã¶lÃ§er. BÃ¶ylece "1 jÃ¶le kaÃ§ hamle eder" sorusu tahmin deÄŸil
   Ã¶lÃ§Ã¼m olur.

   KullanÄ±m:
     node dev/calibrate.js               (jÃ¶le 3..12, full/9x9)
     node dev/calibrate.js --kind=chain
     node dev/calibrate.js --shape=towers
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const win = {};
for (const rel of ['js/data.js', 'js/board.js']) {
  new Function('window', 'document', fs.readFileSync(path.join(ROOT, rel), 'utf8'))(win, {});
}
const D = win.BaklavaData;
const B = win.BaklavaBoard;

function arg(name, def) {
  const hit = process.argv.find((a) => a.startsWith('--' + name + '='));
  return hit ? hit.split('=')[1] : def;
}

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

/* JÃ¶le Ä°LERLEMESÄ°: hedef sayÄ±sÄ± yalnÄ±zca katman sÄ±fÄ±rlanÄ±nca dÃ¼ÅŸer;
   oyun orta ilerlemeyi gÃ¶remez. Bot iÃ§in katman toplamÄ±nÄ± kullanÄ±yoruz. */
function jellyLayers(b) {
  var sum = 0;
  Object.keys(b.jellyMap || {}).forEach(function (k) { sum += b.jellyMap[k] || 0; });
  return sum;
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

function applyMove(nb, p) {
  nb.swap(p.a, p.b);
  let res = nb.resolve([p.a, p.b]);
  let score = 0, ing = 0, combo = 0;
  while (res) {
    const keys = Object.keys(res.clear);
    if (!keys.length && !res.specials.length) break;
    combo++;
    score += (keys.length * 50 * Math.min(combo, 5) + res.specials.length * 120) * ((nb.cfg && nb.cfg.boost) || 1);
    nb.applyClear(res.clear);
    res.specials.forEach((sp) => {
      const cell = nb.grid[sp.r] && nb.grid[sp.r][sp.c];
      if (cell) cell.special = sp.special;
      else nb.grid[sp.r][sp.c] = nb.newCandy(sp.special);
    });
    nb.collapse();
    ing += nb.collectIngredients();
    res = nb.resolve(null);
  }
  return { score, ing };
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

/* Verilen tahtayÄ± `cap` hamleye kadar oyna. Hedef doldu mu? */
function play(board, cfg, cap, seed) {
  const b = board;
  b.rnd = quietRnd(seed);
  let moves = cap;
  let guard = 0;
  while (moves > 0 && guard++ < 4000) {
    const g = b.goals;
    if ((g.jelly || 0) === 0 && (g.chain || 0) === 0 && (g.rock || 0) === 0 &&
        (g.caramel || 0) === 0) return true;

    const cs = candidates(b);
    if (!cs.length) { b.shuffle(); continue; }
    let best = null, bestScore = -1e9;
    const used = cap - moves;
    for (const p of cs) {
      const nb = cloneBoard(b);
      nb.rnd = quietRnd(seed + used * 7);
      const before = {
        j: jellyLayers(b), c: b.goals.chain, r: b.goals.rock, k: b.goals.caramel
      };
      const out = applyMove(nb, p);
      const v = (before.j - jellyLayers(nb)) * 6000 + (before.c - nb.goals.chain) * 6000 +
        (before.r - nb.goals.rock) * 6000 + (before.k - nb.goals.caramel) * 2500 +
        Math.min(800, out.score * 0.25);
      if (v > bestScore) { bestScore = v; best = p; }
    }
    b.swap(best.a, best.b);
    moves--;
    let res = b.resolve([best.a, best.b]);
    while (res) {
      b.applyClear(res.clear);
      res.specials.forEach((sp) => {
        const cell = b.grid[sp.r] && b.grid[sp.r][sp.c];
        if (cell) cell.special = sp.special;
      });
      b.collapse();
      b.collectIngredients();
      res = b.resolve(null);
    }
  }
  const g = b.goals;
  return (g.jelly || 0) === 0 && (g.chain || 0) === 0 &&
    (g.rock || 0) === 0 && (g.caramel || 0) === 0;
}

function makeCfg(kind, count, shape, rows, cols, tier, types) {
  const goals = {};
  goals[kind] = count;
  const obstacles = {};
  if (kind === 'jelly') obstacles.jellyTier = tier;
  return {
    number: 1, name: 'kalibrasyon', shape: shape, rows: rows, cols: cols,
    mask: D.makeMask(shape, rows, cols),
    types: types, goals: goals, obstacles: obstacles,
    goalList: [{ type: kind, count: count }],
    target: 999999, stars: [999999, 999999, 999999],
    moves: 60, timed: false, seconds: 0, region: D.regions[0]
  };
}

const kind = arg('kind', 'jelly');
const shape = arg('shape', 'full');
const rows = Number(arg('rows', 9));
const cols = Number(arg('cols', 9));
const tier = Number(arg('tier', 1));
const types = Number(arg('types', 6));
const seeds = Number(arg('seeds', 3));
const maxCount = Number(arg('max', 12));

const rowsOut = [];
for (let count = 3; count <= maxCount; count++) {
  const needs = [];
  for (let s = 0; s < seeds; s++) {
    const cfg = makeCfg(kind, count, shape, rows, cols, tier, types);
    const board = new B(cfg, D.sweetsForLevel(cfg), (9001 + s * 7919 + count * 31) >>> 0);
    let need = null;
    for (let cap = 10; cap <= 70; cap += 2) {
      const cfg2 = makeCfg(kind, count, shape, rows, cols, tier, types);
      const b2 = new B(cfg2, D.sweetsForLevel(cfg2), (9001 + s * 7919 + count * 31) >>> 0);
      if (play(b2, cfg2, cap, 1234 + s)) { need = cap; break; }
    }
    needs.push(need == null ? 70 : need);
  }
  const avg = needs.reduce((a, b) => a + b, 0) / needs.length;
  rowsOut.push({ count: count, avg: avg, needs: needs });
  console.log(kind + ' ' + count + ' â†’ ' + avg.toFixed(1) + ' hamle  ' + JSON.stringify(needs));
}

/* DoÄŸrusal eÄŸim: hamle = a * adet + b (maliyet modeline girdi) */
const n = rowsOut.length;
const sx = rowsOut.reduce((s, r) => s + r.count, 0);
const sy = rowsOut.reduce((s, r) => s + r.avg, 0);
const sxy = rowsOut.reduce((s, r) => s + r.count * r.avg, 0);
const sxx = rowsOut.reduce((s, r) => s + r.count * r.count, 0);
const a = (n * sxy - sx * sy) / (n * sxx - sx * sx);
const b0 = (sy - a * sx) / n;
console.log('\neÄŸim: hamle â‰ˆ ' + a.toFixed(2) + ' Ã— adet + ' + b0.toFixed(1) +
  '   (sabit maliyet Ã¶nerisi: ' + a.toFixed(2) + ')');
