/* ==========================================================================
   dev/dessert-icons.js — Baklava Crush özel tatlı temalı simge seti
   --------------------------------------------------------------------------
   Phosphor fallback'in üstüne binen, elle çizilmiş 256×256 "şeker cilası"
   ailesi: kalın yuvarlak formlar, currentColor gövde, beyaz sır parlaması.
   Her simge bir tatlı/saray nesnesine dayanır:
     gear → şeker çarkı · gift → lokum kutusu · heart → çilek · shop → tatlı
     tezgâhı · quests → tarif defteri · megaphone → bakır cezve · user → aşçı
     şapkası · castle → kubbe saray · album → tatlı kartları · event → şölen
     havai fişeği · coin → altın sikke · medal → fıstık madalyası ...
   ========================================================================== */
'use strict';

const H = 'fill="#fff"';   /* beyaz sır */
const HL = 'fill="#fff" opacity=".38"';  /* cam parlaklığı */

module.exports = {
  gear:
    '<circle cx="128" cy="38" r="22"/><circle cx="128" cy="218" r="22"/>' +
    '<circle cx="38" cy="128" r="22"/><circle cx="218" cy="128" r="22"/>' +
    '<circle cx="64" cy="64" r="22"/><circle cx="192" cy="64" r="22"/>' +
    '<circle cx="64" cy="192" r="22"/><circle cx="192" cy="192" r="22"/>' +
    '<circle cx="128" cy="128" r="78"/>' +
    '<ellipse cx="94" cy="90" rx="26" ry="11" transform="rotate(-38 94 90)" ' + HL + '/>' +
    '<circle cx="128" cy="128" r="34" ' + H + ' opacity=".92"/>' +
    '<circle cx="128" cy="128" r="15"/>',

  gift:
    '<circle cx="96" cy="68" r="24"/><circle cx="160" cy="68" r="24"/>' +
    '<circle cx="96" cy="68" r="9" ' + H + ' opacity=".9"/><circle cx="160" cy="68" r="9" ' + H + ' opacity=".9"/>' +
    '<rect x="40" y="86" width="176" height="42" rx="14"/>' +
    '<rect x="52" y="130" width="152" height="94" rx="14"/>' +
    '<rect x="112" y="86" width="32" height="138" ' + H + ' opacity=".85"/>' +
    '<ellipse cx="86" cy="102" rx="24" ry="8" ' + HL + '/>',

  heart:
    '<path d="M128 232C116 222 24 168 24 100 24 62 54 34 92 34c15 0 28 6 36 16 8-10 21-16 36-16 38 0 68 28 68 66 0 68-92 122-104 132Z"/>' +
    '<path d="M100 34c8-8 18-16 28-24 10 8 20 16 28 24-10 6-18 9-28 9s-18-3-28-9Z"/>' +
    '<ellipse cx="78" cy="90" rx="16" ry="26" transform="rotate(-28 78 90)" ' + HL + '/>' +
    '<g ' + H + ' opacity=".85"><ellipse cx="98" cy="128" rx="5" ry="8" transform="rotate(20 98 128)"/><ellipse cx="150" cy="128" rx="5" ry="8" transform="rotate(-20 150 128)"/><ellipse cx="124" cy="160" rx="5" ry="8"/><ellipse cx="88" cy="166" rx="4" ry="7" transform="rotate(30 88 166)"/><ellipse cx="164" cy="166" rx="4" ry="7" transform="rotate(-30 164 166)"/></g>',

  star:
    '<path d="M128 20c8 0 14 4 18 12l26 56 62 8c20 3 26 28 12 42l-45 42 11 61c3 20-17 34-34 24l-50-30-50 30c-17 10-37-4-34-24l11-61-45-42c-14-14-8-39 12-42l62-8 26-56c4-8 10-12 18-12Z"/>' +
    '<ellipse cx="102" cy="104" rx="16" ry="8" transform="rotate(-32 102 104)" ' + HL + '/>' +
    '<circle cx="128" cy="118" r="14" ' + H + ' opacity=".75"/>',

  shop:
    '<path d="M40 100 58 44h140l18 56Z"/>' +
    '<g fill="none" stroke="#fff" stroke-width="11" opacity=".42" stroke-linecap="round"><path d="M86 50 76 96"/><path d="M128 50v46"/><path d="M170 50l10 46"/></g>' +
    '<circle cx="62" cy="102" r="22"/><circle cx="104" cy="102" r="22"/><circle cx="152" cy="102" r="22"/><circle cx="194" cy="102" r="22"/>' +
    '<rect x="52" y="120" width="152" height="104" rx="14"/>' +
    '<path d="M100 224v-52a28 28 0 0 1 56 0v52Z" ' + H + ' opacity=".88"/>' +
    '<path d="M128 158l15 16-15 16-15-16Z"/>' +
    '<ellipse cx="84" cy="136" rx="24" ry="8" ' + HL + '/>',

  quests:
    '<rect x="44" y="26" width="168" height="204" rx="24"/>' +
    '<rect x="44" y="26" width="36" height="204" rx="18" ' + H + ' opacity=".3"/>' +
    '<rect x="98" y="66" width="86" height="17" rx="8.5" ' + H + ' opacity=".9"/>' +
    '<rect x="98" y="106" width="64" height="17" rx="8.5" ' + H + ' opacity=".9"/>' +
    '<rect x="98" y="146" width="76" height="17" rx="8.5" ' + H + ' opacity=".9"/>' +
    '<circle cx="190" cy="196" r="32" ' + H + '/>' +
    '<path d="M176 196l10 11 19-20" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>',

  megaphone:
    '<rect x="60" y="92" width="114" height="26" rx="12"/>' +
    '<path d="M72 116h90l-13 92a16 16 0 0 1-16 14H101a16 16 0 0 1-16-14Z"/>' +
    '<path d="M164 106 236 44a11 11 0 0 1 15 16l-69 68Z"/>' +
    '<g fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" opacity=".55">' +
      '<path d="M106 68c-12-12 12-22 0-36"/><path d="M136 68c-12-12 12-22 0-36"/></g>' +
    '<ellipse cx="96" cy="150" rx="10" ry="26" ' + HL + '/>',

  music:
    '<rect x="92" y="44" width="18" height="128" rx="9"/>' +
    '<rect x="176" y="26" width="18" height="128" rx="9"/>' +
    '<path d="M92 44 194 26v30L92 74Z"/>' +
    '<ellipse cx="70" cy="176" rx="38" ry="28"/>' +
    '<ellipse cx="154" cy="158" rx="38" ry="28"/>' +
    '<ellipse cx="58" cy="168" rx="12" ry="8" ' + HL + '/><ellipse cx="142" cy="150" rx="12" ry="8" ' + HL + '/>',

  user:
    '<circle cx="84" cy="74" r="36"/><circle cx="128" cy="56" r="42"/><circle cx="172" cy="74" r="36"/>' +
    '<rect x="76" y="86" width="104" height="52" rx="12"/>' +
    '<path d="M86 160h84l8 62a10 10 0 0 1-10 12H88a10 10 0 0 1-10-12Z"/>' +
    '<rect x="84" y="138" width="88" height="18" rx="9" ' + H + ' opacity=".85"/>' +
    '<ellipse cx="108" cy="44" rx="16" ry="8" transform="rotate(-24 108 44)" ' + HL + '/>',

  coin:
    '<circle cx="128" cy="128" r="102"/>' +
    '<circle cx="128" cy="128" r="78" fill="none" stroke="#fff" stroke-width="10" opacity=".55"/>' +
    '<path d="M128 78l14 24 26 8-18 20 2 28-24-12-24 12 2-28-18-20 26-8Z" ' + H + ' opacity=".88"/>' +
    '<ellipse cx="86" cy="76" rx="20" ry="10" transform="rotate(-40 86 76)" ' + HL + '/>',

  close:
    '<path d="M62 62 194 194M194 62 62 194" fill="none" stroke="currentColor" stroke-width="30" stroke-linecap="round"/>',

  lock:
    '<path d="M84 114V84a44 44 0 0 1 88 0v30" fill="none" stroke="currentColor" stroke-width="26" stroke-linecap="round"/>' +
    '<rect x="42" y="104" width="172" height="130" rx="28"/>' +
    '<circle cx="128" cy="156" r="17" ' + H + ' opacity=".9"/>' +
    '<rect x="119" y="160" width="18" height="40" rx="9" ' + H + ' opacity=".9"/>',

  check:
    '<circle cx="128" cy="128" r="104"/>' +
    '<path d="M76 132l36 36 68-74" fill="none" stroke="#fff" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>',

  crown:
    '<path d="M36 58l50 40 42-66 42 66 50-40-16 130H52Z"/>' +
    '<rect x="48" y="188" width="160" height="32" rx="12"/>' +
    '<circle cx="128" cy="132" r="12" ' + H + ' opacity=".85"/><circle cx="84" cy="146" r="8" ' + H + ' opacity=".7"/><circle cx="172" cy="146" r="8" ' + H + ' opacity=".7"/>',

  trophy:
    '<path d="M64 32h128v46c0 42-28 74-54 82v26h36a12 12 0 0 1 0 24H82a12 12 0 0 1 0-24h36v-26c-26-8-54-40-54-82Z"/>' +
    '<path d="M66 54H40a12 12 0 0 0-12 12c0 32 20 56 48 60M190 54h26a12 12 0 0 1 12 12c0 32-20 56-48 60" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round"/>' +
    '<ellipse cx="102" cy="64" rx="14" ry="26" transform="rotate(-18 102 64)" ' + HL + '/>',

  medal:
    '<path d="M82 16h38l30 78h-38Z"/><path d="M174 16h-38l-30 78h38Z"/>' +
    '<circle cx="128" cy="164" r="72"/>' +
    '<circle cx="128" cy="164" r="48" ' + H + ' opacity=".9"/>' +
    '<path d="M128 132l10 20 22 4-16 16 4 22-20-10-20 10 4-22-16-16 22-4Z"/>',

  calendarStar:
    '<rect x="34" y="42" width="188" height="184" rx="26"/>' +
    '<path d="M34 92h188v-24a26 26 0 0 0-26-26H60a26 26 0 0 0-26 26Z" ' + H + ' opacity=".3"/>' +
    '<rect x="76" y="18" width="20" height="46" rx="10"/><rect x="160" y="18" width="20" height="46" rx="10"/>' +
    '<path d="M128 112l14 28 30 5-22 21 5 30-27-14-27 14 5-30-22-21 30-5Z" ' + H + ' opacity=".92"/>',

  play:
    '<path d="M92 46 208 120a9 9 0 0 1 0 16L92 210a9 9 0 0 1-14-8V54a9 9 0 0 1 14-8Z"/>' +
    '<ellipse cx="100" cy="86" rx="7" ry="24" ' + HL + '/>',

  back:
    '<path d="M168 34a15 15 0 0 1 25 11v166a15 15 0 0 1-25 11L66 140a15 15 0 0 1 0-24Z"/>',
  next:
    '<path d="M88 34a15 15 0 0 0-25 11v166a15 15 0 0 0 25 11l102-82a15 15 0 0 0 0-24Z"/>',

  castle:
    '<rect x="52" y="70" width="16" height="130" rx="8"/><rect x="188" y="70" width="16" height="130" rx="8"/>' +
    '<path d="M44 72 60 38l16 34Z"/><path d="M180 72l16-34 16 34Z"/>' +
    '<rect x="36" y="126" width="48" height="10" rx="5"/><rect x="172" y="126" width="48" height="10" rx="5"/>' +
    '<path d="M58 202v-36c0-42 30-72 70-72s70 30 70 72v36Z"/>' +
    '<rect x="46" y="196" width="164" height="24" rx="8"/>' +
    '<path d="M128 124c-4-14 4-22 0-34M128 124c4-12 12-16 14-28" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" opacity=".5"/>' +
    '<path d="M108 202v-30a20 20 0 0 1 40 0v30Z" ' + H + ' opacity=".85"/>',

  coffee:
    '<rect x="56" y="96" width="120" height="110" rx="26"/>' +
    '<path d="M176 112h22a34 34 0 0 1 0 68h-22v-22h22a12 12 0 0 0 0-24h-22Z"/>' +
    '<rect x="34" y="210" width="164" height="20" rx="10"/>' +
    '<g fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" opacity=".55"><path d="M86 62c-12-12 12-22 0-36"/><path d="M124 62c-12-12 12-22 0-36"/></g>' +
    '<ellipse cx="92" cy="122" rx="12" ry="18" ' + HL + '/>',

  event:
    '<g stroke="currentColor" stroke-width="16" stroke-linecap="round" fill="none">' +
      '<path d="M128 28v44"/><path d="M128 184v44"/><path d="M28 128h44"/><path d="M184 128h44"/>' +
      '<path d="M57 57l31 31"/><path d="M168 168l31 31"/><path d="M199 57l-31 31"/><path d="M88 168l-31 31"/></g>' +
    '<path d="M128 84l14 30 32 4-24 22 6 32-28-16-28 16 6-32-24-22 32-4Z"/>' +
    '<circle cx="128" cy="124" r="12" ' + H + ' opacity=".85"/>',

  sparkle:
    '<path d="M112 36c6-18 26-18 32 0l22 60 60 22c18 6 18 26 0 32l-60 22-22 60c-6 18-26 18-32 0l-22-60-60-22c-18-6-18-26 0-32l60-22Z"/>' +
    '<circle cx="106" cy="92" r="10" ' + H + ' opacity=".85"/>' +
    '<path d="M204 30c4-10 12-10 16 0l6 16 16 6c10 4 10 12 0 16l-16 6-6 16c-4 10-12 10-16 0l-6-16-16-6c-10-4-10-12 0-16l16-6Z"/>',

  seal:
    '<g><circle cx="128" cy="44" r="22"/><circle cx="188" cy="64" r="22"/><circle cx="212" cy="128" r="22"/><circle cx="188" cy="192" r="22"/><circle cx="128" cy="212" r="22"/><circle cx="68" cy="192" r="22"/><circle cx="44" cy="128" r="22"/><circle cx="68" cy="64" r="22"/></g>' +
    '<circle cx="128" cy="128" r="84"/>' +
    '<path d="M88 132l30 30 54-58" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>',

  target:
    '<circle cx="128" cy="128" r="104"/>' +
    '<circle cx="128" cy="128" r="66" ' + H + ' opacity=".88"/>' +
    '<circle cx="128" cy="128" r="32"/>' +
    '<circle cx="128" cy="128" r="12" ' + H + ' opacity=".85"/>',

  album:
    '<rect x="28" y="56" width="150" height="164" rx="22" opacity=".55"/>' +
    '<rect x="66" y="36" width="162" height="184" rx="24"/>' +
    '<path d="M104 160l32-40 24 28 16-18 26 34v14a8 8 0 0 1-8 8h-82a8 8 0 0 1-8-8Z" ' + H + ' opacity=".85"/>' +
    '<circle cx="112" cy="94" r="18" ' + H + ' opacity=".85"/>',

  hourglass:
    '<rect x="58" y="22" width="140" height="24" rx="12"/><rect x="58" y="210" width="140" height="24" rx="12"/>' +
    '<path d="M76 46h104c0 38-24 58-42 82 18 24 42 44 42 82H76c0-38 24-58 42-82-18-24-42-44-42-82Z"/>' +
    '<path d="M104 186c8-14 16-22 24-32 8 10 16 18 24 32Z" ' + H + ' opacity=".85"/>' +
    '<ellipse cx="102" cy="72" rx="8" ry="16" ' + HL + '/>',

  map:
    '<path d="M40 46 100 26v180L40 226Z" fill-opacity=".72"/>' +
    '<path d="M100 26l56 20v180l-56-20Z"/>' +
    '<path d="M156 46l60-20v180l-60 20Z" fill-opacity=".72"/>' +
    '<path d="M128 88c-24 0-42 18-42 42 0 30 42 74 42 74s42-44 42-74c0-24-18-42-42-42Zm0 58a16 16 0 1 1 0-32 16 16 0 0 1 0 32Z" ' + H + ' opacity=".92"/>',

  clock:
    '<circle cx="128" cy="128" r="104"/>' +
    '<circle cx="128" cy="128" r="76" fill="none" stroke="#fff" stroke-width="8" opacity=".45"/>' +
    '<path d="M128 70v62l42 26" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="128" cy="128" r="12" ' + H + '/>',

  fire:
    '<path d="M138 16c8 0 14 8 12 18l-16 52 40-34c8-6 18-2 18 8-2 32-14 54-2 74 8 14 14 28 14 46 0 40-34 70-76 70s-76-30-76-70c0-44 30-72 56-100 8-8 18-10 26-2 10-46 24-62 38-62Z" transform="translate(-6 0)"/>' +
    '<path d="M128 150c14 16 24 28 24 46 0 18-12 32-28 32s-28-14-28-32c0-16 12-30 32-46Z" ' + H + ' opacity=".85"/>',

  share:
    '<path d="M72 156l96-64M72 100l96 64" stroke="currentColor" stroke-width="18" stroke-linecap="round" fill="none" opacity=".75"/>' +
    '<circle cx="58" cy="128" r="40"/><circle cx="196" cy="62" r="38"/><circle cx="196" cy="194" r="38"/>' +
    '<circle cx="46" cy="116" r="10" ' + HL + '/>',

  spellcheck: '',
  undo:
    '<path d="M88 44a14 14 0 0 0-22-6L18 86a14 14 0 0 0 0 20l48 48a14 14 0 0 0 22-6v-30h58a44 44 0 0 1 44 44v40a14 14 0 0 0 28 0v-40a72 72 0 0 0-72-72H88Z"/>',

  shuffle:
    '<path d="M36 76h30c40 0 58 24 78 50l24 32c14 18 28 26 52 26h10" fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M36 184h30c22 0 38-8 50-22M138 94c12-14 28-22 50-22h32" fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M200 32l44 40-44 40Z"/><path d="M200 156l44 40-44 40Z"/>',

  refresh:
    '<path d="M214 132a86 86 0 1 1-26-62" fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round"/>' +
    '<path d="M170 22h56v56Z"/>',

  restart:
    '<path d="M214 132a86 86 0 1 1-26-62" fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round"/>' +
    '<path d="M170 22h56v56Z"/>',

  cloud:
    '<path d="M78 188a54 54 0 0 1-10-106 70 70 0 0 1 132 22 44 44 0 0 1-8 84Z"/>' +
    '<path d="M128 186v-66" stroke="#fff" stroke-width="20" stroke-linecap="round" fill="none"/>' +
    '<path d="M96 130l32-32 32 32" stroke="#fff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',

  question:
    '<path d="M128 22c60 0 106 40 106 92 0 30-16 56-42 74l10 44-54-28c-7 1-14 1-20 1-60 0-106-40-106-91S68 22 128 22Z"/>' +
    '<path d="M96 108c0-22 16-38 38-38s34 14 34 32c0 22-22 26-26 46" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round"/>' +
    '<circle cx="132" cy="186" r="12" ' + H + '/>',

  book:
    '<path d="M128 62c-22-18-52-24-92-22v138c40-2 70 4 92 22 22-18 52-24 92-22V40c-40-2-70 4-92 22Z"/>' +
    '<path d="M128 62v138" stroke="#fff" stroke-width="8" opacity=".5"/>' +
    '<g ' + H + ' opacity=".7"><rect x="52" y="76" width="48" height="12" rx="6"/><rect x="52" y="106" width="48" height="12" rx="6"/><rect x="156" y="76" width="48" height="12" rx="6"/><rect x="156" y="106" width="48" height="12" rx="6"/></g>',

  trash:
    '<rect x="36" y="46" width="184" height="28" rx="14"/>' +
    '<rect x="100" y="22" width="56" height="24" rx="10"/>' +
    '<path d="M56 84h144l-12 128a20 20 0 0 1-20 18H88a20 20 0 0 1-20-18Z"/>' +
    '<g fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".75"><path d="M104 116v76"/><path d="M152 116v76"/></g>',

  flag:
    '<rect x="46" y="26" width="18" height="208" rx="9"/>' +
    '<path d="M78 40c46-14 62 18 96 14 18-2 34-8 48-16v104c-14 8-30 14-48 16-34 4-50-28-96-14Z"/>' +
    '<ellipse cx="110" cy="76" rx="18" ry="8" transform="rotate(-12 110 76)" ' + HL + '/>',

  palette:
    '<path d="M128 22c60 0 106 38 106 88 0 26-16 42-38 42h-22c-14 0-22 8-22 20 0 6 2 10 4 14 4 8 0 20-12 24-8 4-18 6-28 6-56 0-100-44-100-100S70 22 128 22Z"/>' +
    '<circle cx="86" cy="92" r="14" ' + H + '/><circle cx="132" cy="70" r="14" ' + H + '/><circle cx="176" cy="98" r="14" ' + H + '/><circle cx="84" cy="144" r="12" ' + H + ' opacity=".85"/>',

  sliders:
    '<g stroke="currentColor" stroke-width="18" stroke-linecap="round" fill="none"><path d="M36 72h184"/><path d="M36 128h184"/><path d="M36 184h184"/></g>' +
    '<circle cx="92" cy="72" r="26"/><circle cx="168" cy="128" r="26"/><circle cx="108" cy="184" r="26"/>' +
    '<circle cx="84" cy="64" r="7" ' + HL + '/><circle cx="160" cy="120" r="7" ' + HL + '/>',

  key:
    '<circle cx="92" cy="92" r="62"/><circle cx="92" cy="92" r="24" ' + H + ' opacity=".9"/>' +
    '<path d="M136 136l86 86 16-16-16-16 16-16-30-30-16 16-17-17 28-28-27-27Z"/>',

  signout:
    '<path d="M112 40H56a18 18 0 0 0-18 18v140a18 18 0 0 0 18 18h56v-30H68V70h44Z"/>' +
    '<path d="M148 118H96v20h52v42l76-52-76-52Z"/>',

  bell:
    '<path d="M128 22a16 16 0 0 1 16 16v6c42 8 68 42 68 88 0 28 6 44 16 56H28c10-12 16-28 16-56 0-46 26-80 68-88v-6a16 16 0 0 1 16-16Z"/>' +
    '<circle cx="128" cy="214" r="24"/>' +
    '<ellipse cx="92" cy="94" rx="12" ry="30" transform="rotate(18 92 94)" ' + HL + '/>',

  info:
    '<circle cx="128" cy="128" r="104"/>' +
    '<circle cx="128" cy="74" r="16" ' + H + '/>' +
    '<rect x="112" y="108" width="32" height="90" rx="14" ' + H + '/>',

  plus:
    '<path d="M128 34a16 16 0 0 1 16 16v62h62a16 16 0 0 1 0 32h-62v62a16 16 0 0 1-32 0v-62H50a16 16 0 0 1 0-32h62V50a16 16 0 0 1 16-16Z"/>',

  warning:
    '<path d="M120 28c4-8 12-8 16 0l96 172c4 8-1 16-10 16H34c-9 0-14-8-10-16Z"/>' +
    '<rect x="115" y="100" width="26" height="66" rx="13" ' + H + ' opacity=".92"/><circle cx="128" cy="190" r="14" ' + H + ' opacity=".92"/>'
};
