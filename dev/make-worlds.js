/* ==========================================================================
   dev/make-worlds.js — dünya haritası fonlarını üretir (world-05..10)
   --------------------------------------------------------------------------
   Sorun: data.js on dünya tanımlıyor ama yalnızca ilk dördünün raster fonu
   vardı; 5–10 SVG siluetiyle görünüyordu (yarım oyun "eksik" hissi).

   Çözüm: her dünya için 16:9 (1600×900) katmanlı SVG sahne üretilir ve
   başsız Chrome ile PNG'ye çevrilir; ardından JPEG'e sıkıştırılır.
   Renk paleti doğrudan data.js'ten okunur, böylece harita zeminiyle uyum
   kendiliğinden korunur.

   Kullanım:  node dev/make-worlds.js [--only=5,6]
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'map');
const TMP = path.join(os.tmpdir(), 'bc-worlds-' + process.pid);
const W = 1600, H = 900;

/* ------------------------------------------------------------- palet / veri */
function loadRegions() {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8');
  const sandbox = { window: {} };
  new Function('window', 'document', src)(sandbox.window, {});
  return sandbox.window.BaklavaData.regions;
}

function mix(hex, other, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex), b = p(other);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const light = (hex, t) => mix(hex, '#ffffff', t);
const dark = (hex, t) => mix(hex, '#2b2113', t);

/* ------------------------------------------------------------------ yardımcı */
function cypress(x, baseY, h, tone) {
  const w = h * 0.2;
  return `<g>` +
    `<ellipse cx="${x + w * 0.5}" cy="${baseY - 2}" rx="${w * 0.55}" ry="${h * 0.05}" fill="#000" opacity=".12"/>` +
    `<rect x="${x - 3}" y="${baseY - h * 0.14}" width="6" height="${h * 0.14}" rx="3" fill="${dark(tone, 0.55)}"/>` +
    `<path d="M${x},${baseY - h} C${x + w * 0.62},${baseY - h * 0.66} ${x + w * 0.5},${baseY - h * 0.2} ${x},${baseY - h * 0.02} ` +
    `C${x - w * 0.5},${baseY - h * 0.2} ${x - w * 0.62},${baseY - h * 0.66} ${x},${baseY - h} Z" fill="${tone}"/>` +
    `<path d="M${x},${baseY - h * 0.94} C${x + w * 0.34},${baseY - h * 0.62} ${x + w * 0.28},${baseY - h * 0.26} ${x + w * 0.06},${baseY - h * 0.05}" ` +
    `fill="${light(tone, 0.26)}" opacity=".85"/>` +
    `</g>`;
}

function hedge(x, y, w, h, tone) {
  let s = `<rect x="${x + 2}" y="${y + 6}" width="${w}" height="${h}" rx="${h / 2}" fill="#000" opacity=".1"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${tone}"/>`;
  s += `<rect x="${x + 3}" y="${y + 2}" width="${w - 6}" height="${h * 0.44}" rx="${h * 0.22}" fill="${light(tone, 0.3)}" opacity=".8"/>`;
  for (let i = 0; i < w / 26; i++) {
    s += `<circle cx="${x + 14 + i * 26}" cy="${y + h * 0.72}" r="5" fill="${dark(tone, 0.22)}" opacity=".5"/>`;
  }
  return s;
}

function flowerBed(x, y, w, tone) {
  let s = `<ellipse cx="${x + w / 2}" cy="${y + 12}" rx="${w / 2}" ry="12" fill="#000" opacity=".1"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="15" rx="7.5" fill="${dark(tone, 0.5)}" opacity=".6"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="7" rx="3.5" fill="${light(tone, 0.15)}" opacity=".5"/>`;
  for (let i = 0; i < w / 20; i++) {
    const fx = x + 10 + i * 20;
    const fy = y - 5 - ((i * 37) % 8);
    const col = i % 3 === 0 ? '#d94f6b' : (i % 3 === 1 ? '#f4c0cf' : '#f6d98a');
    s += `<path d="M${fx},${fy + 8} q0,-9 0,-9" stroke="#4b7a44" stroke-width="2.4" fill="none"/>`;
    s += `<circle cx="${fx}" cy="${fy}" r="5" fill="${col}"/>`;
    s += `<circle cx="${fx}" cy="${fy}" r="1.7" fill="#fff3c4"/>`;
  }
  return s;
}

