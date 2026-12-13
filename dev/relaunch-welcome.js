/*
 * dev/relaunch-welcome.js
 * Karşılama ekranını oyun açılış ekranı mantığına çevirir:
 *  - HER YENİ OTURUMDA gösterilir (sekmeyi kapatıp açınca yeniden;
 *    aynı sekmede yenileme atlanır — oyun oynarken rahatsız etmez)
 *  - tanıtım modalı yalnızca hayatındaki ilk ziyarette çıkar
 *  - süsleme yerine OYUNUN GERÇEK TATLI görselleri süzülür
 *  - logonun arkasında altın hale
 *  - Enter/Space klavye desteği
 * Çalışma: node dev/relaunch-welcome.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

function read(f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); }
function write(f, s) { fs.writeFileSync(path.join(ROOT, f), s, 'utf8'); console.log('  ✓ ' + f); }
function must(cond, msg) { if (!cond) { console.error('  ✗ ' + msg); process.exit(1); } }

/* tatlı görselleri kontrol et */
const sweets = ['baklava', 'fistikLokum', 'kunefe', 'tulumba', 'revani', 'kestane'];
sweets.forEach(s => must(fs.existsSync(path.join(ROOT, 'assets/sweets', s + '.png')), 'tatlı yok: ' + s));

/* ============================================================ 1) index.html */
console.log('1) index.html — tatlı görselleri');
let html = read('index.html');

const oldDecor = [
  '  <div class="welcome-decor" aria-hidden="true">',
  '    <span class="wd wd-1">&#10022;</span>',
  '    <span class="wd wd-2">&#9670;</span>',
  '    <span class="wd wd-3">&#10022;</span>',
  '    <span class="wd wd-4">&#9679;</span>',
  '    <span class="wd wd-5">&#9670;</span>',
  '    <span class="wd wd-6">&#10022;</span>',
  '    <span class="wd wd-7">&#9679;</span>',
  '    <span class="wd wd-8">&#9670;</span>',
  '  </div>'
].join('\n');

const newDecor = [
  '  <div class="welcome-decor" aria-hidden="true">',
  '    <span class="wd wd-1"><img src="assets/sweets/baklava.png" alt=""></span>',
  '    <span class="wd wd-2"><img src="assets/sweets/fistikLokum.png" alt=""></span>',
  '    <span class="wd wd-3"><img src="assets/sweets/kunefe.png" alt=""></span>',
  '    <span class="wd wd-4"><img src="assets/sweets/tulumba.png" alt=""></span>',
  '    <span class="wd wd-5"><img src="assets/sweets/revani.png" alt=""></span>',
  '    <span class="wd wd-6"><img src="assets/sweets/kestane.png" alt=""></span>',
  '  </div>'
].join('\n');

must(html.includes(oldDecor), 'index.html: eski süsleme bloğu bulunamadı');
html = html.replace(oldDecor, newDecor);
write('index.html', html);

/* ============================================================ 2) css/style.css */
console.log('2) css/style.css — tatlı süsleme + altın hale');
let css = read('css/style.css');

/* --- 2a: .wd kurallarını değiştir (sembol → görsel) --- */
const oldWd = `.wd {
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
.wd-8 { bottom: 34%; right: 24%; color: #b08a34; animation-delay: 1.4s; font-size: 13px; }`;

const newWd = `.wd {
  position: absolute;
  width: 44px;
  opacity: 0;
  animation: wdFloat 5.6s ease-in-out infinite;
}
.wd img {
  display: block;
  width: 100%;
  height: auto;
  filter:
    drop-shadow(0 5px 10px rgba(120, 78, 24, .22))
    drop-shadow(0 0 14px rgba(255, 226, 150, .28));
}
.wd-1 { top: 11%; left: 9%;  width: 48px; animation-delay: .2s;  animation-duration: 6.2s; }
.wd-2 { top: 19%; right: 10%; width: 42px; animation-delay: 1.3s; animation-duration: 5.4s; }
.wd-3 { top: 47%; left: 5%;  width: 46px; animation-delay: 2.2s; animation-duration: 6.6s; }
.wd-4 { top: 59%; right: 7%; width: 40px; animation-delay: .9s;  animation-duration: 5.8s; }
.wd-5 { bottom: 21%; left: 13%; width: 44px; animation-delay: 1.8s; animation-duration: 6s; }
.wd-6 { bottom: 12%; right: 15%; width: 48px; animation-delay: 2.7s; animation-duration: 5.2s; }
@media (max-width: 380px) {
  .wd { width: 34px; }
  .wd-1, .wd-6 { width: 38px; }
}`;

must(css.includes(oldWd), 'style.css: eski .wd kuralları bulunamadı');
css = css.replace(oldWd, newWd);

/* --- 2b: logo arkasına altın hale --- */
const oldLogo = `.welcome-logo {
  width: clamp(150px, 46vw, 230px);
  height: auto;
  margin: 0 auto 2px;
  display: block;
  opacity: 0;
  animation: wcLogoIn .8s cubic-bezier(.22,1.2,.36,1) .1s forwards;
  filter: drop-shadow(0 14px 28px rgba(120, 78, 24, .28));
}`;

