/* ==========================================================================
   dev/appstore-shots.js — App Store ekran görüntülerini üretir
   ---------------------------------------------------------------------------
   Apple'ın zorunlu tuttuğu iki iPhone boyutu:
     • 6.9"  → 1320×2868  (iPhone 16 Pro Max sınıfı; 6.7" yerine de geçer)
     • 6.5"  → 1284×2778  (iPhone 11 Pro Max / XS Max)

   Görüntüler oyunun GERÇEK arayüzünden alınır (mockup değil): Chrome
   başsız modda istenen CSS ölçüsünde açılır, 3× ölçekte yakalanır.

   Kullanım:
     node dev/appstore-shots.js                (tüm boyutlar, tüm sahneler)
     node dev/appstore-shots.js --size=6.9     (tek boyut)
     node dev/appstore-shots.js --scene=map    (tek sahne)

   Çıktı: assets/appstore/shots/<boyut>/<sıra>-<sahne>.png
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'appstore', 'shots');
const PORT = Number(process.env.SHOT_PORT || 8791);

/* CSS ölçüsü × 3 = Apple'ın istediği piksel ölçüsü */
const SIZES = {
  '6.9': { css: [440, 956], px: [1320, 2868] },
  '6.5': { css: [428, 926], px: [1284, 2778] }
};

/* Sahneler — sıra App Store'da göründüğü sıradır */
const SCENES = [
  { id: '01-harita', mode: 'map', title: 'Saray Haritası' },
  { id: '02-bolum', mode: 'level', level: 12, title: 'Bölüm 12 · Baklava Sofrası' },
  { id: '03-engel', mode: 'level', level: 58, title: 'Şerbet Odası · engeller' },
  { id: '04-joker', mode: 'level', level: 132, title: 'Baklava Atölyesi · jokerler' },
  { id: '05-bolum-sonu', mode: 'win', level: 12, title: 'Bölüm sonu ödülü' },
  { id: '06-harita-6', mode: 'map', world: 6, u: 300, title: 'Sultan Sofrası' },
  { id: '07-gunluk-gorev', mode: 'quests', title: 'Günlük görevler' },
  { id: '08-yeni-hedef', mode: 'teach', level: 12, title: 'Yeni hedef tanıtımı' }
];

/* --------------------------------------------------------------- sunucu */
function startServer() {
  return new Promise((resolve, reject) => {
    const srv = spawn(process.execPath, [path.join(__dirname, 'server.js'), String(PORT)], {
      cwd: ROOT,
      stdio: 'ignore'
    });
    srv.on('error', reject);
    /* hazır olana kadar kısa aralıklarla dene */
    let tries = 0;
    (function check() {
      http.get({ host: '127.0.0.1', port: PORT, path: '/index.html' }, res => {
        res.resume();
        resolve(srv);
      }).on('error', () => {
        if (++tries > 40) { reject(new Error('sunucu açılmadı')); return; }
        setTimeout(check, 150);
      });
    })();
  });
}

/* ---------------------------------------------------------------- chrome */
function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  ].filter(Boolean);
  for (const c of candidates) if (fs.existsSync(c)) return c;
  throw new Error('Chrome/Edge bulunamadı — CHROME_PATH ortam değişkeni ver.');
}

function shoot(chrome, url, cssW, cssH, outFile, scale) {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=' + scale,
    '--window-size=' + cssW + ',' + cssH,
    '--force-color-profile=srgb',
    '--virtual-time-budget=9000',
    '--user-data-dir=' + path.join(require('os').tmpdir(), 'bc-shots-' + process.pid),
    '--screenshot=' + outFile,
    url
  ];
  execFileSync(chrome, args, { stdio: 'ignore', timeout: 120000 });
}

/* ------------------------------------------------------------------ main */
(async function main() {
  const argv = process.argv.slice(2);
  const pick = k => {
    const hit = argv.find(a => a.startsWith('--' + k + '='));
    return hit ? hit.split('=')[1] : null;
  };
  const onlySize = pick('size');
  const onlyScene = pick('scene');

  const chrome = findChrome();
  const server = await startServer();
  console.log('→ yerel sunucu: http://localhost:' + PORT);

  try {
    for (const [name, dim] of Object.entries(SIZES)) {
      if (onlySize && onlySize !== name) continue;
      const dir = path.join(OUT, name);
      fs.mkdirSync(dir, { recursive: true });

      for (const sc of SCENES) {
        if (onlyScene && sc.id.indexOf(onlyScene) === -1) continue;

        const q = '?m=' + sc.mode + '&native=1' + (sc.level ? '&n=' + sc.level : '') +
          (sc.world ? '&world=' + sc.world : '') + (sc.u ? '&u=' + sc.u : '');
        const url = 'http://localhost:' + PORT + '/dev/shot-ios.html' + q +
          '&w=' + dim.css[0] + '&h=' + dim.css[1];
        const file = path.join(dir, sc.id + '.png');

        console.log('  · ' + name + '" ' + sc.id);
        shoot(chrome, url, dim.css[0], dim.css[1], file, 3);

        const img = require('child_process')
          .execFileSync(process.execPath, ['-e', `
            const fs=require('fs');const b=fs.readFileSync(${JSON.stringify(file)});
            const w=b.readUInt32BE(16),h=b.readUInt32BE(20);
            process.stdout.write(w+'x'+h);
          `]).toString();
        const ok = img === dim.px[0] + 'x' + dim.px[1];
        console.log('    ' + (ok ? '✓' : '!') + ' ' + img +
          (ok ? '' : ' (beklenen ' + dim.px[0] + '×' + dim.px[1] + ')'));
      }
    }
    console.log('\n→ çıktı: ' + OUT);
  } finally {
    try { server.kill(); } catch (e) { /* yoksay */ }
  }
})().catch(err => {
  console.error('✗ ' + (err && err.message || err));
  process.exit(1);
});
