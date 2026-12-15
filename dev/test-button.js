/* Buton durumu geçişini doğrula: is-waiting → hazır */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = process.env.LOCALAPPDATA + '/Temp/opencode';
const port = 9520 + Math.floor(Math.random() * 30);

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

async function main() {
  await new Promise(r => server.listen(8793, r));
  const child = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--remote-debugging-port=' + port,
    '--user-data-dir=' + path.join(OUT, 'cdp-btn-' + port),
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
  ws.addEventListener('message', ev => {
    const msg = JSON.parse(ev.data);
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

  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(1200);
  await send('Runtime.evaluate', { expression: 'localStorage.clear()' });
  await send('Page.navigate', { url: 'about:blank' });
  await sleep(300);

  /* erken yüklemeyi yakalamak için hemen git */
  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(700);

  /* erken durum: buton muhtemelen hala beklemede */
  const early = JSON.parse(await evalPage(`(function(){
    var btn = document.getElementById('welcomeStart');
    var lbl = btn ? btn.querySelector('.ws-text') : null;
    return JSON.stringify({
      disabled: btn ? btn.disabled : null,
      waiting: btn ? btn.classList.contains('is-waiting') : null,
      text: lbl ? lbl.textContent : null,
      spinnerVisible: btn ? getComputedStyle(btn.querySelector('.ws-spinner')).display !== 'none' : null
    });
  })()`));
  console.log('Erken (0.7s):', JSON.stringify(early));

  /* oyun tamamen yüklendikten sonra */
  await sleep(3500);
  const late = JSON.parse(await evalPage(`(function(){
    var btn = document.getElementById('welcomeStart');
    var lbl = btn ? btn.querySelector('.ws-text') : null;
    return JSON.stringify({
      disabled: btn ? btn.disabled : null,
      waiting: btn ? btn.classList.contains('is-waiting') : null,
      text: lbl ? lbl.textContent : null,
      spinnerVisible: btn ? getComputedStyle(btn.querySelector('.ws-spinner')).display !== 'none' : null
    });
  })()`));
  console.log('Geç   (4.2s):', JSON.stringify(late));

  /* animasyon durumları */
  const anim = JSON.parse(await evalPage(`(function(){
    var logo = document.querySelector('.welcome-logo');
    var title = document.querySelector('.welcome-title');
    var decors = document.querySelectorAll('.wd').length;
    return JSON.stringify({
      logoOpacity: logo ? getComputedStyle(logo).opacity : null,
      logoAnim: logo ? getComputedStyle(logo).animationName : null,
      titleOpacity: title ? getComputedStyle(title).opacity : null,
      decorCount: decors,
      btnShine: getComputedStyle(document.querySelector('.welcome-start'), '::after') !== null
    });
  })()`));
  console.log('Animasyon:', JSON.stringify(anim));

  const ok = !late.disabled && !late.waiting && late.text === 'Oyuna Başla'
    && anim.logoOpacity === '1' && anim.titleOpacity === '1' && anim.decorCount === 8;
  console.log(ok ? '\nBUTON DURUM GEÇİŞİ ✓' : '\nSORUN VAR ✗');

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'welcome-premium.png'), Buffer.from(shot.result.data, 'base64'));
  console.log('Ekran görüntüsü: welcome-premium.png');

  ws.close(); child.kill(); server.close();
  process.exit(ok ? 0 : 1);
}

main().catch(e => { console.error(e); process.exit(1); });
