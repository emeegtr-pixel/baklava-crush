# ============================================================================
#  make-world-derivatives.ps1
# ----------------------------------------------------------------------------
#  Dunya haritasi fonlarini mevcut boyali sahnelerden turetir (world-05..10).
#  Cekirdek: dev/world-art.cs  (piksel bazli ton/doygunluk/atmosfer/vinyet)
#
#  Kullanim:
#    powershell -NoProfile -ExecutionPolicy Bypass -File dev/make-world-derivatives.ps1 -Force
#    powershell ... -Only 5,8
# ============================================================================
param(
  [switch]$Force,
  [int[]]$Only = @()
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root    = Split-Path -Parent $PSScriptRoot
$mapDir  = Join-Path $root 'assets\map'
$csPath  = Join-Path $PSScriptRoot 'world-art.cs'

if (-not ('WorldArt' -as [type])) {
  $cs = Get-Content -Path $csPath -Raw -Encoding UTF8
  Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing
}

# ---------------------------------------------------------------------------
#  Tarif tablosu
#    Kaynak tonlari: w01=69 (yesil), w02=36 (altin), w03=29 (amber), w04=77
#    hue   : ton dondurme derecesi (toplamali)
#    mix   : ton dondurmenin gucu (0 = dokunma, 1 = tam dondur)
#    sat   : doygunluk   bri : parlaklik
#    sky/gr: atmosfer renkleri   str : ortusu gucu
# ---------------------------------------------------------------------------
$recipes = @(
  @{ n = 5;  src = 4; hue = 215; mix = 0.42; sat = 1.12; bri = 1.00; sky = '#bda6e8'; gr = '#a892c9'; str = 0.10 },
  @{ n = 6;  src = 2; hue = 2;   mix = 0.38; sat = 1.10; bri = 1.05; sky = '#ffcf8f'; gr = '#c9a05a'; str = 0.10 },
  @{ n = 7;  src = 4; hue = 105; mix = 0.44; sat = 1.06; bri = 1.00; sky = '#a6d8ee'; gr = '#78b0c8'; str = 0.10 },
  @{ n = 8;  src = 4; hue = -55; mix = 0.48; sat = 1.16; bri = 1.04; sky = '#ffbcd8'; gr = '#e9a8c4'; str = 0.14 },
  @{ n = 9;  src = 2; hue = 215; mix = 0.44; sat = 1.06; bri = 1.00; sky = '#d6c0e6'; gr = '#a888b8'; str = 0.10 },
  @{ n = 10; src = 3; hue = -28; mix = 0.58; sat = 1.12; bri = 0.96; sky = '#e0a882'; gr = '#a87550'; str = 0.20 }
)

function Hex2Rgb([string]$hex) {
  $h = $hex.TrimStart('#')
  @([Convert]::ToInt32($h.Substring(0, 2), 16),
    [Convert]::ToInt32($h.Substring(2, 2), 16),
    [Convert]::ToInt32($h.Substring(4, 2), 16))
}

$made = 0
foreach ($r in $recipes) {
  if ($Only.Count -gt 0 -and ($Only -notcontains $r.n)) { continue }

  $src = Join-Path $mapDir ('world-{0:00}.jpg' -f $r.src)
  $out = Join-Path $mapDir ('world-{0:00}.jpg' -f $r.n)
  if (-not (Test-Path $src)) { Write-Host ("  KAYNAK YOK: {0}" -f $src); continue }
  if ((Test-Path $out) -and -not $Force) { Write-Host ("  atlandi: {0}" -f (Split-Path $out -Leaf)); continue }

  $sky = Hex2Rgb $r.sky
  $gr  = Hex2Rgb $r.gr

  [WorldArt]::Derive(
    $src, $out,
    [double]$r.hue, [double]$r.sat, [double]$r.bri, [double]$r.mix,
    $sky[0], $sky[1], $sky[2],
    $gr[0], $gr[1], $gr[2],
    [double]$r.str, 86)

  Write-Host ("  OK  {0,-16} {1,7:N0} B" -f (Split-Path $out -Leaf), (Get-Item $out).Length)
  $made++
}

Write-Host ''
Write-Host ("{0} dunya fonu uretildi. Simdi:  node dev/build-www.js" -f $made)







