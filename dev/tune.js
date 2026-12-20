/* ==========================================================================
   dev/tune.js â€” bÃ¶lÃ¼m zorluÄŸunu KALÄ°BRE eder
   --------------------------------------------------------------------------
   dev/balance.js "hÄ±zlÄ±, kaba" bir oyuncuyu taklit eder (anlÄ±k kazanÃ§).
   Bu araÃ§ daha gÃ¼Ã§lÃ¼ bir "referans oyuncu" kullanÄ±r: her aday hamleyi
   tahtanÄ±n kopyasÄ±nda TAM kaskadÄ±yla oynatÄ±r, hedef ilerlemesine gÃ¶re
   en iyisini seÃ§er. Ä°nsan oyuncuya daha yakÄ±ndÄ±r.

   Ã‡Ä±ktÄ±: her bÃ¶lÃ¼m iÃ§in mevcut hamle sayÄ±sÄ±yla kazanÄ±lÄ±p kazanÄ±lmadÄ±ÄŸÄ±;
   kazanÄ±lmÄ±yorsa kaÃ§ hamle gerektiÄŸi (Ã¶neri olarak).
   BÃ¶ylece elle yazÄ±lmÄ±ÅŸ 50 bÃ¶lÃ¼m de Ã¼reteÃ§ de aynÄ± Ã¶lÃ§Ã¼tle denetlenir.

   KullanÄ±m:
     node dev/tune.js                (1-50 ÅŸablonlar + 51-500 Ã¶rnek)
     node dev/tune.js --from=1 --to=50
     node dev/tune.js --all
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

function load() {
  const win = {};
  for (const rel of ['js/data.js', 'js/board.js']) {
    new Function('window', 'document', fs.readFileSync(path.join(ROOT, rel), 'utf8'))(win, {});
  }
  return { D: win.BaklavaData, B: win.BaklavaBoard };
}

function arg(name, def) {
  const hit = process.argv.find((a) => a.startsWith('--' + name + '='));
  return hit ? hit.split('=')[1] : def;
}

/* KarolarÄ±n tÃ¼mÃ¼nÃ¼ kopyala: simÃ¼lasyon gerÃ§ek tahtayÄ± bozmasÄ±n. */
function cloneBoard(B, b) {
  const nb = Object.create(B.prototype);
  nb.cfg = b.cfg;
  nb.rows = b.rows;
  nb.cols = b.cols;
  nb.mask = b.mask;
  nb.types = b.types.slice();
  nb.seed = b.seed;
  nb.rnd = b.rnd;
  nb.counter = b.counter;
  nb.grid = b.grid.map((row) => row.map((cell) => (cell ? Object.assign({}, cell) : null)));
  nb.goals = Object.assign({}, b.goals);
  nb.jellyMap = Object.assign({}, b.jellyMap);
  nb.caramelMax = b.caramelMax;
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

/* Hamleyi oyna, kaskadÄ± bitir. DÃ¶ndÃ¼rÃ¼r: kazanÃ§ Ã¶zeti. */
function applyMove(nb, p) {
  nb.swap(p.a, p.b);
  let res = nb.resolve([p.a, p.b]);
  let score = 0, ing = 0, combo = 0, near = 0;
  for (let cg = 0; res && cg < 400; cg++) {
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

/* Referans oyuncu: hamle sayÄ±sÄ± sÄ±nÄ±rlÄ±, hedef odaklÄ±. */
function playReference(D, B, level, movesOverride, seed) {
  const cfg = D.generateLevel(level);
  const b = new B(cfg, D.sweetsForLevel(cfg), seed >>> 0);
  let ing = cfg.goals.ingredient || 0;
  let moves = movesOverride || cfg.moves;
  const total = moves;
  let used = 0;

  while (moves > 0) {
    const cs = candidates(b);
    if (!cs.length) { if (!b.shuffle()) break; continue; }

    let best = null, bestScore = -1e9;
    for (const p of cs) {
      const nb = cloneBoard(B, b);
      /* tohum SIRAYA baÄŸlÄ± (kalan hamleye deÄŸil): hamle sayÄ±sÄ± deÄŸiÅŸince
         botun simÃ¼lasyonlarÄ± deÄŸiÅŸmesin â€” yoksa kalibrasyon gÃ¼rÃ¼ltÃ¼lÃ¼ olur */
      nb.rnd = quietRnd(level * 31 + used * 7 + 3);
      const before = {
        j: jellyLayers(b), c: b.goals.chain,
        r: b.goals.rock, k: b.goals.caramel
      };
      const out = applyMove(nb, p);
      const v =
        (before.j - jellyLayers(nb)) * 6000 +
        (before.c - nb.goals.chain) * 6000 +
        (before.r - nb.goals.rock) * 6000 +
        (before.k - nb.goals.caramel) * 2500 +
        out.ing * 6000 +
        Math.min(800, out.score * 0.25) + (out.near || 0) * 400;
      if (v > bestScore) { bestScore = v; best = p; }
    }

    b.swap(best.a, best.b);
    moves--;
    used++;
    let res = b.resolve([best.a, best.b]);
    for (let cg = 0; res && cg < 400; cg++) {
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
  const done =
    (g.jelly || 0) === 0 && (g.chain || 0) === 0 &&
    (g.rock || 0) === 0 && (g.caramel || 0) === 0 && ing === 0;

  return {
    done, movesUsed: total,
    left: { jelly: g.jelly || 0, chain: g.chain || 0, rock: g.rock || 0, caramel: g.caramel || 0, ingredient: ing },
    goalTypes: (cfg.goalList || []).map((x) => x.type).join('+'),
    hard: !!cfg.hard
  };
}

/* Basit oyuncu: her turda hedefe dokunan hamleyi seÃ§er (tek adÄ±m, kopyasÄ±z).
   Referans bot "derin" oynar ve bazen hedefi Ä±skalar; insan oyuncu daha Ã§ok
   bÃ¶yle oynar. Bir bÃ¶lÃ¼m bu botla da bitebiliyorsa "oynanabilir" sayÄ±lÄ±r. */
function playSimple(D, B, level, movesCap, seed) {
  const cfg = D.generateLevel(level);
  const b = new B(cfg, D.sweetsForLevel(cfg), seed >>> 0);
  let ing = cfg.goals.ingredient || 0;
  let moves = movesCap;
  const dirs = [[0, 1], [1, 0]];

  while (moves > 0) {
    const g = b.goals;
    if ((g.jelly || 0) === 0 && (g.chain || 0) === 0 &&
        (g.rock || 0) === 0 && (g.caramel || 0) === 0 && ing === 0) break;

    const cs = [];
    for (let r = 0; r < b.rows; r++) {
      for (let c = 0; c < b.cols; c++) {
        for (let d = 0; d < 2; d++) {
          const nr = r + dirs[d][0], nc = c + dirs[d][1];
          if (!b.playable(nr, nc)) continue;
          const a = { r: r, c: c }, bb = { r: nr, c: nc };
          if (!b.canSwap(a, bb)) continue;
          b.swap(a, bb);
          const runs = b.runs();
          b.swap(a, bb);
          if (!runs.length) continue;

          let jel = 0, chain = 0, underIng = 0;
          for (const run of runs) {
            for (const p of run.cells) {
              const cl = b.grid[p.r][p.c];
              if (!cl) continue;
              if (cl.chain) chain++;
              if (b.jellyMap && b.jellyMap[p.r + ',' + p.c]) jel++;
              const below = b.grid[p.r + 1] && b.grid[p.r + 1][p.c];
              if (below && below.ingredient) underIng++;
            }
          }
          const gain = runs.reduce((s, x) => s + x.cells.length, 0);
          cs.push({ a, b: bb, w: jel * 100 + chain * 100 + underIng * 120 + gain });
        }
      }
    }
    if (!cs.length) { if (!b.shuffle()) break; continue; }
    cs.sort((x, y) => y.w - x.w);
    const pick = cs[0];

    b.swap(pick.a, pick.b);
    moves--;
    let res = b.resolve([pick.a, pick.b]);
    for (let cg = 0; res && cg < 400; cg++) {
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
    done: (g.jelly || 0) === 0 && (g.chain || 0) === 0 &&
      (g.rock || 0) === 0 && (g.caramel || 0) === 0 && ing === 0,
    left: { jelly: g.jelly || 0, chain: g.chain || 0, rock: g.rock || 0, caramel: g.caramel || 0, ingredient: ing }
  };
}

/* Gereken hamle sayÄ±sÄ±nÄ± bul: mevcut + adÄ±m adÄ±m artÄ±r (Ã¼st sÄ±nÄ±r). */
function requiredMoves(D, B, level, cap) {
  const cfg = D.generateLevel(level);
  const start = cfg.moves;
  for (let m = start; m <= cap; m += 2) {
    const a = playReference(D, B, level, m, level * 7919 + 13);
    const b = playReference(D, B, level, m, level * 104729 + 7);
    if (a.done && b.done) return { moves: m, delta: m - start };
  }
  return { moves: null, delta: null };
}

function main() {
  const { D, B } = load();
  const from = Number(arg('from', 1));
  const to = Number(arg('to', 50));
  const all = process.argv.includes('--all');
  const capAdd = Number(arg('cap', 20));

  const list = [];
  if (all) for (let n = 1; n <= D.maxLevel; n++) list.push(n);
  else for (let n = from; n <= to; n++) list.push(n);

  let ok = 0, simpleOk = 0, needMore = [], unwinnable = [];
  const t0 = Date.now();

  for (const n of list) {
    const cfg = D.generateLevel(n);
    const a = playReference(D, B, n, cfg.moves, n * 7919 + 13);
    const b = playReference(D, B, n, cfg.moves, n * 104729 + 7);
    if (a.done && b.done) { ok++; continue; }

    /* Referans bot Ä±skaladÄ±: basit oyuncu da denensin. */
    const s1 = playSimple(D, B, n, cfg.moves, n * 7 + 1);
    const s2 = playSimple(D, B, n, cfg.moves, n * 13 + 5);
    const s3 = playSimple(D, B, n, cfg.moves, n * 29 + 9);
    if (s1.done || s2.done || s3.done) { ok++; simpleOk++; continue; }

    const req = requiredMoves(D, B, n, cfg.moves + capAdd);
    if (req.moves) {
      needMore.push({ n, moves: cfg.moves, need: req.moves, delta: req.delta, goals: a.goalTypes, left: a.left });
      console.log(`  ~ ${n}  ${a.goalTypes}  ${cfg.moves} â†’ ${req.moves} hamle (+${req.delta})`);
    } else {
      unwinnable.push({ n, goals: a.goalTypes, left: a.left, moves: cfg.moves });
      console.log(`  âœ— ${n}  ${a.goalTypes}  ${cfg.moves} hamle +${capAdd} ile bile bitmiyor  ${JSON.stringify(a.left)}`);
    }
  }

  console.log('\nâ”€â”€â”€â”€â”€â”€â”€â”€ Ã¶zet â”€â”€â”€â”€â”€â”€â”€â”€');
  console.log('test edilen     : ' + list.length);
  console.log('olduÄŸu gibi geÃ§en: ' + ok + '  (bunlarÄ±n ' + simpleOk + ' tanesi basit oyuncuyla)');
  console.log('hamle eklenmeli : ' + needMore.length);
  console.log('hiÃ§ bitmeyen    : ' + unwinnable.length);
  if (needMore.length) {
    const avg = needMore.reduce((s, x) => s + x.delta, 0) / needMore.length;
    console.log('ortalama ek hamle: +' + avg.toFixed(1));
  }
  console.log('sÃ¼re: ' + ((Date.now() - t0) / 1000).toFixed(1) + ' sn');

  /* makine okunur rapor: hangi bÃ¶lÃ¼mler sÄ±kÄ±ntÄ±lÄ±, hangi hedef tÃ¼rÃ¼ */
  const report = process.argv.find((a) => a.startsWith('--report='));
  if (report) {
    const file = report.split('=')[1];
    const rows = list.map((n) => {
      const c = D.generateLevel(n);
      return {
        level: n, moves: c.moves, shape: c.shape, types: c.types,
        goals: c.goals, tier: (c.obstacles || {}).jellyTier || 1,
        names: (c.goalList || []).map((g) => g.type).join('+'),
        ok: !needMore.some((x) => x.n === n) && !unwinnable.some((x) => x.n === n),
        need: (needMore.find((x) => x.n === n) || {}).need || null
      };
    });
    fs.writeFileSync(file, JSON.stringify({ ok, total: list.length, rows }, null, 1), 'utf8');
    console.log('rapor: ' + file);
  }
}

main();
