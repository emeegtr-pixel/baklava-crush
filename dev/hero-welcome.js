/*
 * dev/hero-welcome.js
 * Logoyu gerçek kahraman yapar:
 *  - Başlık KALDIRILIR (logonun içinde zaten "Baklava Crush" yazıyor — iki kez göstermek redundant)
 *  - Logo %48 daha BÜYÜK: clamp(200px, 68vw, 340px)
 *  - Fon daha sakin (üst örtü artırıldı — logo öne çıksın)
 *  - Süzülen tatlı 6 → 4 (daha az görsel gürültü)
 *  - Animasyon zamanlaması yeni düzene uyarlandı
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

function read(f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); }
function write(f, s) { fs.writeFileSync(path.join(ROOT, f), s, 'utf8'); console.log('  ✓ ' + f); }
function must(cond, msg) { if (!cond) { console.error('  ✗ ' + msg); process.exit(1); } }

/* ============================================================ 1) index.html */
console.log('1) index.html — başlığı kaldır, tatlıları azalt');
let html = read('index.html');

/* başlık satırını kaldır (logonun içinde zaten var) */
const oldTitle = '    <h1 class="welcome-title">Baklava Crush</h1>\n';
must(html.includes(oldTitle), 'index.html: başlık satırı bulunamadı');
html = html.replace(oldTitle, '');

/* 6 tatlıdan 4'üne in (daha az gürültü, daha çok logo) */
const oldSweets = [
  '    <span class="wd wd-5"><img src="assets/sweets/revani.png" alt=""></span>',
  '    <span class="wd wd-6"><img src="assets/sweets/kestane.png" alt=""></span>'
].join('\n');
must(html.includes(oldSweets), 'index.html: 5-6 tatlı bulunamadı');
html = html.replace('\n' + oldSweets, '');

write('index.html', html);

/* ============================================================ 2) css/style.css */
console.log('2) css/style.css — logo büyüt, zamanlama ayarla');
let css = read('css/style.css');

/* --- 2a: logo boyutu — %48 büyüt --- */
const oldLogoW = '  width: clamp(150px, 46vw, 230px);';
const newLogoW = '  width: clamp(200px, 66vw, 330px);';
must(css.includes(oldLogoW), 'style.css: eski logo genişliği yok');
css = css.replace(oldLogoW, newLogoW);

/* --- 2b: başlık stillerini kaldır --- */
const titleStart = css.indexOf('.welcome-title {');
must(titleStart >= 0, 'style.css: .welcome-title yok');
const titleEnd = css.indexOf('}', css.indexOf('filter:', titleStart));
must(titleEnd >= 0, 'style.css: .welcome-title kapanışı yok');
css = css.slice(0, titleStart) + css.slice(titleEnd + 1);

/* --- 2c: tagline zamanlaması öne çekildi (başlık yok artık) --- */
css = css.replace(
  "  animation: wcRise .55s ease-out .55s forwards;\n}\n.welcome-tagline",
  "  animation: wcRise .55s ease-out .55s forwards;\n}\n.welcome-tagline"
);
/* tagline'ın kendi gecikmesini güncelle */
css = css.replace(
  '  animation: wcRise .55s ease-out .55s forwards;\n}\n@keyframes wcRise',
  '  animation: wcRise .55s ease-out .38s forwards;\n}\n@keyframes wcRise'
);

/* --- 2d: ornament ve buton gecikmelerini öne çek --- */
css = css.replace(
  '  animation: wcRise .55s ease-out .68s forwards;\n}\n.wo-line',
  '  animation: wcRise .55s ease-out .5s forwards;\n}\n.wo-line'
);
css = css.replace(
  '  animation: wcRise .55s ease-out .8s forwards;\n}',
  '  animation: wcRise .55s ease-out .62s forwards;\n}'
);
css = css.replace(
  '  animation: wcRise .55s ease-out .95s forwards;\n}',
  '  animation: wcRise .55s ease-out .76s forwards;\n}'
);

/* --- 2e: fon örtüsünü artır (logo öne çıksın) --- */
const oldOverlay = `    linear-gradient(180deg,
      rgba(253, 246, 236, .88) 0%,
      rgba(253, 246, 236, .55) 34%,
      rgba(250, 238, 210, .62) 62%,
      rgba(240, 222, 180, .82) 100%),`;
const newOverlay = `    linear-gradient(180deg,
      rgba(253, 246, 236, .93) 0%,
      rgba(253, 246, 236, .72) 34%,
      rgba(250, 238, 210, .78) 62%,
      rgba(240, 222, 180, .9) 100%),`;
must(css.includes(oldOverlay), 'style.css: fon örtüsü bulunamadı');
css = css.replace(oldOverlay, newOverlay);

/* --- 2f: 5-6 tatlı stillerini kaldır --- */
const oldWd56 = `.wd-5 { bottom: 21%; left: 13%; width: 44px; animation-delay: 1.8s; animation-duration: 6s; }
.wd-6 { bottom: 12%; right: 15%; width: 48px; animation-delay: 2.7s; animation-duration: 5.2s; }`;
must(css.includes(oldWd56), 'style.css: wd-5/wd-6 bulunamadı');
css = css.replace(oldWd56, '');
css = css.replace('.wd-1, .wd-6 { width: 38px; }', '.wd-1 { width: 38px; }');

write('css/style.css', css);

/* ============================================================ doğrulama */
console.log('\nDoğrulama:');
const { execSync } = require('child_process');
try { execSync('node --check js/game.js', { cwd: ROOT, stdio: 'pipe' }); console.log('  ✓ game.js'); }
catch (e) { console.error('  ✗ game.js'); process.exit(1); }

const h = read('index.html');
must(!h.includes('welcome-title'), 'HTML: başlık hâlâ duruyor!');
must(!h.includes('revani.png'), 'HTML: 5. tatlı hâlâ duruyor!');
must(!h.includes('kestane.png'), 'HTML: 6. tatlı hâlâ duruyor!');
must(h.includes('logo-384.png'), 'HTML: logo yok!');

const c = read('css/style.css');
must(!c.includes('.welcome-title'), 'CSS: başlık stili hâlâ duruyor!');
must(c.includes('clamp(200px, 66vw, 330px)'), 'CSS: yeni logo boyutu yok!');
must(!c.includes('.wd-5'), 'CSS: wd-5 hâlâ duruyor!');
must(!c.includes('.wd-6 {'), 'CSS: wd-6 hâlâ duruyor!');

console.log('\nTamam — logo artık ekranın kahramanı.');
