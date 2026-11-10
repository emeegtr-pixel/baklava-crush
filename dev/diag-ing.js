/* Seviye 41 malzeme izleme: gerçek şablon + gerçek bot mantığı */
'use strict';
const fs = require('fs');
const path = require('path');
global.window = global;
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
eval(src('data.js'));
eval(src('board.js'));
const D = global.BaklavaData;
const Board = global.BaklavaBoard;

function validMove(board, a, b) {
  const ca = board.at(a.r, a.c), cb = board.at(b.r, b.c);
  if (!ca || !cb) return false;
  if (ca.special === 'color' || cb.special === 'color') return true;
  if (ca.special && cb.special) return true;
  if (a.r === b.r && (ca.ingredient || cb.ingredient)) return true;
  board.swap(a, b);
  const ok = board.runs().length > 0;
  board.swap(a, b);
  return ok;
}

function allMoves(board) {
  const out = [];
  for (let r = 0; r < board.rows; r++) for (let c = 0; c < board.cols; c++) {
    for (const d of [[0, 1], [1, 0]]) {
      const nr = r + d[0], nc = c + d[1];
      if (!board.playable(nr, nc)) continue;
      const a = { r, c }, b = { r: nr, c: nc };
      if (validMove(board, a, b)) out.push([a, b]);
    }
  }
  return out;
}

const cfg = D.generateLevel(41);
console.log('seviye 41:', JSON.stringify({ moves: cfg.moves, goals: cfg.goals, shape: cfg.shape }));
const board = new Board(cfg, D.sweetsForLevel(cfg), cfg.seed);

function ings() {
  const out = [];
  for (let r = 0; r < board.rows; r++) for (let c = 0; c < board.cols; c++) {
    if (board.grid[r][c] && board.grid[r][c].ingredient) out.push({ r, c });
  }
  return out;
}

let collected = 0;
console.log('başlangıç malzeme:', JSON.stringify(ings()));
for (let m = 0; m < cfg.moves; m++) {
  const cand = allMoves(board);
  if (!cand.length) { board.shuffle(); continue; }
  const ingCells = ings();

  /* sim'deki akıllı seçim — birebir */
  let best = cand[0], bs = -Infinity;
  let stat = { below: 0, slides: 0, other: 0 };
  for (const pair of cand) {
    const a = pair[0], b = pair[1];
    const ca = board.at(a.r, a.c), cb = board.at(b.r, b.c);
    let s = Math.random() * 8;
    if (ca.special || cb.special) s += 30;
    if (ca.special === 'color' || cb.special === 'color') s += 40;
    const selfB = p => { const c = board.at(p.r, p.c); return c && c.jelly ? 7 : 0; };
    s += selfB(a) + selfB(b);
    const around = p => {
      let n = 0;
      for (const d of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]]) {
        const c = board.at(p.r + d[0], p.c + d[1]);
        if (!c) continue;
        if (c.chain) n += 7; else if (c.jelly) n += 4; else if (c.rock || c.caramel) n += 5;
      }
      return n;
    };
    s += around(a) + around(b);
    const isSlide = !!(ca.ingredient || cb.ingredient) && a.r === b.r;
    if (isSlide) {
      s -= 10;
      const ingIsA = !!ca.ingredient;
      const ingP = ingIsA ? a : b;
      const destC = (ingIsA ? b : a).c;
      let cnt = 0;
      for (const pr of cand) for (const p of pr) if (p.c === destC && p.r > ingP.r) cnt++;
      s += cnt * 5;
    } else {
      for (const ing of ingCells) for (const p of [a, b]) {
        if (p.c === ing.c) { s += 6; if (p.r > ing.r) s += 16; }
      }
    }
    if (s > bs) { bs = s; best = pair; }
  }
  for (const pair of cand) {
    const a = pair[0], b = pair[1];
    const ca = board.at(a.r, a.c), cb = board.at(b.r, b.c);
    const isSlide = !!(ca.ingredient || cb.ingredient) && a.r === b.r;
    if (isSlide) stat.slides++;
    else {
      let bl = false;
      for (const ing of ingCells) for (const p of [a, b]) if (p.c === ing.c && p.r > ing.r) bl = true;
      if (bl) stat.below++; else stat.other++;
    }
  }

  const [a, b] = best;
  const wasSlide = !!(board.at(a.r, a.c).ingredient || board.at(a.r, a.c) === null ? board.at(a.r, a.c) : board.at(a.r, a.c)).ingredient ||
                   !!(board.at(b.r, b.c) || {}).ingredient;
  board.swap(a, b);
  let res = board.resolve(null);
  if (!res && a.r === b.r) res = { clear: {}, specials: [], runs: [] };
  if (res) {
    let guard = 0;
    while (res && guard++ < 30) {
      for (const sp of res.specials) { const cell = board.at(sp.r, sp.c); if (cell) cell.special = sp.special; }
      board.applyClear(res.clear);
      board.collapse();
      collected += board.collectIngredients();
      res = board.resolve(null);
    }
  } else {
    board.swap(a, b);
  }
  console.log('hamle', m + 1, '| aday:', cand.length, '| altında:', stat.below, '| kaydırma:', stat.slides,
    '| seçim:', wasSlide ? 'KAYDIRMA' : 'eşleşme', '| malzeme:', JSON.stringify(ings()), '| toplandı:', collected);
}
