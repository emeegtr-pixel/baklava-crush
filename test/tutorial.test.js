/* ==========================================================================
   test/tutorial.test.js — Bölüm 1 eğitimi + şenlik çarpanı sözleşmesi
   --------------------------------------------------------------------------
   • scoreBoost kademeleri (ilk 20 bölüm) ve hedefin çarpanla ölçeklenmesi
   • Bölüm 1 sabit tahtası: eşleşmesiz, hamleli; (3,2)↔(2,2) dörtlü sıra
     (Şerbet Fıskiyesi) doğurur; (3,2)↔(4,2) o özel tatlıyı kullanır
   • Eğitim dışındaki bölümlerde sabit tahta yok, çarpan 21+ bölümde 1
   ========================================================================== */

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { loadGame, ROOT } from './load-game.js';

const { D, Board } = loadGame();

function tutorialBoard() {
  const cfg = D.generateLevel(1);
  const b = new Board(cfg, D.sweetsForLevel(cfg), cfg.seed >>> 0);
  return { cfg, b };
}

/* hamleyi tam kaskadıyla oynat (collapse dahil) */
function playFull(b, a, d) {
  b.swap(a, d);
  let res = b.resolve([a, d]);
  const out = { specials: [], firstKeys: [], cascade: 0 };
  while (res) {
    const keys = Object.keys(res.clear);
    if (!keys.length && !res.specials.length) break;
    out.cascade++;
    if (out.cascade === 1) out.firstKeys = keys;
    out.specials = out.specials.concat(res.specials);
    b.applyClear(res.clear);
    res.specials.forEach((sp) => {
      const cell = b.grid[sp.r] && b.grid[sp.r][sp.c];
      if (cell) cell.special = sp.special;
    });
    b.collapse();
    res = b.resolve(null);
  }
  return out;
}

describe('Şenlik çarpanı (ilk bölümlerde yüksek puan)', () => {
  it('kademeler: 1–3 ×2,5 · 4–6 ×2 · 7–10 ×1,6 · 11–20 ×1,3 · 21+ ×1', () => {
    expect(D.scoreBoost(1)).toBe(2.5);
    expect(D.scoreBoost(3)).toBe(2.5);
    expect(D.scoreBoost(4)).toBe(2);
    expect(D.scoreBoost(6)).toBe(2);
    expect(D.scoreBoost(7)).toBe(1.6);
    expect(D.scoreBoost(10)).toBe(1.6);
    expect(D.scoreBoost(11)).toBe(1.3);
    expect(D.scoreBoost(20)).toBe(1.3);
    expect(D.scoreBoost(21)).toBe(1);
    expect(D.scoreBoost(500)).toBe(1);
    expect(D.scoreBoost(0)).toBe(1);
    /* kademeler hiç artmaz */
    for (let n = 1; n < 500; n++) expect(D.scoreBoost(n + 1)).toBeLessThanOrEqual(D.scoreBoost(n));
  });

  it('bölüm hedefleri çarpanı taşır; 21+ bölümlerde değişmez (çarpan 1)', () => {
    for (let n = 1; n <= 20; n++) {
      const cfg = D.generateLevel(n);
      expect(cfg.boost, `bölüm ${n}`).toBe(D.scoreBoost(n));
      /* hedef çarpanlı: ham puan karşılığı (hedef ÷ çarpan) makul */
      expect(cfg.target).toBeGreaterThan(1000);
    }
    for (const n of [21, 51, 132, 500]) {
      expect(D.generateLevel(n).boost).toBe(1);
    }
    /* 1. bölüm eğitimdir: hedef, 3 yıldızı kolay gelecek kadar cömert
       (ipucuyla oynayan bot 19.350 yapıyor; 3★ eşiği ~16.500) */
    const l1 = D.generateLevel(1);
    expect(l1.target).toBeGreaterThanOrEqual(10000);
    expect(l1.stars[2]).toBeLessThanOrEqual(17000);
    expect(l1.target / l1.boost).toBeLessThanOrEqual(6000);
    /* 1–10 arası hedefler, çarpanlarına bölünce makul (ham) aralıkta */
    for (let n = 1; n <= 10; n++) {
      const cfg = D.generateLevel(n);
      expect(cfg.target / cfg.boost, `bölüm ${n} ham hedef`).toBeLessThanOrEqual(10000);
    }
  });
});

