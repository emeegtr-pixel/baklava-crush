# ============================================================================
#  make-brand.ps1 - Baklava Crush marka gorselleri (tek kaynaktan)
# ----------------------------------------------------------------------------
#  Kaynak: assets/brand/logo-master.png  (seffaf zeminli tam logo, 1254x1254)
#
#  Uretilenler
#    assets/brand/logo-*.png                 sayfa icinde kullanilan tam logo
#    favicon.svg + assets/icons/favicon-*    sekme simgesi (sadelestirilmis)
#    assets/icons/icon-*.png                 PWA simgeleri (sadelestirilmis)
#    assets/icons/maskable-512.png           maskelenebilir PWA simgesi
#    assets/app-icon-512.png                 paylasim simgesi
#    apple-touch-icon.png                    iOS ana ekran simgesi
#    assets/appstore/icon-1024.png           App Store simgesi (alfasiz)
#    assets/appstore/feature-1024x500.png    one cikan gorsel
#    assets/og-cover.png                     sosyal paylasim karti
#    ios/.../AppIcon*.png                    Xcode simge seti
#    ios/.../Splash.imageset/*.png           acilis ekrani
#
#  Kullanim:  powershell -NoProfile -ExecutionPolicy Bypass -File dev/make-brand.ps1
# ============================================================================

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$master = Join-Path $root 'assets\brand\logo-master.png'
if (-not (Test-Path $master)) { throw "Kaynak logo yok: $master" }

$iconOut   = Join-Path $root 'assets\appstore'
$iconDir   = Join-Path $root 'assets\icons'
$brandDir  = Join-Path $root 'assets\brand'
$iconSet   = Join-Path $root 'ios\App\App\Assets.xcassets\AppIcon.appiconset'
$splashSet = Join-Path $root 'ios\App\App\Assets.xcassets\Splash.imageset'
foreach ($d in @($iconOut, $iconDir, $brandDir, $iconSet, $splashSet)) {
  if (-not (Test-Path $d)) { New-Item -ItemType Directory -Path $d | Out-Null }
}

# ---------------------------------------------------------------------------
#  Renkler
# ----------------------------------------------------------------------------
function New-Color([string]$hex, [int]$alpha = 255) {
  $h = $hex.TrimStart('#')
  return [System.Drawing.Color]::FromArgb(
    $alpha,
    [Convert]::ToInt32($h.Substring(0, 2), 16),
    [Convert]::ToInt32($h.Substring(2, 2), 16),
    [Convert]::ToInt32($h.Substring(4, 2), 16))
}
$CREAM     = New-Color '#fdf6ec'
$CREAM_TOP = New-Color '#fffdf7'
$CREAM_BOT = New-Color '#f2e0bd'
$GOLD_DARK = New-Color '#6d4f0c'
$GOLD_MID  = New-Color '#c9a227'
$GOLD_LITE = New-Color '#ffeec2'
$INK       = New-Color '#5d4a2a'

# ---------------------------------------------------------------------------
#  Yardimcilar
# ----------------------------------------------------------------------------
function New-Graphics($bmp) {
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode     = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode   = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  return $g
}

function New-RoundRect([double]$x, [double]$y, [double]$w, [double]$h, [double]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc([single]$x, [single]$y, [single]$d, [single]$d, 180, 90)
  $p.AddArc([single]($x + $w - $d), [single]$y, [single]$d, [single]$d, 270, 90)
  $p.AddArc([single]($x + $w - $d), [single]($y + $h - $d), [single]$d, [single]$d, 0, 90)
  $p.AddArc([single]$x, [single]($y + $h - $d), [single]$d, [single]$d, 90, 90)
  $p.CloseFigure()
  return $p
}

