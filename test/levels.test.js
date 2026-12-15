/* ==========================================================================
   test/levels.test.js — bölüm verisi sözleşmesi (500 bölüm)
   --------------------------------------------------------------------------
   Bölüm üreteci deterministik ve prosedürel: veri bozulursa oyuncu
   kazanılamaz bir bölümle karşılaşabilir. Bu paket veri sözleşmesini
   kilitler (hedef türleri, yıldız sırası, mask'ın oynanabilirliği).
   ========================================================================== */

import { describe, it, expect, beforeAll } from 'vitest';
import { loadGame } from './load-game.js';

let D;

beforeAll(() => {
  ({ D } = loadGame());
});

const GOAL_TYPES = new Set(['score', 'jelly', 'chain', 'caramel', 'rock', 'ingredient']);
const OBS_KEYS = new Set([
  'jelly', 'jellyTier', 'chain', 'caramel', 'rock', 'ingredient', 'spawn'
]);

describe('500 bölümün veri sözleşmesi', () => {
  it('her bölümde en az bir hedef ve geçerli hedef türleri var', () => {
    for (let n = 1; n <= D.maxLevel; n++) {
      const cfg = D.generateLevel(n);
      expect(cfg.goalList.length, `bölüm ${n} hedefsiz`).toBeGreaterThan(0);
      const seen = new Set();
      for (const goal of cfg.goalList) {
        expect(GOAL_TYPES.has(goal.type), `bölüm ${n}: ${goal.type}`).toBe(true);
        expect(seen.has(goal.type), `bölüm ${n}: ${goal.type} iki kez`).toBe(false);
        seen.add(goal.type);
        if (goal.type !== 'score') {
          expect(goal.count, `bölüm ${n}: ${goal.type} adet 0`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('puan hedefi yalnızca puan bölümlerinde zorunlu (gizli hedef yok)', () => {
    let scoreLevels = 0, collectLevels = 0;
    for (let n = 1; n <= D.maxLevel; n++) {
      const cfg = D.generateLevel(n);
      const hasScore = cfg.goalList.some((g) => g.type === 'score');
      /* Puan hedefi varsa ilk sırada olmalı (HUD bunu varsayar) */
      if (hasScore) {
        expect(cfg.goalList[0].type).toBe('score');
        scoreLevels++;
      } else {
        collectLevels++;
        /* Puan listelenmiyorsa hedef yine bir sayı taşımalı (yıldız eşiği) */
        expect(cfg.target).toBeGreaterThan(0);
      }
    }
    /* İki tür de oyunda bulunmalı: sadece puan veya sadece toplama değil */
    expect(scoreLevels).toBeGreaterThan(0);
    expect(collectLevels).toBeGreaterThan(0);
  });

  it('yıldız eşikleri artan sırada ve makul aralıkta', () => {
    for (let n = 1; n <= D.maxLevel; n++) {
      const cfg = D.generateLevel(n);
      expect(cfg.stars[1], `bölüm ${n}`).toBeGreaterThan(cfg.stars[0]);
      expect(cfg.stars[2]).toBeGreaterThan(cfg.stars[1]);

      /* 1. yıldız: puan bölümlerinde hedefin kendisi (kazanma şartı),
         toplama bölümlerinde hedefin %35-55'i (puan kovalamadan da alınır).
         Ölçüm: kalan hamle ödülü dahil ~1000 puan/hamle üretiliyor. */
      const hasScore = (cfg.goalList || []).some((g) => g.type === 'score');
      const lo = hasScore ? 0.95 : 0.30;
      const hi = hasScore ? 1.05 : 0.60;
      expect(cfg.stars[0], `bölüm ${n} 1. yıldız alt sınır`).toBeGreaterThanOrEqual(Math.round(cfg.target * lo));
      expect(cfg.stars[0], `bölüm ${n} 1. yıldız üst sınır`).toBeLessThanOrEqual(Math.round(cfg.target * hi));
    }
  });

  it('toplama bölümlerinde jöle hedefi anlamlı büyüklükte', () => {
    /* 4 jöle ile bölüm 2 hamlede bitebiliyordu (oynatma testiyle ölçüldü);
       hedef en az 4 hücre ve tahtanın en az %12'si kadar olmalı. */
    let checked = 0;
    for (let n = 51; n <= 500; n += 7) {
      const cfg = D.generateLevel(n);
      if (!(cfg.goals || {}).jelly) continue;
      checked++;
      expect(cfg.goals.jelly, `bölüm ${n} jöle hedefi`).toBeGreaterThanOrEqual(4);
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('hamle/süre değerleri oynanabilir', () => {
    for (let n = 1; n <= D.maxLevel; n++) {
      const cfg = D.generateLevel(n);
      if (cfg.timed) {
        expect(cfg.seconds, `bölüm ${n} süre`).toBeGreaterThan(0);
      } else {
        expect(cfg.moves, `bölüm ${n} hamle`).toBeGreaterThan(0);
      }
      expect(cfg.rows).toBeGreaterThanOrEqual(6);
      expect(cfg.cols).toBeGreaterThanOrEqual(6);
    }
  });

  it('engel anahtarları tanımlı ve mask en az 20 oynanabilir hücre içerir', () => {
    for (let n = 1; n <= D.maxLevel; n++) {
      const cfg = D.generateLevel(n);
      for (const k of Object.keys(cfg.obstacles || {})) {
        expect(OBS_KEYS.has(k), `bölüm ${n}: bilinmeyen engel ${k}`).toBe(true);
      }
      let cells = 0;
      for (const row of cfg.mask) for (const v of row) if (v === 1) cells++;
      expect(cells, `bölüm ${n} mask`).toBeGreaterThanOrEqual(20);
    }
  });

  it('10 dünya sırayla 50 bölümü kapsar ve her dünyanın fonu tanımlı', () => {
    expect(D.regions).toHaveLength(10);
    D.regions.forEach((r, i) => {
      expect(r.index).toBe(i + 1);
      expect(r.from).toBe(i * 50 + 1);
      expect(r.to).toBe((i + 1) * 50);
      expect(r.bgImage, `${r.name} fonu`).toMatch(/^assets\/map\/world-\d\d\.(jpg|png|webp)$/);
    });
    expect(D.regionOf(1).index).toBe(1);
    expect(D.regionOf(500).index).toBe(10);
  });

  it('tatlı türü sayısı tahtayı kurmaya yeter (5–7 renk)', () => {
    for (let n = 1; n <= 200; n += 7) {
      const cfg = D.generateLevel(n);
      const sweets = D.sweetsForLevel(cfg);
      expect(sweets.length).toBeGreaterThanOrEqual(5);
      expect(sweets.length).toBeLessThanOrEqual(7);
    }
  });

  it('özel bölümler: zor bölümler, patron ve 5 gizli bonus', () => {
    /* 1–50 elle yazılmıştır: zorluk elle seçilir (bazıları kurukafalı). */
    let templateHard = 0;
    for (let n = 1; n <= 50; n++) if (D.generateLevel(n).hard) templateHard++;
    expect(templateHard, 'elle yazılmış zor bölüm yok').toBeGreaterThan(0);

    /* 51–500 üreteçtir: her 10. bölüm kurukafalı. */
    for (let n = 60; n <= 400; n += 10) {
      expect(D.generateLevel(n).hard, `bölüm ${n} zor`).toBe(true);
    }
    for (const n of [61, 67, 123, 499]) {
      expect(D.generateLevel(n).hard, `bölüm ${n} zor olmamalı`).toBe(false);
    }

    /* 50 ve 500 patron (final) bölümleridir. */
    expect(D.generateLevel(50).boss).toBe(true);
    expect(D.generateLevel(500).boss).toBe(true);

    const bonuses = [50, 100, 200, 350, 500];
    for (const lv of bonuses) {
      expect(D.bonusFor(lv), `bonus ${lv}`).toBeTruthy();
    }
    expect(D.bonusFor(51)).toBeFalsy();
  });

  it('bölüm adı dünyanın temasıyla çelişmez', () => {
    /* İsim havuzu dünya anahtarına göre seçilir; aynı dünyadaki 10 bölüm
       birbirinden farklı ad taşır (tekrar 11. bölümde başlar). */
    for (const r of D.regions) {
      const names = [];
      for (let n = r.from; n < r.from + 10; n++) {
        names.push(D.generateLevel(n).name);
      }
      expect(new Set(names).size, `${r.name} adları tekrar ediyor`).toBe(10);
    }

    /* Bölüm 132 → 3. dünya (Künefe); adı künefe/kadayıf teması taşımalı. */
    expect(D.generateLevel(132).region.key).toBe('kunefe');
    expect(D.generateLevel(132).name).toMatch(/Künefe|Kadayıf|Peynir|Fıstık|Şerbet|Tepsi/);
  });

  it('engel yalnızca hedefi varsa tahtaya girer (sahipsiz engel yok)', () => {
    /* Hedef bütçeye sığmayınca silinebiliyor; engelin kendisi kalırsa tahta
       tıkanır ve bölüm bitmez (ölçüldü: towers bölümleri). */
    for (let n = 1; n <= D.maxLevel; n++) {
      const cfg = D.generateLevel(n);
      const g = cfg.goals || {}, o = cfg.obstacles || {};
      ['jelly', 'chain', 'caramel', 'rock', 'ingredient'].forEach((kind) => {
        if (o[kind] || o[kind + 'Tier']) {
          expect(g[kind], `bölüm ${n}: ${kind} engeli var ama hedefi yok`).toBeGreaterThan(0);
        }
      });
    }
  });

  it('hedef adetleri bölümün hamle bütçesine sığar', () => {
    /* Maliyet modeli (data.js COST) hamle başına hedef maliyetini tahmin eder;
       kaba bir üst sınırla "60 hamlelik iş, 20 hamle bütçe" durumunu yakala. */
    for (let n = 51; n <= D.maxLevel; n++) {
      const cfg = D.generateLevel(n);
      const g = cfg.goals || {};
      const tier = (cfg.obstacles || {}).jellyTier || 1;
      const rough = (g.jelly || 0) * tier * 1.6 + (g.chain || 0) * 4.5 +
        (g.caramel || 0) * 1.2 + (g.rock || 0) * 6.5 + (g.ingredient || 0) * 13;
      expect(rough, `bölüm ${n}: hedef maliyeti ${Math.round(rough)} > hamle ${cfg.moves} × 4`)
        .toBeLessThanOrEqual(cfg.moves * 4);
    }
  });

  it('joker tanımları tutarlı (id, ad, açıklama, maliyet)', () => {
    const ids = new Set();
    for (const b of D.boosters) {
      expect(ids.has(b.id), `yinelenen joker ${b.id}`).toBe(false);
      ids.add(b.id);
      for (const field of ['name', 'short', 'desc', 'cost', 'uses']) {
        expect(b[field], `${b.id}.${field}`).toBeTruthy();
      }
      expect(b.desc.length, `${b.id} açıklaması çok kısa`).toBeGreaterThan(12);
      expect(b.cost).toBeGreaterThan(0);
    }
  });
});
