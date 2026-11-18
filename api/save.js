/* ==========================================================================
   /api/save — Baklava Crush bulut kayıt ucu (Vercel Serverless Function)
   ---------------------------------------------------------------------------
   Depo: Upstash Redis (REST). Gerekli ortam değişkenleri:
     UPSTASH_REDIS_REST_URL
     UPSTASH_REDIS_REST_TOKEN

   Tanımlı değilse 503 döner; oyun yerel kayda düşer (bozulma olmaz).

   Uçlar:
     GET  ?action=load&id=<playerId>      → { ok, snapshot }
     POST ?action=save&id=<playerId>      → { ok, code }
     GET  ?action=resolve&code=<CODE>     → { ok, id, name }

   Kimlik modeli: playerId istemcide üretilen 32 haneli rastgele anahtardır
   (parola yok). Kısa "oyun kodu" (8 hane) ikinci cihazda hesaba bağlanmak
   için sunucuda playerId'ye eşlenir.
   ========================================================================== */

const SAVE_PREFIX = 'baklava:save:';
const CODE_PREFIX = 'baklava:code:';
const MAX_BYTES = 200 * 1024;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; /* karışan harfler yok */

const URL_ = process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

function configured() {
  return !!(URL_ && TOKEN);
}

async function redis(command) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + TOKEN,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(command)
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error('redis ' + r.status + ' ' + t.slice(0, 100));
  }
  const j = await r.json();
  return j.result;
}

async function get(key) {
  const v = await redis(['GET', key]);
  if (v == null) return null;
  try { return JSON.parse(v); } catch (e) { return null; }
}

async function set(key, value) {
  await redis(['SET', key, JSON.stringify(value)]);
}

function makeCode() {
  let out = '';
  const bytes = new Uint8Array(8);
  if (globalThis.crypto && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 8; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  for (let i = 0; i < 8; i++) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return out;
}

function validId(id) {
  return typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);
}

function validCode(code) {
  return typeof code === 'string' && /^[A-Z0-9]{6,12}$/.test(code);
}

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

/* --------------------------------------------------------------------------
   CORS — iOS/Android uygulaması WebView'i kapacitor://localhost kaynağından
   istek atar; tarayıcılar bu isteği çapraz kaynak sayar. Yalnızca kendi
   kaynaklarımıza izin verilir (joker karakter YOK).
   -------------------------------------------------------------------------- */
const ALLOWED_ORIGINS = [
  'https://www.baklavacrush.com',
  'https://baklavacrush.com',
  'https://baklava-crush.vercel.app',
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost:8765',
  'http://localhost:3000'
];

function applyCors(req, res) {
  const origin = req.headers.origin || '';
  if (ALLOWED_ORIGINS.indexOf(origin) !== -1) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
}

module.exports = async function handler(req, res) {
  applyCors(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (!configured()) {
    json(res, 503, {
      ok: false,
      error: 'Bulut kayıt sunucusu yapılandırılmadı (UPSTASH_REDIS_REST_URL/TOKEN).'
    });
    return;
  }

  const url = new URL(req.url, 'http://local');
  const action = url.searchParams.get('action') || '';
  const id = url.searchParams.get('id') || '';

  try {
    /* ---------------------------------------------------------- resolve */
    if (action === 'resolve') {
      const code = (url.searchParams.get('code') || '').toUpperCase();
      if (!validCode(code)) { json(res, 400, { ok: false, error: 'Geçersiz kod' }); return; }
      const rec = await get(CODE_PREFIX + code);
      if (!rec || !rec.id) { json(res, 404, { ok: false, error: 'Kod bulunamadı' }); return; }
      json(res, 200, { ok: true, id: rec.id, name: rec.name || '', createdAt: rec.createdAt || 0 });
      return;
    }

    if (!validId(id)) {
      json(res, 400, { ok: false, error: 'Geçersiz oyuncu kimliği' });
      return;
    }

    /* ------------------------------------------------------------- load */
    if (req.method === 'GET' && action === 'load') {
      const snap = await get(SAVE_PREFIX + id);
      const codeRec = await get('baklava:idcode:' + id);
      json(res, 200, { ok: true, snapshot: snap, code: codeRec && codeRec.code ? codeRec.code : '' });
      return;
    }

    /* ------------------------------------------------------------- save */
    if (req.method === 'POST' && action === 'save') {
      let body = '';
      for await (const chunk of req) body += chunk;
      if (!body) { json(res, 400, { ok: false, error: 'Gövde boş' }); return; }
      if (Buffer.byteLength(body, 'utf8') > MAX_BYTES) {
        json(res, 413, { ok: false, error: 'Kayıt çok büyük' });
        return;
      }

      let payload;
      try { payload = JSON.parse(body); } catch (e) {
        json(res, 400, { ok: false, error: 'Geçersiz JSON' });
        return;
      }

      const snap = payload && payload.snapshot;
      if (!snap || typeof snap !== 'object' || !snap.data) {
        json(res, 400, { ok: false, error: 'snapshot eksik' });
        return;
      }

      snap.savedAt = snap.savedAt || Date.now();
      snap.player = { id: id, name: (payload.player && payload.player.name) || '' };

      await set(SAVE_PREFIX + id, snap);

      /* oyun kodu: ilk kayıtta üret, sonra kalıcı */
      let rec = await get('baklava:idcode:' + id);
      if (!rec || !rec.code) {
        let code = makeCode();
        /* çakışma ihtimali düşük; bir kez yeniden dene */
        const taken = await get(CODE_PREFIX + code);
        if (taken) code = makeCode();
        rec = { code: code, name: snap.player.name || '', createdAt: Date.now() };
        await set(CODE_PREFIX + code, { id: id, name: rec.name, createdAt: rec.createdAt });
        await set('baklava:idcode:' + id, rec);
      }

      json(res, 200, { ok: true, code: rec.code, savedAt: snap.savedAt });
      return;
    }

    json(res, 405, { ok: false, error: 'Desteklenmeyen istek' });
  } catch (err) {
    json(res, 500, { ok: false, error: String(err && err.message || err).slice(0, 200) });
  }
};
