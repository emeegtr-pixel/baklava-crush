/*
 * dev/patch-welcome.js
 * Karşılama ekranını (logo ile ilk açılış) temiz ve eksiksiz kurar.
 * Çalışma: node dev/patch-welcome.js
 *
 * Yaptıkları:
 *  1) js/app.js   — welcomeScreen elementini kaydeder, seenWelcome state'i ekler
 *  2) js/game.js  — önceki kırılgan yamaları temizler, akışı baştan yazar
 *  3) index.html  — hidden sınıfı + lazy kaldırılır
 *  4) css/style.css — karşılama ekranı stilleri (bağlı dosyaya eklenir)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

function read(f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); }
function write(f, s) { fs.writeFileSync(path.join(ROOT, f), s, 'utf8'); console.log('  ✓ ' + f); }
function must(cond, msg) { if (!cond) { console.error('  ✗ ' + msg); process.exit(1); } }

/* ============================================================ 1) app.js */
console.log('1) js/app.js');
let app = read('js/app.js');

/* element kaydı */
if (!app.includes('welcomeScreen')) {
  const elAnchor = 'A.el.toast = A.$(\'toast\');';
  must(app.includes(elAnchor), 'app.js: toast anchor yok');
  app = app.replace(elAnchor, elAnchor + '\n    A.el.welcomeScreen = A.$(\'welcomeScreen\');');
}

/* state varsayılanı */
if (!app.includes('seenWelcome: false')) {
  const stAnchor = 'seenIntro: false,';
  must(app.includes(stAnchor), 'app.js: state anchor yok');
  app = app.replace(stAnchor, 'seenIntro: false,\n    seenWelcome: false,');
}

/* load: yerel kayıttan oku */
if (!app.includes('if (d.seenWelcome)')) {
  const ldAnchor = 'if (d.seenIntro) s.seenIntro = true;';
  must(app.includes(ldAnchor), 'app.js: load anchor yok');
  app = app.replace(ldAnchor, ldAnchor + '\n      if (d.seenWelcome) s.seenWelcome = true;');
}

/* save: yerel kayda yaz */
if (!app.includes('seenWelcome: s.seenWelcome')) {
  const svAnchor = 'seenIntro: s.seenIntro,';
  must(app.includes(svAnchor), 'app.js: save anchor yok');
  app = app.replace(svAnchor, 'seenIntro: s.seenIntro,\n        seenWelcome: s.seenWelcome,');
}
write('js/app.js', app);

/* ============================================================ 2) game.js */
console.log('2) js/game.js');
let game = read('js/game.js');

/* 2a) IIFE dışına sızmış ölü kodu temizle */
const iifeEnd = '})(window);';
const endIdx = game.indexOf(iifeEnd);
must(endIdx > 0, 'game.js: IIFE kapanışı yok');
game = game.slice(0, endIdx + iifeEnd.length) + '\n';

/* 2b) Eski yamalı init bloğunu temiz başa al.
      Yama, R.whenReady öncesi araya girmişti; orijinal akışı kur. */
const brokenStart = '/* Tatlı görselleri yüklenmeden harita/karolar boş görünmesin. */';
const brokenEnd = 'R.whenReady().then(function () {';
const bIdx = game.indexOf(brokenStart);
if (bIdx >= 0) {
  const rIdx = game.indexOf(brokenEnd, bIdx);
  must(rIdx > bIdx, 'game.js: broken block kapanışı yok');
  game = game.slice(0, bIdx) + brokenStart + '\n  ' + game.slice(rIdx);
}

/* 2c) seenIntro kontrolünü düzelt: welcome görüldüyse intro ayrı gösterilir */
game = game.replace(
  'if (!A.state.seenIntro) showIntro();',
  'if (!A.state.seenIntro && A.state.seenWelcome) showIntro();'
);

/* 2d) init içine bindWelcome çağrısı ekle */
const initCallAnchor = 'A.showScreen(\'map\');\n    A.updateChrome();';
must(game.includes(initCallAnchor), 'game.js: init anchor yok');
game = game.replace(initCallAnchor,
  initCallAnchor + '\n\n    /* Karşılama ekranı: ilk ziyarette logoyla açılır */\n    bindWelcome();');

/* 2e) bindWelcome fonksiyonunu init'ten önce ekle */
const fnAnchor = '  function init() {';
must(game.includes(fnAnchor), 'game.js: init() bulunamadı');
const welcomeFn = [
  '  /* ================================================================',
  '     KARŞILAMA EKRANI — logo ile ilk açılış',
  '     İlk ziyarette tam ekran logo gösterir; butonla kapanır ve',
  '     tanıtım penceresine geçer. Sonraki ziyaretlerde atlanır.',
  '     ================================================================ */',
  '  function bindWelcome() {',
  '    var ws = A.el.welcomeScreen;',
  '    var btn = document.getElementById(\'welcomeStart\');',
  '    if (!ws || !btn) return;',
  '',
  '    /* dönüş ziyaretinde ekran kapalı kalır */',
  '    if (A.state.seenWelcome) { ws.classList.add(\'hidden\'); return; }',
  '',
  '    /* ilk ziyaret: ekranı göster (HTML varsayılanı gizli) */',
  '    ws.classList.remove(\'hidden\');',
  '',
  '    btn.addEventListener(\'click\', function () {',
  '      ws.classList.add(\'hidden\');',
  '      A.state.seenWelcome = true;',
  '      A.save();',
  '      showIntro();',
  '    });',
  '  }',
  '',
  ''
].join('\n');
game = game.replace(fnAnchor, welcomeFn + fnAnchor);
write('js/game.js', game);