function cloud(cx, cy, s, op) {
  return `<g opacity="${op}" filter="url(#soft)">` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${96 * s}" ry="${30 * s}" fill="#ffffff"/>` +
    `<ellipse cx="${cx - 56 * s}" cy="${cy + 9 * s}" rx="${60 * s}" ry="${21 * s}" fill="#ffffff"/>` +
    `<ellipse cx="${cx + 64 * s}" cy="${cy + 11 * s}" rx="${54 * s}" ry="${19 * s}" fill="#fdfbff"/></g>`;
}

function tilePanel(x, y, w, h, tone) {
  /* çini panel: turkuaz zemin + altın madalyon ızgarası */
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${tone}" opacity=".8"/>`;
  const cols = Math.max(2, Math.round(w / 34));
  const rows = Math.max(1, Math.round(h / 34));
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const cx = x + 17 + i * (w / cols), cy = y + 17 + j * (h / rows);
      s += `<path d="M${cx},${cy - 13} L${cx + 10},${cy} L${cx},${cy + 13} L${cx - 10},${cy} Z" ` +
        `fill="none" stroke="#f2e3b0" stroke-width="1.6" opacity=".75"/>`;
      s += `<circle cx="${cx}" cy="${cy}" r="3.2" fill="#f6d98a" opacity=".8"/>`;
    }
  }
  return s;
}

function minaret(x, baseY, h, marble, gold) {
  const w = h * 0.048;
  return `<g>` +
    `<rect x="${x - w * 0.5}" y="${baseY - 6}" width="${w}" height="8" fill="${dark(marble, 0.18)}"/>` +
    `<rect x="${x - w / 2}" y="${baseY - h}" width="${w}" height="${h}" rx="${w / 2}" fill="${marble}"/>` +
    `<rect x="${x - w * 0.62}" y="${baseY - h}" width="${w * 1.24}" height="${h}" fill="${light(marble, 0.4)}" opacity=".35"/>` +
    `<rect x="${x - w * 0.72}" y="${baseY - h * 0.74}" width="${w * 1.44}" height="${h * 0.016}" rx="2" fill="${gold}"/>` +
    `<rect x="${x - w * 0.72}" y="${baseY - h * 0.52}" width="${w * 1.44}" height="${h * 0.016}" rx="2" fill="${gold}"/>` +
    `<rect x="${x - w * 0.86}" y="${baseY - h * 0.86}" width="${w * 1.72}" height="${h * 0.056}" rx="${h * 0.012}" fill="${marble}"/>` +
    `<path d="M${x - w * 0.9},${baseY - h * 0.86} L${x},${baseY - h - h * 0.1} L${x + w * 0.9},${baseY - h * 0.86} Z" fill="${gold}"/>` +
    `<rect x="${x - 1.6}" y="${baseY - h - h * 0.14}" width="3.2" height="${h * 0.05}" fill="${gold}"/>` +
    `<circle cx="${x}" cy="${baseY - h - h * 0.145}" r="${w * 0.3}" fill="${gold}"/>` +
    `</g>`;
}