describe('Bölüm 1 — eğitim tahtası', () => {
  it('yalnız 1. bölüm eğitimdir; sabit 7×7 ızgara taşır', () => {
    const c1 = D.generateLevel(1);
    expect(c1.tutorial).toBe(true);
    expect(Array.isArray(c1.grid)).toBe(true);
    expect(c1.grid).toHaveLength(7);
    c1.grid.forEach((row) => {
      expect(row).toHaveLength(7);
      row.forEach((v) => expect(Number.isInteger(v) && v >= 0 && v < 5).toBe(true));
    });
    for (const n of [2, 3, 10, 50, 51, 200]) {
      const cfg = D.generateLevel(n);
      expect(cfg.tutorial, `bölüm ${n}`).toBe(false);
      expect(cfg.grid).toBeNull();
    }
  });

  it('sabit tahta: başlangıçta eşleşme yok, en az 8 geçerli hamle var', () => {
    const { b } = tutorialBoard();
    expect(b.hasMatch()).toBe(false);
    expect(b.hasMoves()).toBe(true);
    let moves = 0;
    for (let r = 0; r < b.rows; r++) {
      for (let c = 0; c < b.cols; c++) {
        if (c + 1 < b.cols && b.canSwap({ r, c }, { r, c: c + 1 })) moves++;
        if (r + 1 < b.rows && b.canSwap({ r, c }, { r: r + 1, c })) moves++;
      }
    }
    expect(moves).toBeGreaterThanOrEqual(8);
    expect(b.findHint()).toBeTruthy();
  });

  it('(3,2)↔(2,2) dörtlü sıra kurar → Şerbet Fıskiyesi (satır) doğar', () => {
    const { b } = tutorialBoard();
    const a = { r: 3, c: 2 }, d = { r: 2, c: 2 };
    expect(b.canSwap(a, d)).toBe(true);
    b.swap(a, d);
    const res = b.resolve([a, d]);
    expect(res).toBeTruthy();
    expect(res.specials).toHaveLength(1);
    expect(res.specials[0].special).toBe('row');
    expect(res.specials[0].r).toBe(3);
    expect(res.specials[0].c).toBe(2);
    /* dörtlünün 4 hücresinden biri özel olur, kalan 3'ü temizlenir */
    expect(Object.keys(res.clear)).toHaveLength(3);
  });

  it('doğan Şerbet Fıskiyesi (3,2)↔(4,2) takasıyla kullanılır ve satırı süpürür', () => {
    const { b } = tutorialBoard();
    const inf = playFull(b, { r: 3, c: 2 }, { r: 2, c: 2 });
    expect(inf.cascade).toBe(1);
    const sp = b.grid[3][2];
    expect(sp.special).toBe('row');
    const a = { r: 3, c: 2 }, d = { r: 4, c: 2 };
    expect(b.canSwap(a, d)).toBe(true);
    b.swap(a, d);
    const res = b.resolve([a, d]);
    expect(res).toBeTruthy();
    /* özel karo (4,2)'ye taşındı ve temizlenenler arasında */
    expect(res.clear['4,2']).toBe(true);
    /* satır etkisi: 4. satırın tamamı temizlenir */
    for (let c = 0; c < 7; c++) expect(res.clear['4,' + c], `4,${c}`).toBe(true);
    expect(Object.keys(res.clear).length).toBeGreaterThanOrEqual(7);
  });

  it('sabit tahta her kurulumda aynıdır (deterministik); eğitim kodu bağlı', () => {
    const g1 = tutorialBoard().b.grid.map((row) => row.map((c) => c.type));
    const g2 = tutorialBoard().b.grid.map((row) => row.map((c) => c.type));
    expect(g2).toEqual(g1);
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(html).toContain('id="tutorialCard"');
    expect(html).toContain('id="scoreBoost"');
    expect(html.indexOf('<script src="js/story.js">')).toBeLessThan(html.indexOf('<script src="js/tutorial.js">'));
    expect(html.indexOf('<script src="js/tutorial.js">')).toBeLessThan(html.indexOf('<script src="js/game.js">'));
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    expect(sw).toContain("'./js/tutorial.js'");
  });
});
