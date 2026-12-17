/* ==========================================================================
   dev/brand-svg.js — Baklava Crush marka işareti (SVG üretici)
   --------------------------------------------------------------------------
   Tatlı odaklı, yenilikçi işaret: 3/4 perspektiften fıstıklı baklava dilimi.
     • Üst yüz: kaymak-altın çerçeve içinde bol Antep fıstığı yatağı + bal sırı
     • Ön yüzler: kırk kat yufkanın altın/kehribar katmanları, sırlı parlaklık
     • Sağ üstte "CRUSH" çıtırtı patlaması, uçuşan fıstık ve yufka kırıntıları
     • Zümrüt zemin üzerinde Osmanlı sekiz köşeli yıldız dokusu
   Kullanım:  const B = require('./brand-svg');  B.mark({ rounded: true })
   ========================================================================== */
'use strict';

function star8(cx, cy, r) {
  let d = '';
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI / 8) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.46 : r;
    d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1) + ' ';
  }
  return d + 'Z';
}

function pattern() {
  let out = '';
  for (let row = -1; row < 9; row++) {
    for (let col = -1; col < 8; col++) {
      const cx = col * 170 + (row % 2 ? 85 : 0) + 16;
      const cy = row * 148 + 20;
      out += '<path d="' + star8(cx, cy, 40) + '"/>';
    }
  }
  return '<g fill="none" stroke="#ffffff" stroke-width="3" opacity=".07">' + out + '</g>';
}

function sparkle(cx, cy, r, fill, op) {
  const q = r * 0.16;
  return '<path transform="translate(' + cx + ' ' + cy + ')" d="M0 ' + (-r) + 'C' + q + ' ' + (-q) + ' ' + q + ' ' + (-q) + ' ' + r + ' 0' +
    'C' + q + ' ' + q + ' ' + q + ' ' + q + ' 0 ' + r +
    'C' + (-q) + ' ' + q + ' ' + (-q) + ' ' + q + ' ' + (-r) + ' 0' +
    'C' + (-q) + ' ' + (-q) + ' ' + (-q) + ' ' + (-q) + ' 0 ' + (-r) + 'Z" fill="' + fill + '" opacity="' + op + '"/>';
}

function crumb(cx, cy, rx, ry, rot, fill, hi) {
  return '<g transform="translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ') rotate(' + rot + ')">' +
    '<ellipse rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '" fill="' + fill + '"/>' +
    '<ellipse cx="' + (-rx * 0.2).toFixed(1) + '" cy="' + (-ry * 0.3).toFixed(1) + '" rx="' + (rx * 0.46).toFixed(1) + '" ry="' + (ry * 0.3).toFixed(1) + '" fill="' + hi + '" opacity=".8"/>' +
    '</g>';
}

function shell(cx, cy, rx, ry, rot, tone) {
  /* dışarıda uçuşan bütün fıstık kabuğu */
  return '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + rot + ')">' +
    '<ellipse rx="' + rx + '" ry="' + ry + '" fill="' + tone + '" stroke="#3f6d1d" stroke-width="3"/>' +
    '<ellipse cx="' + (-rx * 0.2) + '" cy="' + (-ry * 0.3) + '" rx="' + (rx * 0.44) + '" ry="' + (ry * 0.3) + '" fill="#d8f0a2" opacity=".75"/>' +
    '</g>';
}

/* üst yüzdeki fıstık yatağı (klip dışından kırpılır) */
function nuts() {
  const out = [];
  const tones = ['#6aa832', '#7fbb3e', '#97ca4f', '#528a26', '#a9d565', '#8ac344'];
  let seed = 11;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  /* 3 yatay sıra halinde yoğun fıstık: önce koyu taban taneleri, sonra açık üst taneler */
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 38; i++) {
      const x = 512 + (rnd() - 0.5) * 400;
      const y = 414 + (rnd() - 0.5) * 220;
      const rx = (pass ? 15 : 19) + rnd() * 9;
      const ry = rx * (0.55 + rnd() * 0.16);
      const rot = Math.round(rnd() * 180);
      out.push(crumb(x, y, rx, ry, rot, pass ? tones[(i + 1) % tones.length] : '#3f6d1d', pass ? '#e6f6bc' : '#5d9a2e'));
    }
  }
  return out.join('');
}