function dome(cx, baseY, r, marble, gold, shade) {
  return `<g>` +
    `<ellipse cx="${cx}" cy="${baseY + 2}" rx="${r * 1.06}" ry="${r * 0.12}" fill="#000" opacity=".08"/>` +
    `<rect x="${cx - r * 0.92}" y="${baseY - 20}" width="${r * 1.84}" height="24" rx="4" fill="${shade}"/>` +
    `<rect x="${cx - r * 0.92}" y="${baseY - 20}" width="${r * 1.84}" height="5" rx="2.5" fill="${gold}" opacity=".85"/>` +
    `<path d="M${cx - r},${baseY - 14} C${cx - r},${baseY - r * 0.94} ${cx - r * 0.54},${baseY - r * 1.3} ${cx},${baseY - r * 1.32} ` +
    `C${cx + r * 0.54},${baseY - r * 1.3} ${cx + r},${baseY - r * 0.94} ${cx + r},${baseY - 14} Z" fill="${marble}"/>` +
    `<path d="M${cx - r * 0.99},${baseY - 18} C${cx - r * 0.94},${baseY - r * 0.62} ${cx - r * 0.42},${baseY - r * 0.78} ${cx - r * 0.06},${baseY - r * 0.82}" ` +
    `stroke="${light(marble, 0.75)}" stroke-width="${Math.max(3, r * 0.055)}" fill="none" opacity=".8"/>` +
    `<path d="M${cx + r * 0.99},${baseY - 18} C${cx + r * 0.94},${baseY - r * 0.62} ${cx + r * 0.42},${baseY - r * 0.78} ${cx + r * 0.06},${baseY - r * 0.82}" ` +
    `stroke="${shade}" stroke-width="${Math.max(3, r * 0.055)}" fill="none" opacity=".45"/>` +
    `<rect x="${cx - 3}" y="${baseY - r * 1.32 - 30}" width="6" height="32" rx="3" fill="${gold}"/>` +
    `<circle cx="${cx}" cy="${baseY - r * 1.32 - 34}" r="7" fill="${gold}"/>` +
    `<circle cx="${cx - 2}" cy="${baseY - r * 1.32 - 36}" r="2.4" fill="#fff8dc" opacity=".9"/>` +
    `</g>`;
}

function arch(x, y, w, h, fill, line) {
  return `<path d="M${x},${y + h} L${x},${y + w * 0.5} A${w * 0.5},${w * 0.5} 0 0 1 ${x + w},${y + w * 0.5} L${x + w},${y + h} Z" fill="${fill}" stroke="${line}" stroke-width="2.2"/>`;
}

/* ============================================================ SAHNELER === */

/* Saray: kubbe + revak + minare */
function palaceScene(r, opts) {
  const o = Object.assign({ domes: 3, minarets: 2, wide: 720, gold: '#d9a93f' }, opts);
  const marble = '#fbf5e6';                  /* sabit sıcak mermer: kontrast */
  const shade = light(r.land, 0.18);
  const gold = o.gold;
  const cx = 800, baseY = 566;

  let s = '';
  /* revak arkası gölge */
  s += `<rect x="${cx - o.wide / 2}" y="${baseY - 118}" width="${o.wide}" height="120" fill="${dark(shade, 0.28)}" opacity=".28"/>`;
  s += `<rect x="${cx - o.wide / 2}" y="${baseY - 112}" width="${o.wide}" height="114" fill="${marble}"/>`;
  s += `<rect x="${cx - o.wide / 2}" y="${baseY - 112}" width="${o.wide}" height="10" fill="${gold}"/>`;
  s += tilePanel(cx - o.wide / 2 + 10, baseY - 100, o.wide - 20, 30, light(r.accent, 0.3));

  const n = Math.round(o.wide / 74);
  const aw = o.wide / n;
  let arcade = '';
  for (let i = 0; i < n; i++) {
    const ax = cx - o.wide / 2 + i * aw + 5;
    arcade += arch(ax, baseY - 64, aw - 10, 64, dark(shade, 0.34), gold);
    arcade += `<rect x="${ax + 2}" y="${baseY - 56}" width="${(aw - 10) * 0.35}" height="52" fill="${light(shade, 0.1)}" opacity=".35"/>`;
  }
  s += arcade;
  s += `<rect x="${cx - o.wide / 2 - 28}" y="${baseY - 8}" width="${o.wide + 56}" height="18" rx="9" fill="${gold}" opacity=".92"/>`;
  s += `<rect x="${cx - o.wide / 2}" y="${baseY + 4}" width="${o.wide}" height="8" fill="${dark(gold, 0.3)}" opacity=".45"/>`;

  /* kubbeler */
  s += dome(cx, baseY - 114, 138, marble, gold, shade);
  if (o.domes >= 3) {
    s += dome(cx - 252, baseY - 110, 78, marble, gold, shade);
    s += dome(cx + 252, baseY - 110, 78, marble, gold, shade);
  }
  if (o.domes >= 5) {
    s += dome(cx - 436, baseY - 106, 54, marble, gold, shade);
    s += dome(cx + 436, baseY - 106, 54, marble, gold, shade);
  }
  /* minareler */
  const mx = o.wide / 2 + 74;
  s += minaret(cx - mx, baseY + 6, 320, marble, gold);
  s += minaret(cx + mx, baseY + 6, 320, marble, gold);
  if (o.minarets >= 4) {
    s += minaret(cx - mx - 262, baseY + 6, 250, marble, gold);
    s += minaret(cx + mx + 262, baseY + 6, 250, marble, gold);
  }
  return s;
}

