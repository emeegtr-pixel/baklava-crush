/* ==========================================================================
   Yerel geliştirme sunucusu — Baklava Crush
   ---------------------------------------------------------------------------
   Statik dosyaları servis eder + /api/save ucunu bellekte taklit eder.
   Böylece bulut kayıt akışını Mac/Vercel olmadan test edebilirsin.

   Kullanım:
     node dev/server.js            (varsayılan port 8765)
     node dev/server.js 9000
   ========================================================================== */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.argv[2] || process.env.PORT || 8765);

/* bellek içi depo (sunucu kapanınca sıfırlanır — test için yeterli) */
const saves = new Map();
const codes = new Map();
const idCodes = new Map();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode() {
  let o = '';
  for (let i = 0; i < 8; i++) o += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return o;
}

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
  });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => {
      data += c;
      if (data.length > 300 * 1024) { reject(new Error('too large')); req.destroy(); }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

async function handleApi(req, res, url) {
  if (req.method === 'OPTIONS') { json(res, 204, {}); return true; }
  if (url.pathname !== '/api/save') return false;

  const action = url.searchParams.get('action') || '';
  const id = url.searchParams.get('id') || '';

  if (action === 'resolve') {
    const code = (url.searchParams.get('code') || '').toUpperCase();
    const rec = codes.get(code);
    if (!rec) { json(res, 404, { ok: false, error: 'Kod bulunamadı' }); return true; }
    json(res, 200, { ok: true, id: rec.id, name: rec.name, createdAt: rec.createdAt });
    return true;
  }

  if (!/^[a-f0-9]{32}$/.test(id)) {
    json(res, 400, { ok: false, error: 'Geçersiz oyuncu kimliği' });
    return true;
  }

  if (req.method === 'GET' && action === 'load') {
    json(res, 200, {
      ok: true,
      snapshot: saves.get(id) || null,
      code: (idCodes.get(id) || {}).code || ''
    });
    return true;
  }

  if (req.method === 'POST' && action === 'save') {
    try {
      const body = await readBody(req);
      const payload = JSON.parse(body || '{}');
      const snap = payload.snapshot;
      if (!snap || !snap.data) { json(res, 400, { ok: false, error: 'snapshot eksik' }); return true; }
      snap.savedAt = snap.savedAt || Date.now();
      snap.player = { id, name: (payload.player && payload.player.name) || '' };
      saves.set(id, snap);

      let rec = idCodes.get(id);
      if (!rec) {
        let code = makeCode();
        while (codes.has(code)) code = makeCode();
        rec = { code, name: snap.player.name, createdAt: Date.now() };
        codes.set(code, { id, name: rec.name, createdAt: rec.createdAt });
        idCodes.set(id, rec);
      }
      json(res, 200, { ok: true, code: rec.code, savedAt: snap.savedAt });
    } catch (e) {
      json(res, 400, { ok: false, error: String(e.message) });
    }
    return true;
  }

  json(res, 405, { ok: false, error: 'Desteklenmeyen istek' });
  return true;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1:' + PORT);

  try {
    if (await handleApi(req, res, url)) return;
  } catch (e) {
    json(res, 500, { ok: false, error: String(e.message) });
    return;
  }

  /* statik dosya */
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';

  /* cleanUrls: /privacy → /privacy.html */
  let file = path.join(ROOT, rel);
  if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html';

  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }

  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 — ' + rel);
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(buf);
  });
});

server.listen(PORT, () => {
  console.log('Baklava Crush dev sunucusu: http://127.0.0.1:' + PORT);
  console.log('  /api/save  → bellek içi bulut kayıt (test)');
  console.log('  CTRL+C ile durdur');
});
