/* ==========================================================================
   Seviye JSON dışa aktarıcı — tasarım dokümanı için
   ---------------------------------------------------------------------------
   Kullanım:
     node dev/export-levels.js            → levels-1-50.json + levels-500.json
     node dev/export-levels.js 10 20      → sadece 10..20 aralığı
   Çıktı: her bölümün tam tanımı (tahta maskesi, hedefler, engeller,
   yıldız eşikleri, hamle/süre, zorluk etiketi, tohum).
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

global.window = global;
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
eval(read('data.js'));
const D = global.BaklavaData;

const args = process.argv.slice(2).map(Number).filter(n => n > 0);
const defaultRun = args.length === 0;
const from = args.length >= 1 ? args[0] : 1;
const to = args.length >= 2 ? args[1] : (args.length === 1 ? args[0] : 50);

function difficultyOf(cfg) {
  if (cfg.boss) return 'efsanevi';
  if (cfg.hard) return 'zor';
  if (cfg.moves <= 16) return 'zor';
  if (cfg.moves >= 26) return 'kolay';
  return 'normal';
}

function exportLevel(n) {
  const c = D.generateLevel(n);
  return {
    number: c.number,
    name: c.name,
    world: {
      index: c.region.index, key: c.region.key, name: c.region.name,
      from: c.region.from, to: c.region.to
    },
    difficulty: difficultyOf(c),
    hard: c.hard,
    boss: c.boss,
    timed: c.timed,
    moves: c.moves,
    seconds: c.seconds || undefined,
    target: c.target,
    starThresholds: c.stars,
    board: {
      rows: c.rows,
      cols: c.cols,
      shape: c.shape,
      mask: c.mask
    },
    sweetTypes: D.sweetsForLevel(c).map(i => D.sweets[i].id),
    goals: c.goals,
    goalList: c.goalList,
    obstacles: c.obstacles,
    seed: c.seed
  };
}

function exportBonus(after) {
  const c = D.generateBonus(after);
  if (!c) return null;
  return {
    bonusId: c.bonusId,
    unlocksAfter: after,
    name: c.name,
    rewardLevel: true,
    moves: c.moves,
    target: c.target,
    starThresholds: c.stars,
    board: { rows: c.rows, cols: c.cols, shape: c.shape, mask: c.mask },
    seed: c.seed
  };
}

function buildPayload(levelFrom, levelTo, levels) {
  return {
    game: 'Baklava Crush',
    generatedAt: new Date().toISOString(),
    range: { from: levelFrom, to: levelTo },
    totalLevels: 500,
    worlds: D.regions.map(r => ({
      index: r.index, key: r.key, name: r.name, from: r.from, to: r.to,
      subtitle: r.subtitle, desc: r.desc
    })),
    sweets: D.sweets.map(s => ({ id: s.id, name: s.name, short: s.short, note: s.note })),
    boosters: D.boosters.map(b => ({
      id: b.id, name: b.name, desc: b.desc, cost: b.cost, uses: b.uses
    })),
    bonusLevels: D.bonusLevels
      .filter(b => b.after >= levelFrom && b.after <= levelTo)
      .map(b => exportBonus(b.after))
      .filter(Boolean),
    levels
  };
}

function write(name, payload) {
  const p = path.join(__dirname, '..', name);
  fs.writeFileSync(p, JSON.stringify(payload, null, 2), 'utf8');
  const kb = (fs.statSync(p).size / 1024).toFixed(1);
  console.log(`✓ ${payload.levels.length} bölüm + ${payload.bonusLevels.length} gizli → ${name} (${kb} KB)`);
}

if (defaultRun) {
  const first50 = [];
  for (let n = 1; n <= 50; n++) first50.push(exportLevel(n));
  write('levels-1-50.json', buildPayload(1, 50, first50));

  const all = [];
  for (let n = 1; n <= 500; n++) all.push(exportLevel(n));
  write('levels-500.json', buildPayload(1, 500, all));
} else {
  const levels = [];
  for (let n = from; n <= to; n++) levels.push(exportLevel(n));
  write(`levels-${from}-${to}.json`, buildPayload(from, to, levels));
}
