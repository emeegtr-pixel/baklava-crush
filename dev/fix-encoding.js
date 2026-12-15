/* ==========================================================================
   dev/fix-encoding.js — çift kodlanmış Türkçe metni onarır
   --------------------------------------------------------------------------
   Windows PowerShell 5.1 `Get-Content -Raw | Set-Content` zinciri dosyayı
   UTF-8 yerine sistem kod sayfasıyla (Türkçe Windows'ta CP1254) okuyup
   yeniden yazdığında Türkçe karakterler bozulur: "Bahçe" → "BahÃ§e".

   Bu araç bozulmayı TERSİNE çevirir: bozuk satırdaki her karakteri CP1254
   baytına eşler, sonra baytları UTF-8 olarak çözer. Dosya SATIR SATIR
   işlenir; böylece sonradan doğru yazılmış satırlar bozulmaz.

   Kullanım:
     node dev/fix-encoding.js              (kontrol: yalnızca rapor)
     node dev/fix-encoding.js --write      (onar)
     node dev/fix-encoding.js --file=js/data.js --write
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');
const only = (process.argv.find((a) => a.startsWith('--file=')) || '').split('=')[1];

const cp = new TextDecoder('windows-1254');
const dec = new Map();
for (let b = 0; b < 256; b++) dec.set(cp.decode(Uint8Array.of(b)), b);

/* Çift kodlamanın izleri: Ã Ä Å Â gibi çift-bayt başları ve þ ð */
const BOZUK = /(Ã.|Ä.|Å.)|Â|ð|þ/;
const utf8 = new TextDecoder('utf-8');

function repairLine(line) {
  const buf = Buffer.alloc(line.length);
  let ok = true;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const code = ch.charCodeAt(0);
    if (code < 128) { buf[i] = code; continue; }
    const b = dec.get(ch);
    if (b === undefined) { ok = false; break; }
    buf[i] = b;
  }
  if (!ok) return null;
  try { return utf8.decode(buf); } catch (e) { return null; }
}

function targets() {
  if (only) return [only];
  const files = [];
  const walk = (dir) => {
    const abs = path.join(ROOT, dir);
    if (!fs.existsSync(abs)) return;
    for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
      const rel = dir === '.' ? entry.name : path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (['node_modules', 'www', 'ios', 'android', '.git', 'assets', '.github'].includes(entry.name)) continue;
        walk(rel);
      } else if (/\.(js|json|md|html|css|yml|ps1)$/.test(entry.name)) {
        files.push(rel.replace(/\\/g, '/'));
      }
    }
  };
  walk('js');
  walk('css');
  walk('dev');
  walk('test');
  walk('.');
  return [...new Set(files)];
}

let badFiles = 0, fixedFiles = 0, badLines = 0, fixedLines = 0;

for (const rel of targets()) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) continue;
  const raw = fs.readFileSync(p, 'utf8');
  const lines = raw.split('\n');
  let touched = 0;
  const out = lines.map((line) => {
    if (!BOZUK.test(line)) return line;
    const fixed = repairLine(line);
    if (fixed && !BOZUK.test(fixed)) { touched++; return fixed; }
    return line;
  });
  if (!touched) continue;

  badFiles++;
  badLines += lines.filter((l) => BOZUK.test(l)).length;
  fixedLines += touched;
  console.log('  ~ ' + rel + '  onarılabilir satır ' + touched +
    ' / bozuk ' + lines.filter((l) => BOZUK.test(l)).length);

  if (WRITE) {
    fs.writeFileSync(p, out.join('\n').replace(/^\uFEFF/, ''), 'utf8');
    fixedFiles++;
  }
}

console.log('\nbozuk dosya: ' + badFiles + ', onarılabilir satır: ' + fixedLines + ' / ' + badLines +
  (WRITE ? '   → yazıldı: ' + fixedFiles + ' dosya' : '   (--write ile onar)'));
