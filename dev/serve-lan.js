/* ==========================================================================
   Baklava Crush — ANDROID / TELEFON TEST SUNUCUSU
   ---------------------------------------------------------------------------
   Aynı Wi-Fi'deki telefondan oyunu açar. APK, Android Studio veya kablo
   gerekmez.

   İKİ MOD
     http  (varsayılan)  : hızlı oyun testi. Servis çalışanı ve "Ana ekrana
                           ekle" ÇALIŞMAZ (tarayıcı güvenli bağlam ister).
     https (--https)     : gerçek PWA testi. Kendinden imzalı sertifika
                           üretilir; telefonda bir kez "Gelişmiş → Devam et"
                           dersiniz, sonra kurulum + çevrimdışı çalışır.

   Kullanım:
     node dev/serve-lan.js                  → http://<ip>:8788
     node dev/serve-lan.js --https          → https://<ip>:8443
     node dev/serve-lan.js 9000             → başka port
     node dev/serve-lan.js --https 9443

   Windows güvenlik duvarı ilk çalıştırmada sorabilir → "Özel ağlara izin
   ver". Aksi hâlde telefon bağlanamaz.
   ========================================================================== */
'use strict';

const fs = require('fs');
const http = require('http');
const https = require('https');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const CERT_DIR = path.join(__dirname, '.certs');

const args = process.argv.slice(2);
const USE_HTTPS = args.includes('--https');
const portArg = args.find(a => /^\d+$/.test(a));
const PORT = Number(portArg || process.env.PORT || (USE_HTTPS ? 8443 : 8788));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.woff2': 'font/woff2'
};

function lanAddresses() {
  const out = [];
  const ifaces = os.networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const net of ifaces[name] || []) {
      if (net.family === 'IPv4' && !net.internal) out.push({ name, address: net.address });
    }
  }
  return out;
}

/* ---------------------------------------------------- kendinden imzalı sertifika */
function findOpenssl() {
  for (const c of ['openssl', 'openssl.exe']) {
    try { execFileSync(c, ['version'], { stdio: 'pipe' }); return c; } catch (e) {}
  }
  /* Git for Windows ile gelen openssl (bu makinede mevcut) */
  const candidates = [
    'C:\\Program Files\\Git\\usr\\bin\\openssl.exe',
    'C:\\Program Files\\Git\\mingw64\\bin\\openssl.exe',
    'C:\\Program Files (x86)\\Git\\usr\\bin\\openssl.exe',
    '/usr/bin/openssl',
    '/usr/local/bin/openssl'
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      try { execFileSync(c, ['version'], { stdio: 'pipe' }); return c; } catch (e) {}
    }
  }
  return null;
}

function ensureCert() {
  const key = path.join(CERT_DIR, 'key.pem');
  const crt = path.join(CERT_DIR, 'cert.pem');
  if (fs.existsSync(key) && fs.existsSync(crt)) {
    return { key: fs.readFileSync(key), cert: fs.readFileSync(crt), fresh: false };
  }

  const openssl = findOpenssl();
  if (!openssl) {
    throw new Error(
      'OpenSSL bulunamadı.\n' +
      '  HTTPS yerel test için OpenSSL gerekir. Seçenekler:\n' +
      '   1) Git for Windows kur (openssl ile birlikte gelir)\n' +
      '   2) HTTPS canlı siteyi kullan: https://www.baklavacrush.com\n' +
      '   3) Sertifikayı elle dev/.certs/key.pem + cert.pem olarak koy');
  }

  fs.mkdirSync(CERT_DIR, { recursive: true });

  const hosts = ['127.0.0.1', 'localhost'].concat(lanAddresses().map(i => i.address));
  const san = hosts.map(h => (/^\d/.test(h) ? 'IP:' + h : 'DNS:' + h)).join(',');

  const cnf = path.join(CERT_DIR, 'openssl.cnf');
  fs.writeFileSync(cnf, [
    '[req]',
    'distinguished_name = dn',
    'x509_extensions = v3',
    'prompt = no',
    '[dn]',
    'CN = Baklava Crush LAN Test',
    'O = Baklava Crush',
    '[v3]',
    'basicConstraints = CA:TRUE',
    'keyUsage = digitalSignature, keyEncipherment, keyCertSign',
    'extendedKeyUsage = serverAuth',
    'subjectAltName = ' + san
  ].join('\n'), 'utf8');

  try {
    execFileSync(openssl, [
      'req', '-x509', '-newkey', 'rsa:2048', '-nodes',
      '-keyout', key, '-out', crt,
      '-days', '730',
      '-config', cnf
    ], { stdio: 'pipe' });
  } finally {
    fs.rmSync(cnf, { force: true });
  }

  return { key: fs.readFileSync(key), cert: fs.readFileSync(crt), fresh: true };
}

/* ------------------------------------------------------------------ sunucu */
function handler(req, res) {
  let rel;
  try {
    rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch (e) {
    res.writeHead(400); res.end('Bad request'); return;
  }

  if (rel === '/' || rel === '') rel = '/index.html';

  let file = path.join(ROOT, rel);
  if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html';

  if (!path.resolve(file).startsWith(path.resolve(ROOT))) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 — ' + rel);
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store, must-revalidate',
      'Service-Worker-Allowed': '/'
    });
    res.end(buf);
  });
}

function banner(scheme) {
  const ips = lanAddresses();
  console.log('');
  console.log('  Baklava Crush — telefon test sunucusu  (' + scheme + ')');
  console.log('  ' + '─'.repeat(56));
  console.log('  Bu bilgisayar : ' + scheme + '://localhost:' + PORT);
  if (ips.length) {
    ips.forEach(ip => {
      console.log('  Telefon (LAN) : ' + scheme + '://' + ip.address + ':' + PORT + '   [' + ip.name + ']');
    });
  } else {
    console.log('  ! LAN IP bulunamadı — Wi-Fi bağlı mı?');
  }
  console.log('  ' + '─'.repeat(56));
  if (scheme === 'https') {
    console.log('  Telefonda: adresi aç → "Gelişmiş" → "Devam et" → oyna');
    console.log('  Kurulum   : Chrome menü → "Ana ekrana ekle" → gerçek uygulama');
    console.log('  Çevrimdışı: internet olmadan da açılır (servis çalışanı aktif)');
  } else {
    console.log('  Telefonda: Chrome → adresi yaz → oyna');
    console.log('  Not: HTTP modunda "Ana ekrana ekle" PWA olarak çalışmaz.');
    console.log('  Gerçek kurulum testi için: node dev/serve-lan.js --https');
  }
  console.log('  Durdurmak için: CTRL+C');
  console.log('');
}

if (USE_HTTPS) {
  let creds;
  try {
    creds = ensureCert();
  } catch (e) {
    console.error('HTTPS başlatılamadı: ' + e.message);
    process.exit(1);
  }
  if (creds.fresh) console.log('  kendinden imzalı sertifika üretildi → dev/.certs/');
  https.createServer({ key: creds.key, cert: creds.cert }, handler)
    .listen(PORT, '0.0.0.0', () => banner('https'));
} else {
  http.createServer(handler).listen(PORT, '0.0.0.0', () => banner('http'));
}
