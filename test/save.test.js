/* ==========================================================================
   test/save.test.js — bulut kayıt birleştirme sözleşmesi
   --------------------------------------------------------------------------
   İki cihaz aynı hesaba yazdığında hiçbir ilerleme ezilmemeli. Günlük
   görevler güne bağlı olduğu için ayrı kural: aynı gün → birleşir,
   farklı gün → daha yeni tarih kazanır.
   ========================================================================== */

import { describe, it, expect, beforeAll } from 'vitest';

let S;

beforeAll(() => {
  /* save.js BaklavaApp'e bağlıdır; testte yalnızca merge/apply yolları
     kullanıldığı için hafif bir iskelet yeterli. */
  window.BaklavaApp = window.BaklavaApp || {};
  window.BAKLAVA_SAVE = { enabled: false, endpoint: '' };
  // eslint-disable-next-line no-undef
  window.localStorage.clear();
});

async function loadSave() {
  if (S) return S;
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const code = fs.readFileSync(path.join(root, 'js', 'save.js'), 'utf8');
  new Function('window', 'document', code)(window, window.document);
  S = window.BaklavaSave;
  return S;
}

function snap(savedAt, data) {
  return { v: 2, savedAt, player: null, data };
}

const base = {
  level: 10, unlocked: 12, stars: { 1: 3, 2: 2 }, best: { 1: 900 },
  coins: 100, lives: 4, lastLifeAt: 1, inventory: { merdane: 1 },
  sound: true, voice: true, seenIntro: true
};

describe('kayıt birleştirme', () => {
  it('yıldız, puan ve joker için maksimum kazanır', async () => {
    const save = await loadSave();
    const a = snap(1000, { ...base, stars: { 1: 3, 2: 2 }, coins: 100, inventory: { merdane: 1 } });
    const b = snap(2000, { ...base, stars: { 2: 3, 3: 1 }, coins: 40, inventory: { merdane: 4, havan: 2 } });
    const m = save.merge(a, b).data;

    expect(m.stars).toEqual({ 1: 3, 2: 3, 3: 1 });
    /* altın maksimumla birleşir: harcama kaybolmaz ama ilerleme de ezilmez */
    expect(m.coins).toBe(100);
    expect(m.inventory.merdane).toBe(4);
    expect(m.inventory.havan).toBe(2);
  });

  it('aynı günün görev ilerlemesi birleşir', async () => {
    const save = await loadSave();
    const a = snap(1000, {
      ...base,
      daily: { date: '2026-12-15', levels: { 1: 3, 2: 1 }, hard: {}, claim: { levels: true } }
    });
    const b = snap(2000, {
      ...base,
      daily: { date: '2026-12-15', levels: { 2: 3, 3: 2 }, hard: { 20: true }, claim: {} }
    });
    const m = save.merge(a, b).data;

    expect(m.daily.date).toBe('2026-12-15');
    expect(m.daily.levels).toEqual({ 1: 3, 2: 3, 3: 2 });
    expect(m.daily.hard).toEqual({ 20: true });
    expect(m.daily.claim).toEqual({ levels: true });
  });

  it('farklı günün görevleri karışmaz (yeni tarih kazanır)', async () => {
    const save = await loadSave();
    const a = snap(1000, {
      ...base,
      daily: { date: '2026-12-14', levels: { 1: 3, 2: 3 }, hard: {}, claim: {} }
    });
    const b = snap(2000, {
      ...base,
      daily: { date: '2026-12-15', levels: { 9: 1 }, hard: {}, claim: {} }
    });
    const older = save.merge(a, b).data;
    expect(older.daily.date).toBe('2026-12-15');
    expect(older.daily.levels).toEqual({ 9: 1 });

    /* ters sıra: eski snapshot daha yeni savedAt taşısa bile tarih kuralı */
    const rev = save.merge(b, a).data;
    expect(rev.daily.date).toBe('2026-12-15');
  });

  it('boş taraf geldiğinde diğeri aynen korunur', async () => {
    const save = await loadSave();
    const a = snap(1000, base);
    expect(save.merge(a, null)).toBe(a);
    expect(save.merge(null, a)).toBe(a);
  });
});