/* Boğaz: su, köprü, yalılar */
function bridgeScene(r) {
  const marble = light(r.sky2, 0.5);
  const gold = '#d9b45a';
  const water = '#7fb6cc';
  let s = '';
  /* uzak yaka */
  s += `<path d="M0,470 Q220,440 440,462 Q700,486 900,468 L900,560 L0,560 Z" fill="${light(r.land, 0.42)}"/>`;
  s += `<path d="M1600,480 L1120,470 Q1290,452 1600,458 Z" fill="${light(r.land, 0.42)}"/>`;
  /* yalılar */
  for (let i = 0; i < 5; i++) {
    const hx = 90 + i * 155, hy = 470, hw = 96, hh = 74 + (i % 3) * 12;
    s += `<rect x="${hx}" y="${hy - hh}" width="${hw}" height="${hh}" fill="${marble}"/>` +
      `<path d="M${hx - 8},${hy - hh} L${hx + hw / 2},${hy - hh - 26} L${hx + hw + 8},${hy - hh} Z" fill="${i % 2 ? '#a8623f' : '#8c4f34'}"/>` +
      `<rect x="${hx + 12}" y="${hy - hh + 18}" width="20" height="22" fill="${gold}" opacity=".65"/>` +
      `<rect x="${hx + hw - 34}" y="${hy - hh + 18}" width="20" height="22" fill="${gold}" opacity=".65"/>`;
  }
  /* su */
  s += `<rect x="0" y="560" width="1600" height="340" fill="url(#water)"/>`;
  for (let i = 0; i < 26; i++) {
    const wy = 580 + i * 12, wx = (i * 137) % 1400;
    s += `<rect x="${wx}" y="${wy}" width="${70 + (i % 5) * 26}" height="3" rx="1.5" fill="#fff" opacity="${0.10 + (i % 4) * 0.04}"/>`;
  }
  /* köprü */
  const by = 560;
  s += `<path d="M300,${by} Q800,${by - 190} 1300,${by} L1300,${by + 26} Q800,${by - 150} 300,${by + 26} Z" fill="${marble}"/>`;
  for (const ax of [520, 800, 1080]) {
    s += `<path d="M${ax - 76},${by + 8} Q${ax},${by - 96} ${ax + 76},${by + 8} L${ax + 76},${by + 2} Q${ax},${by - 104} ${ax - 76},${by + 2} Z" fill="${light(r.land, 0.2)}" opacity=".55"/>`;
  }
  s += `<path d="M300,${by - 4} Q800,${by - 194} 1300,${by - 4}" stroke="${gold}" stroke-width="5" fill="none" opacity=".9"/>`;
  /* kayıklar */
  for (const [bx, bw] of [[180, 90], [1380, 74]]) {
    s += `<path d="M${bx},${by + 150} q${bw / 2},26 ${bw},0 q-${bw / 2},12 -${bw},0 Z" fill="#8a5a2b"/>`;
  }
  /* servi + çınar silüetleri */
  s += cypress(230, 500, 150, light(r.land, 0.1));
  s += cypress(1340, 496, 168, light(r.land, 0.1));
  return s;
}

