'use strict';
/* ==========================================================================
   dev/text-audit.js — kullanıcıya görünen metinlerin tutarlılığı
   --------------------------------------------------------------------------
   Yalnızca GERÇEK arayüz metinleri taranır: en az 12 karakter, Türkçe harf
   içeren, boşluklu dizeler. Kod tanımlayıcıları, CSS sınıfları ve yorumlar
   (satır /* ile başlıyorsa) elenir.

   Aranan sorunlar:
     • aynı kavramın iki farklı adla anılması (kelime sınırıyla)
     • Türkçe büyük harf hatası (cümle başında i → İ)
     • çift boşluk
     • Türkçe metinde İngilizce kalıntı
   ========================================================================== */
const fs = require('fs');

const files = ['js/data.js', 'js/game.js', 'js/app.js', 'js/map.js', 'js/save.js',
  'js/ads.js', 'js/ads-mobile.js', 'index.html'];
const src = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n');

const TR = /[çğıöşüÇĞİÖŞÜ]/;
const strings = [];
const re = /'((?:[^'\\\n]|\\.){12,160})'|"((?:[^"\\\n]|\\.){12,160})"/g;
let m;
while ((m = re.exec(src))) {
  const t = (m[1] || m[2]).trim();
  if (!TR.test(t)) continue;
  if (!/\s/.test(t)) continue;
  if (/^(https?:|assets\/|js\/|css\/)/.test(t)) continue;
  if (/^[a-z]+(-[a-z]+)+$/.test(t)) continue;
  if (/^<|^\s*\/\*/.test(t)) continue;
  if (/[<>]/.test(t)) continue;                     /* HTML parçası, düz metin değil */
  strings.push(t);
}
const unique = [...new Set(strings)];
const lower = unique.map((t) => ' ' + t.toLocaleLowerCase('tr') + ' ');
const problems = [];

/* Kelime sınırıyla arama: "Anladım" içindeki "adım" sayılmasın */
function hasWord(word) {
  const re2 = new RegExp('(^|[^a-zçğıöşü])' + word + '([^a-zçğıöşü]|$)', 'i');
  return lower.filter((t) => re2.test(t)).length;
}

/* 1) Aynı kavram iki adla mı? (yalnızca gerçek eşanlamlılar) */
const CONCEPTS = [
  ['puan', ['puan', 'skor']],
  ['bölüm', ['bölüm', 'seviye']],
  ['hamle', ['hamle', 'adım']],
  ['joker', ['joker', 'güçlendirici', 'destekleyici']]
];
CONCEPTS.forEach(([label, variants]) => {
  const used = variants.filter((v) => hasWord(v) > 0);
  if (used.length > 1) problems.push('kavram "' + label + '" ' + used.length + ' adla: ' + used.join(' / '));
});

/* 2) Cümle başında küçük i (Türkçe'de İ olmalı) */
unique.forEach((t) => {
  if (/^i[a-zçğıöşü]/.test(t) && t.length > 14) {
    problems.push('küçük i: "' + t.slice(0, 50) + '"');
  }
});

/* 3) Çift boşluk */
unique.forEach((t) => {
  if (/\s{2,}/.test(t)) problems.push('çift boşluk: "' + t.slice(0, 50) + '"');
});

/* 4) Türkçe metinde İngilizce kalıntı (tam kelime) */
['the', 'and', 'with', 'your', 'click', 'tap', 'level', 'score'].forEach((w) => {
  if (hasWord(w) > 0) problems.push('İngilizce kalıntı "' + w + '"');
});

console.log('taranan arayüz metni: ' + unique.length);
if (!problems.length) {
  console.log('sorun bulunmadı ✓');
} else {
  console.log('bulunan sorun: ' + problems.length);
  problems.forEach((p) => console.log('  • ' + p));
}
