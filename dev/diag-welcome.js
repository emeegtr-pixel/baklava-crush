/* seenWelcome kayıt sorununu teşhis et */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = process.env.LOCALAPPDATA + '/Temp/opencode';
const port = 9410;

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
    '--user-data-dir=' + path.join(OUT, 'cdp-diag-' + port),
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

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 2, mobile: true });

  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(1500);
  await send('Runtime.evaluate', { expression: 'localStorage.clear()' });
  await send('Page.navigate', { url: 'about:blank' });
  await sleep(300);
  await send('Page.navigate', { url: 'http://127.0.0.1:8793/index.html' });
  await sleep(4000);

  /* tıklamadan ÖNCE durum */
  let r = await send('Runtime.evaluate', {
    expression: `(function(){
      var raw = localStorage.getItem('baklavaCrash.v2');
      return JSON.stringify({
        beforeClick: {
          raw: raw ? raw.slice(0, 120) : 'null',
          stateSeenWelcome: window.Baklava && window.Baklava.state ? window.Baklava.state.seenWelcome : 'Baklava yok'
        }
      });
    })()`,
    returnByValue: true
  });
  console.log('ONCE:', r.result.result.value);

  /* tıkla */
  await send('Runtime.evaluate', { expression: 'document.getElementById("welcomeStart").click()' });
  await sleep(800);

  /* tıklamadan SONRA durum */
  r = await send('Runtime.evaluate', {
    expression: `(function(){
      var raw = localStorage.getItem('baklavaCrash.v2');
      var d = raw ? JSON.parse(raw) : {};
      return JSON.stringify({
        afterClick: {
          seenWelcome: d.seenWelcome,
          seenIntro: d.seenIntro,
          rawSlice: raw ? raw.slice(0, 200) : 'null'
        }
      });
    })()`,
    returnByValue: true
  });
  console.log('SONRA:', r.result.result.value);

  ws.close(); child.kill(); server.close();
}

main().catch(e => { console.error(e); process.exit(1); });