# sicak krem zemin + altin hale
function Add-CreamBackground($g, [int]$w, [int]$h) {
  $rect = New-Object System.Drawing.Rectangle 0, 0, $w, $h
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $CREAM_TOP, $CREAM_BOT, 62.0)
  $g.FillRectangle($bg, $rect)
  $bg.Dispose()

  $glow = New-Object System.Drawing.Drawing2D.GraphicsPath
  $gr = [int]($w * 0.95)
  $glow.AddEllipse([int](($w - $gr) / 2), [int](($h - $gr) / 2), $gr, $gr)
  $pgb = New-Object System.Drawing.Drawing2D.PathGradientBrush($glow)
  $pgb.CenterColor    = New-Color '#ffeec0' 165
  $pgb.SurroundColors = @((New-Color '#ffeec0' 0))
  $g.FillPath($pgb, $glow)
  $pgb.Dispose(); $glow.Dispose()
}

# logodaki baklava dilimi: 1254'luk tuvalde kirpma penceresi
# (dilim + altin kivrimlarin ust kismi; yazi ve tugra disarida kalir)
$CROP_X = 395; $CROP_Y = 0; $CROP_S = 470

function Draw-Mark($g, [int]$size, [int]$pad) {
  $img = [System.Drawing.Image]::FromFile($master)
  try {
    $inner = $size - 2 * $pad
    $g.DrawImage($img,
      (New-Object System.Drawing.Rectangle $pad, $pad, $inner, $inner),
      (New-Object System.Drawing.Rectangle $CROP_X, $CROP_Y, $CROP_S, $CROP_S),
      [System.Drawing.GraphicsUnit]::Pixel)
  } finally { $img.Dispose() }
}

function Add-GoldFrame($g, [int]$size, [double]$inset, [double]$weight) {
  $frame = New-RoundRect $inset $inset ($size - 2 * $inset) ($size - 2 * $inset) ($size * 0.22)
  $rect = New-Object System.Drawing.Rectangle 0, 0, $size, $size
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect, $GOLD_DARK, $GOLD_LITE, 45.0)
  $blend = New-Object System.Drawing.Drawing2D.ColorBlend 3
  $blend.Colors    = @($GOLD_DARK, $GOLD_MID, $GOLD_LITE)
  $blend.Positions = @(0.0, 0.55, 1.0)
  $brush.InterpolationColors = $blend
  $pen = New-Object System.Drawing.Pen $brush, ([single]$weight)
  $pen.Alignment = [System.Drawing.Drawing2D.PenAlignment]::Inset
  $g.DrawPath($pen, $frame)
  $pen.Dispose(); $brush.Dispose(); $frame.Dispose()
}

