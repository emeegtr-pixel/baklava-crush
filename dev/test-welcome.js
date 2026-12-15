/* Karşılama ekranı uçtan uca testi — davranış odaklı */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = process.env.LOCALAPPDATA + '/Temp/opencode';
const port = 9460 + Math.floor(Math.random() * 30);

const root = path.join(process.cwd(), 'www');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') u = '/index.html';
  fs.readFile(path.join(root, u), (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(u)] || 'application/octet-stream' });
    res.end(d);
  });
});

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
const results = [];
function check(name, cond) {
  results.push({ name, pass: !!cond });
  console.log('  ' + (cond ? '✓' : '✗') + ' ' + name);
}

async function main() {
  await new Promise(r => server.listen(8793, r));
  const child = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--remote-debugging-port=' + port,
    '--user-data-dir=' + path.join(OUT, 'cdp-test-' + port),
    'about:blank'
  ], { stdio: 'ignore' });

  let target = null;
  for (let i = 0; i < 60; i++) {
    await sleep(250);
    try {
      const res = await fetch('http://127.0.0.1:' + port + '/json/list');
      target = (await res.json()).find(t => t.type === 'page');
      if (target) break;
    } catch (e) {}
  }
  if (!target) throw new Error('CDP hedefi yok');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener('message', ev => {
    const msg = JSON.parse(ev.data);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error')
      errors.push(msg.params.args.map(a => a.value || a.description).join(' '));
    if (msg.method === 'Runtime.exceptionThrown')
      errors.push('EXCEPTION: ' + (msg.params.exceptionDetails.exception || {}).description);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  });
  await new Promise(r => ws.addEventListener('open', r));
  const send = (method, params) => new Promise(resolve => {
    const myId = ++id;
    pending.set(myId, resolve);
    ws.send(JSON.stringify({ id: myId, method, params: params || {} }));
  });
  const evalPage = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    return r.result.result.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 2, mobile: true });

  /* ---------- TEST 1: ilk ziyaret ---------- */
  console.log('\nTEST 1 — İlk ziyaret:');
  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(1500);
  await send('Runtime.evaluate', { expression: 'localStorage.clear()' });
  await send('Page.navigate', { url: 'about:blank' });
  await sleep(300);
  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(4000);

  const t1 = JSON.parse(await evalPage(`(function(){
    var ws = document.getElementById('welcomeScreen');
    var cs = ws ? getComputedStyle(ws) : null;
    var img = ws ? ws.querySelector('img') : null;
    return JSON.stringify({
      exists: !!ws,
      hidden: ws ? ws.classList.contains('hidden') : null,
      visible: cs ? (cs.visibility === 'visible' && parseFloat(cs.opacity) > 0.5) : false,
      imgLoaded: img ? (img.complete && img.naturalWidth > 0) : false,
      imgW: img ? Math.round(img.getBoundingClientRect().width) : 0
    });
  })()`));
  check('welcome-screen elementi var', t1.exists);
  check('ilk ziyarette görünür', t1.visible && !t1.hidden);
  check('logo yüklü (' + t1.imgW + 'px)', t1.imgLoaded && t1.imgW > 100);
  const shot1 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'welcome-1-first.png'), Buffer.from(shot1.result.data, 'base64'));

  /* ---------- TEST 2: tıklama ---------- */
  console.log('\nTEST 2 — Buton tıklaması:');
  await evalPage('document.getElementById("welcomeStart").click()');
  await sleep(1500);

  const t2 = JSON.parse(await evalPage(`(function(){
    var ws = document.getElementById('welcomeScreen');
    var ov = document.getElementById('overlay');
    var modal = document.getElementById('modal');
    return JSON.stringify({
      welcomeGone: ws.classList.contains('hidden'),
      introShown: ov && !ov.hidden,
      introHasLogo: modal ? !!modal.querySelector('.modal-brand img') : false,
      introTitle: modal ? (modal.querySelector('h2')||{}).textContent : ''
    });
  })()`));
  check('welcome kapandı', t2.welcomeGone);
  check('tanıtım modalı açıldı', t2.introShown);
  check('modalda logo var', t2.introHasLogo);
  check('modal başlığı: ' + t2.introTitle, t2.introTitle === 'Baklava Crush');
  const shot2 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'welcome-2-intro.png'), Buffer.from(shot2.result.data, 'base64'));

  /* ---------- TEST 3: dönüş ziyareti ---------- */
  console.log('\nTEST 3 — Dönüş ziyareti:');
  await send('Page.navigate', { url: 'about:blank' });
  await sleep(300);
  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(4000);

  const t3 = JSON.parse(await evalPage(`(function(){
    var ws = document.getElementById('welcomeScreen');
    var cs = getComputedStyle(ws);
    return JSON.stringify({
      hidden: ws.classList.contains('hidden'),
      invisible: cs.visibility !== 'visible' || parseFloat(cs.opacity) < 0.5
    });
  })()`));
  check('dönüşte welcome atlandı', t3.hidden && t3.invisible);
  const shot3 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'welcome-3-return.png'), Buffer.from(shot3.result.data, 'base64'));

  /* ---------- konsol ---------- */
  console.log('\nKonsol:');
  check('hata yok', errors.length === 0);
  if (errors.length) console.log('  ' + errors.join('\n  '));

  /* ---------- özet ---------- */
  const pass = results.every(r => r.pass);
  console.log('\n══════════════════════════════');
  console.log(pass ? ' TÜM TESTLER GEÇTİ ✓' : ' BAŞARISIZ TEST VAR ✗');
  console.log('══════════════════════════════');
  results.forEach(r => { if (!r.pass) console.log('  KALDI: ' + r.name); });

  ws.close(); child.kill(); server.close();
  process.exit(pass ? 0 : 1);
}

main().catch(e => { console.error(e); process.exit(1); });
