/*
 * dev/upgrade-welcome.js
 * Karşılama ekranını premium düzeye çıkarır:
 *  - animasyonlu giriş (logo + başlık + buton sırayla yükselir)
 *  - süzülen altın/fıstık süslemeleri
 *  - parlama süpürmeli altın buton
 *  - oyun yüklenene kadar "Hazırlanıyor…" durumu
 * Çalışma: node dev/upgrade-welcome.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

function read(f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); }
function write(f, s) { fs.writeFileSync(path.join(ROOT, f), s, 'utf8'); console.log('  ✓ ' + f); }
function must(cond, msg) { if (!cond) { console.error('  ✗ ' + msg); process.exit(1); } }

/* ============================================================ 1) index.html */
console.log('1) index.html');
let html = read('index.html');

const oldBlock = [
  '<div class="welcome-screen hidden" id="welcomeScreen">',
  '  <div class="welcome-content">',
  '    <div class="welcome-logo">',
  '      <img src="assets/brand/logo-192.png" alt="Baklava Crush" width="192" height="192" decoding="async">',
  '    </div>',
  '    <h1 class="welcome-title">Baklava Crush</h1>',
  '    <p class="welcome-tagline">500 bölümlük Türk tatları match-3 bulmaca oyunu</p>',
  '    <button class="welcome-start" id="welcomeStart">Oyuna Başla</button>',
  '  </div>',
  '</div>'
].join('\n');

const newBlock = [
  '<div class="welcome-screen hidden" id="welcomeScreen" role="dialog" aria-label="Baklava Crush karşılama">',
  '  <div class="welcome-decor" aria-hidden="true">',
  '    <span class="wd wd-1">&#10022;</span>',
  '    <span class="wd wd-2">&#9670;</span>',
  '    <span class="wd wd-3">&#10022;</span>',
  '    <span class="wd wd-4">&#9679;</span>',
  '    <span class="wd wd-5">&#9670;</span>',
  '    <span class="wd wd-6">&#10022;</span>',
  '    <span class="wd wd-7">&#9679;</span>',
  '    <span class="wd wd-8">&#9670;</span>',
  '  </div>',
  '  <div class="welcome-content">',
  '    <div class="welcome-logo">',
  '      <img src="assets/brand/logo-384.png"',
  '           srcset="assets/brand/logo-192.png 192w, assets/brand/logo-384.png 384w"',
  '           sizes="(max-width: 420px) 58vw, 250px"',
  '           alt="Baklava Crush" width="384" height="384" decoding="async">',
  '    </div>',
  '    <h1 class="welcome-title">Baklava Crush</h1>',
  '    <p class="welcome-tagline">Sarayın Büyülü Lezzetleri</p>',
  '    <div class="welcome-ornament" aria-hidden="true">',
  '      <span class="wo-line"></span><span class="wo-gem"></span><span class="wo-line"></span>',
  '    </div>',
  '    <button class="welcome-start is-waiting" id="welcomeStart" disabled>',
  '      <span class="ws-spinner" aria-hidden="true"></span>',
  '      <span class="ws-text">Hazırlanıyor&hellip;</span>',
  '    </button>',
  '    <p class="welcome-foot">Ücretsiz &middot; Tarayıcıda çalışır &middot; Kurulum gerekmez</p>',
  '  </div>',
  '</div>'
].join('\n');

must(html.includes(oldBlock), 'index.html: eski welcome bloğu bulunamadı');
html = html.replace(oldBlock, newBlock);
write('index.html', html);

/* ============================================================ 2) css/style.css */
console.log('2) css/style.css');
let css = read('css/style.css');

/* eski welcome bloğunu bul ve sil */
const cssStart = css.indexOf('/* ================================================================\n   KARŞILAMA EKRANI');
must(cssStart >= 0, 'style.css: welcome bloğu başlangıcı yok');
const cssEndMarker = '.welcome-start:focus-visible {';
const cssEndIdx = css.indexOf(cssEndMarker, cssStart);
must(cssEndIdx >= 0, 'style.css: welcome bloğu sonu yok');
/* bloğun kapanış parantezini bul */
const closeIdx = css.indexOf('}', cssEndIdx);
must(closeIdx >= 0, 'style.css: kapanış yok');
css = css.slice(0, cssStart) + css.slice(closeIdx + 1);

