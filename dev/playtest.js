/* ==========================================================================
   dev/playtest.js — GERÇEK ARAYÜZ üzerinden uçtan uca oynatma testi
   --------------------------------------------------------------------------
   Birim testleri motoru doğrular; bu araç oyuncunun gördüğü yolu doğrular:
   gerçek DOM karolarına pointer olayları gönderilir, oyun kendi akışıyla
   (busy kilidi, kaskad, joker, bölüm sonu) ilerler.

   Neden ayrı? Motor testi "kural doğru mu" der; bu test "oyuncu oynayabiliyor
   mu" der. İkisi farklı hata sınıfı yakalar (dokunma kayması, busy kilidinin
   açılmaması, modalın hiç açılmaması gibi).

   Bot, referans oyuncudur: her aday hamleyi tahtanın kopyasında TAM
   kaskadıyla oynatıp hedef ilerlemesine göre en iyisini seçer. Yani
   "bölüm insan tarafından bitirilebilir mi" sorusunu da ölçer.

   Sonuç, tarayıcıdan yerel bir HTTP ucuna POST edilir (gerçek zaman; sanal
   zaman bütçesi tahtayı kilitleyebiliyordu).

   Kullanım:
     node dev/playtest.js                     (1, 12, 58, 132, 470)
     node dev/playtest.js --levels=1,23,50
     node dev/playtest.js --timeout=300
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.PLAY_PORT || 8793);
const RESULT_PORT = PORT + 1;
const PAGE = '_playtest.html';
const RESULT_PAGE = PAGE;
const PAGE_PATH = path.join(ROOT, PAGE);

let chromeProc = null;

function arg(name, def) {
  const hit = process.argv.find((a) => a.startsWith('--' + name + '='));
  return hit ? hit.split('=')[1] : def;
}

/* --------------------------------------------------------------- bot kodu */
const BOT = `
(function () {
  var LEVELS = __LEVELS__;
  var MAX_TAPS = __MAXTAPS__;
  var RESULT_PORT = __RESULTPORT__;
  var results = [];
  var errors = [];
  window.addEventListener('error', function (e) {
    errors.push(String(e.message || e));
  });
  window.addEventListener('unhandledrejection', function (e) {
    errors.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || e));
  });

  function tap(el) {
    var r = el.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    ['pointerdown', 'pointerup'].forEach(function (type) {
      el.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, clientX: x, clientY: y,
        pointerId: 1, isPrimary: true, button: 0
      }));
    });
  }

  function tileAt(r, c) {
    var all = document.querySelectorAll('.tile');
    for (var i = 0; i < all.length; i++) {
      if (+all[i].dataset.r === r && +all[i].dataset.c === c) return all[i];
    }
    return null;
  }

  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }

  /* Tahtayı kopyala: aday hamleyi tam kaskadıyla deneyip puanlayabilmek için */
  /* Jöle İLERLEMESİ: hedef sayısı yalnızca katman sıfırlanınca düşer;
   oyun orta ilerlemeyi göremez. Bot için katman toplamını kullanıyoruz. */
/* Temizlenen hücrelerden kaçı kalan jöleye komşu? Bot için 'bölgeye
   yönelme' işareti: jöle hücresini doğrudan vuramasa da çevresinde oynar. */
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

function cloneBoard(b) {
    var nb = Object.create(Object.getPrototypeOf(b));
    nb.cfg = b.cfg;
    nb.rows = b.rows;
    nb.cols = b.cols;
    nb.mask = b.mask;
    nb.types = b.types.slice();
    nb.seed = b.seed;
    nb.rnd = b.rnd;
    nb.counter = b.counter;
    nb.grid = b.grid.map(function (row) {
      return row.map(function (cell) { return cell ? Object.assign({}, cell) : null; });
    });
    nb.goals = Object.assign({}, b.goals);
    nb.jellyMap = Object.assign({}, b.jellyMap);
    nb.caramelMax = b.caramelMax;
    nb.caramelLeft = b.caramelLeft;
    return nb;
  }

  function applyMove(nb, a, bb) {
    nb.swap(a, bb);
    var res = nb.resolve([a, bb]);
    var score = 0, ing = 0, combo = 0, near = 0;
    while (res) {
      var keys = Object.keys(res.clear);
      if (!keys.length && !res.specials.length) break;
      combo++;
      score += keys.length * 50 * Math.min(combo, 5) + res.specials.length * 120;
      near += nearJelly(nb, Object.keys(res.clear));
      nb.applyClear(res.clear);
      res.specials.forEach(function (sp) {
        var cell = nb.grid[sp.r] && nb.grid[sp.r][sp.c];
        if (cell) cell.special = sp.special;
        else nb.grid[sp.r][sp.c] = nb.newCandy(sp.special);
      });
      nb.collapse();
      ing += nb.collectIngredients();
      res = nb.resolve(null);
    }
    return { score: score, ing: ing, near: near };
  }

  /* Referans oyuncu: hedef ilerlemesine göre en iyi hamle */
  function pickMove(board) {
    var dirs = [[0, 1], [1, 0]];
    var best = null, bestScore = -1e9;
    for (var r = 0; r < board.rows; r++) {
      for (var c = 0; c < board.cols; c++) {
        for (var d = 0; d < 2; d++) {
          var nr = r + dirs[d][0], nc = c + dirs[d][1];
          if (!board.playable(nr, nc)) continue;
          var a = { r: r, c: c }, b = { r: nr, c: nc };
          if (!board.canSwap(a, b)) continue;

          var nb = cloneBoard(board);
          var before = {
            j: jellyLayers(board), c: board.goals.chain,
            r: board.goals.rock, k: board.goals.caramel
          };
          var out = applyMove(nb, a, b);
          var v =
            (before.j - jellyLayers(nb)) * 500 +
            (before.c - nb.goals.chain) * 500 +
            (before.r - nb.goals.rock) * 700 +
            (before.k - nb.goals.caramel) * 300 +
            out.ing * 6000 +
            Math.min(800, out.score * 0.25) + (out.near || 0) * 400;

          if (v > bestScore) { bestScore = v; best = [a, b]; }
        }
      }
    }
    return best;
  }

  function send(payload, final) {
    try {
      fetch('http://127.0.0.1:' + RESULT_PORT + '/result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ final: !!final, payload: payload })
      });
    } catch (e) { /* yoksay */ }
  }

  async function playLevel(n) {
    var A = window.BaklavaApp;
    var d = document;
    var rec = {
      level: n, taps: 0, cascades: 0, score: 0, stars: 0,
      won: false, modal: '', comboMax: 0, error: '', stuck: null
    };

    A.closeModal();
    A.state.lives = 5;
    A.startLevel(n);
    if (!A.state.cfg || A.state.cfg.number !== n) {
      rec.error = 'bolum baslamadi';
      return rec;
    }
    /* tanıtım kartı açılmış olabilir: kapat, oyun aksın */
    for (var tc = 0; tc < 3; tc++) {
      var tbtn = d.getElementById('teachOk');
      if (!tbtn) break;
      tbtn.click();
      await wait(120);
    }
    A.closeModal();
    rec.cfgGoals = JSON.parse(JSON.stringify(A.state.cfg.goals));
    rec.moveBudget = A.state.cfg.moves;

    var guard = 0;
    while (guard++ < MAX_TAPS && !A.state.ended) {
      if (A.state.busy) { await wait(40); continue; }
      /* araya giren pencere (tanıtım/ipucu) oyunu kilitlemesin */
      var blockBtn = d.getElementById('teachOk');
      if (blockBtn) { blockBtn.click(); await wait(80); continue; }
      if (!d.getElementById('overlay').hidden) { A.closeModal(); await wait(60); continue; }

      var hint = pickMove(A.state.board) || A.state.board.findHint();
      if (!hint) {
        if (!A.state.board.hasMoves()) A.state.board.shuffle();
        await wait(40);
        continue;
      }
      var e1 = tileAt(hint[0].r, hint[0].c);
      var e2 = tileAt(hint[1].r, hint[1].c);
      if (!e1 || !e2) { rec.error = 'karo yok (' + hint[0].r + ',' + hint[0].c + ')'; break; }

      tap(e1);
      await wait(40);
      tap(e2);
      rec.taps++;

      var spins = 0;
      while (spins++ < 200 && !A.state.ended && A.state.busy) await wait(25);
      if (spins >= 200 && !A.state.ended) {
        rec.error = 'busy kilidi acilmadi';
        rec.stuck = {
          busy: A.state.busy, ended: A.state.ended, moves: A.state.moves,
          gen: A.state.gen, combo: A.state.combo,
          runs: A.state.board ? A.state.board.runs().length : -1,
          jelly: A.state.board ? A.state.board.goals.jelly : -1
        };
        break;
      }

      rec.comboMax = Math.max(rec.comboMax, A.state.combo || 0);
      if ((A.state.combo || 0) >= 2) rec.cascades++;
    }

    rec.score = A.state.score;
    rec.endMoves = A.state.moves;
    rec.goalsAtEnd = JSON.parse(JSON.stringify(A.state.board ? A.state.board.goals : {}));
    rec.ingLeft = A.state.ingredientsLeft;
    rec.lives = A.state.lives;

    var modal = d.getElementById('modal');
    rec.modalClass = modal.className;
    rec.won = modal.className.indexOf('win') !== -1;
    rec.modal = (modal.querySelector('h2') || {}).textContent || '';
    rec.stars = modal.querySelectorAll('.on').length;
    A.closeModal();
    return rec;
  }

  async function run() {
    var boosterRec = null;

    var tries = 0;
    while (tries++ < 100 && !(window.BaklavaApp && window.BaklavaApp.state)) await wait(100);
    var A = window.BaklavaApp;
    if (!A || !A.state) {
      send({ results: [], booster: null, errors: ['BaklavaApp yuklenmedi'] }, true);
      return;
    }
    A.state.seenIntro = true;

    try {
      A.startLevel(LEVELS[0]);
      await wait(500);
      /* tanıtım kartı varsa kapat */
      for (var tb = 0; tb < 3; tb++) {
        var tBtn = document.getElementById('teachOk');
        if (!tBtn) break;
        tBtn.click();
        await wait(150);
      }
      A.closeModal();
      await wait(200);
      var before = A.state.inventory.havan || 0;
      A.onBoosterClick('havan');
      var t = tileAt(3, 3);
      if (t) tap(t);
      var spins = 0;
      while (spins++ < 120 && A.state.inventory.havan === before) await wait(25);
      boosterRec = { before: before, after: A.state.inventory.havan };
      var g = 0;
      while (g++ < 200 && A.state.busy) await wait(25);
      A.closeModal();
      await wait(400);
    } catch (e) {
      boosterRec = { error: String((e && e.message) || e) };
    }

    for (var i = 0; i < LEVELS.length; i++) {
      try {
        results.push(await playLevel(LEVELS[i]));
      } catch (e) {
        results.push({ level: LEVELS[i], won: false, error: String((e && e.message) || e) });
      }
      send({ results: results, booster: boosterRec, errors: errors }, false);
    }

    send({ results: results, booster: boosterRec, errors: errors }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(run, 600); });
  } else {
    setTimeout(run, 600);
  }
})();
`;

