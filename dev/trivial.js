'use strict';
/* ==========================================================================
   dev/trivial.js Ã¢â‚¬â€ "ÃƒÂ§ok kolay" bÃƒÂ¶lÃƒÂ¼mleri bulur
   --------------------------------------------------------------------------
   Bir bÃƒÂ¶lÃƒÂ¼m 1-3 hamlede bitiyorsa oyuncu oynamamÃ„Â±Ã…Å¸ demektir. Bu araÃƒÂ§
   hedef odaklÃ„Â± botu ÃƒÂ§alÃ„Â±Ã…Å¸tÃ„Â±rÃ„Â±r ve biten bÃƒÂ¶lÃƒÂ¼mÃƒÂ¼n kaÃƒÂ§ hamle harcadÃ„Â±Ã„Å¸Ã„Â±nÃ„Â±
   ÃƒÂ¶lÃƒÂ§er; eÃ…Å¸iÃ„Å¸in altÃ„Â±ndakileri listeler.

   KullanÃ„Â±m: node dev/trivial.js --max=3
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

function arg(name, def) {
  const hit = process.argv.find((a) => a.startsWith('--' + name + '='));
  return hit ? hit.split('=')[1] : def;
}
const MAX = Number(arg('max', 3));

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

function movesToClear(n) {
  const cfg = D.generateLevel(n);
  const b = new B(cfg, D.sweetsForLevel(cfg), (n * 7919 + 13) >>> 0);
  let ing = cfg.goals.ingredient || 0;
  let moves = 0;
  let score = 0;
  let guard = 0;

  /* puan hedefi olan bÃƒÂ¶lÃƒÂ¼mlerde hedef puana ulaÃ…Å¸mak da gerekir */
  const wantsScore = !(cfg.goalList || []).length ||
    (cfg.goalList || []).some((g) => g.type === 'score');

  const clearedAll = () => {
    const g = b.goals;
    if ((g.jelly || 0) > 0 || (g.chain || 0) > 0) return false;
    if ((g.rock || 0) > 0 || (g.caramel || 0) > 0) return false;
    if (ing > 0) return false;
    if (wantsScore && score < cfg.target) return false;
    return true;
  };

  while (moves < cfg.moves && guard++ < 4000) {
    if (clearedAll()) break;

    const cs = candidates(b);
    if (!cs.length) { b.shuffle(); continue; }
    let best = null, bestScore = -1e9;
    for (const p of cs) {
      const nb = cloneBoard(b);
      nb.rnd = quietRnd(n * 31 + moves * 7 + 3);
      const before = {
        j: jellyLayers(b), c: b.goals.chain, r: b.goals.rock, k: b.goals.caramel
      };
      const out = applyMove(nb, p);
      const v = (before.j - jellyLayers(nb)) * 6000 + (before.c - nb.goals.chain) * 6000 +
        (before.r - nb.goals.rock) * 6000 + (before.k - nb.goals.caramel) * 2500 +
        out.ing * 6000 + Math.min(800, out.score * 0.25);
      if (v > bestScore) { bestScore = v; best = p; }
    }
    b.swap(best.a, best.b);
    moves++;
    let res = b.resolve([best.a, best.b]);
    let combo = 0;
    while (res) {
      const keys = Object.keys(res.clear);
      if (!keys.length && !res.specials.length) break;
      combo++;
      score += (keys.length * 50 * Math.min(combo, 5) + res.specials.length * 120) * ((b.cfg && b.cfg.boost) || 1);
      b.applyClear(res.clear);
      res.specials.forEach((sp) => {
        const cell = b.grid[sp.r] && b.grid[sp.r][sp.c];
        if (cell) cell.special = sp.special;
      });
      b.collapse();
      ing = Math.max(0, ing - b.collectIngredients());
      res = b.resolve(null);
    }
  }

  return { done: clearedAll() || clearedAll(), moves, cfg };
}

const trivial = [];
const dist = {};
for (let n = 1; n <= D.maxLevel; n++) {
  const r = movesToClear(n);
  if (!r.done) continue;
  dist[r.moves] = (dist[r.moves] || 0) + 1;
  if (r.moves <= MAX) {
    trivial.push({ n, moves: r.moves, goals: JSON.stringify(r.cfg.goals), moves_budget: r.cfg.moves });
  }
}

console.log('Biten bÃƒÂ¶lÃƒÂ¼mlerde hamle daÃ„Å¸Ã„Â±lÃ„Â±mÃ„Â± (ilk 10):');
Object.keys(dist).map(Number).sort((a, b) => a - b).slice(0, 10)
  .forEach((m) => console.log('  ' + m + ' hamle: ' + dist[m] + ' bÃƒÂ¶lÃƒÂ¼m'));

console.log('\n' + MAX + ' hamlede veya daha kÃ„Â±sa biten bÃƒÂ¶lÃƒÂ¼m: ' + trivial.length);
trivial.forEach((t) => console.log('  ' + t.n + ' Ã¢â€ â€™ ' + t.moves + ' hamle  ' + t.goals));

const share = (trivial.length / 500 * 100).toFixed(1);
console.log('\noran: %' + share + '  (hedef: %10 altÃ„Â±)');
process.exit(trivial.length / 500 > 0.10 ? 1 : 0);
