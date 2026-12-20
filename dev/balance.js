/* ==========================================================================
   dev/balance.js â€” bÃ¶lÃ¼m dengesi simÃ¼latÃ¶rÃ¼
   --------------------------------------------------------------------------
   Soru: Ã¼retilen 500 bÃ¶lÃ¼m GERÃ‡EKTEN kazanÄ±labilir mi? Elle oynamadan
   Ã¶lÃ§menin yolu, motoru baÅŸsÄ±z Ã§alÄ±ÅŸtÄ±rÄ±p makul bir oyuncuyu taklit etmek.

   Oyuncu modeli (dÃ¶rt strateji):
     greedy  â€” her hamlede anÄ±nda en Ã§ok karo temizleyen hamle
     hint    â€” oyunun kendi ipucu sÄ±rasÄ± (ilk bulunan eÅŸleÅŸme)
     special â€” Ã¶zel tatlÄ± kurmaya Ã¶ncelik veren (4'lÃ¼/5'li arar)
     mixed   â€” %60 greedy, %30 special, %10 rastgele (gerÃ§ek oyuncuya en yakÄ±n)

   Skor formÃ¼lÃ¼ game.js ile BÄ°REBÄ°R aynÄ±dÄ±r; bÃ¶ylece simÃ¼lasyon yalan sÃ¶ylemez.
   Ã–lÃ§Ã¼tler: kazanma oranÄ±, hedefe ulaÅŸma, yÄ±ldÄ±z daÄŸÄ±lÄ±mÄ±, hamle israfÄ±.

   KullanÄ±m:
     node dev/balance.js                 (500 bÃ¶lÃ¼m, mixed)
     node dev/balance.js --runs=5        (her bÃ¶lÃ¼m 5 kez)
     node dev/balance.js --strategy=greedy
     node dev/balance.js --from=1 --to=50
     node dev/balance.js --verbose
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

/* ---------------------------------------------------------------- yÃ¼kleme */
function load() {
  const win = {};
  const run = (rel) => {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    new Function('window', 'document', code)(win, {});
  };
  run('js/data.js');
  run('js/board.js');
  return { D: win.BaklavaData, B: win.BaklavaBoard };
}

/* ---------------------------------------------------------------- yardÄ±mcÄ± */
function arg(name, def) {
  const hit = process.argv.find((a) => a.startsWith('--' + name + '='));
  return hit ? hit.split('=')[1] : def;
}
const has = (name) => process.argv.includes('--' + name);

function mulberry(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------ hamle Ã¼retimi */
/* Tahtadaki tÃ¼m geÃ§erli hamleleri dÃ¶ndÃ¼rÃ¼r: {a, b, gain, jelly, runs} */
function legalMoves(board) {
  const out = [];
  const dirs = [[0, 1], [1, 0]];
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (!board.playable(nr, nc)) continue;
        const a = { r, c }, b = { r: nr, c: nc };
        if (!board.canSwap(a, b)) continue;

        const before = board.runs().length;
        board.swap(a, b);
        const runs = board.runs();
        /* eÅŸleÅŸme oluÅŸturmayan ama kuralca geÃ§erli hamle (Ã¶zel Ã§ift) */
        const specialPair = !!(board.at(a.r, a.c) && board.at(b.r, b.c) &&
          board.at(a.r, a.c).special && board.at(b.r, b.c).special);
        board.swap(a, b);

        if (before === 0 && runs.length === 0 && !specialPair) continue;

        let cells = 0, jelly = 0, chain = 0;
        runs.forEach((x) => {
          cells += x.cells.length;
          x.cells.forEach((p) => {
            const cl = board.grid[p.r][p.c];
            if (!cl) return;
            if (cl.jelly) jelly++;
            if (cl.chain) chain++;
          });
        });
        const longest = runs.reduce((m, x) => Math.max(m, x.cells.length), 0);
        out.push({
          a, b,
          gain: cells,
          jelly,
          chain,
          longest,
          runs: runs.length,
          special: longest >= 4 || specialPair
        });
      }
    }
  }
  return out;
}

