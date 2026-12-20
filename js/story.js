/* ==========================================================================
   Baklava Crush — Hikâye ("Sarayın Büyülü Lezzetleri")
   --------------------------------------------------------------------------
   Veri: js/data.js → STORY (on perde, önsöz, karakterler, son söz).
   Bu dosya anlatıyı arayüze taşır; her bölümün kendi görsel kimliği vardır:
     • Önsöz      → gece kadifesi "masal kitabı": her sayfaya özel çizim
                    (şafak, tarçın rüzgârı, şölen sofrası)
     • Diyar      → ahşap rulolu parşömen + o diyarın kendi tablosu (postcard)
                    + perdeye özel renk ve mühür
     • Kapanış    → parşömen beratı: renkli çerçeve, mühür, mum; finalde
                    altın ışınlar ve taç
     • Defter     → deri kaplı kitap: parşömen rafı (10 yuva), sekmeli
                    perdeler, renkli portreli "Sofranın Yüzleri"
   İlerleme A.state.story içinde tutulur: { seen: {}, done: {}, prologue }.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = global.BaklavaApp;
  if (!A) return;
  var D = global.BaklavaData;
  var ST = D && D.story;
  if (!ST) return;

  var Story = {};

  function ic(name) {
    var U = global.BaklavaUI;
    return U && U.has(name) ? U.icon(name) : '';
  }

  function st() {
    var s = A.state;
    if (!s.story) s.story = { seen: {}, done: {}, prologue: false };
    if (!s.story.seen) s.story.seen = {};
    if (!s.story.done) s.story.done = {};
    return s.story;
  }

  /* ---------------------------------------------------------- perde görselleri
     Her perdenin renk ikilisi (koyu → açık), mührü ve kısa özü. */
  /* ta: koyu metin vurgusu (krem zeminde AA kontrast); a/b/deep: grafik tonları */
  var ART = [
    { emblem: 'rose',      a: '#2f8f6a', ta: '#277859', b: '#8fd3ae', deep: '#123f2d', label: 'Gül Kokulu Kapı' },
    { emblem: 'baklava',   a: '#b0731a', ta: '#946116', b: '#f0c56a', deep: '#5a3708', label: 'Kırk Kat Yufka' },
    { emblem: 'kunefe',    a: '#c2551a', ta: '#b24e18', b: '#f5a85a', deep: '#63260a', label: 'Közde Tel Tel' },
    { emblem: 'bazaar',    a: '#a63d6a', ta: '#a63d6a', b: '#e894b4', deep: '#4e1630', label: 'Çarşının Şerbeti' },
    { emblem: 'lokum',     a: '#6b4bb8', ta: '#6b4bb8', b: '#b9a2ee', deep: '#2f1f5c', label: 'Renklerin Sarayı' },
    { emblem: 'tray',      a: '#9a6a12', ta: '#8f6311', b: '#e8c56a', deep: '#4a3107', label: 'Altın Tepside Ziyafet' },
    { emblem: 'bosphorus', a: '#1f6f9c', ta: '#1f6f9c', b: '#7fc4e8', deep: '#0c3450', label: 'Boğaz’dan Esinti' },
    { emblem: 'candy',     a: '#c05b8a', ta: '#a54e77', b: '#f6b3d2', deep: '#5c2342', label: 'Bulutların Şekeri' },
    { emblem: 'tulip',     a: '#0f7f86', ta: '#0e777e', b: '#6fcbd1', deep: '#043c41', label: 'Lale ve Çini' },
    { emblem: 'crown',     a: '#a8791c', ta: '#8b6417', b: '#ffd97a', deep: '#4d3406', label: 'Yüzyıl Sofrası' }
  ];
  Story.art = function (index) { return ART[Math.min(ART.length, Math.max(1, index)) - 1]; };

  /* Perde mühürleri — 64×64, tek renk (currentColor) + beyaz ışık. */
  var EMBLEMS = {
    rose: '<path d="M8 56V34c0-9 6-16 14-16h20c8 0 14 7 14 16v22h-7V35c0-5-3-9-8-9H23c-5 0-8 4-8 9v21z" fill="currentColor" opacity=".55"/>' +
      '<circle cx="32" cy="34" r="11" fill="currentColor"/><path d="M32 26c5 0 8 3 8 8s-3 8-8 8-8-3-8-8 3-8 8-8zm0 4c-2.6 0-4 1.6-4 4s1.4 4 4 4 4-1.6 4-4-1.4-4-4-4z" fill="#fff" opacity=".85"/>' +
      '<path d="M32 36l6-7-2 9 7 2-9 2-2 8-2-8-9-2 7-2z" fill="currentColor"/><path d="M14 56h36l4 4H10z" fill="currentColor"/>',
    baklava: '<path d="M32 10l22 12-22 12-22-12z" fill="currentColor"/><path d="M10 28l22 12 22-12v7L32 47 10 35z" fill="currentColor" opacity=".72"/>' +
      '<path d="M10 40l22 12 22-12v7L32 59 10 47z" fill="currentColor" opacity=".45"/><path d="M32 13l14 8-14 8-14-8z" fill="#fff" opacity=".4"/>' +
      '<circle cx="26" cy="21" r="1.6" fill="currentColor"/><circle cx="32" cy="19" r="1.6" fill="currentColor"/><circle cx="38" cy="21" r="1.6" fill="currentColor"/>',
    kunefe: '<path d="M12 30h40c0 10-8 17-20 17S12 40 12 30z" fill="currentColor"/><path d="M18 31c2-8 6-12 14-12s12 4 14 12H18z" fill="currentColor" opacity=".6"/>' +
      '<path d="M22 29c3-4 7-6 10-6s7 2 10 6M24 25c2-3 5-4 8-4s6 1 8 4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M32 6c3 4 5 7 5 10a5 5 0 01-10 0c0-3 2-6 5-10z" fill="currentColor"/><path d="M32 11c1.6 2.2 2.6 4 2.6 5.6a2.6 2.6 0 01-5.2 0c0-1.6 1-3.4 2.6-5.6z" fill="#fff" opacity=".8"/>' +
      '<path d="M8 50h48v5H8z" fill="currentColor" opacity=".55"/>',
    bazaar: '<path d="M10 52V32c0-12 10-20 22-20s22 8 22 20v20z" fill="currentColor"/><path d="M32 8v-4" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M32 20c-7 4-10 8-10 12a10 10 0 0020 0c0-4-3-8-10-12z" fill="#fff" opacity=".85"/><path d="M20 52v-8a4 4 0 018 0v8zM36 52v-8a4 4 0 018 0v8z" fill="currentColor" opacity=".5"/>' +
      '<path d="M8 52h48v5H8z" fill="currentColor"/><circle cx="50" cy="16" r="3" fill="currentColor" opacity=".7"/>',
    lokum: '<rect x="8" y="34" width="20" height="20" rx="4" fill="currentColor"/><rect x="36" y="34" width="20" height="20" rx="4" fill="currentColor" opacity=".72"/>' +
      '<rect x="22" y="13" width="20" height="20" rx="4" fill="currentColor" opacity=".88"/><rect x="12" y="38" width="12" height="4" rx="2" fill="#fff" opacity=".45"/>' +
      '<rect x="40" y="38" width="12" height="4" rx="2" fill="#fff" opacity=".35"/><rect x="26" y="17" width="12" height="4" rx="2" fill="#fff" opacity=".5"/>' +
      '<circle cx="52" cy="14" r="1.5" fill="currentColor"/><circle cx="57" cy="22" r="1.2" fill="currentColor"/><circle cx="12" cy="20" r="1.4" fill="currentColor"/>',
    tray: '<ellipse cx="32" cy="50" rx="26" ry="6" fill="currentColor"/><path d="M12 46c0-14 9-24 20-24s20 10 20 24H12z" fill="currentColor" opacity=".75"/>' +
      '<path d="M12 46c0-14 9-24 20-24s20 10 20 24H12z" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="32" cy="14" r="4" fill="currentColor"/>' +
      '<path d="M32 18v4" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M21 44c1-8 5-14 11-17" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M14 54h36l4 4H10z" fill="currentColor" opacity=".5"/>',
    bosphorus: '<circle cx="48" cy="16" r="7" fill="currentColor"/><path d="M4 40c6-4 10-4 16 0s10 4 16 0 10-4 16 0 10 4 12 3v6c-4 1-8 0-12-2s-10-4-16 0-10 4-16 0-8-2-16 1z" fill="currentColor"/>' +
      '<path d="M4 50c6-4 10-4 16 0s10 4 16 0 10-4 16 0 8 3 12 2v5H4z" fill="currentColor" opacity=".6"/>' +
      '<path d="M14 34h24l-5 7H19z" fill="currentColor"/><rect x="23" y="24" width="7" height="10" rx="1.5" fill="currentColor"/><path d="M20 24h13" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M12 14c3-3 6-3 9 0M18 8c3-3 6-3 9 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>',
    candy: '<path d="M10 30a10 10 0 0110-10 12 12 0 0123-3 11 11 0 0111 13 9 9 0 01-8 9H18a10 10 0 01-8-9z" fill="currentColor" opacity=".62"/>' +
      '<circle cx="46" cy="22" r="9" fill="currentColor"/><path d="M46 13a9 9 0 000 18c2-3 3-6 3-9s-1-6-3-9z" fill="#fff" opacity=".55"/>' +
      '<path d="M46 31v20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M14 42l4-4 4 4-4 4zM24 50l3-3 3 3-3 3z" fill="currentColor" opacity=".7"/>' +
      '<circle cx="24" cy="20" r="1.6" fill="currentColor"/><circle cx="17" cy="40" r="1.4" fill="currentColor"/>',
    tulip: '<path d="M32 36c-6-6-8-12-8-18 4 0 7 2 8 5 1-3 4-5 8-5 0 6-2 12-8 18z" fill="currentColor"/><path d="M32 36c-7 0-12-4-14-9 5 0 9 1 14 5 5-4 9-5 14-5-2 5-7 9-14 9z" fill="currentColor" opacity=".65"/>' +
      '<path d="M32 36v18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M32 48c-4-4-8-5-12-4 2 5 6 8 12 8 6 0 10-3 12-8-4-1-8 0-12 4z" fill="currentColor" opacity=".5"/>' +
      '<path d="M10 12l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="currentColor" opacity=".55"/><path d="M54 8l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="currentColor" opacity=".55"/>',
    crown: '<path d="M10 44L6 20l13 9 13-17 13 17 13-9-4 24z" fill="currentColor"/><path d="M12 49h40v6H12z" fill="currentColor" opacity=".7"/>' +
      '<circle cx="6" cy="18" r="3.4" fill="currentColor"/><circle cx="32" cy="10" r="3.6" fill="currentColor"/><circle cx="58" cy="18" r="3.4" fill="currentColor"/>' +
      '<path d="M19 40c2-7 7-12 13-12s11 5 13 12z" fill="#fff" opacity=".42"/><circle cx="32" cy="40" r="3" fill="currentColor"/><circle cx="20" cy="41" r="2" fill="currentColor" opacity=".7"/><circle cx="44" cy="41" r="2" fill="currentColor" opacity=".7"/>'
  };

  function emblemSvg(key, cls) {
    return '<svg class="st-emblem' + (cls ? ' ' + cls : '') + '" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
      (EMBLEMS[key] || EMBLEMS.crown) + '</svg>';
  }

  /* Önsöz sayfalarının çizimleri — 360×132 geniş sahne. */
  var SCENES = {
    dawn: '<defs><linearGradient id="stDawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2352"/><stop offset=".55" stop-color="#7a4a7a"/><stop offset="1" stop-color="#f2a65a"/></linearGradient>' +
      '<radialGradient id="stSun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6cf"/><stop offset=".6" stop-color="#ffd27a"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="360" height="132" fill="url(#stDawn)"/><circle cx="180" cy="112" r="70" fill="url(#stSun)"/><circle cx="180" cy="112" r="26" fill="#fff1c2"/>' +
      '<g fill="#2a1f44" opacity=".82"><rect x="40" y="96" width="70" height="36"/><path d="M75 62c22 0 36 14 36 34H39c0-20 14-34 36-34z"/><rect x="72" y="46" width="6" height="18"/><path d="M75 38l4 8h-8z"/>' +
      '<rect x="248" y="98" width="76" height="34"/><path d="M286 68c22 0 38 12 38 30h-76c0-18 16-30 38-30z"/><rect x="248" y="72" width="8" height="58"/><path d="M252 60l5 10h-10z"/><rect x="318" y="72" width="8" height="58"/><path d="M322 60l5 10h-10z"/>' +
      '<rect x="140" y="104" width="10" height="28"/><path d="M145 94l6 10h-12z"/><rect x="208" y="104" width="10" height="28"/><path d="M213 94l6 10h-12z"/></g>' +
      '<g fill="#2a1f44" opacity=".45"><rect x="0" y="122" width="360" height="10"/></g>' +
      '<g fill="none" stroke="#3b2a55" stroke-width="1.8" stroke-linecap="round" opacity=".8"><path d="M118 42c4-4 8-4 12 0M132 36c4-4 8-4 12 0M226 30c4-4 8-4 12 0M242 38c4-4 8-4 12 0"/></g>' +
      '<g fill="#fff" opacity=".7"><circle cx="30" cy="24" r="1.4"/><circle cx="92" cy="16" r="1.1"/><circle cx="300" cy="22" r="1.5"/><circle cx="338" cy="40" r="1.1"/><circle cx="160" cy="18" r="1.2"/></g>',
    wind: '<defs><linearGradient id="stWind" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a2450"/><stop offset=".5" stop-color="#7a3f4e"/><stop offset="1" stop-color="#c77a3e"/></linearGradient></defs>' +
      '<rect width="360" height="132" fill="url(#stWind)"/>' +
      '<g fill="none" stroke="#ffd9a0" stroke-linecap="round" opacity=".75"><path d="M-10 70c60-44 120 34 190-8s130 30 190-14" stroke-width="4" stroke-dasharray="2 0" opacity=".35"/>' +
      '<path d="M-10 92c70-36 130 26 200-6s110 22 180-8" stroke-width="2.4"/><path d="M-10 44c50-28 110 18 170-8s120 16 200-10" stroke-width="2"/></g>' +
      '<g fill="#f6dfa4" stroke="#8a5a1a" stroke-width="1.4"><g transform="rotate(-14 84 46)"><rect x="68" y="34" width="32" height="24" rx="3"/><path d="M76 40h16M76 45h16M76 50h10" stroke="#8a5a1a" stroke-width="1.6" fill="none"/></g>' +
      '<g transform="rotate(18 166 30)"><rect x="150" y="18" width="32" height="24" rx="3"/><path d="M158 24h16M158 29h16M158 34h10" stroke="#8a5a1a" stroke-width="1.6" fill="none"/></g>' +
      '<g transform="rotate(-8 246 52)"><rect x="230" y="40" width="32" height="24" rx="3"/><path d="M238 46h16M238 51h16M238 56h10" stroke="#8a5a1a" stroke-width="1.6" fill="none"/></g>' +
      '<g transform="rotate(24 306 28)"><rect x="290" y="16" width="32" height="24" rx="3"/><path d="M298 22h16M298 27h16M298 32h10" stroke="#8a5a1a" stroke-width="1.6" fill="none"/></g>' +
      '<g transform="rotate(10 118 100)"><rect x="102" y="88" width="32" height="24" rx="3"/><path d="M110 94h16M110 99h16M110 104h10" stroke="#8a5a1a" stroke-width="1.6" fill="none"/></g>' +
      '<g transform="rotate(-20 210 102)"><rect x="194" y="90" width="32" height="24" rx="3"/><path d="M202 96h16M202 101h16M202 106h10" stroke="#8a5a1a" stroke-width="1.6" fill="none"/></g></g>' +
      '<g fill="none" stroke="#ffe3b0" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M26 108c10-12 20-12 30-2M310 74c8 10 18 10 28 0M44 22c6-6 14-6 20 0"/></g>',
    feast: '<defs><linearGradient id="stFeast" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a5c"/><stop offset=".6" stop-color="#2f6280"/><stop offset="1" stop-color="#e0b25a"/></linearGradient>' +
      '<radialGradient id="stGlow" cx=".5" cy=".9" r=".7"><stop offset="0" stop-color="#fff0bf" stop-opacity=".9"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="360" height="132" fill="url(#stFeast)"/><rect width="360" height="132" fill="url(#stGlow)"/>' +
      '<g fill="#f4d27a" opacity=".85"><circle cx="30" cy="26" r="2"/><circle cx="86" cy="14" r="1.4"/><circle cx="140" cy="34" r="1.8"/><circle cx="214" cy="16" r="2.2"/><circle cx="268" cy="36" r="1.5"/><circle cx="330" cy="22" r="2"/><circle cx="56" cy="52" r="1.2"/><circle cx="304" cy="56" r="1.3"/></g>' +
      '<path d="M20 132c0-44 20-78 44-78s44 34 44 78z" fill="#f6e7c6" opacity=".22"/><path d="M252 132c0-44 20-78 44-78s44 34 44 78z" fill="#f6e7c6" opacity=".22"/>' +
      '<g fill="#b57e22"><rect x="44" y="100" width="272" height="12" rx="4"/><rect x="60" y="112" width="12" height="20"/><rect x="288" y="112" width="12" height="20"/></g>' +
      '<g><ellipse cx="180" cy="98" rx="58" ry="9" fill="#f4d27a"/><path d="M134 94c0-26 18-46 46-46s46 20 46 46z" fill="#fff3d0"/><circle cx="180" cy="44" r="5" fill="#e0b25a"/>' +
      '<path d="M152 90c2-18 12-32 28-40" fill="none" stroke="#e0b25a" stroke-width="2.4" stroke-linecap="round" opacity=".7"/></g>' +
      '<g fill="#fff3d0"><path d="M74 96c0-10 6-18 14-18s14 8 14 18z"/><circle cx="88" cy="74" r="3"/><path d="M258 96c0-10 6-18 14-18s14 8 14 18z"/><circle cx="272" cy="74" r="3"/>' +
      '<path d="M112 92l8-16 8 16zM232 92l8-16 8 16z"/></g>',
    final: '<defs><radialGradient id="stFin" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#fff6cf"/><stop offset=".45" stop-color="#ffd36e"/><stop offset="1" stop-color="#b3701a"/></radialGradient></defs>' +
      '<rect width="360" height="132" fill="url(#stFin)"/>' +
      '<g fill="#fff8dc" opacity=".55"><path d="M180 66L40 0h20zM180 66L120 0h18zM180 66l40-66h18zM180 66l100-66h20zM180 66L0 60v14zM180 66l360-6v14zM180 66L60 132h22zM180 66l80 66h22z"/></g>' +
      '<g fill="#8a5610"><path d="M118 98V68c0-14 10-24 24-24h76c14 0 24 10 24 24v30z"/><path d="M180 24c26 0 46 14 46 34h-92c0-20 20-34 46-34z" fill="#a8691a"/><rect x="178" y="8" width="4" height="18"/><circle cx="180" cy="8" r="4"/></g>' +
      '<g fill="none" stroke="#fff6cf" stroke-width="3" stroke-linecap="round"><path d="M60 40l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#fff6cf"/><path d="M300 28l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff6cf"/><path d="M314 92l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff6cf"/><path d="M48 90l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff6cf"/></g>'
  };
  var PROLOGUE_ART = ['dawn', 'wind', 'feast', 'final'];

  Story.state = st;
  Story.total = ST.chapters.length;
  Story.chapterOf = function (level) {
    var r = D.regionOf(level || 1);
    return ST.chapters[(r.index || 1) - 1] || ST.chapters[0];
  };
  Story.regionChapter = function (region) {
    return ST.chapters[((region && region.index) || 1) - 1] || ST.chapters[0];
  };
  Story.isSeen = function (index) { return !!st().seen[index]; };
  Story.isDone = function (index) { return !!st().done[index]; };
  Story.collected = function () {
    var d = st().done;
    return ST.chapters.filter(function (c) { return !!d[c.index]; }).length;
  };

  /* Parşömen rafı: her yuva kendi renginde mühürlü; toplanmamış yuvalar soluk. */
  function shelf(got) {
    var out = '<div class="st-shelf" aria-label="' + got + ' / ' + Story.total + ' parşömen toplandı">';
    for (var i = 1; i <= Story.total; i++) {
      var art = ART[i - 1];
      var on = Story.isDone(i);
      out += '<span class="st-slot' + (on ? ' on' : '') + '" style="--a:' + art.a + ';--b:' + art.b + ';--deep:' + art.deep + '" title="' + art.label + '">' +
        (on ? emblemSvg(art.emblem) : '<b>' + i + '</b>') + '</span>';
    }
    return out + '</div>';
  }

  function pips(count) {
    var out = '';
    for (var i = 1; i <= Story.total; i++) {
      var art = ART[i - 1];
      var on = i <= count;
      out += '<i class="' + (on ? 'on' : '') + '" style="--a:' + art.a + '"></i>';
    }
    return '<span class="story-pips" aria-hidden="true">' + out + '</span>';
  }

  /* ------------------------------------------------------------- önsöz
     Gece kadifesi masal kitabı; her sayfada o sayfaya özel çizim. */
  function prologueHtml(page) {
    var p = ST.prologue[page];
    var last = page === ST.prologue.length - 1;
    var scene = PROLOGUE_ART[Math.min(page, PROLOGUE_ART.length - 1)];
    var nums = ['I', 'II', 'III', 'IV', 'V'];
    var dots = ST.prologue.map(function (_, i) {
      return '<i class="' + (i === page ? 'on' : '') + '"></i>';
    }).join('');
    return '<div class="st-book">' +
      '<div class="st-book-art" aria-hidden="true"><svg viewBox="0 0 360 132" preserveAspectRatio="xMidYMid slice">' + SCENES[scene] + '</svg>' +
        '<span class="st-book-no">' + (nums[page] || page + 1) + '</span></div>' +
      '<div class="st-book-body">' +
        '<div class="eyebrow st-book-eyebrow">' + ST.title + '</div>' +
        '<h2>' + p.title + '</h2>' +
        '<p class="st-book-text">' + p.text + '</p>' +
        '<div class="story-dots" aria-hidden="true">' + dots + '</div>' +
        '<div class="actions">' +
          (page > 0 ? '<button class="btn ghost st-btn-back" id="proPrev">' + ic('back') + 'Geri</button>' : '') +
          (last
            ? '<button class="btn wide st-btn-gold" id="proGo">' + ic('map') + 'Saray Haritasına Git</button>'
            : '<button class="btn wide st-btn-gold" id="proNext">Devam ' + ic('next') + '</button>') +
          (last ? '<button class="btn ghost wide st-btn-ghost" id="proHelp">' + ic('book') + 'Önce Kuralları Göreyim</button>' : '') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  Story.openPrologue = function (onDone, onHelp) {
    var page = 0;
    function show() {
      A.openModal(prologueHtml(page), 'story story-prologue');
      A.bindModal('proPrev', function () {
        A.Sound.click();
        page = Math.max(0, page - 1);
        show();
      });
      A.bindModal('proNext', function () {
        A.Sound.click();
        page = Math.min(ST.prologue.length - 1, page + 1);
        show();
      });
      A.bindModal('proGo', function () {
        A.Sound.click();
        st().prologue = true;
        A.save();
        A.closeModal();
        if (onDone) onDone();
      });
      A.bindModal('proHelp', function () {
        A.Sound.click();
        st().prologue = true;
        A.save();
        if (onHelp) onHelp();
      });
    }
    show();
  };

  /* ------------------------------------------------- diyara giriş parşömeni
     Ahşap rulolu parşömen + o diyarın kendi tablosu + perdeye özel mühür/renk. */
  Story.openChapter = function (region, onGo) {
    var ch = Story.regionChapter(region);
    var art = Story.art(ch.index);
    var first = region.index === 1;
    var s2 = st();
    s2.seen[ch.index] = true;
    A.save();
    var bg = region.bgImage || '';
    A.openModal(
      '<div class="st-frame st-scroll" style="--a:' + art.a + ';--b:' + art.b + ';--deep:' + art.deep + '">' +
        '<i class="st-roller" aria-hidden="true"></i>' +
        '<div class="st-plate">' +
          (bg ? '<img src="' + bg + '" alt="' + region.name + '" loading="eager">' : '') +
          '<span class="st-plate-tag">Dünya ' + region.index + ' · Bölüm ' + region.from + '–' + region.to + '</span>' +
          '<span class="st-plate-seal">' + emblemSvg(art.emblem) + '</span>' +
        '</div>' +
        '<div class="eyebrow st-eyebrow">' + (first ? 'Yolculuk başlıyor' : 'Yeni diyar açıldı') + ' · Parşömen ' + ch.index + '</div>' +
        '<h2>' + ch.title + '</h2>' +
        '<p class="wu-name">' + region.name + ' — ' + region.subtitle + '</p>' +
        '<p class="story-text">' + ch.text + '</p>' +
        '<blockquote class="story-quote">“' + ch.quote + '”<cite>' + ST.guide + '</cite></blockquote>' +
        '<div class="story-progress">' + pips(Story.collected()) + '<span>' + Story.collected() + ' / ' + Story.total + ' parşömen</span></div>' +
        '<div class="actions">' +
          '<button class="btn wide st-btn" id="chGo">' + (first ? 'İlk Tarife Başla' : 'Yolculuğa Devam') + ' ' + ic('next') + '</button>' +
          '<button class="btn soft wide" id="chBook">' + ic('book') + 'Hikâye Defteri</button>' +
        '</div>' +
        '<i class="st-roller st-roller-bot" aria-hidden="true"></i>' +
      '</div>', 'story story-unlock st-accent-' + ch.index);
    A.bindModal('chGo', function () {
      A.Sound.click();
      A.closeModal();
      if (onGo) onGo();
    });
    A.bindModal('chBook', function () {
      A.Sound.click();
      Story.openJournal();
    });
  };

  /* -------------------------------------------- diyarı bitirince parşömen
     Berat: renkli çerçeve, büyük mühür, mum; finalde altın ışın + taç. */
  function closingHtml(ch) {
    var art = Story.art(ch.index);
    var final = ch.index === Story.total;
    var reg = D.regions[ch.index - 1] || {};
    return '<div class="st-frame st-cert' + (final ? ' is-final' : '') + '" style="--a:' + art.a + ';--b:' + art.b + ';--deep:' + art.deep + '">' +
      (final ? '<div class="st-rays" aria-hidden="true"></div>' : '') +
      '<div class="st-cert-top">' +
        '<span class="st-cert-seal">' + emblemSvg(art.emblem) + '</span>' +
        '<div class="st-cert-kicker"><span>Parşömen ' + ch.index + ' / ' + Story.total + ' toplandı</span><b>' +
          (final ? 'Büyük Sultan Sarayı' : (reg.name || art.label)) + '</b></div>' +
      '</div>' +
      '<h2>' + (final ? 'Yüzyıl Sofrası Kuruldu!' : ch.title) + '</h2>' +
      (final ? '<div class="st-final-art" aria-hidden="true"><svg viewBox="0 0 360 132" preserveAspectRatio="xMidYMid slice">' + SCENES.final + '</svg></div>' : '') +
      '<p class="story-text">' + ch.closing + '</p>' +
      (final ? '<p class="story-epilogue">' + ST.epilogue + '</p>' : '') +
      '<blockquote class="story-quote">“' + ch.quote + '”<cite>' + ST.guide + '</cite></blockquote>' +
      (final ? shelf(Story.total) : '<div class="story-progress">' + pips(Story.collected()) + '<span>' + Story.collected() + ' / ' + Story.total + ' parşömen</span></div>') +
      '<div class="actions">' +
        (final
          ? '<button class="btn wide st-btn" id="clClose">' + ic('crown') + 'Sarayın Sofrasına Dön</button>'
          : '<button class="btn wide st-btn" id="clClose">' + ic('next') + 'Yolculuğa Devam</button>') +
        '<button class="btn soft wide" id="clBook">' + ic('book') + 'Hikâye Defteri</button>' +
      '</div>' +
    '</div>';
  }

  Story.openClosing = function (ch, onClose) {
    if (typeof ch === 'number') ch = ST.chapters[ch - 1];
    if (!ch) return;
    st().done[ch.index] = true;
    A.save();
    A.openModal(closingHtml(ch), 'story story-closing st-accent-' + ch.index + (ch.index === Story.total ? ' story-final' : ''));
    A.bindModal('clClose', function () {
      A.Sound.click();
      A.closeModal();
      if (onClose) onClose();
    });
    A.bindModal('clBook', function () {
      A.Sound.click();
      Story.openJournal();
    });
  };

  /* ----------------------------------------------------- Hikâye Defteri
     Deri kaplı kitap: raf, sekmeli perdeler, renkli portreler. */
  var PEOPLE = {
    crown: { a: '#a8791c', ta: '#8b6417', b: '#ffd97a', initial: 'T' },
    sparkle: { a: '#b0456e', ta: '#8f3358', b: '#f4a3c0', initial: 'N' },
    castle: { a: '#5b47a8', ta: '#4d3b98', b: '#b9a2ee', initial: 'S' },
    event: { a: '#c2601f', ta: '#a34d17', b: '#f6b27a', initial: 'R' }
  };

  function chapterItem(ch) {
    var art = Story.art(ch.index);
    var r = D.regions[ch.index - 1] || {};
    var done = Story.isDone(ch.index);
    var open = ch.index === 1 || (r.from || 99) <= (A.state.unlocked || 1);
    if (!open) {
      return '<div class="story-ch is-locked">' +
        '<span class="sch-no">' + ic('lock') + '</span>' +
        '<span class="sch-body"><b>Bölüm ' + (r.from || '?') + ' ile açılır</b>' +
        '<i>Parşömen hâlâ Tarçın Rüzgârı’nın elinde.</i></span>' +
      '</div>';
    }
    if (!done && ch.index !== 1 && !Story.isSeen(ch.index)) {
      /* görülmemiş ama açık diyar: kilit yok, soluk sekme */
    }
    return '<details class="story-ch' + (done ? ' is-done' : ' is-open') + '" style="--a:' + art.a + ';--ta:' + art.ta + ';--b:' + art.b + '"' + (done ? '' : ' open') + '>' +
      '<summary>' +
        '<span class="sch-no">' + emblemSvg(art.emblem) + '</span>' +
        '<span class="sch-body"><b>' + ch.title + '</b>' +
        '<i>Dünya ' + ch.index + ' · Bölüm ' + (r.from || '') + '–' + (r.to || '') + '</i></span>' +
        '<span class="sch-tag">' + (done ? ic('check') + ' Toplandı' : 'Yolda') + '</span>' +
      '</summary>' +
      '<div class="sch-text">' +
        '<p>' + ch.text + '</p>' +
        (done ? '<p class="sch-closing">' + ch.closing + '</p>' : '') +
        '<blockquote class="story-quote">“' + ch.quote + '”</blockquote>' +
      '</div>' +
    '</details>';
  }

  Story.openJournal = function () {
    var got = Story.collected();
    var all = got >= Story.total;
    var chapters = ST.chapters.map(chapterItem).join('');
    var people = ST.characters.map(function (c) {
      var pp = PEOPLE[c.icon] || PEOPLE.crown;
      return '<div class="story-person" style="--a:' + pp.a + ';--ta:' + pp.ta + ';--b:' + pp.b + '">' +
        '<span class="sp-ico" aria-hidden="true">' + emblemSvg(c.icon === 'event' ? 'candy' : (c.icon === 'castle' ? 'bazaar' : (c.icon === 'sparkle' ? 'rose' : 'crown'))) + '</span>' +
        '<b>' + c.name + '</b>' +
        '<em>' + c.role + '</em>' +
        '<span>' + c.text + '</span>' +
      '</div>';
    }).join('');
    A.openModal(
      '<div class="st-book-cover">' +
        '<div class="st-cover-art" aria-hidden="true"><svg viewBox="0 0 360 96" preserveAspectRatio="xMidYMid slice">' + SCENES.dawn + '</svg></div>' +
        '<div class="st-cover-plate">' +
          '<span class="st-cover-seal">' + emblemSvg(all ? 'crown' : 'rose') + '</span>' +
          '<div><div class="eyebrow">Hikâye Defteri</div><h2>' + ST.title + '</h2>' +
          '<span class="st-cover-sub">' + ST.hero + ' · ' + got + ' / ' + Story.total + ' parşömen</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="st-page">' +
        '<p class="story-text">' + ST.premise + '</p>' +
        (all ? '<p class="story-epilogue">' + ST.epilogue + '</p>' : '') +
        '<h3 class="story-h"><span>Parşömen Rafı</span></h3>' +
        shelf(got) +
        '<h3 class="story-h"><span>Perdeler</span></h3>' +
        '<div class="story-list">' + chapters + '</div>' +
        '<h3 class="story-h"><span>Sofranın Yüzleri</span></h3>' +
        '<div class="story-people">' + people + '</div>' +
        '<div class="actions"><button class="btn soft wide" id="storyClose">' + ic('close') + 'Kapat</button></div>' +
      '</div>',
      'story story-journal'
    );
    A.bindModal('storyClose', function () { A.closeModal(); });
  };

  global.BaklavaStory = Story;
  A.Story = Story;
})(window);