/* Şekerleme: pastel kale, lolipop ağaçlar */
function candyScene(r) {
  const pink = '#f6c1d5', mint = '#bfe6cf', cream = '#fff6f9';
  const gold = '#e0a86a';
  const cx = 800, baseY = 566;
  let s = '';
  /* kale gövdesi */
  s += `<rect x="${cx - 250}" y="${baseY - 150}" width="500" height="156" rx="18" fill="${cream}"/>`;
  s += `<rect x="${cx - 250}" y="${baseY - 150}" width="500" height="16" rx="8" fill="${pink}"/>`;
  /* kuleler */
  for (const tx of [-250, -130, 0, 130, 250]) {
    const th = tx === 0 ? 250 : 170 + Math.abs(tx) * 0.1;
    const tr = tx === 0 ? 56 : 40;
    s += `<rect x="${cx + tx - tr}" y="${baseY - th}" width="${tr * 2}" height="${th}" rx="${tr * 0.5}" fill="${cream}"/>`;
    s += `<path d="M${cx + tx - tr - 8},${baseY - th} Q${cx + tx},${baseY - th - tr * 1.5} ${cx + tx + tr + 8},${baseY - th} Z" fill="${tx % 260 === 0 ? pink : mint}"/>`;
    s += `<circle cx="${cx + tx}" cy="${baseY - th - 8}" r="9" fill="${gold}"/>`;
  }
  /* kapı */
  s += arch(cx - 46, baseY - 96, 92, 96, pink, gold);
  /* şeker sütunlar */
  for (const px of [cx - 300, cx + 300]) {
    s += `<rect x="${px - 13}" y="${baseY - 190}" width="26" height="192" rx="13" fill="#fff"/>`;
    for (let i = 0; i < 9; i++) {
      s += `<rect x="${px - 13}" y="${baseY - 186 + i * 21}" width="26" height="9" fill="${i % 2 ? '#e2607d' : '#f6d98a'}" opacity=".85"/>`;
    }
  }
  /* lolipop ağaçlar */
  const lolli = (x, y, rr) => `<g><rect x="${x - 5}" y="${y - 84}" width="10" height="88" rx="5" fill="#e7c9a8"/>` +
    `<circle cx="${x}" cy="${y - 96}" r="${rr}" fill="${pink}"/>` +
    `<path d="M${x - rr * 0.7},${y - 110} q${rr * 0.7},${rr * 0.5} 0,${rr * 0.9}" stroke="#fff" stroke-width="${rr * 0.28}" fill="none" opacity=".8"/>` +
    `<circle cx="${x}" cy="${y - 96}" r="${rr * 0.3}" fill="#fff" opacity=".55"/></g>`;
  s += lolli(250, 660, 46) + lolli(430, 690, 34) + lolli(1180, 690, 38) + lolli(1370, 660, 48);
  /* şekerleme tepeleri */
  s += `<path d="M0,620 q120,-70 240,0 q120,-84 240,0 L480,760 L0,760 Z" fill="${mint}" opacity=".85"/>`;
  s += `<path d="M1120,626 q140,-76 260,0 q120,-70 220,0 L1600,760 L1120,760 Z" fill="${mint}" opacity=".85"/>`;
  /* zemin */
  s += `<rect x="0" y="700" width="1600" height="200" fill="${light(pink, 0.55)}"/>`;
  for (let i = 0; i < 22; i++) {
    s += `<circle cx="${(i * 149 + 40) % 1600}" cy="${720 + (i * 61) % 150}" r="7" fill="${i % 2 ? '#fff' : '#f6d98a'}" opacity=".8"/>`;
  }
  return s;
}

