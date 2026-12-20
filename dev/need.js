/* Belirli bÃ¶lÃ¼mlerin GERÃ‡EK hamle ihtiyacÄ±nÄ± Ã¶lÃ§er (tune.js'in referans
   oyuncusuyla, Ã¼st sÄ±nÄ±r verilebilir).

   KullanÄ±m: node dev/need.js 470 445 23 --cap=90 */
'use strict';

const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const win = {};
for (const rel of ['js/data.js', 'js/board.js']) {
  new Function('window', 'document', fs.readFileSync(path.join(ROOT, rel), 'utf8'))(win, {});
}
const D = win.BaklavaData;
const B = win.BaklavaBoard;

/* tune.js'teki mantÄ±ÄŸÄ±n aynÄ±sÄ± (kopya; tek dosyada tutmak iÃ§in) */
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
/* Temizlenen hÃ¼crelerden kaÃ§Ä± kalan jÃ¶leye komÅŸu? Bot iÃ§in 'bÃ¶lgeye
   yÃ¶nelme' iÅŸareti: jÃ¶le hÃ¼cresini doÄŸrudan vuramasa da Ã§evresinde oynar. */
function nearJelly(b, keys) {
  var near = 0;
  for (var i = 0; i < keys.length; i++) {
    var p = keys[i].split(',');
    var r = +p[0], c = +p[1];
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        var nk = (r + dr) + ',' + (c + dc);
        if (b.jellyMap && b.jellyMap[nk]) near++;
        var nc2 = b.grid && b.grid[r + dr] && b.grid[r + dr][c + dc];
        if (nc2 && nc2.chain) near++;
        if (nc2 && nc2.ingredient) near += 2;
      }
    }
  }
  return near;
}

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
  let score = 0, ing = 0, combo = 0, near = 0;
  while (res) {
    const keys = Object.keys(res.clear);
    if (!keys.length && !res.specials.length) break;
    combo++;
    score += (keys.length * 50 * Math.min(combo, 5) + res.specials.length * 120) * ((nb.cfg && nb.cfg.boost) || 1);
    near += nearJelly(nb, Object.keys(res.clear));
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
  return { score: score, ing: ing, near: near };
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

function play(level, movesCap, seed) {
  const cfg = D.generateLevel(level);
  const b = new B(cfg, D.sweetsForLevel(cfg), seed >>> 0);
  let ing = cfg.goals.ingredient || 0;
  let moves = movesCap;

  while (moves > 0) {
    const cs = candidates(b);
    if (!cs.length) { b.shuffle(); continue; }
    let best = null, bestScore = -1e9;
    const used = movesCap - moves;
    for (const p of cs) {
      const nb = cloneBoard(b);
      nb.rnd = quietRnd(level * 31 + used * 7 + 3);
      const before = {
        j: jellyLayers(b), c: b.goals.chain, r: b.goals.rock, k: b.goals.caramel
      };
      const out = applyMove(nb, p);
      const v = (before.j - jellyLayers(nb)) * 6000 + (before.c - nb.goals.chain) * 6000 +
        (before.r - nb.goals.rock) * 6000 + (before.k - nb.goals.caramel) * 2500 +
        out.ing * 6000 + Math.min(800, out.score * 0.25) + (out.near || 0) * 400;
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
      ing = Math.max(0, ing - b.collectIngredients());
      res = b.resolve(null);
    }
  }

  const g = b.goals;
  return {
    done: (g.jelly || 0) === 0 && (g.chain || 0) === 0 && (g.rock || 0) === 0 &&
      (g.caramel || 0) === 0 && ing === 0,
    left: { jelly: g.jelly, chain: g.chain, rock: g.rock, caramel: g.caramel, ing }
  };
}

const capArg = process.argv.find((a) => a.startsWith('--cap='));
const cap = capArg ? Number(capArg.split('=')[1]) : 80;
const levels = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
if (!levels.length) levels.push(470, 445, 23);

for (const n of levels) {
  const cfg = D.generateLevel(n);
  let need = null;
  for (let mv = cfg.moves; mv <= cap; mv += 2) {
    const a = play(n, mv, n * 7919 + 13);
    const b = play(n, mv, n * 104729 + 7);
    if (a.done && b.done) { need = mv; break; }
  }
  console.log(
    n + '  hamle ' + cfg.moves + '  hedef ' + JSON.stringify(cfg.goals) +
    '  ' + cfg.shape + ' t' + ((cfg.obstacles || {}).jellyTier || 1) +
    '  gerekli ' + (need == null ? '>' + cap : need) +
    (need == null ? '  kalan ' + JSON.stringify(play(n, cap, n * 7919 + 13).left) : '')
  );
}