function buildPage(levels, maxTaps) {
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const bot = BOT
    .replace('__LEVELS__', JSON.stringify(levels))
    .replace('__MAXTAPS__', String(maxTaps))
    .replace('__RESULTPORT__', String(RESULT_PORT));
  html = html.replace('</body>', '<script>' + bot + '</script>\n</body>');
  fs.writeFileSync(PAGE_PATH, html, 'utf8');
}

/* Statik sunucu (oyun dosyaları) */
function startServer() {
  return new Promise((resolve, reject) => {
    const srv = spawn(process.execPath, [path.join(__dirname, 'server.js'), String(PORT)], {
      cwd: ROOT, stdio: 'ignore'
    });
    srv.on('error', reject);
    let tries = 0;
    (function check() {
      http.get({ host: '127.0.0.1', port: PORT, path: '/index.html' }, (res) => {
        res.resume();
        resolve(srv);
      }).on('error', () => {
        if (++tries > 40) { reject(new Error('sunucu açılmadı')); return; }
        setTimeout(check, 150);
      });
    })();
  });
}

/* Sonucu tarayıcıdan alan uç */
function startResultServer() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      };
      if (req.method === 'OPTIONS') {
        res.writeHead(204, cors);
        res.end();
        return;
      }
      if (req.method !== 'POST' || !req.url.startsWith('/result')) {
        res.writeHead(404, cors);
        res.end();
        return;
      }
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => {
        res.writeHead(200, {
          'Access-Control-Allow-Origin': '*',
          'Content-Type': 'text/plain'
        });
        res.end('ok');
        try {
          const parsed = JSON.parse(body);
          if (parsed.final) srv.emit('final', parsed.payload);
        } catch (e) {
          srv.emit('final', { results: [], errors: ['bozuk sonuç: ' + e.message] });
        }
      });
    });
    srv.on('error', reject);
    srv.listen(RESULT_PORT, '127.0.0.1', () => resolve(srv));
  });
}

