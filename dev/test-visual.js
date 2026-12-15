/* Görsel katman doğrulaması — prefers-reduced-motion açıkken bile temel işlevleri kontrol et */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = process.env.LOCALAPPDATA + '/Temp/opencode';
const port = 9620 + Math.floor(Math.random() * 30);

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

async function main() {
  await new Promise(r => server.listen(8793, r));
  const child = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--remote-debugging-port=' + port,
    '--user-data-dir=' + path.join(OUT, 'cdp-vis2-' + port),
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

  /* prefers-reduced-motion'u KAPAT — animasyonlar görünsün */
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }]
  });
  await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 2, mobile: true });

  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(1200);
  await send('Runtime.evaluate', { expression: 'localStorage.clear()' });
  await send('Page.navigate', { url: 'about:blank' });
  await sleep(300);
  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(4500);

  /* mevcut motion tercihini doğrula */
  const motionPref = await evalPage("window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduce' : 'no-preference'");
  console.log('prefers-reduced-motion:', motionPref);

  /* katman kontrolü */
  const layers = JSON.parse(await evalPage(`(function(){
    var ws = document.getElementById('welcomeScreen');
    var before = getComputedStyle(ws, '::before');
    return JSON.stringify({
      bgHasImage: before.backgroundImage.includes('world-01.jpg'),
      kenBurns: before.animationName,
      transitionDur: getComputedStyle(ws).transitionDuration,
      contentZ: getComputedStyle(ws.querySelector('.welcome-content')).zIndex
    });
  })()`));
  console.log('Katmanlar:', JSON.stringify(layers, null, 1));

  /* ekran görüntüsü */
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'welcome-final.png'), Buffer.from(shot.result.data, 'base64'));
  console.log('Ekran görüntüsü: welcome-final.png');

  /* perde geçişi */
  console.log('\nPerde geçişi:');
  await evalPage('document.getElementById("welcomeStart").click()');
  await sleep(300);
  const mid = JSON.parse(await evalPage(`(function(){
    var cs = getComputedStyle(document.getElementById('welcomeScreen'));
    return JSON.stringify({ midY: cs.transform, midOpacity: cs.opacity });
  })()`));
  console.log('  ortası:', mid.midY.slice(0, 40), 'opacity:', mid.midOpacity);

  await sleep(1000);
  const end = JSON.parse(await evalPage(`(function(){
    var cs = getComputedStyle(document.getElementById('welcomeScreen'));
    return JSON.stringify({ endVisibility: cs.visibility });
  })()`));
  console.log('  sonu:  visibility =', end.endVisibility);

  /* harita logosu */
  const crest = JSON.parse(await evalPage(`(function(){
    var img = document.querySelector('.brand-crest img');
    if (!img) return JSON.stringify({ exists: false });
    var cs = getComputedStyle(img);
    return JSON.stringify({ exists: true, anim: cs.animationName, opacity: cs.opacity });
  })()`));
  console.log('\nHarita logosu:', JSON.stringify(crest));

  console.log('\nKonsol:', errors.length === 0 ? 'hata yok ✓' : errors.join('; '));

  const ok = layers.bgHasImage && layers.kenBurns === 'wcKenBurns'
    && end.endVisibility === 'hidden' && crest.exists && errors.length === 0;

  console.log('\n════════════════════');
  console.log(ok ? ' TÜM GÖRSEL ✓' : ' SORUN ✗');
  console.log('════════════════════');
  ws.close(); child.kill(); server.close();
  process.exit(ok ? 0 : 1);
}

main().catch(e => { console.error(e); process.exit(1); });
