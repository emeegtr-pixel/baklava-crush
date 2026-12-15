/* Dünya fonlarının egemen tonunu ölçer (hızlı doğrulama aracı) */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const MAP = path.join(ROOT, 'assets', 'map');

/* PNG/JPEG fark etmez: Chrome ile 1x1'e küçültüp ortalama renk al */
function averageColor(file) {
  const out = execFileSync(process.execPath, ['-e', `
    const fs=require('fs');
    const b=fs.readFileSync(${JSON.stringify(file)});
    // JPEG: sadece boyut; renk ölçümü powershell ile yapılacak
    process.stdout.write('ok');
  `]).toString();
  return out;
}

/* PowerShell + System.Drawing ile bölge ortalaması */
const ps = `
param([string]$file)
Add-Type -AssemblyName System.Drawing
$i = [System.Drawing.Bitmap]::FromFile($file)
$sumH = 0.0; $n = 0; $sumS = 0.0; $sumL = 0.0
for ($y = [int]($i.Height*0.55); $y -lt [int]($i.Height*0.95); $y += 9) {
  for ($x = 0; $x -lt $i.Width; $x += 9) {
    $p = $i.GetPixel($x, $y)
    $r = $p.R/255.0; $g = $p.G/255.0; $b = $p.B/255.0
    $mx = [Math]::Max($r, [Math]::Max($g,$b)); $mn = [Math]::Min($r, [Math]::Min($g,$b))
    $c = $mx - $mn; $l = ($mx+$mn)/2
    if ($c -lt 0.06) { continue }
    if ($mx -eq $r) { $h = 60 * (($g-$b)/$c) }
    elseif ($mx -eq $g) { $h = 60 * ((($b-$r)/$c) + 2) }
    else { $h = 60 * ((($r-$g)/$c) + 4) }
    if ($h -lt 0) { $h += 360 }
    $sumH += $h; $sumS += ($c / (1 - [Math]::Abs(2*$l - 1))); $sumL += $l; $n++
  }
}
$i.Dispose()
if ($n -gt 0) {
  "{0:N0} deg  sat {1:N2}  lum {2:N2}" -f ($sumH/$n), ($sumS/$n), ($sumL/$n)
} else { "n/a" }
`;

const tmpPs = path.join(require('os').tmpdir(), 'bc-hue.ps1');
fs.writeFileSync(tmpPs, ps, 'utf8');

const files = fs.readdirSync(MAP).filter((f) => /^world-\d\d\.jpg$/.test(f)).sort();
for (const f of files) {
  const res = execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', tmpPs, '-file', path.join(MAP, f)], { encoding: 'utf8' });
  console.log(f.padEnd(16), res.trim());
}