function findChrome() {
  const c = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome'
  ].filter(Boolean).find((p) => fs.existsSync(p));
  if (!c) throw new Error('Chrome/Edge bulunamadı — CHROME_PATH ver.');
  return c;
}

(async function main() {
  const levels = (arg('levels', '1,12,58,132,470') || '').split(',').map(Number).filter(Boolean);
  const maxTaps = Number(arg('moves', 120));
  const timeoutMs = Number(arg('timeout', 240)) * 1000;

  buildPage(levels, maxTaps);
  const server = await startServer();
  const resultSrv = await startResultServer();
  const chrome = findChrome();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-play-'));

  const data = await new Promise((resolve) => {
    let done = false;
    const finish = (payload) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(payload);
    };
    const timer = setTimeout(() => {
      finish({ results: [], errors: ['zaman aşımı (' + Math.round(timeoutMs / 1000) + ' sn)'] });
    }, timeoutMs);

    resultSrv.on('final', finish);

    chromeProc = spawn(chrome, [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--mute-audio',
      '--window-size=430,932',
      '--autoplay-policy=no-user-gesture-required',
      '--user-data-dir=' + profile,
      'http://localhost:' + PORT + '/' + PAGE
    ], { stdio: 'ignore' });
  });

  try { if (chromeProc) chromeProc.kill(); } catch (e) { /* yoksay */ }
  try { server.kill(); } catch (e) { /* yoksay */ }
  try { resultSrv.close(); } catch (e) { /* yoksay */ }
  try { fs.unlinkSync(PAGE_PATH); } catch (e) { /* yoksay */ }
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* yoksay */ }

  let failed = 0;
  console.log('\n── Oynatma testi (gerçek arayüz) ──');
  (data.results || []).forEach((r) => {
    const ok = r.won && !r.error;
    if (!ok) failed++;
    console.log(
      (ok ? '  ✓' : '  ✗') + ' bölüm ' + r.level +
      '  dokunma ' + r.taps + '/' + (r.moveBudget || '?') +
      '  puan ' + r.score +
      '  yıldız ' + r.stars +
      '  hedef ' + JSON.stringify(r.cfgGoals) +
      '  kalan ' + JSON.stringify(r.goalsAtEnd) +
      '  "' + (r.modal || '') + '"' +
      (r.error ? '  HATA: ' + r.error : '') +
      (r.stuck ? '  DURUM: ' + JSON.stringify(r.stuck) : '')
    );
  });

  if (data.booster) {
    const b = data.booster;
    const used = (b.before != null && b.after != null) ? b.before - b.after : 0;
    const ok = !b.error && used === 1;
    if (!ok) failed++;
    console.log((ok ? '  ✓' : '  ✗') + ' joker: havan  ' +
      (b.error ? 'HATA ' + b.error : b.before + ' → ' + b.after));
  }

  if (!data.results || !data.results.length) failed++;

  if (data.errors && data.errors.length) {
    failed++;
    console.log('  ✗ sayfa hatası: ' + data.errors.slice(0, 3).join(' | '));
  }

  console.log(failed ? '\nOynama testi BAŞARISIZ (' + failed + ')' : '\nOynama testi geçti — arayüz oynanabilir.');
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  try { if (chromeProc) chromeProc.kill(); } catch (e) { /* yoksay */ }
  console.error('✗ ' + ((err && err.message) || err));
  process.exit(1);
});