/* yeni stiller */
const newCss = `
/* ================================================================
   KARŞILAMA EKRANI — ilk açılışta tam ekran logo (premium)
   ================================================================ */
.welcome-screen {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: grid;
  place-items: center;
  overflow: hidden;
  background:
    radial-gradient(95% 75% at 50% 22%, #fffdf7 0%, #fdf6ec 42%, #f3e3c0 78%, #ecd9ac 100%);
  transition: opacity .5s ease, visibility .5s ease;
}
.welcome-screen.hidden {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}

/* --- süzülen süslemeler -------------------------------------------- */
.welcome-decor {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.wd {
  position: absolute;
  font-size: 18px;
  line-height: 1;
  opacity: 0;
  animation: wdFloat 5.2s ease-in-out infinite;
}
.wd-1 { top: 12%; left: 12%; color: #c9a227; animation-delay: .3s; font-size: 15px; }
.wd-2 { top: 22%; right: 14%; color: #d4af37; animation-delay: 1.2s; }
.wd-3 { top: 46%; left: 7%;  color: #7fae2e; animation-delay: 2.1s; font-size: 13px; }
.wd-4 { top: 58%; right: 9%; color: #b08a34; animation-delay: .8s; font-size: 12px; }
.wd-5 { bottom: 22%; left: 16%; color: #c9a227; animation-delay: 1.7s; }
.wd-6 { bottom: 14%; right: 18%; color: #7fae2e; animation-delay: 2.6s; font-size: 14px; }
.wd-7 { top: 34%; left: 22%; color: #d4af37; animation-delay: 3.1s; font-size: 11px; }
.wd-8 { bottom: 34%; right: 24%; color: #b08a34; animation-delay: 1.4s; font-size: 13px; }
@keyframes wdFloat {
  0%, 100% { transform: translateY(0) rotate(0deg); opacity: .35; }
  50%      { transform: translateY(-14px) rotate(12deg); opacity: .7; }
}

/* --- içerik --------------------------------------------------------- */
.welcome-content {
  position: relative;
  text-align: center;
  padding: 24px;
  max-width: 360px;
}
.welcome-logo {
  width: clamp(150px, 46vw, 230px);
  height: auto;
  margin: 0 auto 2px;
  display: block;
  opacity: 0;
  animation: wcLogoIn .8s cubic-bezier(.22,1.2,.36,1) .1s forwards;
  filter: drop-shadow(0 14px 28px rgba(120, 78, 24, .28));
}
@keyframes wcLogoIn {
  0%   { opacity: 0; transform: scale(.5) translateY(26px); }
  65%  { opacity: 1; transform: scale(1.05) translateY(0); }
  100% { opacity: 1; transform: scale(1); }
}
.welcome-title {
  margin: 0;
  font-size: clamp(1.75rem, 6.4vw, 2.4rem);
  letter-spacing: .02em;
  line-height: 1.08;
  background: linear-gradient(180deg, #f6e2a0 0%, #c9a227 42%, #8a6812 62%, #e8c766 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 1px 0 #fff) drop-shadow(0 2px 3px rgba(138, 104, 18, .22));
  opacity: 0;
  animation: wcRise .55s ease-out .4s forwards;
}
.welcome-tagline {
  margin: 7px 0 0;
  font-size: .74rem;
  letter-spacing: .2em;
  text-transform: uppercase;
  color: #8a7452;
  opacity: 0;
  animation: wcRise .55s ease-out .55s forwards;
}
@keyframes wcRise {
  from { opacity: 0; transform: translateY(16px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* --- süs çizgisi ---------------------------------------------------- */
.welcome-ornament {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  margin: 16px 0 20px;
  opacity: 0;
  animation: wcRise .55s ease-out .68s forwards;
}
.wo-line {
  height: 1px;
  flex: 0 1 84px;
  background: linear-gradient(90deg, transparent, rgba(190, 143, 70, .6), transparent);
}
.wo-gem {
  width: 11px; height: 11px;
  transform: rotate(45deg);
  background: linear-gradient(135deg, #ffe9a8, #c9a227);
  box-shadow: 0 0 0 1.5px rgba(190, 143, 70, .5), 0 0 10px rgba(217, 164, 74, .45);
}

/* --- buton ----------------------------------------------------------- */
.welcome-start {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-width: 218px;
  padding: 15px 42px;
  font-size: 1.02rem;
  font-weight: 700;
  letter-spacing: .05em;
  color: #fff;
  text-shadow: 0 1px 2px rgba(109, 58, 8, .45);
  background: linear-gradient(180deg, #f7c948 0%, #e8a020 55%, #c97e10 100%);
  border: none;
  border-radius: 99px;
  cursor: pointer;
  overflow: hidden;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .55),
    inset 0 -2px 4px rgba(138, 84, 8, .35),
    0 6px 18px rgba(200, 140, 30, .4);
  transition: transform .15s ease, box-shadow .15s ease, filter .15s ease;
  opacity: 0;
  animation: wcRise .55s ease-out .8s forwards;
}
.welcome-start::after {
  content: "";
  position: absolute;
  top: 0; bottom: 0;
  width: 46px;
  background: linear-gradient(105deg, transparent, rgba(255, 255, 255, .5), transparent);
  transform: translateX(-180%) skewX(-18deg);
  animation: wcShine 3.2s ease-in-out 1.6s infinite;
}
@keyframes wcShine {
  0%, 55%  { transform: translateX(-180%) skewX(-18deg); }
  85%, 100% { transform: translateX(420%) skewX(-18deg); }
}
.welcome-start:not(:disabled):hover {
  transform: translateY(-2px);
  filter: brightness(1.06);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .6),
    inset 0 -2px 4px rgba(138, 84, 8, .35),
    0 10px 24px rgba(200, 140, 30, .5);
}
.welcome-start:not(:disabled):active { transform: translateY(0) scale(.97); }
.welcome-start:focus-visible {
  outline: 3px solid #c9a227;
  outline-offset: 3px;
}
.welcome-start:disabled {
  cursor: wait;
  filter: saturate(.72) brightness(.94);
}

/* bekleme durumu: dönen halka */
.ws-spinner {
  width: 17px; height: 17px;
  border-radius: 50%;
  border: 2.5px solid rgba(255, 255, 255, .35);
  border-top-color: #fff;
  animation: wcSpin .8s linear infinite;
}
.welcome-start:not(.is-waiting) .ws-spinner { display: none; }
@keyframes wcSpin { to { transform: rotate(360deg); } }

/* --- alt not --------------------------------------------------------- */
.welcome-foot {
  margin: 16px 0 0;
  font-size: .66rem;
  letter-spacing: .12em;
  color: #a08a66;
  opacity: 0;
  animation: wcRise .55s ease-out .95s forwards;
}

@media (prefers-reduced-motion: reduce) {
  .welcome-logo,
  .welcome-title,
  .welcome-tagline,
  .welcome-ornament,
  .welcome-start,
  .welcome-foot { animation: none; opacity: 1; }
  .wd           { animation: none; opacity: .3; }
  .welcome-start::after { animation: none; display: none; }
}
`;
css = css.trimEnd() + '\n' + newCss;
write('css/style.css', css);