/* Harem: çinili köşk + laleler */
function haremScene(r) {
  let s = palaceScene(r, { domes: 3, minarets: 2, wide: 560, gold: '#c9a227' });
  /* çini panel: köşk cephesinde turkuaz madalyonlar */
  for (let i = 0; i < 7; i++) {
    const x = 800 - 250 + i * 74;
    s += `<path d="M${x},596 q18,-22 36,0 q-18,22 -36,0 Z" fill="#4f9ea6" opacity=".55"/>`;
  }
  /* lale tarhı */
  s += `<rect x="120" y="700" width="1360" height="26" rx="13" fill="${dark(r.land, 0.35)}" opacity=".5"/>`;
  for (let i = 0; i < 34; i++) {
    const x = 150 + i * 40, h = 62 + (i % 3) * 10;
    s += `<path d="M${x},700 q0,-${h * 0.6} 0,-${h}" stroke="#4b7a44" stroke-width="4" fill="none"/>` +
      `<path d="M${x - 11},${700 - h} q11,-20 22,0 q-11,16 -22,0 Z" fill="${i % 3 === 0 ? '#d94f6b' : (i % 3 === 1 ? '#f0a1b2' : '#f6d98a')}"/>`;
  }
  return s;
}

/* Sofra: ziyafet sofrası — saray + altın tepsiler */
function sofraScene(r) {
  let s = palaceScene(r, { domes: 5, minarets: 4, wide: 800, gold: '#d9a93f' });
  /* altın tepsiler */
  for (const [x, y, sc] of [[330, 742, 1], [800, 760, 1.25], [1270, 742, 1]]) {
    s += `<ellipse cx="${x}" cy="${y}" rx="${76 * sc}" ry="${22 * sc}" fill="#b8862f"/>` +
      `<ellipse cx="${x}" cy="${y - 6 * sc}" rx="${76 * sc}" ry="${22 * sc}" fill="#e8c766"/>` +
      `<ellipse cx="${x}" cy="${y - 10 * sc}" rx="${52 * sc}" ry="${14 * sc}" fill="#f6e3ad"/>`;
    for (let i = 0; i < 5; i++) {
      s += `<rect x="${x - 40 * sc + i * 18 * sc}" y="${y - 20 * sc}" width="${13 * sc}" height="${11 * sc}" rx="3" fill="#c88a3c"/>`;
    }
  }
  return s;
}

