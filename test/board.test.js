/* ==========================================================================
   test/board.test.js — tahta motoru sözleşme testleri
   --------------------------------------------------------------------------
   Her test, oyunda GERÇEKTEN görülen bir hatayı kilitler; böylece aynı hata
   geri gelirse paket kırmızıya döner.
   ========================================================================== */

import { describe, it, expect, beforeAll } from 'vitest';
import { loadGame } from './load-game.js';

let D, Board;

beforeAll(() => {
  ({ D, Board } = loadGame());
});

/* Yardımcı: verilen bölüm için tahta kur */
function makeBoard(level) {
  const cfg = D.generateLevel(level);
  const types = D.sweetsForLevel(cfg);
  return { cfg, board: new Board(cfg, types, (level * 7919 + 13) >>> 0) };
}

/* Yardımcı: tahtayı dama desenine çevir (eşleşme yok, hamle yok) */
function checkerboard(board) {
  const n = board.types.length;
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      const cell = board.grid[r][c];
      if (cell && board.isCandy(cell)) {
        cell.type = (r + c) % n;
        cell.special = null;
      }
    }
  }
}

describe('tahta kurulumu', () => {
  it('500 bölümün hepsi hatasız kurulur', () => {
    for (let n = 1; n <= 500; n++) {
      const { board } = makeBoard(n);
      expect(board.rows).toBeGreaterThan(0);
      expect(board.cols).toBeGreaterThan(0);
    }
  });

  it('kurulumda hazır eşleşme olmaz', () => {
    for (let n = 1; n <= 120; n++) {
      const { board } = makeBoard(n);
      expect(board.runs().length, `bölüm ${n}`).toBe(0);
    }
  });

  it('karamel hedefi "kırılan blok" sayar (yayılma hedefi kilitlemez)', () => {
    const { board } = makeBoard(1);
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        if (board.playable(r, c)) {
          board.grid[r][c] = {
            id: 'k' + r + '-' + c, type: 0, special: null, jelly: 0, chain: 0,
            ingredient: false, fixed: false, caramel: 0
          };
        }
      }
    }
    /* (3,3) karamel bloğu; hedef 2 blok kırmak */
    board.grid[3][3] = {
      id: 'car-1', type: -1, special: null, jelly: 0, chain: 0,
      ingredient: false, fixed: true, caramel: 1
    };
    board.caramelLeft = 2;
    board.caramelMax = 2;
    board.recount();
    expect(board.countGoal('caramel')).toBe(2);

    board.applyClear({ '3,3': true });
    expect(board.countGoal('caramel'), 'kırılan blok hedeften düşmeli').toBe(1);

    /* Yeniden yayılsa bile hedef geri artmamalı */
    board.rnd = function () { return 0.3; };
    board.applyClear({ '2,3': true });
    expect(board.countGoal('caramel')).toBe(1);
  });

  it('kurulum her zaman yeterli hamleyle açılır (düz tahta yok)', () => {
    for (let n = 1; n <= 120; n++) {
      const { board } = makeBoard(n);
      const need = board.minMoves();
      expect(board.moveCount(need), `bölüm ${n}: ${need} hamle bekleniyor`).toBeGreaterThanOrEqual(need);    }
  });

  it('her bölüm en az bir geçerli hamleyle açılır', () => {
    for (let n = 1; n <= 500; n++) {
      const { board } = makeBoard(n);
      expect(board.hasMoves(), `bölüm ${n}`).toBe(true);
    }
  });

  it('jöle hiçbir engelin veya malzemenin altında kalmaz', () => {
    for (let n = 1; n <= 500; n++) {
      const { board } = makeBoard(n);
      for (let r = 0; r < board.rows; r++) {
        for (let c = 0; c < board.cols; c++) {
          const cell = board.grid[r][c];
          if (!cell || !cell.jelly) continue;
          expect(!!cell.fixed, `bölüm ${n}: kaya/karamel üstünde jöle`).toBe(false);
          expect(!!cell.ingredient, `bölüm ${n}: malzeme üstünde jöle`).toBe(false);
        }
      }
    }
  });

  it('hedef sayaçları gerçek tahtayla uyuşur (hayalet hedef yok)', () => {
    for (let n = 1; n <= 500; n++) {
      const { cfg, board } = makeBoard(n);
      for (const goal of cfg.goalList) {
        if (goal.type === 'jelly') {
          expect(board.countGoal('jelly'), `bölüm ${n} jöle`).toBe(goal.count);
        }
        if (goal.type === 'rock') {
          expect(board.countGoal('rock'), `bölüm ${n} kaya`).toBe(goal.count);
        }
      }
    }
  });
});

