/*
 * dev/polish-welcome.js
 * Karşılama ekranını görsel olarak zirveye taşır:
 *  - world-01.jpg saray sahnesi fon olarak (oyun atmosferi girişte hissedilir)
 *  - yavaş zoom (Ken Burns) + vinyet derinliği
 *  - perde gibi yukarı kalkan sinematik çıkış geçişi
 *  - harita ekranındaki marka logosuna giriş animasyonu
 * Çalışma: node dev/polish-welcome.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

function read(f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); }
function write(f, s) { fs.writeFileSync(path.join(ROOT, f), s, 'utf8'); console.log('  ✓ ' + f); }
function must(cond, msg) { if (!cond) { console.error('  ✗ ' + msg); process.exit(1); } }

/* ============================================================ 1) css/style.css */
console.log('1) css/style.css — sinematik fon + perde geçişi');
let css = read('css/style.css');

/* --- 1a: welcome-screen arka planını değiştir --- */
const oldBg = `.welcome-screen {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: grid;
  place-items: center;
  overflow: hidden;
  background:
    radial-gradient(95% 75% at 50% 22%, #fffdf7 0%, #fdf6ec 42%, #f3e3c0 78%, #ecd9ac 100%);
  transition: opacity .5s ease, visibility .5s ease;
}`;
const newBg = `.welcome-screen {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: grid;
  place-items: center;
  overflow: hidden;
  background:
    radial-gradient(95% 75% at 50% 22%, #fffdf7 0%, #fdf6ec 42%, #f3e3c0 78%, #ecd9ac 100%);
  transition:
    transform .7s cubic-bezier(.55, 0, .18, 1),
    opacity    .45s ease .12s,
    visibility .72s;
}
/* saray sahnesi: world-01.jpg — yavaş zoom + vinyet */
.welcome-screen::before {
  content: "";
  position: absolute;
  inset: -6%;
  background:
    linear-gradient(180deg,
      rgba(253, 246, 236, .88) 0%,
      rgba(253, 246, 236, .55) 34%,
      rgba(250, 238, 210, .62) 62%,
      rgba(240, 222, 180, .82) 100%),
    url("../assets/map/world-01.jpg") center 32% / cover no-repeat;
  animation: wcKenBurns 22s ease-in-out infinite alternate;
  pointer-events: none;
}
/* vinyet: kenarlarda hafif koyu, merkez açık */
.welcome-screen::after {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(120% 90% at 50% 42%, transparent 52%, rgba(120, 84, 30, .14) 100%);
  pointer-events: none;
}
@keyframes wcKenBurns {
  from { transform: scale(1) translateY(0); }
  to   { transform: scale(1.07) translateY(-1.6%); }
}`;
must(css.includes(oldBg), 'style.css: welcome-screen arka planı bulunamadı');
css = css.replace(oldBg, newBg);

/* --- 1b: hidden geçişini perde gibi yap --- */
const oldHidden = `.welcome-screen.hidden {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}`;
const newHidden = `.welcome-screen.hidden {
  transform: translateY(-100%);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}`;
must(css.includes(oldHidden), 'style.css: hidden durumu bulunamadı');
css = css.replace(oldHidden, newHidden);

/* --- 1c: süslemeler fonda kalmasın, içerik üstünde dursun --- */
const oldDecorPos = `.welcome-decor {
  position: absolute;
  inset: 0;
  pointer-events: none;
}`;
const newDecorPos = `.welcome-decor {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}`;
must(css.includes(oldDecorPos), 'style.css: decor konumu bulunamadı');
css = css.replace(oldDecorPos, newDecorPos);

/* --- 1d: içerik de fonda dursun --- */
const oldContentPos = `.welcome-content {
  position: relative;
  text-align: center;
  padding: 24px;
  max-width: 360px;
}`;
const newContentPos = `.welcome-content {
  position: relative;
  z-index: 3;
  text-align: center;
  padding: 24px;
  max-width: 360px;
}`;
must(css.includes(oldContentPos), 'style.css: content konumu bulunamadı');
css = css.replace(oldContentPos, newContentPos);

/* --- 1e: reduced-motion'a Ken Burns'ı da ekle --- */
const oldRm = `  .welcome-start::after { animation: none; display: none; }
}`;
const newRm = `  .welcome-start::after { animation: none; display: none; }
  .welcome-screen::before { animation: none; }
}`;
must(css.includes(oldRm), 'style.css: reduced-motion bloğu bulunamadı');
css = css.replace(oldRm, newRm);

write('css/style.css', css);

/* ============================================================ 2) css/scene.css */
console.log('2) css/scene.css — marka logosu giriş animasyonu');
let scene = read('css/scene.css');

/* brand-crest img kuralını genişlet */
const oldCrest = `.brand-crest img {
  display: block;
  width: clamp(126px, 35vw, 168px);
  height: auto;
  filter: drop-shadow(0 10px 18px rgba(120, 78, 24, .22));
}`;
const newCrest = `.brand-crest img {
  display: block;
  width: clamp(126px, 35vw, 168px);
  height: auto;
  filter: drop-shadow(0 10px 18px rgba(120, 78, 24, .22));
  animation: crestIn .9s cubic-bezier(.22, 1.2, .36, 1) .15s both;
}
@keyframes crestIn {
  from { opacity: 0; transform: translateY(-16px) scale(.9); }
  to   { opacity: 1; transform: translateY(0)    scale(1); }
}`;
must(scene.includes(oldCrest), 'scene.css: brand-crest img bulunamadı');
scene = scene.replace(oldCrest, newCrest);

/* reduced-motion desteği */
const oldRmScene = `@media (prefers-reduced-motion: reduce) {
  .sc-prop img,
  .sc-crown,
  .sc-play,
  .sc-band .lvl.current .lvl-btn,
  .sc-gate.open .gt-icon,
  .hud-btn .dot,
  .rd-stitch { animation: none !important; }
}`;
const newRmScene = `@media (prefers-reduced-motion: reduce) {
  .sc-prop img,
  .sc-crown,
  .sc-play,
  .sc-band .lvl.current .lvl-btn,
  .sc-gate.open .gt-icon,
  .hud-btn .dot,
  .rd-stitch,
  .brand-crest img { animation: none !important; }
}`;
if (scene.includes(oldRmScene)) {
  scene = scene.replace(oldRmScene, newRmScene);
  console.log('  · reduced-motion güncellendi');
}
write('css/scene.css', scene);

/* ============================================================ doğrulama */
console.log('\nSözdizimi denetimi:');
const c = read('css/style.css');
must(c.includes('wcKenBurns'), 'Ken Burns yok');
must(c.includes('world-01.jpg'), 'fon görseli yok');
must(c.includes('translateY(-100%)'), 'perde geçişi yok');
must(c.includes('z-index: 2'), 'decor katmanı yok');
must(c.includes('z-index: 3'), 'content katmanı yok');
const sc = read('css/scene.css');
must(sc.includes('crestIn'), 'crest animasyonu yok');

/* world-01.jpg www'ye kopyalanacak mı? build-www assets/ tamamını kopyalar */
must(fs.existsSync(path.join(ROOT, 'assets/map/world-01.jpg')), 'world-01.jpg yok');

console.log('\nTamam — sinematik karşılama + harita animasyonu hazır.');
