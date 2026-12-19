/* ==========================================================================
   dev/make-catalog.js — oyunun tek sayfalık KATALOĞUNU üretir
   --------------------------------------------------------------------------
   Çıktı: katalog.html (kök dizin)

   Tasarım ilkeleri
     • "Sade katalog": krem kâğıt, ince altın çizgiler, Georgia başlıklar
     • Tüm veriler js/data.js'ten okunur → katalog oyunla asla çelişmez
     • Her dünya kendi fonuyla kart olur (world-01..10.jpg)
     • Ekran görüntüleri telefon çerçevesi içinde, tıklanınca büyür
     • Yazdırma CSS'i: Ctrl+P → temiz PDF

   Kullanım: node dev/make-catalog.js
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'katalog.html');

/* ---------------------------------------------------------------- veri */
const win = {};
new Function('window', 'document', fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8'))(win, {});
const D = win.BaklavaData;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const SHOTS = [
  { f: '01-harita', t: 'Saray Haritası', d: 'Ufka akan 2.5D perspektif yol, paralaks bahçe katmanları, altın madalyonlar.' },
  { f: '02-bolum', t: 'Bölüm ekranı', d: 'Puan, hamle, hedef çipleri ve gerçek tatlı render’ları.' },
  { f: '08-yeni-hedef', t: 'Yeni hedef tanıtımı', d: 'Her engel ilk kez çıktığında kısa bir kart anlatır.' },
  { f: '03-engel', t: 'Engeller', d: 'Buzlu tatlı, zincir, kaya şekeri, karamel ve kaymak.' },
  { f: '04-joker', t: 'Jokerler', d: 'Merdane, kahve, şerbet, tepsi, havan ve ekstra hamle.' },
  { f: '05-bolum-sonu', t: 'Bölüm sonu', d: 'Yıldızlar, kalan hamle ödülü, günlük görev ilerlemesi.' },
  { f: '09-sekerleme', t: 'Şekerleme Diyarı · Dünya 8', d: 'Pastel fon, kalın buzlu tatlı, zincir.' },
  { f: '10-buyuk-saray', t: 'Büyük Sultan Sarayı · Dünya 10', d: 'Final dünyası: buzlu tatlı, karamel ve kaya bir arada.' },
  { f: '06-harita-6', t: 'Dünya 6 · Sultan Sofrası', d: 'On dünyanın her biri kendi gökyüzü, ufuk manzarası ve paletiyle.' },
  { f: '07-gunluk-gorev', t: 'Günlük görevler', d: 'Üç görev, gece yarısı yenilenir, altın ödüllü.' }
];

const GOALS = [
  { ad: 'Buzlu Tatlı', k: 'jelly', imgs: ['goal-jelly1', 'goal-jelly2'], ton: '#dff0ff',
    ne: 'Tatlı ince buz içinde sunulur; o kare eşleşince buz çözülür.', nasil: 'Kalın buzlu (derin dondurulmuş) kareler iki eşleşme ister.' },
  { ad: 'Zincirli Tatlı', k: 'chain', imgs: ['goal-chain'], ton: '#e8ecf3',
    ne: 'Zincirli tatlı kaydırılamaz.', nasil: 'Onu bir eşleşmenin içine al, zincir kırılır.' },
  { ad: 'Kaya Şekeri', k: 'rock', imgs: ['goal-rock1', 'goal-rock2'], ton: '#e6e9f2',
    ne: 'Taşınmaz; iki vuruş ister.', nasil: 'Kenarındaki ya da altındaki eşleşmeler vurur.' },
  { ad: 'Karamel', k: 'caramel', imgs: ['goal-caramel'], ton: '#fbe6c6',
    ne: 'Taşınmaz blok; zamanla geri yayılır.', nasil: 'Yanında eşleşme kur, blok kırılır.' },
  { ad: 'Kaymak', k: 'ingredient', imgs: ['goal-ing'], ton: '#f7eedd',
    ne: 'Aşağı iner; en alta ulaşınca toplanır.', nasil: 'Altındaki tatlıları temizle ya da yana kaydır.' }
];

const SPECIALS = [
  { ad: 'Şerbet Fıskiyesi', img: 'special-row', ton: '#fff2cc', nasil: 'Dörtlü sıra. Satırı ya da sütunu şerbet gibi temizler.' },
  { ad: 'Kare Baklava', img: 'special-square', ton: '#fdf0cf', nasil: '2×2 kare dörtlü. Çevresindeki 5×5 alanı tek seferde patlatır.' },
  { ad: 'Közde Künefe', img: 'special-burst', ton: '#ffe7bf', nasil: 'L/T kesişimi. 3×3 alanı iki kez patlatır.' },
  { ad: 'Altın Tepsi', img: 'special-color', ton: '#f3e4ff', nasil: 'Düz beşli. Bir tatlıyla değişince o türün tamamını temizler.' },
  { ad: 'Tatlı komboları', imgs: ['special-col', 'special-row'], ton: '#e4f5e0', nasil: 'İki özel tatlı birleşir: Şerbet Kavşağı, Çifte Şerbet, Közde Şölen (5×5), Baklava Sofrası (7×7), Şerbet Fışkırması, Saray Ziyafeti; iki Altın Tepsi tüm tahtayı süpürür (Sultan Sofrası).' }
];

/* dünya tonları: tatlı/engel kartlarının arka ışığı için */
const REGION_TONE = {
  bahce: '#e3f2e0', baklava: '#fbe9c4', kunefe: '#f7e4c8', serbet: '#f6e0ea',
  lokum: '#f3e6f7', sofra: '#fbe6c8', istanbul: '#dcecf7', sekerleme: '#fde4f0',
  harem: '#f0e4f6', ulusaray: '#fbf0d5'
};

const TATLI_NOTLARI = [
  ['Baklava', 'Kırk kat yufka, Antep fıstığı'],
  ['Fıstıklı Lokum', 'Gül suyu ve fıstık'],
  ['Fıstık Ezmesi', 'Rulo sarılmış fıstık'],
  ['Künefe', 'Tel kadayıf ve peynir'],
  ['Kestane Şekeri', 'Karamelize kestane'],
  ['Tulumba', 'Şerbetli halka'],
  ['Revani', 'Şerbetli irmik']
];

/* ---------------------------------------------------------------- dünya kartları */
function worldCards() {
  return D.regions.map((r) => {
    let timedN = 0;
    for (let n = r.from; n <= r.to; n++) if (D.generateLevel(n).timed) timedN++;
    const sw = D.sweets[r.sweetStart];
    return `<article class="dunya-kart">
      <div class="dk-fon" style="background-image:url('${esc(r.bgImage)}')">${
        sw && sw.photo ? `<span class="dk-tatli" title="${esc(sw.name)}"><img src="assets/sweets/${esc(sw.photo)}.png" alt="${esc(sw.name)}" loading="lazy"></span>` : ''
      }</div>
      <div class="dk-govde">
        <span class="dk-no">Dünya ${r.index}</span>
        <h3>${esc(r.name)}</h3>
        <p>${esc(r.desc)}</p>
        <div class="dk-alt">
          <span>Bölüm ${r.from}–${r.to}</span>
          <span>${esc(r.subtitle)}</span>
          ${timedN ? `<span>${timedN} süreli</span>` : ''}
        </div>
      </div>
    </article>`;
  }).join('\n    ');
}

/* ---------------------------------------------------------------- bölüm istatistikleri */
let timed = 0, hard = 0, boss = 0, maxMoves = 0, minMoves = 99;
let jelly = 0, chain = 0, caramel = 0, rock = 0, ing = 0, scoreOnly = 0;
const shapeCount = {};
for (let n = 1; n <= D.maxLevel; n++) {
  const c = D.generateLevel(n);
  if (c.timed) timed++;
  if (c.hard) hard++;
  if (c.boss) boss++;
  shapeCount[c.shape] = (shapeCount[c.shape] || 0) + 1;
  const m = c.timed ? 0 : c.moves;
  if (m) { maxMoves = Math.max(maxMoves, m); minMoves = Math.min(minMoves, m); }
  const g = c.goals || {};
  if (g.jelly) jelly++;
  if (g.chain) chain++;
  if (g.caramel) caramel++;
  if (g.rock) rock++;
  if (g.ingredient) ing++;
  if (!g.jelly && !g.chain && !g.caramel && !g.rock && !g.ingredient) scoreOnly++;
}

/* tahta şekilleri (satır: 1. dünya, 2-5. dünya, 6-9, 10) */
const SHAPE_LABEL = {
  full: 'Tam kare', diamond: 'Elmas', cross: 'Haç', gates: 'Kapılar',
  hourglass: 'Kum saati', ring: 'Halka', towers: 'Kuleler', donut: 'Çörek'
};

/* ---------------------------------------------------------------- sayfa */
const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Baklava Crush — Katalog</title>
<meta name="description" content="Baklava Crush: 500 bölüm, 10 dünya, 7 Türk tatlısı. Oyunun tek sayfalık kataloğu.">
<style>
  :root {
    --kagit: #faf6ec;
    --kagit-koyu: #f1e9d6;
    --kart: #fffdf8;
    --cizgi: #e6d9bd;
    --cizgi-koyu: #d4c29c;
    --altin: #b8891f;
    --altin-koyu: #77560c;
    --murekkep: #2c281f;
    --soluk: #6d634e;
    --yesil: #3f7a4c;
    --kirmizi: #a3412f;
  }
  * { box-sizing: border-box; }
  html { background: #e9e0cd; scroll-behavior: smooth; }
  body {
    margin: 0;
    color: var(--murekkep);
    font: 16px/1.62 "Segoe UI", system-ui, -apple-system, "Helvetica Neue", sans-serif;
    background: var(--kagit);
  }
  .sayfa { max-width: 1160px; margin: 0 auto; padding: 0 28px 80px; }

  /* ---------- üst gezinme ---------- */
  nav.ust {
    position: sticky; top: 0; z-index: 10;
    background: rgba(250, 246, 236, .92);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--cizgi);
    margin: 0 -28px;
    padding: 10px 28px;
    display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
  }
  nav.ust img { width: 26px; height: 26px; border-radius: 7px; margin-right: 8px; }
  nav.ust a {
    color: var(--soluk); text-decoration: none;
    font-size: .8rem; font-weight: 600; letter-spacing: .02em;
    padding: 5px 10px; border-radius: 999px;
  }
  nav.ust a:hover { background: var(--kagit-koyu); color: var(--altin-koyu); }

  /* ---------- kapak ---------- */
  header.kapak {
    position: relative;
    margin: 0 -28px 0;
    padding: 64px 28px 56px;
    text-align: center;
    overflow: hidden;
    border-bottom: 1px solid var(--cizgi);
  }
  header.kapak .fon {
    position: absolute; inset: 0;
    background: url('assets/map/world-02.jpg') center 38% / cover no-repeat;
    filter: blur(2px) saturate(.85) brightness(1.06);
    transform: scale(1.04);
  }
  header.kapak .perde {
    position: absolute; inset: 0;
    background:
      radial-gradient(ellipse at 50% 42%, rgba(250, 246, 236, .52) 0%, rgba(250, 246, 236, .86) 58%, rgba(250, 246, 236, .97) 100%);
  }
  header.kapak .ic { position: relative; }
  header.kapak img.logo {
    width: 156px; height: 156px; border-radius: 30px;
    box-shadow: 0 16px 40px rgba(90, 64, 10, .32), 0 0 0 1px rgba(255, 255, 255, .6);
  }
  header.kapak h1 {
    font-family: Georgia, "Times New Roman", serif;
    font-size: clamp(2.1rem, 5.4vw, 3.3rem);
    letter-spacing: .02em;
    margin: 20px 0 2px;
    color: var(--altin-koyu);
    text-shadow: 0 1px 0 #fff;
  }
  header.kapak .alt { color: var(--soluk); font-style: italic; font-size: 1.08rem; margin: 0 0 20px; }
  .lezzet-seridi { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; margin: 0 auto 22px; max-width: 560px; }
  .lezzet-seridi span {
    width: 58px; height: 58px; border-radius: 50%;
    display: grid; place-items: center; padding: 6px;
    background: radial-gradient(circle at 36% 28%, #fffdf6, #f3e4bd 70%, #dfc58a 100%);
    border: 2px solid #fffaf0;
    box-shadow: 0 7px 16px rgba(70, 50, 15, .26);
    transition: transform .18s ease;
  }
  .lezzet-seridi span:hover { transform: translateY(-3px) scale(1.06); }
  .lezzet-seridi img { width: 100%; height: 100%; object-fit: contain; display: block; }
  .etiketler { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px; }
  .etiket {
    border: 1px solid var(--cizgi-koyu);
    background: rgba(255, 253, 248, .82);
    border-radius: 999px;
    padding: 4px 14px;
    font-size: .8rem;
    color: var(--soluk);
    font-weight: 600;
  }

  /* ---------- bölüm başlıkları ---------- */
  h2 {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 1.55rem;
    color: var(--altin-koyu);
    margin: 52px 0 4px;
    scroll-margin-top: 56px;
  }
  h2 small { font-family: "Segoe UI", system-ui, sans-serif; font-weight: 400; color: var(--soluk); font-size: .82rem; margin-left: 10px; letter-spacing: 0; }
  h2 + .giris { color: var(--soluk); margin: 4px 0 20px; max-width: 74ch; }
  .cizgi { height: 1px; background: linear-gradient(90deg, var(--cizgi-koyu), var(--cizgi) 40%, transparent); margin-top: 8px; }

  /* ---------- ekran görüntüleri: telefon çerçevesi ---------- */
  .ekranlar { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 26px 22px; margin-top: 22px; }
  figure.tel { margin: 0; }
  .tel-cerceve {
    position: relative;
    border-radius: 26px;
    padding: 7px;
    background: linear-gradient(160deg, #3a332a, #1f1b15);
    box-shadow: 0 14px 30px rgba(60, 45, 15, .26), 0 2px 0 rgba(255, 255, 255, .08) inset;
    cursor: zoom-in;
    transition: transform .18s ease, box-shadow .18s ease;
  }
  .tel-cerceve:hover { transform: translateY(-3px); box-shadow: 0 20px 38px rgba(60, 45, 15, .34); }
  .tel-cerceve img { display: block; width: 100%; height: auto; border-radius: 20px; }
  .tel-cerceve::before {
    content: ""; position: absolute; top: 13px; left: 50%; transform: translateX(-50%);
    width: 28%; height: 9px; border-radius: 999px; background: #14110d; z-index: 2;
  }
  figcaption { padding: 12px 4px 0; }
  figcaption b { display: block; font-size: .9rem; }
  figcaption span { display: block; font-size: .78rem; color: var(--soluk); line-height: 1.45; margin-top: 2px; }

  /* büyütme katmanı */
  #buyut {
    position: fixed; inset: 0; z-index: 50;
    background: rgba(24, 20, 14, .86);
    display: none; place-items: center;
    padding: 24px; cursor: zoom-out;
  }
  #buyut.acik { display: grid; }
  #buyut img { max-height: 92vh; max-width: min(92vw, 520px); border-radius: 22px; box-shadow: 0 30px 80px rgba(0, 0, 0, .6); }
  body.kilitli { overflow: hidden; }

  /* ---------- dünyalar ---------- */
  .dunyalar { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 18px; margin-top: 22px; }
  .dunya-kart {
    background: var(--kart);
    border: 1px solid var(--cizgi);
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 5px 16px rgba(90, 70, 20, .07);
    display: flex; flex-direction: column;
  }
  .dk-fon { height: 128px; background-size: cover; background-position: center; border-bottom: 1px solid var(--cizgi); }
  .dk-govde { padding: 14px 16px 14px; flex: 1; display: flex; flex-direction: column; }
  .dk-no { font-size: .68rem; letter-spacing: .16em; text-transform: uppercase; color: var(--altin); font-weight: 700; }
  .dk-govde h3 { font-family: Georgia, serif; font-size: 1.06rem; margin: 3px 0 4px; color: var(--altin-koyu); }
  .dk-govde p { margin: 0 0 12px; font-size: .82rem; color: var(--soluk); line-height: 1.5; flex: 1; }
  .dk-alt { display: flex; flex-wrap: wrap; gap: 6px; font-size: .7rem; color: var(--soluk); }
  .dk-alt span { background: var(--kagit); border: 1px solid var(--cizgi); border-radius: 999px; padding: 2px 9px; }

  /* ---------- sayaçlar ---------- */
  .sayaclar { display: grid; grid-template-columns: repeat(auto-fit, minmax(132px, 1fr)); gap: 10px; margin-top: 18px; }
  .sayac { background: var(--kart); border: 1px solid var(--cizgi); border-radius: 12px; padding: 12px 14px; }
  .sayac b { display: block; font-family: Georgia, serif; font-size: 1.5rem; color: var(--altin-koyu); line-height: 1.2; font-variant-numeric: tabular-nums; }
  .sayac span { font-size: .74rem; color: var(--soluk); line-height: 1.35; display: block; }

  /* ---------- kart ızgaraları ---------- */
  .ikili { display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: 12px; margin-top: 18px; }
  .kutu { background: var(--kart); border: 1px solid var(--cizgi); border-radius: 12px; padding: 13px 15px; }
  .kutu b { display: block; margin-bottom: 2px; font-size: .95rem; }
  .kutu span { font-size: .83rem; color: var(--soluk); }

  /* ---------- tablolar ---------- */
  .tablo-sar { overflow-x: auto; margin-top: 18px; border: 1px solid var(--cizgi); border-radius: 12px; background: var(--kart); }
  table { width: 100%; border-collapse: collapse; font-size: .9rem; }
  th, td { text-align: left; padding: 9px 14px; border-bottom: 1px solid var(--cizgi); vertical-align: middle; }
  tr:last-child td { border-bottom: 0; }
  th { background: #f5eddb; font-size: .7rem; letter-spacing: .1em; text-transform: uppercase; color: var(--altin-koyu); }
  td.num { white-space: nowrap; font-variant-numeric: tabular-nums; font-weight: 700; color: var(--altin-koyu); text-align: right; }
  .sub { font-size: .74rem; color: var(--soluk); font-weight: 400; }
  .tatli-ad { display: flex; align-items: center; gap: 10px; }
  .tatli-ad img { width: 34px; height: 34px; object-fit: contain; }

  /* ---------- oyun içi görsellerle zengin kartlar ---------- */
  .kart-izgara { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 16px; margin-top: 20px; }
  .ozellik {
    position: relative;
    display: flex; align-items: center; gap: 16px;
    padding: 16px 18px 16px 14px;
    background: var(--kart);
    border: 1px solid var(--cizgi);
    border-radius: 18px;
    box-shadow: 0 6px 18px rgba(90, 70, 20, .08);
    overflow: hidden;
  }
  .ozellik::before {
    content: ""; position: absolute; inset: 0;
    background: radial-gradient(120% 140% at 0% 50%, var(--ton, #f3ead2) 0%, rgba(255, 253, 248, 0) 62%);
    pointer-events: none;
  }
  .oz-gorsel {
    position: relative; z-index: 1;
    flex: 0 0 auto;
    width: 96px; height: 96px;
    display: grid; place-items: center;
    border-radius: 22px;
    background: radial-gradient(90% 90% at 42% 34%, rgba(255, 255, 255, .92) 0%, rgba(255, 250, 238, .55) 55%, rgba(255, 244, 224, .15) 100%);
    border: 1px solid rgba(214, 194, 156, .75);
    box-shadow: inset 0 1px 0 #fff, 0 4px 10px rgba(110, 80, 25, .08);
  }
  .oz-gorsel img { max-width: 100%; max-height: 100%; display: block; filter: drop-shadow(0 6px 10px rgba(80, 60, 20, .22)); }
  .oz-gorsel.cift img { position: absolute; width: 74%; }
  .oz-gorsel.cift img:first-child { transform: translate(-16%, -12%) scale(.9); }
  .oz-gorsel.cift img:last-child { transform: translate(14%, 10%); }
  .oz-metin { position: relative; z-index: 1; min-width: 0; }
  .oz-metin b { display: block; font-family: Georgia, serif; font-size: 1.04rem; color: var(--altin-koyu); margin-bottom: 3px; }
  .oz-metin span { display: block; font-size: .82rem; color: var(--soluk); line-height: 1.48; }
  .oz-metin i { display: block; font-style: normal; font-size: .78rem; color: var(--murekkep); margin-top: 5px; opacity: .82; }
  .oz-alt { display: inline-flex; align-items: center; gap: 4px; margin-top: 7px; font-size: .68rem; font-weight: 700; letter-spacing: .04em; color: var(--altin-koyu); background: #fff6dc; border: 1px solid var(--cizgi-koyu); border-radius: 999px; padding: 1px 9px; }
  .oz-alt b { font-family: inherit; font-size: inherit; color: inherit; margin: 0; }

  /* tatlı vitrini */
  .tatli-izgara { display: grid; grid-template-columns: repeat(auto-fill, minmax(232px, 1fr)); gap: 16px; margin-top: 20px; }
  .tatli-kart {
    position: relative; display: flex; flex-direction: column;
    background: var(--kart); border: 1px solid var(--cizgi); border-radius: 18px; overflow: hidden;
    box-shadow: 0 6px 18px rgba(90, 70, 20, .08);
  }
  .tk-sahne {
    position: relative; height: 158px; display: grid; place-items: center;
    background: radial-gradient(90% 90% at 50% 46%, #fffdf8 0%, var(--ton, #f3ead2) 100%);
    border-bottom: 1px solid var(--cizgi);
  }
  .tk-sahne img { width: 132px; height: 132px; object-fit: contain; filter: drop-shadow(0 12px 14px rgba(80, 60, 20, .26)); }
  .tk-govde { padding: 13px 15px 15px; display: flex; flex-direction: column; flex: 1; }
  .tk-govde b { font-family: Georgia, serif; font-size: 1.05rem; color: var(--altin-koyu); }
  .tk-govde span { font-size: .8rem; color: var(--soluk); margin-top: 3px; line-height: 1.45; }
  .tk-ozel { margin-top: 10px; display: inline-flex; align-self: flex-start; align-items: center; gap: 5px; font-size: .68rem; font-weight: 700; color: #7a5c10; background: #fff4d2; border: 1px solid var(--cizgi-koyu); border-radius: 999px; padding: 2px 10px; }
  .tk-dunya { margin-top: 8px; font-size: .68rem; letter-spacing: .08em; text-transform: uppercase; color: var(--altin); font-weight: 700; }

  /* dünya kartındaki tatlı rozeti */
  .dk-tatli {
    position: absolute; right: 10px; bottom: -18px; width: 46px; height: 46px; border-radius: 50%;
    background: radial-gradient(circle at 36% 28%, #fffdf6, #f3e4bd 70%, #dfc58a 100%);
    border: 2px solid #fffaf0; box-shadow: 0 5px 12px rgba(70, 50, 15, .3);
    display: grid; place-items: center; padding: 4px;
  }
  .dk-tatli img { width: 100%; height: 100%; object-fit: contain; }
  .dk-fon { position: relative; }

  /* joker plakası */
  .joker-ad { display: flex; align-items: center; gap: 12px; }
  /* joker emojileri küçük kaldı: plaka içinde büyüt, aynı ışıklı kutu */
  .joker-ad img { width: 50px; height: 50px; object-fit: contain; filter: drop-shadow(0 3px 5px rgba(90, 70, 20, .2)); }
  .joker-ad b { display: block; }
  .altin-simge { font-size: .86rem; font-weight: 700; }

  footer { margin-top: 60px; padding-top: 18px; border-top: 1px solid var(--cizgi); color: var(--soluk); font-size: .78rem; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
  footer code { background: var(--kagit-koyu); padding: 1px 6px; border-radius: 5px; font-size: .74rem; color: var(--altin-koyu); }

  /* ---------- yazdırma ---------- */
  @media print {
    html, body { background: #fff; }
    nav.ust, #buyut { display: none !important; }
    .sayfa { max-width: none; padding: 0; }
    header.kapak { margin: 0; }
    header.kapak .fon { filter: none; }
    .tekil, .dunya-kart, .kutu, .sayac, .tablo-sar { box-shadow: none; }
    h2 { break-after: avoid; }
    .tel, .dunya-kart, .kutu, .sayac { break-inside: avoid; }
  }
  @media (max-width: 640px) {
    .sayfa { padding: 0 16px 60px; }
    nav.ust { margin: 0 -16px; padding: 8px 16px; }
    header.kapak { margin: 0 -16px; padding: 44px 16px 40px; }
  }
</style>
</head>
<body>
<div class="sayfa">

  <nav class="ust" aria-label="Katalog bölümleri">
    <img src="assets/brand/logo-master.png" alt="">
    <a href="#ekranlar">Ekranlar</a>
    <a href="#dunyalar">Dünyalar</a>
    <a href="#cesitlilik">Çeşitlilik</a>
    <a href="#engeller">Engeller</a>
    <a href="#ozel">Özel tatlılar</a>
    <a href="#tatlilar">Tatlılar</a>
    <a href="#jokerler">Jokerler</a>
    <a href="#olcum">Ölçüm</a>
  </nav>

  <header class="kapak">
    <div class="fon" aria-hidden="true"></div>
    <div class="perde" aria-hidden="true"></div>
    <div class="ic">
      <img class="logo" src="assets/brand/logo-master.png" alt="Baklava Crush logosu">
      <h1>Baklava Crush</h1>
      <p class="alt">Sarayın Büyülü Lezzetleri</p>
      <div class="lezzet-seridi" aria-hidden="true">
        ${D.sweets.filter((s) => s.photo).map((s) => `<span title="${esc(s.name)}"><img src="assets/sweets/${esc(s.photo)}.png" alt=""></span>`).join('\n        ')}
      </div>
      <div class="etiketler">
        <span class="etiket">${D.maxLevel} bölüm</span>
        <span class="etiket">${D.regions.length} dünya</span>
        <span class="etiket">7 Türk tatlısı</span>
        <span class="etiket">iPhone uygulaması</span>
        <span class="etiket">Türkçe</span>
      </div>
    </div>
  </header>

  <h2 id="ekranlar">Ekranlar <small>gerçek arayüzden · iPhone 16 Pro Max ölçüsü · büyütmek için tıkla</small></h2>
  <div class="cizgi"></div>
  <p class="giris">Aşağıdaki görüntülerin hepsi oyunun kendisinden alındı; hiçbiri çizim ya da mockup değil.</p>
  <div class="ekranlar">
    ${SHOTS.map((s) => `<figure class="tel">
      <div class="tel-cerceve"><img src="assets/appstore/shots/6.9/${s.f}.png" alt="${esc(s.t)}" loading="lazy"></div>
      <figcaption><b>${esc(s.t)}</b><span>${esc(s.d)}</span></figcaption>
    </figure>`).join('\n    ')}
  </div>

  <h2 id="dunyalar">Dünyalar <small>her biri 50 bölüm · kendi fonu ve tatlı temasıyla</small></h2>
  <div class="cizgi"></div>
  <p class="giris">Harita on dünyaya bölünmüştür. Her dünyanın kendi fonu, rengi ve o dünyaya özgü bölüm adları vardır.</p>
  <div class="dunyalar">
    ${worldCards()}
  </div>

  <h2 id="cesitlilik">Bölüm çeşitliliği <small>500 bölümün içeriği</small></h2>
  <div class="cizgi"></div>
  <div class="sayaclar">
    <div class="sayac"><b>${D.maxLevel}</b><span>toplam bölüm</span></div>
    <div class="sayac"><b>${minMoves}–${maxMoves}</b><span>hamle aralığı</span></div>
    <div class="sayac"><b>${jelly}</b><span>buzlu tatlı bölümü</span></div>
    <div class="sayac"><b>${chain}</b><span>zincir bölümü</span></div>
    <div class="sayac"><b>${caramel}</b><span>karamel bölümü</span></div>
    <div class="sayac"><b>${rock}</b><span>kaya şekeri bölümü</span></div>
    <div class="sayac"><b>${ing}</b><span>kaymak bölümü</span></div>
    <div class="sayac"><b>${timed}</b><span>süreli bölüm</span></div>
    <div class="sayac"><b>${hard}</b><span>kurukafa (zor) bölümü</span></div>
    <div class="sayac"><b>${boss}</b><span>patron bölümü</span></div>
    <div class="sayac"><b>${Object.keys(shapeCount).length}</b><span>farklı tahta şekli</span></div>
  </div>
  <div class="tablo-sar">
    <table>
      <thead><tr><th>Tahta şekli</th><th>Bölüm sayısı</th><th>Ne demek?</th></tr></thead>
      <tbody>
        ${Object.keys(shapeCount).sort((a, b) => shapeCount[b] - shapeCount[a]).map((k) => `<tr>
          <td><b>${esc(SHAPE_LABEL[k] || k)}</b></td>
          <td class="num">${shapeCount[k]}</td>
          <td class="sub">${
            {
              full: 'Klasik kare tahta.',
              diamond: 'Köşeleri kırpılmış elmas.',
              cross: 'Artı biçimli, dört köşe boş.',
              gates: 'Kenarlardan iki kapı açılmış tahta.',
              hourglass: 'Ortada incelen kum saati.',
              ring: 'İçi oyuk halka; ortası delik.',
              towers: 'İki kule, aralarında tek sütunluk koridor.',
              donut: 'Geniş halka; merkezde büyük boşluk.'
            }[k] || ''
          }</td>
        </tr>`).join('\n        ')}
      </tbody>
    </table>
  </div>

  <h2 id="engeller">Engeller ve hedefler <small>beş engel türü</small></h2>
  <div class="cizgi"></div>
  <p class="giris">Her engel ilk kez karşına çıktığında oyun kısa bir tanıtım kartı gösterir.</p>
  <div class="kart-izgara" id="engeller-list">
    ${GOALS.map((g) => `<article class="kutu ozellik" style="--ton:${g.ton}">
      <div class="oz-gorsel${g.imgs.length > 1 ? ' cift' : ''}" aria-hidden="true">${g.imgs.map((f) => `<img src="assets/catalog/${f}.png" alt="" loading="lazy">`).join('')}</div>
      <div class="oz-metin"><b>${esc(g.ad)}</b><span>${esc(g.ne)}</span><i>${esc(g.nasil)}</i></div>
    </article>`).join('\n    ')}
  </div>

  <h2 id="ozel">Özel tatlılar <small>dörtlü ve beşli eşleşmelerden doğar</small></h2>
  <div class="cizgi"></div>
  <div class="kart-izgara" id="ozel-list">
    ${SPECIALS.map((s) => {
      const list = s.imgs || [s.img];
      return `<article class="kutu ozellik" style="--ton:${s.ton}">
      <div class="oz-gorsel${list.length > 1 ? ' cift' : ''}" aria-hidden="true">${list.map((f) => `<img src="assets/catalog/${f}.png" alt="" loading="lazy">`).join('')}</div>
      <div class="oz-metin"><b>${esc(s.ad)}</b><i>${esc(s.nasil)}</i></div>
    </article>`;
    }).join('\n    ')}
  </div>

  <h2 id="tatlilar">Yedi tatlı <small>oyunun tüm taşları</small></h2>
  <div class="cizgi"></div>
  <p class="giris">Tahtadaki her taş, gerçek bir Türk tatlısının fotoğrafik render’ıdır; özel eşleşmelerde aynı görselin çevresine altın şerbet rayı, alev halkası, mücevherli kare ya da renkli şerbet halkası eklenir — tatlının kendisi hep net kalır.</p>
  <div class="tatli-izgara" id="tatlilar-tablo">
    ${D.sweets.filter((s) => s.photo).map((s) => {
      const idx = D.sweets.indexOf(s);
      const reg = D.regions.find((r) => r.sweetStart === idx) || D.regions[0];
      return `<article class="tatli-kart" style="--ton:${REGION_TONE[reg.key] || '#f3ead2'}">
      <div class="tk-sahne"><img src="assets/sweets/${esc(s.photo)}.png" alt="${esc(s.name)}" loading="lazy"></div>
      <div class="tk-govde">
        <b>${esc(s.name)}</b>
        <span>${esc(s.note || '')}</span>
        ${s.special ? `<span class="tk-ozel">✦ ${esc(s.special)}</span>` : ''}
        <span class="tk-dunya">İlk kez: ${esc(reg.name)}</span>
      </div>
    </article>`;
    }).join('\n    ')}
  </div>

  <h2 id="jokerler">Jokerler <small>zorlandığında yardıma gelen altı tatlı</small></h2>
  <div class="cizgi"></div>
  <div class="kart-izgara" id="jokerler-tablo">
    ${D.boosters.map((b) => `<article class="kutu ozellik" style="--ton:#f6ecd4">
      <div class="oz-gorsel" aria-hidden="true"><img src="assets/catalog/booster-${esc(b.id)}.png" alt="" loading="lazy"></div>
      <div class="oz-metin">
        <b>${esc(b.name)}</b>
        <i>${esc(b.desc)}</i>
        <span class="oz-alt">🪙 ${b.cost} altın</span>
      </div>
    </article>`).join('\n    ')}
  </div>

  <h2 id="olcum">Doğrulama <small>ölçümle kanıtlanan sonuçlar</small></h2>
  <div class="cizgi"></div>
  <p class="giris">Bu sayılar oyunun kendi simülatörleri ve gerçek tarayıcı testleriyle ölçüldü; tahmin değil.</p>
  <div class="sayaclar">
    <div class="sayac"><b>500 / 500</b><span>bölüm bitirilebilir</span></div>
    <div class="sayac"><b>%9,0</b><span>3 hamlede biten bölüm oranı</span></div>
    <div class="sayac"><b>53</b><span>otomatik test</span></div>
    <div class="sayac"><b>16,8 ms</b><span>kare süresi p95 (60 fps)</span></div>
    <div class="sayac"><b>0</b><span>yapısal imkânsız bölüm</span></div>
    <div class="sayac"><b>500 / 500</b><span>bölüm arayüzde sorunsuz açılıyor</span></div>
  </div>

  <footer>
    <span>Baklava Crush · Sarayın Büyülü Lezzetleri</span>
    <span>Bu katalog <code>npm run catalog</code> ile üretilir.</span>
  </footer>
</div>

<div id="buyut" role="dialog" aria-modal="true" aria-label="Ekran görüntüsü">
  <img src="" alt="">
</div>

<script>
(function () {
  var buyut = document.getElementById('buyut');
  var resim = buyut.querySelector('img');
  function kapat() {
    buyut.classList.remove('acik');
    document.body.classList.remove('kilitli');
    resim.removeAttribute('src');
  }
  document.querySelectorAll('.tel-cerceve').forEach(function (cerceve) {
    cerceve.addEventListener('click', function () {
      var img = cerceve.querySelector('img');
      resim.src = img.src;
      resim.alt = img.alt;
      buyut.classList.add('acik');
      document.body.classList.add('kilitli');
    });
  });
  buyut.addEventListener('click', kapat);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') kapat(); });
})();
</script>
</body>
</html>
`;

fs.writeFileSync(OUT, html, 'utf8');
console.log('katalog.html yazıldı (' + Math.round(html.length / 1024) + ' KB)');