describe('hamle tespiti (canSwap ile tek kaynak)', () => {
  it('eşleşmeyen tek çizgili tatlı hamle sayılmaz, renk bombası sayılır', () => {
    const { board } = makeBoard(1);
    checkerboard(board);
    expect(board.hasMoves()).toBe(false);

    /* Çizgili tatlı tek başına bir şey yapmaz: oyun değişimi geri alır. */
    board.grid[0][0].special = 'row';
    expect(board.hasMoves()).toBe(false);

    /* Renk bombası her tatlıyla değişebilir: gerçek bir hamledir. */
    board.grid[0][0].special = 'color';
    expect(board.hasMoves()).toBe(true);
  });

  it('malzemenin yatay kaydırılması hamle sayılır', () => {
    const { board } = makeBoard(1);
    checkerboard(board);
    expect(board.hasMoves()).toBe(false);

    const r0 = 3, c0 = 3;
    board.grid[r0][c0] = {
      id: 'ing-test', type: -1, special: null, jelly: 0, chain: 0,
      ingredient: true, fixed: false, caramel: 0
    };
    expect(board.hasMoves()).toBe(true);
  });

  it('ipucu eşleşme yokken bile geçerli bir hamle bulur', () => {
    const { board } = makeBoard(1);
    checkerboard(board);
    expect(board.findHint()).toBeNull();

    board.grid[2][2].special = 'color';
    const hint = board.findHint();
    expect(hint).not.toBeNull();
    expect(board.canSwap(hint[0], hint[1])).toBe(true);
  });
});

describe('karıştırma asla kilitli tahta bırakmaz', () => {
  it('500 bölümde karıştırma sonrası eşleşme yok, hamle var', () => {
    for (let n = 1; n <= 500; n++) {
      const { board } = makeBoard(n);
      const ok = board.shuffle();
      expect(ok, `bölüm ${n} sonuç`).toBe(true);
      expect(board.runs().length, `bölüm ${n} eşleşme`).toBe(0);
      expect(board.hasMoves(), `bölüm ${n} hamle`).toBe(true);
    }
  });

  it('rastgelelik sabitlenip kilitlense bile yapıcı çözüm devreye girer', () => {
    const { board } = makeBoard(3);
    board.rnd = function () { return 0.5; };
    expect(board.shuffle()).toBe(true);
    expect(board.runs().length).toBe(0);
    expect(board.hasMoves()).toBe(true);
  });
});