/* ============================================================ 3) js/game.js */
console.log('3) js/game.js');
let game = read('js/game.js');

/* eski bindWelcome'i değiştir */
const oldFn = [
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
  '  }'
].join('\n');

const newFn = [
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
  '    /* oyun hazırlanana kadar buton beklemede */',
  '    var label = btn.querySelector(\'.ws-text\');',
  '    var arm = function () {',
  '      btn.disabled = false;',
  '      btn.classList.remove(\'is-waiting\');',
  '      if (label) label.textContent = \'Oyuna Başla\';',
  '    };',
  '    if (R && typeof R.whenReady === \'function\') R.whenReady().then(arm, arm);',
  '    else arm();',
  '',
  '    btn.addEventListener(\'click\', function () {',
  '      if (btn.disabled) return;',
  '      ws.classList.add(\'hidden\');',
  '      A.state.seenWelcome = true;',
  '      A.save();',
  '      showIntro();',
  '    });',
  '  }'
].join('\n');

must(game.includes(oldFn), 'game.js: eski bindWelcome bulunamadı');
game = game.replace(oldFn, newFn);
write('js/game.js', game);

/* ============================================================ doğrulama */
console.log('\nSözdizimi denetimi:');
const { execSync } = require('child_process');
for (const f of ['js/app.js', 'js/game.js']) {
  try {
    execSync('node --check ' + f, { cwd: ROOT, stdio: 'pipe' });
    console.log('  ✓ ' + f);
  } catch (e) { console.error('  ✗ ' + f + ' HATA'); process.exit(1); }
}

const h = read('index.html');
must(h.includes('welcome-decor'), 'HTML: süslemeler yok');
must(h.includes('is-waiting'), 'HTML: bekleme durumu yok');
must(h.includes('logo-384.png'), 'HTML: retina logo yok');
const c = read('css/style.css');
must(c.includes('wcLogoIn'), 'CSS: logo animasyonu yok');
must(c.includes('wcShine'), 'CSS: parlama yok');
must(c.includes('prefers-reduced-motion'), 'CSS: erişilebilirlik yok');
const g = read('js/game.js');
must(g.includes('R.whenReady().then(arm, arm)'), 'JS: hazır sinyali yok');
must(g.includes('Oyuna Başla'), 'JS: buton metni yok');

console.log('\nTamam — premium karşılama ekranı kuruldu.');
