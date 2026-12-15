/* ==========================================================================
   dev/sweep.js — TÜM bölümleri gerçek arayüzde açıp doğrular
   --------------------------------------------------------------------------
   Her bölüm için: tahta kuruluyor mu, karo sayısı maskeyle uyuşuyor mu,
   hedef çipleri doğru mu, sayfa hatası var mı?

   Bu, "500 bölümün hepsi oyunda açılıyor" garantisini verir; motor testi
   veri sözleşmesini ölçer, bu araç ARAYÜZÜ ölçer.

   Kullanım: node dev/sweep.js            (500 bölüm)
             node dev/sweep.js --from=1 --to=60
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.SWEEP_PORT || 8797);
const RESULT_PORT = PORT + 1;
const PAGE = '_sweep.html';
const PAGE_PATH = path.join(ROOT, PAGE);

let chromeProc = null;

function arg(name, def) {
  const hit = process.argv.find((a) => a.startsWith('--' + name + '='));
  return hit ? hit.split('=')[1] : def;
}

const BOT = `
(function () {
  var FROM = __FROM__, TO = __TO__, RESULT_PORT = __RESULTPORT__;
  var bad = [], errors = [], checked = 0;
  var heapWorst = 0;

  window.addEventListener('error', function (e) { errors.push(String(e.message || e)); });
  window.addEventListener('unhandledrejection', function (e) {
    errors.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || e));
  });

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function send(payload, final) {
    try {
      fetch('http://127.0.0.1:' + RESULT_PORT + '/result', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ final: !!final, payload: payload })
      });
    } catch (e) {}
  }

  async function run() {
    var tries = 0;
    while (tries++ < 100 && !(window.BaklavaApp && window.BaklavaApp.state)) await wait(100);
    var A = window.BaklavaApp;
    if (!A) { send({ errors: ['BaklavaApp yok'], bad: [] }, true); return; }
    A.state.seenIntro = true;
    A.state.lives = 999;
    A.state.taught = { jelly: true, chain: true, caramel: true, rock: true, ingredient: true };

    for (var n = FROM; n <= TO; n++) {
      try {
        A.closeModal();
        A.startLevel(n);
        A.closeModal();
        var cfg = A.state.cfg;
        var b = A.state.board;

        var playable = 0;
        for (var r = 0; r < b.rows; r++) {
          for (var c = 0; c < b.cols; c++) if (b.playable(r, c)) playable++;
        }
        var tiles = document.querySelectorAll('.tile').length;
        var holes = document.querySelectorAll('.hole').length;
        var goalChips = document.querySelectorAll('.goal').length;

        var problems = [];
        if (!cfg || cfg.number !== n) problems.push('bölüm yüklenmedi');
        if (tiles + holes !== b.rows * b.cols) {
          problems.push('karo ' + tiles + ' + delik ' + holes + ' ≠ ' + (b.rows * b.cols));
        }
        if (tiles < Math.floor(playable * 0.9)) {
          problems.push('oynanabilir ' + playable + ' ama karo ' + tiles);
        }
        if (!b.hasMoves()) problems.push('hamlesiz tahta');
        if ((cfg.goalList || []).length === 0) problems.push('hedef yok');
        if ((cfg.goalList || []).length > 1 && goalChips !== (cfg.goalList || []).length) {
          /* puan hedefi çipte gösterilmez */
          var nonScore = (cfg.goalList || []).filter(function (g) { return g.type !== 'score'; }).length;
          if (goalChips !== nonScore) {
            problems.push('hedef çipi ' + goalChips + ' ≠ ' + nonScore);
          }
        }

        if (problems.length) bad.push({ level: n, problems: problems });
        checked++;

        if (performance.memory) {
          heapWorst = Math.max(heapWorst, performance.memory.usedJSHeapSize / 1048576);
        }
        if (checked % 50 === 0) send({ checked: checked, bad: bad, errors: errors }, false);
      } catch (e) {
        bad.push({ level: n, problems: ['istisna: ' + String((e && e.message) || e)] });
      }
    }

    send({ checked: checked, bad: bad, errors: errors, heapMB: Math.round(heapWorst) }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(run, 500); });
  } else setTimeout(run, 500);
})();
`;

function buildPage(from, to) {
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const bot = BOT
    .replace('__FROM__', String(from))
    .replace('__TO__', String(to))
    .replace('__RESULTPORT__', String(RESULT_PORT));
  html = html.replace('</body>', '<script>' + bot + '</script>\n</body>');
  fs.writeFileSync(PAGE_PATH, html, 'utf8');
}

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

function startResultServer() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      };
      if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
      if (req.method !== 'POST') { res.writeHead(404, cors); res.end(); return; }
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => {
        res.writeHead(200, cors);
        res.end('ok');
        try {
          const p = JSON.parse(body);
          if (p.final) srv.emit('final', p.payload);
        } catch (e) { /* yoksay */ }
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
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome'
  ].filter(Boolean).find((p) => fs.existsSync(p));
  if (!c) throw new Error('Chrome/Edge bulunamadı — CHROME_PATH ver.');
  return c;
}

(async function main() {
  const from = Number(arg('from', 1));
  const to = Number(arg('to', 500));
  const timeoutMs = Number(arg('timeout', 300)) * 1000;

  buildPage(from, to);
  const server = await startServer();
  const resultSrv = await startResultServer();
  const chrome = findChrome();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-sweep-'));

  const data = await new Promise((resolve) => {
    let done = false;
    const finish = (p) => { if (!done) { done = true; clearTimeout(timer); resolve(p); } };
    const timer = setTimeout(() => finish({ checked: 0, bad: [], errors: ['zaman aşımı'] }), timeoutMs);
    resultSrv.on('final', finish);
    chromeProc = spawn(chrome, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
      '--window-size=430,932', '--user-data-dir=' + profile,
      'http://localhost:' + PORT + '/' + PAGE
    ], { stdio: 'ignore' });
  });

  try { if (chromeProc) chromeProc.kill(); } catch (e) { /* yoksay */ }
  try { server.kill(); } catch (e) { /* yoksay */ }
  try { resultSrv.close(); } catch (e) { /* yoksay */ }
  try { fs.unlinkSync(PAGE_PATH); } catch (e) { /* yoksay */ }
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* yoksay */ }

  let failed = 0;
  console.log('\n── Bölüm taraması (gerçek arayüz) ──');
  console.log('açılan bölüm: ' + (data.checked || 0) + ' / ' + (to - from + 1));

  (data.bad || []).slice(0, 25).forEach((b) => {
    failed++;
    console.log('  ✗ ' + b.level + ': ' + b.problems.join('; '));
  });
  if ((data.bad || []).length > 25) {
    console.log('  … ve ' + ((data.bad || []).length - 25) + ' bölüm daha');
    failed += (data.bad || []).length - 25;
  }

  if (data.errors && data.errors.length) {
    failed++;
    console.log('  ✗ sayfa hatası: ' + data.errors.slice(0, 3).join(' | '));
  }
  if ((data.checked || 0) < (to - from + 1)) failed++;
  if (data.heapMB) console.log('en yüksek JS yığını: ~' + data.heapMB + ' MB');

  console.log(failed
    ? '\nTARAMA BAŞARISIZ (' + failed + ')'
    : '\nTarama geçti — tüm bölümler arayüzde açılıyor.');
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  try { if (chromeProc) chromeProc.kill(); } catch (e) { /* yoksay */ }
  console.error('✗ ' + ((err && err.message) || err));
  process.exit(1);
});