function mark(opts) {
  opts = opts || {};
  const rounded = !!opts.rounded;
  const r = rounded ? 224 : 0;

  /* üst yüz elması: T tepe, R sağ, F ön, L sol */
  const T = [512, 172], R = [852, 466], F = [512, 604], L = [172, 466];
  const FL = [172, 674], FB = [512, 816], FR = [852, 674];

  function layers() {
    /* ön yüzlerdeki yufka katmanları: F-L ve F-R kenarları arasında yatay şeritler */
    let out = '';
    const n = 6;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      /* sol yüz: L→FL ve F→FB arasında enterpolasyon */
      const lx = L[0] + (FL[0] - L[0]) * t, ly = L[1] + (FL[1] - L[1]) * t;
      const fx = F[0] + (FB[0] - F[0]) * t, fy = F[1] + (FB[1] - F[1]) * t;
      const rx = R[0] + (FR[0] - R[0]) * t, ry = R[1] + (FR[1] - R[1]) * t;
      out += '<path d="M' + lx.toFixed(1) + ' ' + ly.toFixed(1) + 'L' + fx.toFixed(1) + ' ' + fy.toFixed(1) + '" stroke="#8a4f12" stroke-width="7" opacity=".72" fill="none"/>' +
        '<path d="M' + (lx + 4).toFixed(1) + ' ' + (ly + 5).toFixed(1) + 'L' + (fx + 4).toFixed(1) + ' ' + (fy + 5).toFixed(1) + '" stroke="#ffe9a0" stroke-width="4" opacity=".55" fill="none"/>' +
        '<path d="M' + fx.toFixed(1) + ' ' + fy.toFixed(1) + 'L' + rx.toFixed(1) + ' ' + ry.toFixed(1) + '" stroke="#7a4210" stroke-width="7" opacity=".72" fill="none"/>' +
        '<path d="M' + (fx + 4).toFixed(1) + ' ' + (fy + 5).toFixed(1) + 'L' + (rx + 4).toFixed(1) + ' ' + (ry + 5).toFixed(1) + '" stroke="#ffd977" stroke-width="4" opacity=".45" fill="none"/>';
    }
    return out;
  }

  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">' +
    '<defs>' +
      '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#1ba377"/><stop offset=".5" stop-color="#0e7353"/><stop offset="1" stop-color="#073a2b"/>' +
      '</linearGradient>' +
      '<radialGradient id="halo" cx=".5" cy=".44" r=".55">' +
        '<stop offset="0" stop-color="#ffe9a0" stop-opacity=".38"/><stop offset=".62" stop-color="#ffe9a0" stop-opacity=".08"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<linearGradient id="sideL" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#ffd977"/><stop offset=".45" stop-color="#e39a2b"/><stop offset="1" stop-color="#9c5712"/>' +
      '</linearGradient>' +
      '<linearGradient id="sideR" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#f6c34f"/><stop offset=".5" stop-color="#c87c1c"/><stop offset="1" stop-color="#7e430c"/>' +
      '</linearGradient>' +
      '<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#fff4c4"/><stop offset=".45" stop-color="#f6cb5c"/><stop offset="1" stop-color="#b06a17"/>' +
      '</linearGradient>' +
      '<radialGradient id="bed" cx=".48" cy=".42" r=".62">' +
        '<stop offset="0" stop-color="#8ec548"/><stop offset=".65" stop-color="#5a932b"/><stop offset="1" stop-color="#3d6a1b"/>' +
      '</radialGradient>' +
      '<linearGradient id="honey" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#ffe18e"/><stop offset=".5" stop-color="#f2a82f"/><stop offset="1" stop-color="#b95c0c"/>' +
      '</linearGradient>' +
      '<clipPath id="sq"><rect x="0" y="0" width="1024" height="1024" rx="' + r + '"/></clipPath>' +
      '<clipPath id="topClip"><path d="M512 272L716 466 512 546 308 466Z"/></clipPath>' +
    '</defs>' +
    '<g clip-path="url(#sq)">' +
      '<rect width="1024" height="1024" fill="url(#bg)"/>' +
      pattern() +
      '<rect width="1024" height="1024" fill="url(#halo)"/>' +
      '<ellipse cx="512" cy="880" rx="300" ry="46" fill="#032018" opacity=".45"/>' +

      /* --- baklava dilimi: yan yüzler --- */
      '<path d="M' + L.join(' ') + 'L' + F.join(' ') + 'L' + FB.join(' ') + 'L' + FL.join(' ') + 'Z" fill="url(#sideL)" stroke="#8a4f12" stroke-width="10" stroke-linejoin="round"/>' +
      '<path d="M' + F.join(' ') + 'L' + R.join(' ') + 'L' + FR.join(' ') + 'L' + FB.join(' ') + 'Z" fill="url(#sideR)" stroke="#7a4210" stroke-width="10" stroke-linejoin="round"/>' +
      layers() +
      /* yan yüz köşe ışığı */
      '<path d="M' + F[0] + ' ' + F[1] + 'L' + FB[0] + ' ' + FB[1] + '" stroke="#fff3c6" stroke-width="6" opacity=".5"/>' +
      '<path d="M' + FL[0] + ' ' + FL[1] + 'L' + FB[0] + ' ' + FB[1] + '" stroke="#fff3c6" stroke-width="8" opacity=".35"/>' +

      /* --- üst yüz: altın çerçeve + fıstık yatağı --- */
      '<path d="M' + T.join(' ') + 'L' + R.join(' ') + 'L' + F.join(' ') + 'L' + L.join(' ') + 'Z" fill="url(#rim)" stroke="#9c5712" stroke-width="10" stroke-linejoin="round"/>' +
      /* iç çerçeve oyuğu */
      '<path d="M512 256L742 466 512 562 282 466Z" fill="#b8761f" stroke="#8a4f12" stroke-width="6"/>' +
      '<path d="M512 272L716 466 512 546 308 466Z" fill="url(#bed)"/>' +
      '<g clip-path="url(#topClip)">' + nuts() + '</g>' +
      /* fıstık yatağı içi derinlik ve üst ışık */
      '<path d="M512 272L716 466 512 546 308 466Z" fill="none" stroke="#2f5414" stroke-width="5" opacity=".55"/>' +
      '<path d="M512 272L640 380 512 352 384 380Z" fill="#ffffff" opacity=".1"/>' +
      /* üst yüz cam parlaması */
      '<path d="M' + T.join(' ') + 'L' + R.join(' ') + 'L' + [700, 466].join(' ') + 'L' + [512, 268].join(' ') + 'L' + [324, 466].join(' ') + 'L' + L.join(' ') + 'Z" fill="#fff8dc" opacity=".2"/>' +

      /* --- bal sırı ve damlaları --- */
      '<path d="M468 800C460 846 438 860 446 886a34 34 0 0 0 68 0C522 860 498 846 490 800Z" fill="url(#honey)" stroke="#93470a" stroke-width="6"/>' +
      '<ellipse cx="468" cy="876" rx="10" ry="15" transform="rotate(18 468 876)" fill="#fff3c6" opacity=".7"/>' +
      '<path d="M556 798c-6 34-24 40-18 60a26 24 0 0 0 52 2c0-22-20-30-34-62Z" fill="url(#honey)" stroke="#93470a" stroke-width="5"/>' +
      '<ellipse cx="560" cy="846" rx="7" ry="11" transform="rotate(18 560 846)" fill="#fff3c6" opacity=".65"/>' +
      /* üst yüzde bal sırı şeridi */
      '<path d="M316 452C392 404 468 412 512 448 560 408 644 396 712 444" fill="none" stroke="#ffe18e" stroke-width="10" stroke-linecap="round" opacity=".62"/>' +

      /* --- CRUSH patlaması (sağ üst): yıldız patlama + uçuşan kırıntı --- */
      '<g transform="translate(770 250)">' +
        '<g fill="#ffe27a" stroke="#b06a17" stroke-width="6" stroke-linejoin="round">' +
          '<path d="M0 -108 20 -40 74 -78 44 -16 112 -6 46 18 86 70 24 46 10 112 -14 48 -72 84 -46 24 -114 8 -48 -14 -86 -70 -22 -44Z"/>' +
        '</g>' +
        '<g fill="#fff8dc">' +
          '<path d="M0 -56 12 -18 42 -32 22 -4 54 6 20 16 34 46 6 24 0 60 -8 22 -36 42 -22 10 -58 0 -24 -12 -40 -44 -10 -24Z"/>' +
        '</g>' +
        '<circle r="15" fill="#e39a2b"/>' +
      '</g>' +
      /* patlamadan fırlayan yufka parçaları (altın) */
      '<g fill="url(#rim)" stroke="#8a4f12" stroke-width="5" stroke-linejoin="round">' +
        '<path d="M628 150l46 12-16 44-48-16Z"/>' +
        '<path d="M900 346l40 26-26 36-38-28Z"/>' +
        '<path d="M872 566l34 14-12 38-36-18Z"/>' +
      '</g>' +
      /* uçuşan bütün fıstıklar */
      shell(842, 470, 32, 18, 28, '#8ac344') +
      shell(196, 300, 30, 17, -34, '#77b23a') +
      shell(148, 640, 26, 15, 22, '#6aa832') +
      shell(690, 700, 26, 15, -18, '#97ca4f') +
      /* küçük fıstık kırıntıları */
      '<g fill="#97ca4f" stroke="#3f6d1d" stroke-width="3">' +
        '<circle cx="232" cy="238" r="9"/><circle cx="868" cy="736" r="8"/><circle cx="182" cy="536" r="8"/><circle cx="704" cy="846" r="9"/><circle cx="310" cy="168" r="7"/>' +
      '</g>' +
      sparkle(176, 196, 30, '#fff8dc', '.95') +
      sparkle(900, 222, 22, '#fff8dc', '.85') +
      sparkle(128, 432, 18, '#fff8dc', '.75') +
      sparkle(884, 806, 24, '#fff8dc', '.8') +
    '</g>' +
  '</svg>';
}

module.exports = { mark };