/* ============================================================== KOMPOZİSYON */
function buildSvg(r, kind) {
  const skyTop = r.sky1, skyBot = r.sky2;
  const land = r.land, accent = r.accent;
  const gold = '#d9a93f';

  let landmark = '';
  if (kind === 'bridge') landmark = bridgeScene(r);
  else if (kind === 'candy') landmark = candyScene(r);
  else if (kind === 'harem') landmark = haremScene(r);
  else if (kind === 'sofra') landmark = sofraScene(r);
  else landmark = palaceScene(r, { domes: 3 });

  /* yapraklı ağaçlar: hacim veren üç katman */
  const tree = (x, baseY, h, tone) => {
    const rr = h * 0.3;
    return `<g><ellipse cx="${x}" cy="${baseY}" rx="${rr * 1.1}" ry="${h * 0.045}" fill="#000" opacity=".13"/>` +
      `<rect x="${x - h * 0.026}" y="${baseY - h * 0.5}" width="${h * 0.052}" height="${h * 0.52}" rx="${h * 0.026}" fill="#6b4a2a"/>` +
      `<circle cx="${x}" cy="${baseY - h * 0.62}" r="${rr}" fill="${tone}"/>` +
      `<circle cx="${x - rr * 0.62}" cy="${baseY - h * 0.5}" r="${rr * 0.68}" fill="${dark(tone, 0.1)}"/>` +
      `<circle cx="${x + rr * 0.66}" cy="${baseY - h * 0.54}" r="${rr * 0.62}" fill="${light(tone, 0.12)}"/>` +
      `<circle cx="${x - rr * 0.24}" cy="${baseY - h * 0.82}" r="${rr * 0.5}" fill="${light(tone, 0.28)}" opacity=".9"/></g>`;
  };

  const garden = kind === 'candy' ? '' :
    hedge(60, 592, 330, 30, dark(land, 0.24)) +
    hedge(1210, 592, 330, 30, dark(land, 0.24)) +
    tree(132, 664, 210, '#4f8b57') +
    cypress(214, 662, 176, '#3f7a4c') +
    tree(1468, 664, 220, '#4f8b57') +
    cypress(1388, 662, 172, '#3f7a4c') +
    cypress(300, 690, 120, '#57965f') +
    cypress(1300, 690, 124, '#57965f') +
    flowerBed(140, 712, 340, accent) +
    flowerBed(1120, 712, 340, accent);

  const water = (kind === 'bridge' || kind === 'candy') ? '' :
    `<g>` +
    `<ellipse cx="800" cy="790" rx="312" ry="58" fill="${dark(land, 0.16)}" opacity=".55"/>` +
    `<ellipse cx="800" cy="780" rx="300" ry="52" fill="${light(land, 0.42)}"/>` +
    `<ellipse cx="800" cy="774" rx="288" ry="48" fill="url(#pool)"/>` +
    `<ellipse cx="800" cy="770" rx="288" ry="45" fill="none" stroke="${gold}" stroke-width="3.4" opacity=".8"/>` +
    `<ellipse cx="700" cy="762" rx="86" ry="12" fill="#fff" opacity=".28"/>` +
    `<rect x="796" y="694" width="8" height="76" rx="4" fill="${light(land, 0.6)}"/>` +
    `<path d="M800,696 q-42,-36 -78,-6" stroke="#eaf8ff" stroke-width="7" fill="none" opacity=".9" stroke-linecap="round"/>` +
    `<path d="M800,696 q42,-36 78,-6" stroke="#eaf8ff" stroke-width="7" fill="none" opacity=".9" stroke-linecap="round"/>` +
    `<path d="M800,696 q0,-46 0,-58" stroke="#ffffff" stroke-width="7" fill="none" opacity=".95" stroke-linecap="round"/>` +
    `<circle cx="800" cy="694" r="4" fill="#fff"/>` +
    `</g>`;

  /* ön plan çerçeveleme: köşelerde koyu yapraklar (derinlik) */
  const fore = `<g opacity=".92">` +
    `<path d="M0,900 L0,742 Q86,700 168,760 Q236,812 190,900 Z" fill="${dark('#2d5a3c', 0.1)}"/>` +
    `<path d="M1600,900 L1600,752 Q1512,706 1430,764 Q1364,816 1414,900 Z" fill="${dark('#2d5a3c', 0.1)}"/>` +
    `</g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${skyTop}"/><stop offset=".55" stop-color="${skyBot}"/><stop offset="1" stop-color="${light(skyBot, 0.34)}"/>
    </linearGradient>
    <radialGradient id="sun" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(1250 170) scale(340)">
      <stop offset="0" stop-color="#fff6cf" stop-opacity=".9"/><stop offset=".4" stop-color="#ffeec2" stop-opacity=".42"/><stop offset="1" stop-color="#ffeec2" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="far" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${light(land, 0.42)}"/><stop offset="1" stop-color="${light(land, 0.16)}"/>
    </linearGradient>
    <linearGradient id="near" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${light(land, 0.1)}"/><stop offset="1" stop-color="${dark(land, 0.08)}"/>
    </linearGradient>
    <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${light(land, 0.6)}"/><stop offset=".5" stop-color="${light(land, 0.46)}"/><stop offset="1" stop-color="${light(land, 0.36)}"/>
    </linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9ad0e0"/><stop offset="1" stop-color="#4e8fa8"/>
    </linearGradient>
    <radialGradient id="pool" cx=".42" cy=".18" r=".95">
      <stop offset="0" stop-color="#d9f2ff"/><stop offset=".55" stop-color="#8fcbe2"/><stop offset="1" stop-color="#5aa3c0"/>
    </radialGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="11"/></filter>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <circle cx="1250" cy="170" r="340" fill="url(#sun)"/>
  <circle cx="1250" cy="170" r="44" fill="#fffaea" opacity=".9"/>
  ${cloud(250, 152, 1.3, 0.92)}
  ${cloud(706, 92, 0.92, 0.78)}
  ${cloud(1162, 220, 0.74, 0.62)}

  <path d="M0,462 Q210,384 430,436 Q640,486 860,446 Q1090,404 1300,446 Q1460,476 1600,452 L1600,606 L0,606 Z" fill="url(#far)"/>
  <path d="M0,512 Q260,464 520,502 Q820,546 1120,506 Q1360,474 1600,510 L1600,646 L0,646 Z" fill="url(#near)"/>

  ${landmark}
  ${garden}

  <rect x="0" y="674" width="${W}" height="${H - 674}" fill="url(#ground)"/>
  <rect x="0" y="674" width="${W}" height="26" fill="${dark(land, 0.1)}" opacity=".35"/>
  ${water}
  ${kind === 'bridge' || kind === 'candy' ? '' :
      `<rect x="0" y="856" width="${W}" height="44" fill="${light(land, 0.52)}"/>` +
      `<rect x="0" y="850" width="${W}" height="7" fill="${gold}" opacity=".5"/>`}

  ${fore}
  <rect width="${W}" height="${H}" fill="#fffdf7" opacity=".035"/>
  </svg>`;
}

