/* ==========================================================================
   dev/perf.js — oyun içi performans ölçümü (gerçek tarayıcı)
   --------------------------------------------------------------------------
   Ölçtüğü şeyler:
     • bölüm kurulumu (tahta + DOM) süresi
     • bir hamlenin toplam süresi (kaskad dahil)
     • kare süreleri (rAF) — takılma var mı?
     • DOM düğüm sayısı ve bellek (varsa performance.memory)

   Mobil cihaz hedefi: kurulum < 250 ms, hamle < 900 ms, kare p95 < 22 ms.

   Kullanım: node dev/perf.js --levels=12,132,470
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.PERF_PORT || 8795);
const RESULT_PORT = PORT + 1;
const PAGE = '_perf.html';
const PAGE_PATH = path.join(ROOT, PAGE);

let chromeProc = null;

function arg(name, def) {
  const hit = process.argv.find((a) => a.startsWith('--' + name + '='));
  return hit ? hit.split('=')[1] : def;
}

const BOT = `
(function () {
  var LEVELS = __LEVELS__;
  var RESULT_PORT = __RESULTPORT__;
  var out = { levels: [], errors: [] };

  window.addEventListener('error', function (e) { out.errors.push(String(e.message || e)); });

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function send(payload, final) {
    try {
      fetch('http://127.0.0.1:' + RESULT_PORT + '/result', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ final: !!final, payload: payload })
      });
    } catch (e) {}
  }

  function tileAt(r, c) {
    var all = document.querySelectorAll('.tile');
    for (var i = 0; i < all.length; i++) {
      if (+all[i].dataset.r === r && +all[i].dataset.c === c) return all[i];
    }
    return null;
  }

  function tap(el) {
    var rect = el.getBoundingClientRect();
    var x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    ['pointerdown', 'pointerup'].forEach(function (type) {
      el.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, clientX: x, clientY: y,
        pointerId: 1, isPrimary: true, button: 0
      }));
    });
  }

  /* kare sürelerini topla. Tüm hamleler boyunca birikir; ortam kaynaklı
     tek seferlik duraklamalar (ör. başsız tarayıcıda 900 ms'lik bir
     zamanlayıcı duraklaması) p95'i bozmasın diye ayrı sayılır. */
  function FrameMeter() {
    this.times = [];
    this.on = false;
    this._last = 0;
    var self = this;
    this.loop = function (t) {
      if (!self.on) return;
      if (self._last) self.times.push(t - self._last);
      self._last = t;
      requestAnimationFrame(self.loop);
    };
  }
  FrameMeter.prototype.start = function () {
    this.on = true;
    this._last = 0;
    requestAnimationFrame(this.loop.bind(this));
  };
  FrameMeter.prototype.stop = function () {
    this.on = false;
  };
  FrameMeter.prototype.summary = function () {
    var raw = this.times.filter(function (x) { return x > 0.5; });
    var stalls = raw.filter(function (x) { return x > 250; }).length;
    var a = raw.filter(function (x) { return x <= 250; }).sort(function (p, q) { return p - q; });
    if (!a.length) return { n: 0, stalls: stalls };
    var p = function (q) { return a[Math.min(a.length - 1, Math.floor(a.length * q))]; };
    return { n: a.length, p50: p(0.5), p95: p(0.95), max: a[a.length - 1], stalls: stalls };
  };

  async function run() {
    var tries = 0;
    while (tries++ < 100 && !(window.BaklavaApp && window.BaklavaApp.state)) await wait(100);
    var A = window.BaklavaApp;
    if (!A) { send({ errors: ['BaklavaApp yok'] }, true); return; }
    A.state.seenIntro = true;
    A.state.lives = 9;

    /* Isınma turu: ilk bölüm yüklemesi JIT/font/önbellek maliyeti taşır;
       ölçüme girmesin. */
    A.state.taught = { jelly: true, chain: true, caramel: true, rock: true, ingredient: true };
    A.closeModal();
    A.startLevel(LEVELS[0]);
    A.closeModal();
    await wait(700);
    A.state.board.findHint && A.state.board.findHint();
    await wait(400);

    for (var li = 0; li < LEVELS.length; li++) {
      var n = LEVELS[li];
      A.closeModal();

      /* --- kurulum süresi --- */
      var t0 = performance.now();
      A.startLevel(n);
      var setupMs = performance.now() - t0;

      /* tanıtım kartı varsa kapat */
      for (var k = 0; k < 3; k++) {
        var tb = document.getElementById('teachOk');
        if (!tb) break;
        tb.click();
        await wait(100);
      }
      A.closeModal();
      await wait(120);

      var tiles = document.querySelectorAll('.tile').length;
      var nodes = document.getElementsByTagName('*').length;

      /* --- hamle ölçümü: 6 hamle --- */
      var meter = new FrameMeter();
      var moveTimes = [];
      var played = 0;
      var guard = 0;

      while (played < 6 && guard++ < 60 && !A.state.ended) {
        if (A.state.busy) { await wait(20); continue; }
        var hint = A.state.board.findHint();
        if (!hint) { A.state.board.shuffle(); await wait(40); continue; }
        var e1 = tileAt(hint[0].r, hint[0].c);
        var e2 = tileAt(hint[1].r, hint[1].c);
        if (!e1 || !e2) break;

        meter.start();
        var m0 = performance.now();
        tap(e1);
        await wait(30);
        tap(e2);
        var spins = 0;
        while (spins++ < 200 && A.state.busy) await wait(20);
        moveTimes.push(performance.now() - m0);
        meter.stop();
        played++;
        await wait(80);
      }

      var frames = meter.summary();
      moveTimes.sort(function (a, b) { return a - b; });

      out.levels.push({
        level: n,
        setupMs: Math.round(setupMs),
        tiles: tiles,
        nodes: nodes,
        moves: played,
        moveAvg: moveTimes.length ? Math.round(moveTimes.reduce(function (s, x) { return s + x; }, 0) / moveTimes.length) : 0,
        moveMax: moveTimes.length ? Math.round(moveTimes[moveTimes.length - 1]) : 0,
        frames: frames
      });
      send(out, false);
    }

    var mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;
    out.heapMB = mem;
    send(out, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(run, 600); });
  } else setTimeout(run, 600);
})();
`;

function buildPage(levels) {
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const bot = BOT
    .replace('__LEVELS__', JSON.stringify(levels))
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
  return require('./chrome-path').findChromeOrThrow();
}

(async function main() {
  const levels = (arg('levels', '12,58,132,470') || '').split(',').map(Number).filter(Boolean);
  const timeoutMs = Number(arg('timeout', 180)) * 1000;

  buildPage(levels);
  const server = await startServer();
  const resultSrv = await startResultServer();
  const chrome = findChrome();
  const chromeSource = require('./chrome-path').find().source;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-perf-'));

  const data = await new Promise((resolve) => {
    let done = false;
    const finish = (p) => { if (!done) { done = true; clearTimeout(timer); resolve(p); } };
    const timer = setTimeout(() => finish({ levels: [], errors: ['zaman aşımı'] }), timeoutMs);
    resultSrv.on('final', finish);
    chromeProc = spawn(chrome, [
      '--headless=new', '--no-sandbox',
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

  /* ---- rapor + eşik kontrolü ----
     Eşikler tarayıcıya göre:
       • Donanım hızlandırmalı Chrome → sıkı (p95 22 ms, 60 fps)
       • Playwright Chromium (yazılım raster, GPU yok) → gevşek (p95 40 ms);
         bu ortamda kare süresi donanımdan değil yazılım çiziminden gelir. */
  const software = chromeSource !== 'sistem' && chromeSource !== 'CHROME_PATH';
  /* GitHub Actions koşucusu paylaşımlı sanal CPU + yazılım raster: kare süresi
     yerel makineden ~2 kat yavaş (ölçüldü: p95 50–67 ms). Eşik CI'da gevşer,
     gerçek cihaz/yerel makinede değişmez. */
  const ci = !!process.env.CI && !process.env.PERF_STRICT;
  /* CI'da CHROME_PATH verilir (setup-chrome) ama koşucuda GPU yok → yine yazılım
     raster; bu yüzden CI her zaman gevşek eşik kullanır. */
  const LIMITS = ci
    ? { setupMs: 600, moveAvg: 2400, p95: 95, stalls: 6 }
    : (software ? { setupMs: 300, moveAvg: 1400, p95: 40 } : { setupMs: 250, moveAvg: 1150, p95: 22 });
  let failed = 0;

  console.log('\n── Performans (' + (software ? 'Playwright Chromium · yazılım raster' : 'Chrome · donanım') +
    (ci ? ' · CI koşucusu' : '') + ', 430×932) ──');
  console.log('bölüm  kurulum  karo  düğüm  hamle  hamle+anim(ms)  kare p95  kare max  duraklama');
  (data.levels || []).forEach((l) => {
    const f = l.frames || {};
    /* ortam kaynaklı tek seferlik duraklamalar (ör. başsız tarayıcının
       zamanlayıcı duraklatması) p95'e girmez, ayrı sayılır; 2'den fazlaysa uyarı */
    const bad = l.setupMs > LIMITS.setupMs || l.moveAvg > LIMITS.moveAvg ||
      (f.p95 || 0) > LIMITS.p95 || (f.stalls || 0) > (LIMITS.stalls || 2);
    if (bad) failed++;
    console.log(
      (bad ? '  ✗ ' : '  ✓ ') + String(l.level).padEnd(6) +
      String(l.setupMs).padStart(6) +
      String(l.tiles).padStart(6) +
      String(l.nodes).padStart(7) +
      String(l.moves).padStart(7) +
      (l.moveAvg + ' / ' + l.moveMax).padStart(16) +
      (f.p95 != null ? String(f.p95.toFixed(1)).padStart(9) : '        -') +
      (f.max != null ? String(f.max.toFixed(0)).padStart(10) : '         -') +
      String(f.stalls || 0).padStart(10)
    );
  });
  if (data.heapMB) console.log('\nJS yığını: ~' + data.heapMB + ' MB');
  if (data.errors && data.errors.length) {
    failed++;
    console.log('  ✗ hata: ' + data.errors.slice(0, 3).join(' | '));
  }
  if (!(data.levels || []).length) failed++;

  console.log(failed ? '\nPERFORMANS EŞİĞİ AŞILDI (' + failed + ')' : '\nPerformans hedefleri içinde.');
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  try { if (chromeProc) chromeProc.kill(); } catch (e) { /* yoksay */ }
  console.error('✗ ' + ((err && err.message) || err));
  process.exit(1);
});
