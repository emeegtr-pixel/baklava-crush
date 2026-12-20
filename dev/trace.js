/* Tek bÃ¶lÃ¼m iÃ§in referans oyuncunun hamle hamle seÃ§imlerini dÃ¶kÃ¼p
   Ã¶lÃ§er: hangi hamleyi neden seÃ§ti, jÃ¶le ilerledi mi?

   KullanÄ±m: node dev/trace.js 50 --moves=20 */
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

const level = Number(process.argv[2] || 50);
const cap = Number(arg('moves', 20));

const cfg = D.generateLevel(level);
const b = new B(cfg, D.sweetsForLevel(cfg), (level * 7919 + 13) >>> 0);
console.log('bÃ¶lÃ¼m ' + level + '  hedef ' + JSON.stringify(cfg.goals) +
  '  ' + cfg.shape + '  renk ' + cfg.types + '  hamle ' + cfg.moves);

let moves = cap, i = 0;
while (moves-- > 0) {
  const cs = candidates(b);
  if (!cs.length) { b.shuffle(); continue; }
  let best = null, bestScore = -1e9, bestInfo = null;
  const used = cap - moves - 1;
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
    if (v > bestScore) {
      bestScore = v; best = p;
      bestInfo = { dj: before.j - jellyLayers(nb), score: out.score };
    }
  }
  b.swap(best.a, best.b);
  let res = b.resolve([best.a, best.b]);
  let cleared = 0, jellyDone = 0;
  while (res) {
    const keys = Object.keys(res.clear);
    cleared += keys.length;
    jellyDone += b.applyClear(res.clear).jelly;
    res.specials.forEach((sp) => {
      const cell = b.grid[sp.r] && b.grid[sp.r][sp.c];
      if (cell) cell.special = sp.special;
    });
    b.collapse();
    b.collectIngredients();
    res = b.resolve(null);
  }
  i++;
  if (i <= 12 || jellyDone) {
    console.log(
      String(i).padStart(2) + '. (' + best.a.r + ',' + best.a.c + ')-(' + best.b.r + ',' + best.b.c +
      ')  temizlenen ' + cleared + '  puan ' + bestInfo.score +
      '  jÃ¶le hedefi ' + b.goals.jelly + (jellyDone ? '  âœ“' + jellyDone : '')
    );
  }
}
console.log('son jÃ¶le hedefi: ' + b.goals.jelly + '  jellyMap ' + JSON.stringify(b.jellyMap));
