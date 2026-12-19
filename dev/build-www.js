/* ==========================================================================
   build-www.js — Capacitor için temiz web çıktısı üretir
   ---------------------------------------------------------------------------
   ios/App/App/public içine yalnızca uygulamanın gerçekten ihtiyaç duyduğu
   dosyalar kopyalanır. Kök dizini doğrudan webDir yapmak, node_modules ve
   ios/ klasörünün kendini kopyalamasına yol açacağı için bu adım şarttır.

   Kullanım:  node dev/build-www.js
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'www');

/* uygulamaya girecek üst düzey dosyalar */
const FILES = [
  'index.html',
  'privacy.html',
  'favicon.svg',
  'robots.txt',
  'ads.txt',
  'sitemap.xml',
  'manifest.webmanifest',
  'sw.js',
  'apple-touch-icon.png'
];

/* içeriği olduğu gibi kopyalanacak klasörler */
const DIRS = ['css', 'js', 'assets'];

/* yayına/uygulamaya girmeyecek dosyalar */
const SKIP = [/\.map$/, /\.DS_Store$/, /Thumbs\.db$/, /logo-master\.png$/, /logo-upload\.png$/];

/* uygulama paketine girmeyecek klasörler (mağaza görselleri, kaynak dosyalar) */
const SKIP_DIRS = ['appstore', 'catalog'];

function rmrf(p) {
  if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

function copyFile(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

function copyDir(from, to, rel) {
  if (!fs.existsSync(from)) return 0;
  let n = 0;
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (SKIP.some(re => re.test(entry.name))) continue;
    if (entry.isDirectory() && SKIP_DIRS.indexOf(entry.name) !== -1) {
      console.log('  · atlandı: ' + (rel ? rel + '/' : '') + entry.name + '/ (mağaza varlıkları)');
      continue;
    }
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) n += copyDir(src, dst, (rel ? rel + '/' : '') + entry.name);
    else { copyFile(src, dst); n++; }
  }
  return n;
}

function bytes(dir) {
  let total = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else total += fs.statSync(p).size;
    }
  })(dir);
  return total;
}

console.log('→ www/ temizleniyor');
rmrf(OUT);
fs.mkdirSync(OUT, { recursive: true });

let copied = 0;
for (const f of FILES) {
  const src = path.join(ROOT, f);
  if (!fs.existsSync(src)) {
    console.log('  · atlandı (yok): ' + f);
    continue;
  }
  copyFile(src, path.join(OUT, f));
  copied++;
  console.log('  ✓ ' + f);
}

for (const d of DIRS) {
  const n = copyDir(path.join(ROOT, d), path.join(OUT, d), d);
  copied += n;
  console.log('  ✓ ' + d + '/ (' + n + ' dosya)');
}

const total = bytes(OUT);
console.log('\n→ hazır: ' + copied + ' dosya, ' + (total / 1024 / 1024).toFixed(2) + ' MB');

/* ---- service worker sürümünü içerikten türet ----------------------------
   Böylece her yayında SW'nin önbelleği kendiliğinden yenilenir; eski
   js/css servis edilmesi imkânsız hale gelir. */
try {
  const swPath = path.join(OUT, 'sw.js');
  if (fs.existsSync(swPath)) {
    let sw = fs.readFileSync(swPath, 'utf8');
    const stamp = Date.now().toString(36).slice(-6);
    sw = sw.replace(/const VERSION = '[^']*';/, "const VERSION = 'baklava-" + stamp + "';");
    fs.writeFileSync(swPath, sw, 'utf8');
    console.log('  ✓ sw.js sürümü: baklava-' + stamp);
  }
} catch (e) {
  console.log('  ! sw.js sürümü güncellenemedi: ' + e.message);
}

console.log('  çıktı: ' + OUT);