/* ------------------------------------------------------------------ chrome */
function findChrome() {
  const cands = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  ].filter(Boolean);
  for (const c of cands) if (fs.existsSync(c)) return c;
  throw new Error('Chrome/Edge bulunamadı — CHROME_PATH ver.');
}

function main() {
  const only = (process.argv.find((a) => a.startsWith('--only=')) || '').split('=')[1];
  const onlySet = only ? new Set(only.split(',').map(Number)) : null;

  const regions = loadRegions();
  const KIND = { 5: 'kiosk', 6: 'sofra', 7: 'bridge', 8: 'candy', 9: 'harem', 10: 'palace' };

  fs.mkdirSync(TMP, { recursive: true });
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = findChrome();

  const made = [];
  for (const r of regions) {
    if (r.index < 5) continue;
    if (onlySet && !onlySet.has(r.index)) continue;

    const svg = buildSvg(r, KIND[r.index] || 'palace');
    const page = path.join(TMP, `w${r.index}.html`);
    fs.writeFileSync(page,
      `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;padding:0;overflow:hidden;background:#fff}svg{display:block}</style>${svg}`,
      'utf8');

    const png = path.join(OUT, `world-${String(r.index).padStart(2, '0')}.png`);
    execFileSync(chrome, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--window-size=${W},${H}`,
      '--virtual-time-budget=4000',
      `--user-data-dir=${path.join(TMP, 'profile')}`,
      `--screenshot=${png}`,
      'file:///' + page.replace(/\\/g, '/')
    ], { stdio: 'ignore', timeout: 120000 });

    made.push(png);
    console.log('  ✓ ' + path.relative(ROOT, png));
  }

  if (!made.length) { console.log('üretilecek dünya yok'); return; }

  /* PNG → JPEG (uygulama boyutu için) */
  const ps = path.join(__dirname, 'png2jpg.ps1');
  execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps, '-dir', OUT], {
    stdio: 'inherit', timeout: 180000
  });
  console.log('\n→ hazır: ' + path.relative(ROOT, OUT));
}

main();
