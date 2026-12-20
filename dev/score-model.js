'use strict';
/* ==========================================================================
   dev/score-model.js â€” puan hedefi modelini kalibre eder
   --------------------------------------------------------------------------
   Ä°ki oyuncu modeli:
     strong  â€” her aday hamleyi kopyada tam kaskadla oynatÄ±p en iyisini seÃ§er
     casual  â€” tek adÄ±m: hedefe dokunan hamleyi seÃ§er (insan gibi)

   Her bÃ¶lÃ¼mde puan/ hamle Ã¶lÃ§Ã¼lÃ¼r; hedef, "casual oyuncu bÃ¼tÃ§enin
   %80'inde hedefe ulaÅŸsÄ±n" kuralÄ±na gÃ¶re seÃ§ilir.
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
function swapAndResolve(nb, a, bb, state) {
  nb.swap(a, bb);
  let res = nb.resolve([a, bb]);
  let combo = 0;
  while (res) {
    const keys = Object.keys(res.clear);
    if (!keys.length && !res.specials.length) break;
    combo++;
    state.score += (keys.length * 50 * Math.min(combo, 5) + res.specials.length * 120) * ((nb.cfg && nb.cfg.boost) || 1);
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

function playScore(n, mode) {
  const cfg = D.generateLevel(n);
  const b = new B(cfg, D.sweetsForLevel(cfg), (n * 7919 + 13) >>> 0);
  const state = { score: 0, ing: cfg.goals.ingredient || 0 };
  let moves = 0;

  while (moves < cfg.moves) {
    const cs = candidates(b);
    if (!cs.length) { b.shuffle(); continue; }
    let pick = null;

    if (mode === 'casual') {
      /* tek adÄ±m: jÃ¶le/zincir/malzeme komÅŸuluÄŸu + kazanÃ§ */
      let bestW = -1;
      for (const p of cs) {
        const nb = cloneBoard(b);
        const st = { score: 0, ing: 0 };
        swapAndResolve(nb, p.a, p.b, st);
        let w = st.score * 0.02;
        w += (jellyLayers(b) - jellyLayers(nb)) * 60;
        w += (b.goals.chain - nb.goals.chain) * 60;
        if (st.ing > 0) w += 80;
        if (w > bestW) { bestW = w; pick = p; }
      }
    } else {
      let bestW = -1e9;
      for (const p of cs) {
        const nb = cloneBoard(b);
        nb.rnd = quietRnd(n * 31 + moves * 7 + 3);
        const st = { score: 0, ing: 0 };
        swapAndResolve(nb, p.a, p.b, st);
        const w = (jellyLayers(b) - jellyLayers(nb)) * 6000 +
          (b.goals.chain - nb.goals.chain) * 6000 +
          (b.goals.rock - nb.goals.rock) * 6000 +
          (b.goals.caramel - nb.goals.caramel) * 2500 +
          st.ing * 6000 + Math.min(800, st.score * 0.25);
        if (w > bestW) { bestW = w; pick = p; }
      }
    }

    moves++;
    swapAndResolve(b, pick.a, pick.b, state);
  }

  return { cfg, moves, score: state.score, perMove: state.score / Math.max(1, moves) };
}

const strong = [];
const casual = [];
for (let n = 1; n <= D.maxLevel; n++) {
  strong.push(playScore(n, 'strong'));
  if (n % 5 === 0) casual.push(playScore(n, 'casual'));
}

const med = (a) => {
  const s = a.slice().sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};
const pmStrong = strong.map((r) => r.perMove);
const pmCasual = casual.map((r) => r.perMove);

console.log('HAMLE BAÅINA PUAN');
console.log('  gÃ¼Ã§lÃ¼ oyuncu : medyan ' + Math.round(med(pmStrong)));
console.log('  sÄ±radan oyuncu: medyan ' + Math.round(med(pmCasual)));

/* hedef ÅŸu an: hamle Ã— 215 / bf + 1200. GerÃ§ek Ã¼retim: hamle Ã— ~P.
   Yeni model: hamle Ã— P_CASUAL Ã— 0.80 / bf  (bÃ¼tÃ§enin %80'inde ulaÅŸÄ±lÄ±r) */
const P = med(pmCasual);
console.log('\nÃ–NERÄ°LEN MODEL');
console.log('  target â‰ˆ hamle Ã— ' + Math.round(P * 0.80) + ' / bf   (ÅŸu an 215)');
console.log('  gÃ¼Ã§lÃ¼ oyuncu bunu bÃ¼tÃ§enin %' +
  Math.round(215 / (P * 0.80) * 100 * 0.26) + "'inde geÃ§er (yaklaÅŸÄ±k)");