describe('özel tatlı kombinleri', () => {
  /* Yardımcı: boş tahta + istediğimiz hücrelere tatlı koy */
  function emptyBoard(level) {
    const { board } = makeBoard(level || 1);
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        if (board.playable(r, c)) {
          board.grid[r][c] = {
            id: 't' + r + '-' + c, type: 0, special: null, jelly: 0, chain: 0,
            ingredient: false, fixed: false, caramel: 0
          };
        }
      }
    }
    return board;
  }

  it('renk bombası + renk bombası tüm tahtayı siler', () => {
    const board = emptyBoard();
    board.grid[3][3].special = 'color';
    board.grid[3][4].special = 'color';
    const res = board.activate(['3,3', '3,4']);
    expect(res.mega).toBe('board');
    let playable = 0;
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) if (board.playable(r, c)) playable++;
    }
    expect(Object.keys(res.clear).length).toBe(playable);
  });

  it('renk bombası + şerit: hedef rengin tamamı + hat temizliği', () => {
    const board = emptyBoard();
    /* 3,3 renk bombası; 3,4 şeritli (tip 1); tahtada birkaç tip-1 tatlı */
    board.grid[3][3].special = 'color';
    board.grid[3][4].special = 'row';
    board.grid[3][4].type = 1;
    board.grid[1][1].type = 1;
    board.grid[6][6].type = 1;

    const res = board.activate(['3,3', '3,4']);
    expect(res.mega).toBe('striped');
    /* hedef renkteki her tatlı silinmeli */
    expect(res.clear['1,1']).toBe(true);
    expect(res.clear['6,6']).toBe(true);
    expect(res.clear['3,4']).toBe(true);
    /* şerit etkisi: satır temizliği de gelmeli (renk bombası hücresinin satırı) */
    expect(res.clear['3,0']).toBe(true);
  });

  it('renk bombası + bomba: hedef renk + 3×3 patlama', () => {
    const board = emptyBoard();
    const far = board.cols - 1;      /* tahta boyutu (7/8/9) değişse de geçerli */
    board.grid[4][4].special = 'color';
    board.grid[4][5].special = 'burst';
    board.grid[4][5].type = 2;
    board.grid[1][far].type = 2;

    const res = board.activate(['4,4', '4,5']);
    expect(res.mega).toBe('bomb');
    expect(res.clear['1,' + far], 'hedef renk silinmeli').toBe(true);
    expect(res.clear['3,5'], 'bomba 3×3 komşusu').toBe(true);
    expect(res.clear['5,5'], 'bomba 3×3 komşusu').toBe(true);
  });

  it('renk bombası tek başına bir tatlıyla: o rengin tamamı', () => {
    const board = emptyBoard();
    board.grid[2][2].special = 'color';
    board.grid[2][2].type = 3;
    board.grid[5][1].type = 4;
    board.grid[6][3].type = 4;

    const res = board.colorBomb({ r: 2, c: 2 }, 4);
    expect(res.clear['5,1']).toBe(true);
    expect(res.clear['6,3']).toBe(true);
    expect(res.clear['2,2']).toBe(true);
  });

  /* 2×2 kare bloğu hazırlar: taban dama deseni, bloğun komşularında olmayan tür */
  function squareBoard() {
    const board = emptyBoard(1);
    const n = board.types.length;
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        if (board.grid[r][c]) board.grid[r][c].type = (r + c) % n;
      }
    }
    const banned = new Set();
    [[2, 1], [2, 4], [3, 1], [3, 4], [1, 2], [1, 3], [4, 2], [4, 3]].forEach(([r, c]) => {
      if (board.grid[r] && board.grid[r][c]) banned.add(board.grid[r][c].type);
    });
    const t = board.types.find((x) => !banned.has(x));
    [[2, 2], [2, 3], [3, 2], [3, 3]].forEach(([r, c]) => { board.grid[r][c].type = t; });
    return board;
  }

  it('kare dörtlü (2×2) kare şerbet doğurur, host tercih edilen hücredir', () => {
    const board = squareBoard();
    expect(board.runs().length).toBe(0);
    expect(board.squares().length).toBe(1);
    const res = board.resolve([{ r: 2, c: 3 }, { r: 2, c: 2 }]);
    const sq = res.specials.filter((s) => s.special === 'square');
    expect(sq.length).toBe(1);
    expect(sq[0].r).toBe(2);
    expect(sq[0].c).toBe(3);
    expect(res.clear['2,3']).toBeUndefined();   /* host tahtada kalır */
    expect(res.clear['2,2']).toBe(true);
    expect(res.clear['3,2']).toBe(true);
    expect(res.clear['3,3']).toBe(true);
  });

  it('kare şerbet 5×5 alanı patlatır', () => {
    const board = squareBoard();
    const cells = board.effectCells(3, 3, 'square');
    expect(cells.length).toBe(25);
    const clear = { '3,3': true };
    board.grid[3][3].special = 'square';
    board.expand(clear);
    expect(clear['1,1']).toBe(true);
    expect(clear['5,5']).toBe(true);
    expect(clear['3,3']).toBe(true);
    expect(clear['0,3']).toBeUndefined();
  });

  it('renk bombası + kare şerbet: hedef renk + 5×5 patlama', () => {
    const board = emptyBoard();
    const far = board.cols - 1;
    board.grid[4][4].special = 'color';
    board.grid[4][5].special = 'square';
    board.grid[4][5].type = 2;
    board.grid[1][far].type = 2;
    const res = board.activate(['4,4', '4,5']);
    expect(res.mega).toBe('square');
    expect(res.clear['1,' + far], 'hedef renk silinmeli').toBe(true);
    expect(res.clear['2,5'], 'kare 5×5 komşusu').toBe(true);
    expect(res.clear['6,5'], 'kare 5×5 komşusu').toBe(true);
  });

  it('iki şerit: bir satır + bir sütun (cross)', () => {
    const board = emptyBoard();
    board.grid[3][3].special = 'row';
    board.grid[3][4].special = 'col';
    const res = board.activate(['3,3', '3,4']);
    expect(res.clear['3,0'], 'satır').toBe(true);
    expect(res.clear['0,4'], 'sütun').toBe(true);
    expect(res.mega).toBe('cross');
  });

  it('tatlı komboları: çifte şerbet iki hat, közde şölen 5×5, sofra 7×7', () => {
    const b1 = emptyBoard();
    b1.grid[3][3].special = 'row';
    b1.grid[3][4].special = 'row';
    const r1 = b1.activate(['3,3', '3,4']);
    expect(r1.mega).toBe('double');
    expect(r1.clear['3,0']).toBe(true);
    expect(r1.clear['4,0'], 'komşu satır da temizlenir').toBe(true);

    const b2 = emptyBoard();
    b2.grid[3][3].special = 'burst';
    b2.grid[3][4].special = 'burst';
    const r2 = b2.activate(['3,3', '3,4']);
    expect(r2.mega).toBe('grand');
    expect(r2.clear['1,1']).toBe(true);
    expect(r2.clear['5,5']).toBe(true);
    expect(r2.clear['0,3'], '5×5 dışı').toBeUndefined();

    const b3 = emptyBoard();
    b3.grid[3][3].special = 'square';
    b3.grid[3][4].special = 'square';
    const r3 = b3.activate(['3,3', '3,4']);
    expect(r3.mega).toBe('feast');
    expect(r3.clear['0,0']).toBe(true);
    expect(r3.clear['6,6']).toBe(true);

    const b4 = emptyBoard();
    b4.grid[3][3].special = 'row';
    b4.grid[3][4].special = 'burst';
    const r4 = b4.activate(['3,3', '3,4']);
    expect(r4.mega).toBe('flood');
    expect(r4.clear['2,0']).toBe(true);
    expect(r4.clear['4,0']).toBe(true);
  });
});

