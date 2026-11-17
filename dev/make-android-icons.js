/* Android/PWA ikon seti üretir: 192, 512, maskable ve adaptive ön katman */
'use strict';
const fs = require('fs');
const path = require('path');

/* System.Drawing yalnızca Windows'ta var; yoksa sessizce atla */
let Drawing;
try { Drawing = require('child_process'); } catch (e) {}

const ps = `
Add-Type -AssemblyName System.Drawing

$src = "assets/app-icon-512.png"
$outDir = "assets/icons"
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir | Out-Null }

function Save-Icon($srcPath, $size, $dest, $pad) {
  $img = [System.Drawing.Image]::FromFile((Resolve-Path $srcPath))
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.SmoothingMode = 'HighQuality'
  $g.PixelOffsetMode = 'HighQuality'

  if ($pad -gt 0) {
    # Android adaptive icon güvenli alanı: içerik ortada, kenarda pay
    $g.Clear([System.Drawing.Color]::Transparent)
    $inner = [int]($size * (1 - 2 * $pad))
    $off = [int](($size - $inner) / 2)
    $g.DrawImage($img, $off, $off, $inner, $inner)
  } else {
    $g.DrawImage($img, 0, 0, $size, $size)
  }
  $g.Dispose(); $img.Dispose()

  $tmp = $dest + ".tmp.png"
  $bmp.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Move-Item $tmp $dest -Force
  Write-Output ("  " + $dest + " -> " + [math]::Round((Get-Item $dest).Length/1KB) + " KB")
}

Save-Icon $src 192 (Join-Path $outDir "icon-192.png") 0
Save-Icon $src 512 (Join-Path $outDir "icon-512.png") 0
# maskable: %18 pay -> Android daire/kare maskesinde kırpılmaz
Save-Icon $src 512 (Join-Path $outDir "maskable-512.png") 0.18
# iOS/Android bildirim ve kısayol ikonu
Save-Icon $src 96  (Join-Path $outDir "icon-96.png") 0
`;

const { execFileSync } = require('child_process');
const tmpScript = path.join(require('os').tmpdir(), 'gen-icons-' + Date.now() + '.ps1');
fs.writeFileSync(tmpScript, ps, 'utf8');
try {
  const out = execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', tmpScript], { encoding: 'utf8' });
  process.stdout.write(out);
  console.log('ikon seti hazır');
} catch (e) {
  console.error('ikon üretilemedi:', e.message);
  process.exit(1);
} finally {
  fs.rmSync(tmpScript, { force: true });
}
