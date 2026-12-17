/* ==========================================================================
   dev/make-ui-icons.js — arayüz simgeleri (Phosphor Icons, MIT)
   --------------------------------------------------------------------------
   https://github.com/phosphor-icons/core  (assets/fill/*.svg, viewBox 256)
   Kullanılan simgeleri GitHub'dan indirir, tek satırlık path'e indirger ve
   js/ui-icons.js içine gömer (çevrimdışı / Capacitor için ek istek yok).
   Lisans: assets/icons/ui/LICENSE-phosphor.txt

   Kullanım: node dev/make-ui-icons.js
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.join(__dirname, '..');
const OUT_JS = path.join(ROOT, 'js', 'ui-icons.js');
const OUT_LIC = path.join(ROOT, 'assets', 'icons', 'ui');
const BASE = 'https://raw.githubusercontent.com/phosphor-icons/core/main/assets/fill/';

/* arayüzde kullanılan simgeler (key → phosphor dosya adı) */
const ICONS = {
  gear: 'gear-six-fill',
  gift: 'gift-fill',
  heart: 'heart-fill',
  star: 'star-fill',
  bag: 'shopping-bag-open-fill',
  shop: 'storefront-fill',
  scroll: 'scroll-fill',
  quests: 'list-checks-fill',
  megaphone: 'megaphone-fill',
  voice: 'speaker-high-fill',
  sound: 'music-notes-fill',
  question: 'question-fill',
  back: 'caret-left-fill',
  next: 'caret-right-fill',
  trophy: 'trophy-fill',
  crown: 'crown-simple-fill',
  medal: 'medal-fill',
  coin: 'coins-fill',
  user: 'user-fill',
  close: 'x-fill',
  lock: 'lock-key-fill',
  check: 'check-circle-fill',
  info: 'info-fill',
  cloud: 'cloud-arrow-up-fill',
  sliders: 'sliders-horizontal-fill',
  bell: 'bell-fill',
  restart: 'arrow-counter-clockwise-fill',
  play: 'play-fill',
  seal: 'seal-check-fill',
  target: 'target-fill',
  sparkle: 'sparkle-fill',
  castle: 'castle-turret-fill',
  coffee: 'coffee-fill',
  calendar: 'calendar-blank-fill',
  mail: 'envelope-simple-fill',
  map: 'map-trifold-fill',
  clock: 'clock-fill',
  fire: 'fire-fill',
  share: 'share-network-fill',
  giftbox: 'package-fill',
  home: 'house-fill',
  music: 'music-note-fill',
  speaker: 'speaker-simple-high-fill',
  users: 'users-three-fill',
  download: 'download-simple-fill',
  warning: 'warning-fill',
  trash: 'trash-fill',
  plus: 'plus-fill',
  eye: 'eye-fill',
  book: 'book-open-text-fill',
  flag: 'flag-fill',
  cookie: 'cookie-fill',
  candy: 'candy-fill',
  cake: 'cake-fill',
  icecream: 'ice-cream-fill',
  drop: 'drop-fill',
  shield: 'shield-fill',
  skull: 'skull-fill',
  lockOpen: 'lock-open-fill',
  palette: 'palette-fill',
  sticker: 'sticker-fill',
  booth: 'storefront-fill',
  key: 'key-fill',
  signout: 'sign-out-fill',
  refresh: 'arrows-clockwise-fill',
  sparkles: 'sparkle-fill',
  undo: 'arrow-u-up-left-fill',
  shuffle: 'shuffle-fill',
  album: 'images-fill',
  event: 'fire-fill',
  calendarStar: 'calendar-star-fill',
  hourglass: 'hourglass-fill',
  ticket: 'ticket-fill'
};

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'baklava-dev' } }, (res) => {
      if (res.statusCode !== 200) { res.resume(); reject(new Error(url + ' → ' + res.statusCode)); return; }
      let s = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { s += c; });
      res.on('end', () => resolve(s));
    }).on('error', reject);
  });
}

function pathOf(svg) {
  const paths = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]);
  if (!paths.length) throw new Error('path yok');
  return paths.join(' ');
}

/* Phosphor'un "fill" sürümü kutu içinde X çiziyor; arayüzde sade X daha
   temiz duruyor (Phosphor "x" regular path'i). */
const EXTRA = {
  close: 'M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z'
};