function Save-Png($bmp, [string]$path, [bool]$keepAlpha) {
  if ($keepAlpha) {
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
  } else {
    $flat = New-Object System.Drawing.Bitmap($bmp.Width, $bmp.Height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $fg = [System.Drawing.Graphics]::FromImage($flat)
    $fg.DrawImage($bmp, 0, 0, $bmp.Width, $bmp.Height)
    $fg.Dispose()
    $bmp.Dispose()
    $flat.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $flat.Dispose()
  }
  Write-Host ("  OK  {0,-58} {1} KB" -f $path.Replace($root + '\', ''), [math]::Round((Get-Item $path).Length / 1KB))
}

# ---------------------------------------------------------------------------
#  1) Tam logo (seffaf zemin) - sayfa icinde
# ----------------------------------------------------------------------------
Write-Host 'Tam logo (seffaf)'
$srcImg = [System.Drawing.Image]::FromFile($master)
foreach ($s in @(384, 192)) {
  $bmp = New-Object System.Drawing.Bitmap $s, $s, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = New-Graphics $bmp
  $g.DrawImage($srcImg, 0, 0, $s, $s)
  $g.Dispose()
  Save-Png $bmp (Join-Path $brandDir ("logo-$s.png")) $true
}
$srcImg.Dispose()
Write-Host '  (logo-master.png yalnizca kaynak; yayina/uygulamaya girmez)'

# ---------------------------------------------------------------------------
#  2) Sadelestirilmis simge: krem zemin + baklava dilimi (+ altin cerceve)
# ----------------------------------------------------------------------------
# Tam logo (verilen marka gorseli) krem zemin uzerinde — ana uygulama simgesi.
# Logo zaten altin cerceve + mermer kase icerdigi icin ek cerceve eklenmez;
# yalnizca kenarlarda nefes payi birakilir.
function New-LogoIconBitmap([int]$size, [double]$insetPct) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = New-Graphics $bmp
  Add-CreamBackground $g $size $size
  $pad = [int][math]::Round($size * $insetPct)
  $img = [System.Drawing.Image]::FromFile($master)
  try {
    $g.DrawImage($img,
      (New-Object System.Drawing.Rectangle $pad, $pad, ($size - 2 * $pad), ($size - 2 * $pad)),
      0, 0, $img.Width, $img.Height, [System.Drawing.GraphicsUnit]::Pixel)
  } finally { $img.Dispose() }
  $g.Dispose()
  return $bmp
}

function New-MarkBitmap([int]$size, [int]$pad, [bool]$framed) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = New-Graphics $bmp
  Add-CreamBackground $g $size $size
  Draw-Mark $g $size $pad
  if ($framed) { Add-GoldFrame $g $size ($size * 0.035) ($size * 0.016) }
  $g.Dispose()
  return $bmp
}

Write-Host 'Sadelestirilmis favicon (16-48 px: tam logo okunmaz)'
$favicons = @(
  @{ size = 16; path = (Join-Path $iconDir 'favicon-16.png') },
  @{ size = 32; path = (Join-Path $iconDir 'favicon-32.png') },
  @{ size = 48; path = (Join-Path $iconDir 'favicon-48.png') }
)
foreach ($f in $favicons) {
  $p = [int][math]::Round($f.size * 0.11)
  Save-Png (New-MarkBitmap $f.size $p $false) $f.path $false
}

# 96 px ve uzeri: verilen tam logo (marka kimligi)
Write-Host 'Tam logo simgeleri (96-512 px)'
Save-Png (New-LogoIconBitmap 96 0.05)   (Join-Path $iconDir 'icon-96.png')  $false
Save-Png (New-LogoIconBitmap 192 0.05)  (Join-Path $iconDir 'icon-192.png') $false
Save-Png (New-LogoIconBitmap 512 0.05)  (Join-Path $iconDir 'icon-512.png') $false

# maskelenebilir: daire/ squircle icinde kirpilmasin diye %20 guvenli alan
Save-Png (New-LogoIconBitmap 512 0.10) (Join-Path $iconDir 'maskable-512.png') $false
Write-Host ("  OK  assets/icons/maskable-512.png")

Save-Png (New-LogoIconBitmap 512 0.05) (Join-Path $root 'assets\app-icon-512.png') $false
Save-Png (New-LogoIconBitmap 180 0.04) (Join-Path $root 'apple-touch-icon.png') $false

# ---------------------------------------------------------------------------
#  3) App Store / Xcode simgesi (1024, alfasiz) — verilen logo
# ----------------------------------------------------------------------------
Write-Host 'App Store simgesi (tam logo)'
$appIcon = New-LogoIconBitmap 1024 0.04
Save-Png $appIcon (Join-Path $iconOut 'icon-1024.png') $false
Copy-Item (Join-Path $iconOut 'icon-1024.png') (Join-Path $iconSet 'AppIcon-512@2x.png') -Force
Copy-Item (Join-Path $iconOut 'icon-1024.png') (Join-Path $iconSet 'AppIcon-1024.png') -Force
Write-Host ("  OK  ios AppIcon-512@2x.png / AppIcon-1024.png")

# ---------------------------------------------------------------------------
#  4) favicon.svg - 64 piksel simge gomulu (ek istek yok)
# ----------------------------------------------------------------------------
Write-Host 'favicon.svg'
$svgBmp = New-MarkBitmap 64 7 $false
$ms = New-Object System.IO.MemoryStream
$svgBmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$svgBmp.Dispose()
$b64 = [Convert]::ToBase64String($ms.ToArray())
$ms.Dispose()
$svg = @"
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Baklava Crush">
  <title>Baklava Crush</title>
  <image href="data:image/png;base64,$b64" x="0" y="0" width="64" height="64"/>
</svg>
"@
Set-Content -Path (Join-Path $root 'favicon.svg') -Value $svg -Encoding UTF8 -NoNewline
Write-Host ("  OK  favicon.svg  {0} KB" -f [math]::Round((Get-Item (Join-Path $root 'favicon.svg')).Length / 1KB))

# ---------------------------------------------------------------------------
#  5) Acilis ekrani (iOS) - krem zemin + tam logo
# ----------------------------------------------------------------------------
Write-Host 'Acilis ekrani'
function Draw-Splash([int]$w, [int]$h, [string]$outPath) {
  $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = New-Graphics $bmp
  Add-CreamBackground $g $w $h

  $logo = [System.Drawing.Image]::FromFile($master)
  try {
    $side = [int]($w * 0.78)
    $lx = [int](($w - $side) / 2)
    $ly = [int]($h * 0.26)

    # yumusak golge
    $sh = New-Object System.Drawing.Drawing2D.GraphicsPath
    $sh.AddEllipse(($lx + $side * 0.14), ($ly + $side * 0.86), ($side * 0.72), ($side * 0.10))
    $sgb = New-Object System.Drawing.Drawing2D.PathGradientBrush $sh
    $sgb.CenterColor = (New-Color '#8a6812' 90)
    $sgb.SurroundColors = @((New-Color '#8a6812' 0))
    $g.FillPath($sgb, $sh)
    $sgb.Dispose(); $sh.Dispose()

    $g.DrawImage($logo, (New-Object System.Drawing.Rectangle $lx, $ly, $side, $side),
      0, 0, $logo.Width, $logo.Height, [System.Drawing.GraphicsUnit]::Pixel)
  } finally { $logo.Dispose() }

  $tagline = 'SARAYIN B' + [char]0x00DC + 'Y' + [char]0x00DC + 'L' + [char]0x00DC + ' LEZZETLER' + [char]0x0130
  $fTag = New-Object System.Drawing.Font 'Georgia', ([single]($w * 0.032)), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = [System.Drawing.StringAlignment]::Center
  $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
  $brush = New-Object System.Drawing.SolidBrush $INK
  $g.DrawString($tagline, $fTag, $brush,
    (New-Object System.Drawing.RectangleF 0, ([single]($h * 0.70)), $w, ([single]($h * 0.05))), $fmt)
  $brush.Dispose(); $fmt.Dispose(); $fTag.Dispose()

  $g.Dispose()
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}
Draw-Splash 1290 2796 (Join-Path $splashSet 'splash-portrait.png')
Write-Host ("  OK  Splash.imageset/splash-portrait.png")

# ---------------------------------------------------------------------------
#  6) Sosyal paylasim karti 1280x1000
# ----------------------------------------------------------------------------
Write-Host 'Paylasim karti'
function Draw-OgCover([int]$w, [int]$h, [string]$outPath) {
  $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = New-Graphics $bmp
  Add-CreamBackground $g $w $h

  $logo = [System.Drawing.Image]::FromFile($master)
  try {
    $side = [int]($h * 0.68)
    $lx = [int](($w - $side) / 2)
    $ly = [int]($h * 0.07)
    $g.DrawImage($logo, (New-Object System.Drawing.Rectangle $lx, $ly, $side, $side),
      0, 0, $logo.Width, $logo.Height, [System.Drawing.GraphicsUnit]::Pixel)
  } finally { $logo.Dispose() }

  # altin ince cizgi + alt yazi
  $linePen = New-Object System.Drawing.Pen (New-Color '#c9a227' 150), 3
  $g.DrawLine($linePen, [single]($w * 0.30), [single]($h * 0.795), [single]($w * 0.70), [single]($h * 0.795))
  $linePen.Dispose()

  $line1 = '500 b' + [char]0x00F6 + 'l' + [char]0x00FC + 'ml' + [char]0x00FC + 'k T' + [char]0x00FC + 'rk tatl' + [char]0x0131 + 'lar' + [char]0x0131 + ' match-3 bulmacas' + [char]0x0131
  $line2 = 'baklavacrush.com  ' + [char]0x00B7 + '  ' + [char]0x00DC + 'cretsiz oyna'
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = [System.Drawing.StringAlignment]::Center
  $f1 = New-Object System.Drawing.Font 'Segoe UI', ([single]($w * 0.028)), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $f2 = New-Object System.Drawing.Font 'Segoe UI', ([single]($w * 0.022)), ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  $b1 = New-Object System.Drawing.SolidBrush $INK
  $b2 = New-Object System.Drawing.SolidBrush (New-Color '#8a7452')
  $g.DrawString($line1, $f1, $b1, (New-Object System.Drawing.RectangleF 0, ([single]($h * 0.822)), $w, ([single]($h * 0.05))), $fmt)
  $g.DrawString($line2, $f2, $b2, (New-Object System.Drawing.RectangleF 0, ([single]($h * 0.878)), $w, ([single]($h * 0.045))), $fmt)
  $b1.Dispose(); $b2.Dispose(); $f1.Dispose(); $f2.Dispose(); $fmt.Dispose()
  $g.Dispose()
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}
Draw-OgCover 1280 1000 (Join-Path $root 'assets\og-cover.png')
Write-Host ("  OK  assets/og-cover.png")

# ---------------------------------------------------------------------------
#  7) One cikan gorsel 1024x500
# ----------------------------------------------------------------------------
Write-Host 'One cikan gorsel'
$fw = 1024; $fh = 500
$fb = New-Object System.Drawing.Bitmap $fw, $fh, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$fg = New-Graphics $fb
Add-CreamBackground $fg $fw $fh
$logo = [System.Drawing.Image]::FromFile($master)
$lgSide = [int]($fh * 0.86)
$lgY = [int](($fh - $lgSide) / 2)
$fg.DrawImage($logo, (New-Object System.Drawing.Rectangle 40, $lgY, $lgSide, $lgSide),
  0, 0, $logo.Width, $logo.Height, [System.Drawing.GraphicsUnit]::Pixel)
$logo.Dispose()
$t1 = 'Saray' + [char]0x0131 + 'n B' + [char]0x00FC + 'y' + [char]0x00FC + 'l' + [char]0x00FC + ' Lezzetleri'
$t2 = '500 b' + [char]0x00F6 + 'l' + [char]0x00FC + 'm  ' + [char]0x00B7 + '  T' + [char]0x00FC + 'rk tatl' + [char]0x0131 + 'lar' + [char]0x0131 + '  ' + [char]0x00B7 + '  match-3'
$fmtL = New-Object System.Drawing.StringFormat
$fmtL.Alignment = [System.Drawing.StringAlignment]::Near
$fmtL.LineAlignment = [System.Drawing.StringAlignment]::Center
$fT1 = New-Object System.Drawing.Font 'Georgia', 34, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
$fT2 = New-Object System.Drawing.Font 'Segoe UI', 22, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
$bT1 = New-Object System.Drawing.SolidBrush $GOLD_DARK
$bT2 = New-Object System.Drawing.SolidBrush (New-Color '#8a7452')
$fg.DrawString($t1, $fT1, $bT1, (New-Object System.Drawing.RectangleF 470, 150, 520, 60), $fmtL)
$fg.DrawString($t2, $fT2, $bT2, (New-Object System.Drawing.RectangleF 472, 220, 520, 40), $fmtL)
$bT1.Dispose(); $bT2.Dispose(); $fT1.Dispose(); $fT2.Dispose(); $fmtL.Dispose()
$fg.Dispose()
$fb.Save((Join-Path $iconOut 'feature-1024x500.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$fb.Dispose()
Write-Host ("  OK  assets/appstore/feature-1024x500.png")

Write-Host ''
Write-Host 'Bitti. Simdi:  node dev/build-www.js'