/* ============================================================ 3) index.html */
console.log('3) index.html');
let html = read('index.html');

/* hidden sınıfı ekle (dönüş ziyaretinde flaş yapmasın) ve lazy kaldır */
html = html.replace(
  '<div class="welcome-screen" id="welcomeScreen">',
  '<div class="welcome-screen hidden" id="welcomeScreen">'
);
html = html.replace(
  'width="192" height="192" loading="lazy">',
  'width="192" height="192" decoding="async">'
);
/* buton metnini daha standart yap */
html = html.replace('>Saray\'a Git</button>', '>Oyuna Başla</button>');
write('index.html', html);

/* ============================================================ 4) css/style.css */
console.log('4) css/style.css');
let css = read('css/style.css');
if (!css.includes('.welcome-screen')) {
  const cssBlock = [
    '',
    '/* ================================================================',
    '   KARŞILAMA EKRANI — ilk açılışta tam ekran logo',
    '   ================================================================ */',
    '.welcome-screen {',
    '  position: fixed;',
    '  inset: 0;',
    '  z-index: 200;',
    '  display: grid;',
    '  place-items: center;',
    '  background:',
    '    radial-gradient(90% 70% at 50% 28%, #fffdf7 0%, #fdf6ec 48%, #f2e0bd 100%);',
    '  transition: opacity .45s ease, visibility .45s ease;',
    '}',
    '.welcome-screen.hidden {',
    '  opacity: 0;',
    '  visibility: hidden;',
    '  pointer-events: none;',
    '}',
    '.welcome-content {',
    '  text-align: center;',
    '  padding: 24px;',
    '  max-width: 340px;',
    '}',
    '.welcome-logo {',
    '  width: clamp(140px, 40vw, 200px);',
    '  height: auto;',
    '  margin: 0 auto 4px;',
    '  display: block;',
    '  filter: drop-shadow(0 12px 24px rgba(120, 78, 24, .25));',
    '}',
    '.welcome-title {',
    '  margin: 0;',
    '  font-size: clamp(1.7rem, 6vw, 2.3rem);',
    '  letter-spacing: .02em;',
    '  line-height: 1.1;',
    '  background: linear-gradient(180deg, #f6e2a0 0%, #c9a227 42%, #8a6812 62%, #e8c766 100%);',
    '  -webkit-background-clip: text;',
    '  background-clip: text;',
    '  color: transparent;',
    '  filter: drop-shadow(0 1px 0 #fff) drop-shadow(0 2px 3px rgba(138, 104, 18, .22));',
    '}',
    '.welcome-tagline {',
    '  margin: 8px 0 22px;',
    '  font-size: .72rem;',
    '  letter-spacing: .18em;',
    '  text-transform: uppercase;',
    '  color: #8a7452;',
    '}',
    '.welcome-start {',
    '  display: inline-block;',
    '  padding: 14px 44px;',
    '  font-size: 1rem;',
    '  font-weight: 700;',
    '  letter-spacing: .04em;',
    '  color: #fff;',
    '  text-shadow: 0 1px 2px rgba(109, 58, 8, .45);',
    '  background: linear-gradient(180deg, #f7c948 0%, #e8a020 55%, #c97e10 100%);',
    '  border: none;',
    '  border-radius: 99px;',
    '  cursor: pointer;',
    '  box-shadow:',
    '    inset 0 1px 0 rgba(255, 255, 255, .55),',
    '    inset 0 -2px 4px rgba(138, 84, 8, .35),',
    '    0 6px 16px rgba(200, 140, 30, .38);',
    '  transition: transform .15s ease, box-shadow .15s ease, filter .15s ease;',
    '}',
    '.welcome-start:hover {',
    '  transform: translateY(-2px);',
    '  filter: brightness(1.06);',
    '  box-shadow:',
    '    inset 0 1px 0 rgba(255, 255, 255, .6),',
    '    inset 0 -2px 4px rgba(138, 84, 8, .35),',
    '    0 10px 22px rgba(200, 140, 30, .45);',
    '}',
    '.welcome-start:active { transform: translateY(0) scale(.97); }',
    '.welcome-start:focus-visible {',
    '  outline: 3px solid #c9a227;',
    '  outline-offset: 3px;',
    '}',
    ''
  ].join('\n');
  css = css.trimEnd() + '\n' + cssBlock;
  write('css/style.css', css);
} else {
  console.log('  · welcome stilleri zaten var');
}

/* ============================================================ doğrulama */
console.log('\nSözdizimi denetimi:');
const { execSync } = require('child_process');
try {
  execSync('node --check js/app.js', { cwd: ROOT, stdio: 'pipe' });
  console.log('  ✓ app.js sözdizimi geçerli');
} catch (e) { console.error('  ✗ app.js HATA'); process.exit(1); }
try {
  execSync('node --check js/game.js', { cwd: ROOT, stdio: 'pipe' });
  console.log('  ✓ game.js sözdizimi geçerli');
} catch (e) { console.error('  ✗ game.js HATA'); process.exit(1); }

const htmlCheck = read('index.html');
must(htmlCheck.includes('welcome-screen hidden'), 'index.html: hidden sınıfı yok');
must(htmlCheck.includes('assets/brand/logo-192.png'), 'index.html: logo yolu yok');
const cssCheck = read('css/style.css');
must(cssCheck.includes('.welcome-screen'), 'style.css: welcome stili yok');
must(cssCheck.includes('.welcome-screen.hidden'), 'style.css: hidden durumu yok');

console.log('\nTamam — tüm yamalar uygulandı ve doğrulandı.');
