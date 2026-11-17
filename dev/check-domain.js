/* ==========================================================================
   Alan adı sağlık kontrolü
   ---------------------------------------------------------------------------
   DNS kayıtlarını, SSL'i ve yönlendirmeleri tek komutta denetler.

   Kullanım:
     node dev/check-domain.js
     node dev/check-domain.js baklavacrush.com
   ========================================================================== */
'use strict';

const dns = require('dns').promises;
const https = require('https');

const DOMAIN = process.argv[2] || 'baklavacrush.com';
const WWW = 'www.' + DOMAIN;

/* Vercel'in bu proje için beklediği değerler (API'den okundu) */
const WANT = {
  a: ['216.198.79.1', '64.29.17.1'],
  aAlt: ['76.76.21.21'],
  cname: ['af6b00eb82bc2338.vercel-dns-017.com', 'cname.vercel-dns.com']
};

let fails = 0;
const ok = m => console.log('  \x1b[32m✓\x1b[0m ' + m);
const bad = m => { fails++; console.log('  \x1b[31m✗\x1b[0m ' + m); };
const info = m => console.log('    ' + m);
const head = m => console.log('\n\x1b[1m' + m + '\x1b[0m');

function head1(path, host) {
  return new Promise(resolve => {
    const req = https.request({
      host: host || DOMAIN, port: 443, path, method: 'HEAD',
      timeout: 12000,
      headers: { 'User-Agent': 'baklava-domain-check/1.0' }
    }, r => {
      resolve({ status: r.statusCode, location: r.headers.location || null });
      r.resume();
    });
    req.on('error', e => resolve({ status: 'ERR', error: e.code || e.message }));
    req.on('timeout', () => { req.destroy(); resolve({ status: 'TIMEOUT' }); });
    req.end();
  });
}

(async () => {
  console.log('\n  Alan adı kontrolü: ' + DOMAIN + '\n  ' + '─'.repeat(50));

  /* ------------------------------------------------------------ 1. DNS A */
  head('1) A kayıtları (apex)');
  let a = [];
  try {
    a = (await dns.resolve4(DOMAIN)).sort();
  } catch (e) {
    bad('A kaydı okunamadı: ' + e.code);
  }
  if (a.length) {
    info('bulunan: ' + a.join(', '));
    const hit = a.some(ip => WANT.a.includes(ip));
    const hitAlt = a.some(ip => WANT.aAlt.includes(ip));
    if (hit) ok('Vercel A kaydı doğru');
    else if (hitAlt) ok('Vercel A kaydı doğru (yedek IP)');
    else bad('Vercel IP\'si yok — beklenen: ' + WANT.a.join(', '));
    if (a.length === 1 && WANT.a.includes(a[0])) {
      info('ikinci A kaydı (64.29.17.1) eksik — tek IP ile de çalışır');
    }
  }

  /* -------------------------------------------------------- 2. DNS CNAME */
  head('2) CNAME (www)');
  let cname = [];
  try {
    cname = await dns.resolveCname(WWW);
  } catch (e) {
    info('CNAME yok (' + e.code + ') — A kaydı olabilir');
  }
  if (cname.length) {
    info('bulunan: ' + cname.join(', '));
    const hit = cname.some(c => WANT.cname.some(w =>
      c.toLowerCase().replace(/\.$/, '') === w.toLowerCase()));
    if (hit) ok('www Vercel CNAME\'ine bakıyor');
    else bad('www yanlış hedefe bakıyor — beklenen: ' + WANT.cname[0]);
  } else {
    try {
      const wa = await dns.resolve4(WWW);
      info('www A kaydı: ' + wa.join(', '));
      if (wa.some(ip => WANT.a.includes(ip) || WANT.aAlt.includes(ip))) {
        ok('www doğrudan Vercel IP\'sine bakıyor');
      } else {
        bad('www Vercel\'e bakmıyor');
      }
    } catch (e) {
      bad('www kaydı çözümlenemedi: ' + e.code);
    }
  }

  /* ------------------------------------------------------------ 3. HTTPS */
  head('3) HTTPS (www — birincil)');
  const www = await head1('/', WWW);
  if (www.status === 200) ok('https://' + WWW + ' → 200');
  else if (www.status === 'ERR' || www.status === 'TIMEOUT') bad('https://' + WWW + ' → ' + www.status);
  else bad('https://' + WWW + ' → ' + www.status);

  /* -------------------------------------------------------- 4. yönlendirme */
  head('4) Apex → www yönlendirmesi');
  const apex = await head1('/', DOMAIN);
  if (apex.status === 308 || apex.status === 301 || apex.status === 302 || apex.status === 307) {
    const target = (apex.location || '').replace(/^https?:\/\//, '').split('/')[0];
    if (target === WWW) ok('apex → ' + apex.location + ' (' + apex.status + ')');
    else bad('yönlendirme ' + target + '\'e gidiyor, ' + WWW + ' olmalı');
  } else if (apex.status === 200) {
    bad('apex doğrudan 200 dönüyor — yönlendirme yok');
  } else {
    bad('apex → ' + apex.status + (apex.error ? ' ' + apex.error : ''));
  }

  /* ------------------------------------------------------------- 5. içerik */
  head('5) İçerik');
  if (www.status === 200) {
    const body = await new Promise(resolve => {
      https.get({ host: WWW, path: '/', timeout: 12000 }, r => {
        let b = [];
        r.on('data', d => b.push(d));
        r.on('end', () => resolve(Buffer.concat(b).toString('utf8')));
      }).on('error', () => resolve(''));
    });
    if (body.includes('Baklava Crush')) ok('oyun sayfası servis ediliyor');
    else bad('sayfa içeriği beklenmedik');

    const canon = (body.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
    if (canon) {
      const canonHost = canon.replace(/^https?:\/\//, '').split('/')[0];
      if (canonHost === WWW) ok('canonical = ' + canonHost);
      else bad('canonical = ' + canonHost + ' (' + WWW + ' olmalı)');
    }
  } else {
    info('www açılmadığı için atlandı');
  }

  /* --------------------------------------------------------------- özet */
  console.log('\n  ' + '─'.repeat(50));
  if (fails) {
    console.log('\x1b[31m' + fails + ' sorun\x1b[0m — DOMAIN.md adımlarını kontrol et.');
    process.exit(1);
  }
  console.log('\x1b[32mHer şey yolunda.\x1b[0m');
  console.log('  → https://' + WWW);
})();
