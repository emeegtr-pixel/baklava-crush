# ============================================================================
#  png2jpg.ps1 — klasördeki PNG'leri yüksek kaliteli JPEG'e çevirir
# ----------------------------------------------------------------------------
#  Harita fonları 1600x900; PNG 1–2 MB tutuyor, JPEG ~200 KB. Uygulama
#  paketini şişirmemek için tek seferlik dönüştürme.
#
#  Kullanım: powershell -NoProfile -ExecutionPolicy Bypass -File dev/png2jpg.ps1 -dir assets\map
# ============================================================================
param(
  [Parameter(Mandatory = $true)][string]$dir,
  [int]$quality = 82,
  [switch]$keepPng
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$full = (Resolve-Path $dir).Path
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
  Where-Object { $_.MimeType -eq 'image/jpeg' }
if (-not $codec) { throw 'JPEG kodlayıcı bulunamadı' }

$files = Get-ChildItem -Path $full -Filter *.png -File
if (-not $files) { Write-Host '  (PNG yok)'; return }

foreach ($f in $files) {
  $img = [System.Drawing.Image]::FromFile($f.FullName)
  try {
    $bmp = New-Object System.Drawing.Bitmap($img.Width, $img.Height)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($img, 0, 0, $img.Width, $img.Height)
    $g.Dispose()

    $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
    $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
      [System.Drawing.Imaging.Encoder]::Quality, [long]$quality)
    $out = [System.IO.Path]::ChangeExtension($f.FullName, '.jpg')
    $bmp.Save($out, $codec, $ep)
    $ep.Dispose()
    $bmp.Dispose()
  } finally {
    $img.Dispose()
  }
  $kb = [math]::Round((Get-Item $out).Length / 1KB)
  Write-Host ("  OK  {0}  {1} KB" -f [System.IO.Path]::GetFileName($out), $kb)
  if (-not $keepPng) { Remove-Item $f.FullName }
}