describe('temizlik kuralları', () => {
  it('bir engel aynı turda iki kez hasar almaz', () => {
    const { board } = makeBoard(1);
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        if (board.playable(r, c)) board.grid[r][c] = null;
      }
    }
    const rock = {
      id: 'rock-t', type: -1, special: null, jelly: 0, chain: 0,
      rock: 2, ingredient: false, fixed: true, caramel: 0
    };
    board.grid[2][2] = rock;
    board.applyClear({ '1,2': true, '3,2': true });  /* kayanın üstü ve altı */
    expect(rock.rock, 'kaya iki komşudan çift hasar yedi').toBe(1);
  });

  it('jöle TAHTADA durur: tatlı düşse de yerinde kalır', () => {
    const { board } = makeBoard(1);
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        if (board.playable(r, c)) board.grid[r][c] = null;
      }
    }
    board.jellyMap = { '4,4': 2 };
    board.grid[4][4] = {
      id: 'jelly-t', type: 0, special: null, jelly: 2, chain: 0,
      ingredient: false, fixed: false, caramel: 0
    };
    board.goals.jelly = 1;

    const first = board.applyClear({ '4,4': true });
    expect(first.jelly, 'ilk vuruş hedefe sayılmamalı').toBe(0);
    expect(board.jellyMap['4,4'], 'jöle bir katman inmeli').toBe(1);

    /* Yerçekimi: aynı konuma yeni bir tatlı düşer, jöle kalır */
    board.collapse();
    const dropped = board.grid[4][4];
    expect(dropped, 'konum dolmalı').toBeTruthy();
    expect(dropped.jelly, 'yeni tatlı jöleyi devralmalı').toBe(1);

    const second = board.applyClear({ '4,4': true });
    expect(second.jelly, 'jöle bitince hedefe sayılmalı').toBe(1);
    expect(board.jellyMap['4,4']).toBeUndefined();
    expect(board.countGoal('jelly')).toBe(0);
  });

  it('jöleli konuma karamel yayılmaz (hedef sessizce kaybolmaz)', () => {
    const { board } = makeBoard(1);
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        if (board.playable(r, c)) {
          board.grid[r][c] = {
            id: 'c' + r + '-' + c, type: 0, special: null, jelly: 0, chain: 0,
            ingredient: false, fixed: false, caramel: 0
          };
        }
      }
    }
    /* (2,2) karamel, (2,3) jöleli */
    board.grid[2][2].fixed = true;
    board.grid[2][2].caramel = 1;
    board.grid[2][2].type = -1;
    board.jellyMap = { '2,3': 1 };
    board.grid[2][3].jelly = 1;
    board.caramelMax = 10;
    board.goals.caramel = 1;
    board.goals.jelly = 1;

    board.rnd = function () { return 0; };   /* hep ilk hedefi seç */
    board.spreadCaramel(4);
    expect(board.jellyMap['2,3'], 'jöle hedefi korunmalı').toBe(1);
    expect(board.goals.jelly).toBe(1);
  });
});
