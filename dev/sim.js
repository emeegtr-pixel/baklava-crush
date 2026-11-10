/* ==========================================================================
   Baklava Crash — zorluk dengesi simülasyonu
   ---------------------------------------------------------------------------
   Kullanım:  node dev/sim.js [deneme sayısı] [seviyeler...]
   Örnek:     node dev/sim.js 150 1 50 120 220 500

   data.js ve board.js'i Node'da yükler; oyunun puan/kaskad/karamel/engel
   mantığını birebir taklit eden otomatik oyuncularla bölümleri oynar ve
   kazanma oranını ölçer. İki strateji:
     random — geçerli hamlelerden rastgele seçer (alt sınır: aceleci oyuncu)
     smart  — özel taş, zincir/jöle komşuluğu ve malzeme sütununu gözetir
   Joker KULLANMAZ; ölçüm ham zorluğundadır.
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

global.window = global;
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
eval(src('data.js'));
eval(src('board.js'));

const D = global.BaklavaData;
const Board = global.BaklavaBoard;

/* --------------------------------------------------------------- hamleler */

/* Oyunun kurallarıyla aynı geçerlilik: renk bombası her zaman, iki özel
   birbiriyle her zaman, normal takas ancak eşleşme oluşturuyorsa. */
function validMove(board, a, b) {
  const ca = board.at(a.r, a.c), cb = board.at(b.r, b.c);
  if (!ca || !cb) return false;
  if (ca.special === 'color' || cb.special === 'color') return true;
  if (ca.special && cb.special) return true;
  /* malzeme yatay kaydırma */
  if (a.r === b.r && (ca.ingredient || cb.ingredient)) return true;
  board.swap(a, b);
  const ok = board.runs().length > 0;
  board.swap(a, b);
  return ok;
}

function allMoves(board) {
  const out = [];
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      const dirs = [[0, 1], [1, 0]];
      for (const d of dirs) {
        const nr = r + d[0], nc = c + d[1];
        if (!board.playable(nr, nc)) continue;
        const a = { r, c }, b = { r: nr, c: nc };
        if (validMove(board, a, b)) out.push([a, b]);
      }
    }
  }
  return out;
}

/* attemptSwap'ın motor tarafının aynası */
function playTurn(board, a, b) {
  const ca = board.at(a.r, a.c), cb = board.at(b.r, b.c);
  const isColor = ca.special === 'color' || cb.special === 'color';
  const isPair = !!(ca.special && cb.special);

  /* malzeme kaydırma: eşleşme şartı yok */
  if (a.r === b.r && (ca.ingredient || cb.ingredient) && !isColor && !isPair) {
    board.swap(a, b);
    const res = board.resolve(null);
    return res || { clear: {}, specials: [], runs: [] };
  }
  if (isColor && !isPair) {
    const normalPos = ca.special === 'color' ? b : a;
    const targetType = board.at(normalPos.r, normalPos.c).type;
    board.swap(a, b);
    return board.colorBomb(normalPos, targetType);
  }
  if (isPair) {
    return board.activate([a.r + ',' + a.c, b.r + ',' + b.c]);
  }
  board.swap(a, b);
  const res = board.resolve([a, b]);
  if (!res) { board.swap(a, b); return null; }
  return res;
}

/* resolveLoop'un puan/kaskad mantığının aynası */
function cascade(st, firstRes) {
  let res = firstRes, combo = 0;
  while (res) {
    const keys = Object.keys(res.clear);
    if (!keys.length && !res.specials.length) break;
    combo++;
    const mult = Math.min(combo, 5);
    st.score += keys.length * 50 * mult + res.specials.length * 120;
    for (const sp of res.specials) {
      const cell = st.board.at(sp.r, sp.c);
      if (cell) cell.special = sp.special;
    }
    st.board.applyClear(res.clear);
    st.board.collapse();
    st.collected += st.board.collectIngredients();
    res = st.board.resolve(null);
  }
  return combo;
}

function goalsMet(st) {
  if (st.score < st.cfg.target) return false;
  const g = st.board.goals;
  for (const goal of st.cfg.goalList) {
    if (goal.type === 'score') continue;
    if (goal.type === 'ingredient') {
      if ((st.cfg.goals.ingredient - st.collected) > 0) return false;
    } else if (g[goal.type] > 0) return false;
  }
  return true;
}

/* ------------------------------------------------------------- stratejiler */