/* Bir bÃ¶lÃ¼mÃ¼ oyna. DÃ¶ndÃ¼rÃ¼r: {win, score, stars, movesLeft, goals} */
function playLevel(D, B, level, strategy, seed) {
  const cfg = D.generateLevel(level);
  const board = new B(cfg, D.sweetsForLevel(cfg), seed >>> 0);
  const rnd = mulberry(seed ^ 0x9e3779b9);

  let score = 0;
  let moves = cfg.moves;
  /* malzeme hedefi game.js gibi ayrÄ±ca sayÄ±lÄ±r (goals.ingredient sabittir) */
  let ingLeft = cfg.goals.ingredient || 0;
  const goalMet = () => {
    const g = board.goals;
    const list = cfg.goalList || [];
    let wantScore = !list.length;
    for (const goal of list) if (goal.type === 'score') wantScore = true;
    if (wantScore && score < cfg.target) return false;
    for (const goal of list) {
      if (goal.type === 'score') continue;
      if (goal.type === 'jelly' && g.jelly > 0) return false;
      if (goal.type === 'chain' && g.chain > 0) return false;
      if (goal.type === 'caramel' && g.caramel > 0) return false;
      if (goal.type === 'rock' && g.rock > 0) return false;
      if (goal.type === 'ingredient' && ingLeft > 0) return false;
    }
    return true;
  };

  let guard = 0;
  while (moves > 0 && guard++ < 400) {
    if (goalMet()) break;

    /* --- hamle seÃ§imi --- */
    const moves_ = legalMoves(board);
    if (!moves_.length) {
      board.shuffle();
      continue;
    }
    let pick;
    if (strategy === 'hint') {
      pick = moves_[0];
    } else if (strategy === 'greedy') {
      pick = moves_.slice().sort((x, y) => y.gain - x.gain)[0];
    } else if (strategy === 'special') {
      const sp = moves_.filter((m) => m.special);
      pick = sp.length ? sp.slice().sort((x, y) => y.gain - x.gain)[0]
        : moves_.slice().sort((x, y) => y.gain - x.gain)[0];
    } else if (strategy === 'jelly') {
      /* hedefe odaklÄ± oyuncu: jÃ¶le/zincir temizleyen hamleyi tercih eder */
      pick = moves_.slice().sort((x, y) =>
        (y.jelly - x.jelly) || (y.chain - x.chain) || (y.gain - x.gain))[0];
    } else {
      /* mixed: gerÃ§ek oyuncuya en yakÄ±n daÄŸÄ±lÄ±m */
      const t = rnd();
      if (t < 0.6) pick = moves_.slice().sort((x, y) => y.gain - x.gain)[0];
      else if (t < 0.9) {
        const sp = moves_.filter((m) => m.special);
        pick = sp.length ? sp[0] : moves_.slice().sort((x, y) => y.gain - x.gain)[0];
      } else pick = moves_[Math.floor(rnd() * moves_.length)];
    }

    /* --- hamleyi uygula --- */
    board.swap(pick.a, pick.b);
    moves--;
    let res = board.resolve([pick.a, pick.b]);
    let combo = 0;

    while (res && guard++ < 4000) {
      const keys = Object.keys(res.clear);
      if (!keys.length && !res.specials.length) break;

      combo++;
      const mult = Math.min(combo, 5);
      score += (keys.length * 50 * mult + res.specials.length * 120) * ((board.cfg && board.cfg.boost) || 1);

      board.applyClear(res.clear);
      /* Ã¶zel tatlÄ±larÄ± tahtaya yerleÅŸtir */
      res.specials.forEach((sp) => {
        const cell = board.grid[sp.r] && board.grid[sp.r][sp.c];
        if (cell) cell.special = sp.special;
        else board.grid[sp.r][sp.c] = board.newCandy(sp.special);
      });

      board.collapse();
      ingLeft = Math.max(0, ingLeft - board.collectIngredients());
      res = board.resolve(null);
    }

    if (!board.hasMoves()) board.shuffle();
  }

  /* game.js ile aynÄ±: kalan hamle puana eklenir (yÄ±ldÄ±zlar erken bitiÅŸi
     Ã¶dÃ¼llendirsin) */
  if (goalMet()) score += moves * 120 * ((board.cfg && board.cfg.boost) || 1);
  const stars = score >= cfg.stars[2] ? 3 : (score >= cfg.stars[1] ? 2 : (score >= cfg.stars[0] ? 1 : 0));
  return {
    level,
    win: goalMet(),
    score,
    target: cfg.target,
    stars,
    starsAt: cfg.stars,
    movesLeft: moves,
    movesTotal: cfg.moves,
    region: cfg.region.index,
    hard: !!cfg.hard,
    boss: !!cfg.boss,
    goalTypes: (cfg.goalList || []).map((g) => g.type).join('+')
  };
}