/* Özel tatlı temalı simgeler (dev/dessert-icons.js): Phosphor'un üstüne biner */
const CUSTOM = require('./dessert-icons');

(async () => {
  const out = {};
  const failed = [];
  for (const [key, file] of Object.entries(ICONS)) {
    if (CUSTOM[key]) continue;           /* tatlı simgesi: indirme */
    try {
      const svg = await get(BASE + file + '.svg');
      out[key] = pathOf(svg);
    } catch (e) {
      failed.push(key + ' (' + file + ')');
    }
  }
  for (const [k, body] of Object.entries(CUSTOM)) {
    if (body) out[k] = body;
  }
  for (const k of Object.keys(EXTRA)) out[k] = EXTRA[k];
  fs.mkdirSync(OUT_LIC, { recursive: true });
  try {
    const lic = await get('https://raw.githubusercontent.com/phosphor-icons/core/main/LICENSE');
    fs.writeFileSync(path.join(OUT_LIC, 'LICENSE-phosphor.txt'), lic, 'utf8');
  } catch (e) { /* lisans indirilemedi */ }

  const js =
    '/* ==========================================================================\n' +
    '   Baklava Crush — arayüz simgeleri (ui-icons.js)\n' +
    '   --------------------------------------------------------------------------\n' +
    '   Phosphor Icons "fill" seti (MIT) — https://github.com/phosphor-icons/core\n' +
    '   Bu dosya dev/make-ui-icons.js ile üretilir; elle düzenlemeyin.\n' +
    '   Kullanım:  UI.icon(\'gear\', \'hud-btn-ic\')  →  <svg class="ui-ic ..."><use .../></svg>\n' +
    '   ========================================================================== */\n' +
    '(function (global) {\n' +
    '  \'use strict\';\n' +
    '  var PATHS = ' + JSON.stringify(out, null, 0).replace(/\},\{/g, '},\n    {') + ';\n\n' +
    '  var SPRITE_ID = \'uiIconSprite\';\n' +
    '  function ensureSprite() {\n' +
    '    if (typeof document === \'undefined\' || !document.body) return;\n' +
    '    if (document.getElementById(SPRITE_ID)) return;\n' +
    '    var svg = document.createElementNS(\'http://www.w3.org/2000/svg\', \'svg\');\n' +
    '    svg.setAttribute(\'id\', SPRITE_ID);\n' +
    '    svg.setAttribute(\'aria-hidden\', \'true\');\n' +
    '    svg.style.position = \'absolute\';\n' +
    '    svg.style.width = \'0\'; svg.style.height = \'0\'; svg.style.overflow = \'hidden\';\n' +
    '    var html = \'\';\n' +
    '    for (var k in PATHS) {\n' +
    '      html += \'<symbol id="ic-\' + k + \'" viewBox="0 0 256 256">\' +\n' +
    '        (PATHS[k].charAt(0) === \'<\' ? PATHS[k] : \'<path d="\' + PATHS[k] + \'"/>\') + \'</symbol>\';\n' +
    '    }\n' +
    '    svg.innerHTML = html;\n' +
    '    document.body.insertBefore(svg, document.body.firstChild);\n' +
    '  }\n\n' +
    '  function icon(name, cls) {\n' +
    '    if (!PATHS[name]) return \'\';\n' +
    '    ensureSprite();\n' +
    '    return \'<svg class="ui-ic\' + (cls ? \' \' + cls : \'\') + \'" viewBox="0 0 256 256" aria-hidden="true" focusable="false">\' +\n' +
    '      \'<use href="#ic-\' + name + \'" xlink:href="#ic-\' + name + \'"/></svg>\';\n' +
    '  }\n\n' +
    '  global.BaklavaUI = { icon: icon, has: function (n) { return !!PATHS[n]; }, names: function () { return Object.keys(PATHS); } };\n' +
    '  if (typeof document !== \'undefined\') {\n' +
    '    if (document.readyState === \'loading\') document.addEventListener(\'DOMContentLoaded\', ensureSprite);\n' +
    '    else ensureSprite();\n' +
    '  }\n' +
    '})(window);\n';
  fs.writeFileSync(OUT_JS, js, 'utf8');
  console.log('ui-icons: ' + Object.keys(out).length + ' simge → js/ui-icons.js' + (failed.length ? ' | eksik: ' + failed.join(', ') : ''));
})();