function chooseMove(board, cand, smart) {
  if (!smart || cand.length === 1) return cand[(Math.random() * cand.length) | 0];

  let best = cand[0], bestScore = -Infinity;
  /* malzeme sütunları: altında eşleşme yapılırsa malzeme düşer */
  const ingCols = new Set();
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      const cell = board.grid[r][c];
      if (cell && cell.ingredient) ingCols.add(c);
    }
  }

  /* malzeme odaklı: malzemenin altındaki sütun eşleşmeleri düşürür */
  const ingCells = [];
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      const cell = board.grid[r][c];
      if (cell && cell.ingredient) ingCells.push({ r, c });
    }
  }

  for (const pair of cand) {
    const a = pair[0], b = pair[1];
    const ca = board.at(a.r, a.c), cb = board.at(b.r, b.c);
    let s = Math.random() * 8;
    if (ca.special || cb.special) s += 30;
    if (ca.special === 'color' || cb.special === 'color') s += 40;

    /* takas yapılan hücrelerin KENDİSİ jöleliyse eşleşme orayı temizler */
    const selfBonus = p => {
      const c = board.at(p.r, p.c);
      if (!c) return 0;
      return c.jelly ? 7 : 0;
    };
    s += selfBonus(a) + selfBonus(b);

    const around = p => {
      let n = 0;
      const ds = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]];
      for (const d of ds) {
        const c = board.at(p.r + d[0], p.c + d[1]);
        if (!c) continue;
        if (c.chain) n += 7;
        else if (c.jelly) n += 4;
        else if (c.rock || c.caramel) n += 5;
      }
      return n;
    };
    s += around(a) + around(b);

    /* malzeme odaklı: malzemenin altındaki sütun eşleşmeleri düşürür.
       Sadece eşleşme oluşturan hamlelere — kaydırma bonusu botu
       boşta gezdiriyor. */
    /* malzeme odaklı: malzemenin altındaki sütun eşleşmeleri düşürür. */
    const isSlideMove = !!(ca.ingredient || cb.ingredient) && a.r === b.r;

    /* kaydırma: malzemeyi, altında bekleyen aday hamlesi olan sütuna çek;
       boşuna kaydırma cezası var */
    if (isSlideMove) {
      s -= 10;
      const ingIsA = !!ca.ingredient;
      const ingP = ingIsA ? a : b;
      const destC = (ingIsA ? b : a).c;
      let cnt = 0;
      for (const pr of cand) {
        const pa = board.at(pr[0].r, pr[0].c), pb = board.at(pr[1].r, pr[1].c);
        const prIsSlide = !!(pa.ingredient || pb.ingredient) && pr[0].r === pr[1].r;
        if (prIsSlide) continue;   /* kaydırma hedef ölçülmez */
        for (const p of pr) {
          if (p.c === destC && p.r > ingP.r) cnt++;
        }
      }
      s += cnt * 5;
    } else {
      for (const ing of ingCells) {
        for (const p of [a, b]) {
          if (p.c === ing.c) {
            s += 6;
            if (p.r > ing.r) s += 16;   /* malzemenin altı: düşürür */
          }
        }
      }
    }

    if (s > bestScore) { bestScore = s; best = pair; }
  }
  return best;
}

/* ---------------------------------------------------------------- koşum */

function simulate(level, smart) {
  const cfg = D.generateLevel(level);
  const board = new Board(cfg, D.sweetsForLevel(cfg), cfg.seed);
  const st = { board, cfg, score: 0, collected: 0, turn: 0 };

  /* süreli bölüm: ortalama 3.5 sn/hamle hızındaki bir oyuncu */
  let moves = cfg.timed ? Math.round(cfg.seconds / 3.5) : cfg.moves;
  let shuffles = 0;
  let maxCombo = 0;

  while (moves > 0) {
    if (goalsMet(st)) break;
    const cand = allMoves(board);
    if (!cand.length) {
      if (shuffles >= 8) break;           /* tıkanmış tahta: kayıp say */
      board.shuffle();
      shuffles++;
      continue;
    }
    const pair = chooseMove(board, cand, smart);
    const res = playTurn(board, pair[0], pair[1]);
    if (res) {
      maxCombo = Math.max(maxCombo, cascade(st, res));
      moves--;
      st.turn++;
      if (cfg.goals.caramel && !cfg.timed && st.turn % 2 === 0) board.spreadCaramel(1);
    }
  }

  const won = goalsMet(st);
  const g = board.goals;
  return {
    won, score: st.score, movesLeft: moves, shuffles, maxCombo,
    leftover: {
      jelly: g.jelly, chain: g.chain, caramel: g.caramel,
      rock: g.rock, ingredient: Math.max(0, (cfg.goals.ingredient || 0) - st.collected)
    }
  };
}

/* ---------------------------------------------------------------- rapor */

const TRIALS = Number(process.argv[2] || 120);
const argLevels = process.argv.slice(3).map(Number).filter(n => n > 0);
const LEVELS = argLevels.length ? argLevels
  : [1, 10, 25, 40, 50, 75, 120, 170, 220, 280, 350, 357, 400, 450, 500];

function pct(n) { return (n * 100).toFixed(0) + '%'; }
function avg(arr) { return arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length); }

const rows = [];
for (const lvl of LEVELS) {
  for (const smart of [false, true]) {
    const results = [];
    for (let t = 0; t < TRIALS; t++) results.push(simulate(lvl, smart));
    const wins = results.filter(r => r.won);
    const losses = results.filter(r => !r.won);
    rows.push({
      lvl,
      strat: smart ? 'smart' : 'random',
      win: pct(wins.length / results.length),
      avgScore: Math.round(avg(results.map(r => r.score))),
      avgMovesLeft: +avg(results.map(r => r.movesLeft)).toFixed(1),
      avgShuffles: +avg(results.map(r => r.shuffles)).toFixed(2),
      leftJelly: +avg(losses.map(r => r.leftover.jelly)).toFixed(1),
      leftChain: +avg(losses.map(r => r.leftover.chain)).toFixed(1),
      leftRock: +avg(losses.map(r => r.leftover.rock)).toFixed(1),
      leftCaramel: +avg(losses.map(r => r.leftover.caramel)).toFixed(1),
      leftIng: +avg(losses.map(r => r.leftover.ingredient)).toFixed(2)
    });
  }
}

const hdr = ['Seviye', 'Oyuncu', 'Kazanma', 'Ort.Puan', 'Kalan Hamle', 'Karıştırma', 'Artan Jöle', 'Artan Zincir', 'Artan Kaya', 'Artan Karamel', 'Artan Malzeme'];
console.log(hdr.join(' | '));
console.log(hdr.map(() => '---').join(' | '));
for (const r of rows) {
  console.log([r.lvl, r.strat, r.win, r.avgScore, r.avgMovesLeft, r.avgShuffles, r.leftJelly, r.leftChain, r.leftRock, r.leftCaramel, r.leftIng].join(' | '));
}