const newLogo = `.welcome-logo {
  position: relative;
  width: clamp(150px, 46vw, 230px);
  height: auto;
  margin: 0 auto 2px;
  display: block;
  opacity: 0;
  animation: wcLogoIn .8s cubic-bezier(.22,1.2,.36,1) .1s forwards;
  filter: drop-shadow(0 14px 28px rgba(120, 78, 24, .28));
}
/* altın hale: logonun arkasında sıcak parlama */
.welcome-logo::before {
  content: "";
  position: absolute;
  top: 50%;
  left: 50%;
  width: 175%;
  height: 175%;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background:
    radial-gradient(circle,
      rgba(255, 231, 158, .48) 0%,
      rgba(255, 226, 150, .22) 42%,
      rgba(255, 226, 150, 0)  68%);
  pointer-events: none;
  z-index: -1;
  animation: wcHalo 3.8s ease-in-out 1s infinite;
}
@keyframes wcHalo {
  0%, 100% { opacity: .75; transform: translate(-50%, -50%) scale(1); }
  50%      { opacity: 1;   transform: translate(-50%, -50%) scale(1.07); }
}`;

must(css.includes(oldLogo), 'style.css: eski .welcome-logo bulunamadı');
css = css.replace(oldLogo, newLogo);

/* --- 2c: reduced-motion'a hale ekle --- */
const oldRm = `  .welcome-screen::before { animation: none; }
}`;
const newRm = `  .welcome-screen::before { animation: none; }
  .welcome-logo::before   { animation: none; }
}`;
must(css.includes(oldRm), 'style.css: reduced-motion hale anchor yok');
css = css.replace(oldRm, newRm);

write('css/style.css', css);

/* ============================================================ 3) js/game.js */
console.log('3) js/game.js — oturum mantığı');
let game = read('js/game.js');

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

const newFn = [
  '  function bindWelcome() {',
  '    var ws = A.el.welcomeScreen;',
  '    var btn = document.getElementById(\'welcomeStart\');',
  '    if (!ws || !btn) return;',
  '',
  '    /* Oyunun açılış ekranı: HER YENİ OTURUMDA göster.',
  '       Aynı sekmede yenileme atlanır (oyun oynarken rahatsız etmez);',
  '       sekmeyi kapatıp açınca logo tekrar karşılar. */',
  '    var seenThisSession = false;',
  '    try { seenThisSession = sessionStorage.getItem(\'bcWelcome\') === \'1\'; } catch (e) {}',
  '    if (seenThisSession) { ws.classList.add(\'hidden\'); return; }',
  '',
  '    ws.classList.remove(\'hidden\');',
  '',
  '    /* oyun hazırlanana kadar buton beklemede */',
  '    var label = btn.querySelector(\'.ws-text\');',
  '    var armed = false;',
  '    var arm = function () {',
  '      armed = true;',
  '      btn.disabled = false;',
  '      btn.classList.remove(\'is-waiting\');',
  '      if (label) label.textContent = \'Oyuna Başla\';',
  '    };',
  '    if (R && typeof R.whenReady === \'function\') R.whenReady().then(arm, arm);',
  '    else arm();',
  '',
  '    var dismiss = function () {',
  '      if (!armed) return;',
  '      ws.classList.add(\'hidden\');',
  '      try { sessionStorage.setItem(\'bcWelcome\', \'1\'); } catch (e) {}',
  '      A.state.seenWelcome = true;',
  '      A.save();',
  '      /* tanıtım yalnızca hayatındaki ilk ziyarette */',
  '      if (!A.state.seenIntro) showIntro();',
  '    };',
  '',
  '    btn.addEventListener(\'click\', dismiss);',
  '',
  '    /* klavye: Enter / Space */',
  '    ws.addEventListener(\'keydown\', function (e) {',
  '      if (e.key === \'Enter\' || e.key === \' \') { e.preventDefault(); dismiss(); }',
  '    });',
  '  }'
].join('\n');

must(game.includes(oldFn), 'game.js: eski bindWelcome bulunamadı');
game = game.replace(oldFn, newFn);
write('js/game.js', game);

/* ============================================================ doğrulama */
console.log('\nSözdizimi:');
const { execSync } = require('child_process');
for (const f of ['js/app.js', 'js/game.js']) {
  try { execSync('node --check ' + f, { cwd: ROOT, stdio: 'pipe' }); console.log('  ✓ ' + f); }
  catch (e) { console.error('  ✗ ' + f); process.exit(1); }
}

const h = read('index.html');
must(h.includes('assets/sweets/baklava.png'), 'HTML: tatlı görseli yok');
must(!h.includes('&#10022;'), 'HTML: eski sembol kalmış');
const c = read('css/style.css');
must(c.includes('.wd img'), 'CSS: tatlı görsel stili yok');
must(c.includes('wcHalo'), 'CSS: altın hale yok');
must(c.includes('@media (max-width: 380px)'), 'CSS: mobil uyum yok');
const g = read('js/game.js');
must(g.includes('sessionStorage.getItem(\'bcWelcome\')'), 'JS: oturum kontrolü yok');
must(g.includes('sessionStorage.setItem(\'bcWelcome\''), 'JS: oturum kaydı yok');
must(g.includes('if (!A.state.seenIntro) showIntro()'), 'JS: ilk-ziyaret tanıtımı yok');
must(g.includes('e.key === \'Enter\''), 'JS: klavye desteği yok');

console.log('\nTamam — oyun açılış ekranı mantığı kuruldu.');
