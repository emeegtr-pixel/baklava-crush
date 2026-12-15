/* Oturum mantığı + tatlı görseller + altın hale uçtan uca testi */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = process.env.LOCALAPPDATA + '/Temp/opencode';
const port = 9680 + Math.floor(Math.random() * 30);

const root = path.join(process.cwd(), 'www');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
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
    '--user-data-dir=' + path.join(OUT, 'cdp-sess-' + port),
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

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener('message', ev => {
    const msg = JSON.parse(ev.data);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error')
      errors.push(msg.params.args.map(a => a.value || a.description).join(' '));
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
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }]
  });
  await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 2, mobile: true });

  /* ============ SENARYO A: Tamamen yeni kullanıcı ============ */
  console.log('\nSENARYO A — Yeni kullanıcı (localStorage + sessionStorage temiz):');
  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(1200);
  await evalPage('localStorage.clear(); sessionStorage.clear()');
  await send('Page.navigate', { url: 'about:blank' });
  await sleep(300);
  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(4000);

  const a1 = JSON.parse(await evalPage(`(function(){
    var wsEl = document.getElementById('welcomeScreen');
    var sweets = document.querySelectorAll('.welcome-decor img');
    var halo = getComputedStyle(document.querySelector('.welcome-logo'), '::before');
    return JSON.stringify({
      welcomeVisible: !wsEl.classList.contains('hidden'),
      sweetCount: sweets.length,
      sweetLoaded: sweets.length > 0 && sweets[0].complete && sweets[0].naturalWidth > 0,
      haloAnim: halo.animationName,
      btnText: document.querySelector('.ws-text').textContent
    });
  })()`));
  check('welcome görünür (yeni kullanıcı)', a1.welcomeVisible);
  check('tatlı görselleri: ' + a1.sweetCount + ' adet, yüklü', a1.sweetCount === 4 && a1.sweetLoaded);
  check('altın hale animasyonu: ' + a1.haloAnim, a1.haloAnim === 'wcHalo');

  const shotA = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'welcome-sweets.png'), Buffer.from(shotA.result.data, 'base64'));

  /* tıkla → tanıtım gösterilmeli */
  await evalPage('document.getElementById("welcomeStart").click()');
  await sleep(1000);
  const a2 = JSON.parse(await evalPage(`(function(){
    return JSON.stringify({
      welcomeHidden: document.getElementById('welcomeScreen').classList.contains('hidden'),
      introShown: !document.getElementById('overlay').hidden,
      sessionFlag: sessionStorage.getItem('bcWelcome')
    });
  })()`));
  check('welcome kapandı', a2.welcomeHidden);
  check('tanıtım açıldı (ilk ziyaret)', a2.introShown);
  check('oturum bayrağı set edildi', a2.sessionFlag === '1');

  /* ============ SENARYO B: Aynı oturumda yenileme ============ */
  console.log('\nSENARYO B — Aynı oturumda yenileme (F5):');
  await send('Page.navigate', { url: 'about:blank' });
  await sleep(300);
  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(4000);

  const b1 = JSON.parse(await evalPage(`(function(){
    return JSON.stringify({
      welcomeHidden: document.getElementById('welcomeScreen').classList.contains('hidden')
    });
  })()`));
  check('yenilemede welcome ATLANIR (oyun devam eder)', b1.welcomeHidden);

  /* ============ SENARYO C: Yeni oturum (dönüş) ============ */
  console.log('\nSENARYO C — Yeni oturum (sekmeyi kapatıp aç):');
  await evalPage('sessionStorage.clear()'); /* yeni oturum simülasyonu */
  await send('Page.navigate', { url: 'about:blank' });
  await sleep(300);
  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(4000);

  const c1 = JSON.parse(await evalPage(`(function(){
    return JSON.stringify({
      welcomeVisible: !document.getElementById('welcomeScreen').classList.contains('hidden')
    });
  })()`));
  check('yeni oturumda welcome TEKRAR GÖRÜNÜR', c1.welcomeVisible);

  /* tıkla → tanıtım ATLANMALI (daha önce gördü) */
  await evalPage('document.getElementById("welcomeStart").click()');
  await sleep(800);
  const c2 = JSON.parse(await evalPage(`(function(){
    return JSON.stringify({
      welcomeHidden: document.getElementById('welcomeScreen').classList.contains('hidden'),
      introShown: !document.getElementById('overlay').hidden,
      mapVisible: !document.getElementById('mapScreen').hidden
    });
  })()`));
  check('welcome kapandı', c2.welcomeHidden);
  check('tanıtım ATLANDI (dönüş ziyaretçi)', !c2.introShown);
  check('harita görünür', c2.mapVisible);

  const shotC = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'welcome-return.png'), Buffer.from(shotC.result.data, 'base64'));

  /* ============ konsol ============ */
  console.log('\nKonsol:');
  check('hata yok', errors.length === 0);
  if (errors.length) console.log('  ' + errors.join('\n  '));

  /* ============ özet ============ */
  const pass = results.every(r => r.pass);
  console.log('\n════════════════════════════════');
  console.log(pass ? ' TÜM SENARYOLAR GEÇTİ ✓' : ' BAŞARISIZ ✗');
  console.log('════════════════════════════════');
  results.forEach(r => { if (!r.pass) console.log('  KALDI: ' + r.name); });

  ws.close(); child.kill(); server.close();
  process.exit(pass ? 0 : 1);
}

main().catch(e => { console.error(e); process.exit(1); });