/* ------------------------------------------------------------------- rapor */
function main() {
  const { D, B } = load();
  const runs = Number(arg('runs', 1));
  const strategy = arg('strategy', 'mixed');
  const from = Number(arg('from', 1));
  const to = Number(arg('to', D.maxLevel));
  const verbose = has('verbose');

  const t0 = Date.now();
  const rows = [];

  for (let n = from; n <= to; n++) {
    let wins = 0, stars = 0, scoreSum = 0, movesLeft = 0;
    const samples = [];
    for (let k = 0; k < runs; k++) {
      const seed = (n * 7919 + 13 + k * 104729) >>> 0;
      const r = playLevel(D, B, n, strategy, seed);
      samples.push(r);
      if (r.win) wins++;
      stars += r.stars;
      scoreSum += r.score;
      movesLeft += r.movesLeft;
    }
    rows.push({
      level: n, winRate: wins / runs,
      avgStars: stars / runs,
      avgScore: Math.round(scoreSum / runs),
      avgMovesLeft: movesLeft / runs,
      sample: samples[0]
    });
    if (has('debug')) {
      const s = samples[0];
      console.log(`  Â· ${n}  puan ${s.score} / hedef ${s.target}  ` +
        `yÄ±ldÄ±z ${s.stars} (eÅŸik ${JSON.stringify(s.starsAt)})  hamle ${s.movesLeft}/${s.movesTotal}`);
    }
    if (verbose && wins < runs) {
      const s = samples.find((x) => !x.win) || samples[0];
      console.log(`  âœ— ${n}  ${s.goalTypes}  puan ${s.score}/${s.target}  ` +
        `hamle ${s.movesLeft}/${s.movesTotal}  ${s.hard ? '(kurukafa)' : ''}`);
    }
  }

  /* ------- Ã¶zet ------- */
  const total = rows.length;
  const winAll = rows.filter((r) => r.winRate === 1).length;
  const winNone = rows.filter((r) => r.winRate === 0).length;
  const winRate = rows.reduce((a, r) => a + r.winRate, 0) / total;
  const avgStars = rows.reduce((a, r) => a + r.avgStars, 0) / total;

  console.log('\nâ•â•â•â•â•â•â•â• Denge raporu â•â•â•â•â•â•â•â•');
  console.log('bÃ¶lÃ¼m        : ' + total + '  (' + strategy + ', ' + runs + ' tur)');
  console.log('kazanma oranÄ±: ' + (winRate * 100).toFixed(1) + ' %');
  console.log('hep kazanÄ±lan: ' + winAll + ' bÃ¶lÃ¼m');
  console.log('hiÃ§ kazanÄ±lmayan: ' + winNone + ' bÃ¶lÃ¼m');
  console.log('ortalama yÄ±ldÄ±z  : ' + avgStars.toFixed(2) + ' / 3');

  /* dÃ¼nya bazÄ±nda */
  console.log('\ndÃ¼nya  kazanma  yÄ±ldÄ±z  bÃ¶lge');
  for (let w = 1; w <= 10; w++) {
    const sub = rows.filter((r) => r.sample.region === w);
    if (!sub.length) continue;
    const wr = sub.reduce((a, r) => a + r.winRate, 0) / sub.length;
    const st = sub.reduce((a, r) => a + r.avgStars, 0) / sub.length;
    const region = D.regions[w - 1];
    console.log(
      String(w).padStart(5) + '  ' + (wr * 100).toFixed(0).padStart(5) + '%  ' +
      st.toFixed(2).padStart(5) + '  ' + region.name
    );
  }

  /* zor bÃ¶lÃ¼mler */
  const hard = rows.filter((r) => r.sample.hard || r.sample.boss);
  if (hard.length) {
    const hr = hard.reduce((a, r) => a + r.winRate, 0) / hard.length;
    console.log('\nkurukafa/patron: ' + hard.length + ' bÃ¶lÃ¼m, kazanma ' + (hr * 100).toFixed(0) + '%');
  }

  /* istenmeyen durumlar */
  const impossible = rows.filter((r) => r.winRate === 0);
  if (impossible.length) {
    console.log('\nâš  hiÃ§ kazanÄ±lamayan bÃ¶lÃ¼mler:');
    impossible.slice(0, 20).forEach((r) => {
      const s = r.sample;
      console.log('   ' + s.level + '  ' + s.goalTypes + '  puan ' + s.score + '/' + s.target +
        '  yÄ±ldÄ±z eÅŸikleri ' + JSON.stringify(impossible[0].sample && '' ));
    });
  }

  /* hedef Ã§ok kolay: hiÃ§ hamle harcamadan bitenler */
  const trivial = rows.filter((r) => r.winRate === 1 && r.avgMovesLeft > r.sample.movesTotal * 0.55);
  if (trivial.length) {
    console.log('\niÂ· Ã§ok kolay (' + trivial.length + '): ' +
      trivial.slice(0, 15).map((r) => r.level).join(', '));
  }

  console.log('\nsÃ¼re: ' + ((Date.now() - t0) / 1000).toFixed(1) + ' sn');
}

main();
