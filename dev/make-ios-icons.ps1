# ============================================================================
#  make-ios-icons.ps1 — App Store / iOS görsellerini üretir
# ============================================================================
#  Apple 1024×1024 uygulama simgesini ALFA KANALI OLMADAN ister. Bu betik
#  oyunun kendi baklava render'ını kullanarak App Store simgesini, Xcode
#  simge setini ve açılış ekranını üretir — yeni görsel kaynağı gerekmez.
#
#  Üretilenler
#    assets/appstore/icon-1024.png          → App Store simgesi (RGB, alfaz)
#    assets/appstore/feature-1024x500.png   → mağaza öne çıkan görseli
#    ios/.../AppIcon.appiconset/*.png       → Xcode simgesi
#    ios/.../Splash.imageset/*.png          → açılış ekranı
#
#  Kullanım:  powershell -NoProfile -File dev/make-ios-icons.ps1
# ============================================================================

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path (Join-Path $root 'assets\sweets\baklava.png'))) {
  $root = (Get-Location).Path
}

$sweetPath = Join-Path $root 'assets\sweets\baklava.png'
$iconOut   = Join-Path $root 'assets\appstore'
$iconSet   = Join-Path $root 'ios\App\App\Assets.xcassets\AppIcon.appiconset'
$splashSet = Join-Path $root 'ios\App\App\Assets.xcassets\Splash.imageset'

foreach ($d in @($iconOut, $iconSet, $splashSet)) {
  if (-not (Test-Path $d)) { New-Item -ItemType Directory -Path $d | Out-Null }
}

function New-Color([string]$hex, [int]$alpha = 255) {
  $h = $hex.TrimStart('#')
  return [System.Drawing.Color]::FromArgb(
    $alpha,
    [Convert]::ToInt32($h.Substring(0, 2), 16),
    [Convert]::ToInt32($h.Substring(2, 2), 16),
    [Convert]::ToInt32($h.Substring(4, 2), 16))
}

function New-RoundRect($x, $y, $w, $h, $r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

# ---------------------------------------------------------------------------
#  Simge: zümrüt kadife zemin · altın çerçeve · baklava · varak kıvılcımlar
# ---------------------------------------------------------------------------
function Draw-Icon([int]$size, [string]$outPath) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $s = $size / 1024.0
  $cx = $size / 2.0

  # zemin: ortada altın, kenarlarda zümrüt
  $rect = New-Object System.Drawing.Rectangle 0, 0, $size, $size
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect, (New-Color '#0b3d31'), (New-Color '#02120f'), 65.0)
  $g.FillRectangle($bg, $rect)
  $bg.Dispose()

  $glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $glowPath.AddEllipse(($size * 0.02), ($size * 0.06), ($size * 0.96), ($size * 0.92))
  $pgb = New-Object System.Drawing.Drawing2D.PathGradientBrush $glowPath
  $pgb.CenterColor = (New-Color '#b3862a' 225)
  $pgb.SurroundColors = @((New-Color '#0b3d31' 0))
  $g.FillPath($pgb, $glowPath)
  $pgb.Dispose(); $glowPath.Dispose()

  # tatlı
  $sweet = [System.Drawing.Image]::FromFile($sweetPath)
  try {
    $target = [int]($size * 0.72)
    $sx = [int]($cx - $target / 2)
    $sy = [int]($size * 0.125)

    # gölge
    $shadow = New-Object System.Drawing.Drawing2D.GraphicsPath
    $shadow.AddEllipse(($cx - $target * 0.29), ($sy + $target * 0.815), ($target * 0.58), ($target * 0.085))
    $sgb = New-Object System.Drawing.Drawing2D.PathGradientBrush $shadow
    $sgb.CenterColor = (New-Color '#000000' 150)
    $sgb.SurroundColors = @((New-Color '#000000' 0))
    $g.FillPath($sgb, $shadow)
    $sgb.Dispose(); $shadow.Dispose()

    $g.DrawImage($sweet, (New-Object System.Drawing.Rectangle $sx, $sy, $target, $target),
      0, 0, $sweet.Width, $sweet.Height, [System.Drawing.GraphicsUnit]::Pixel)
  } finally { $sweet.Dispose() }

  # varak kıvılcımları (tatlının dışında)
  $rand = New-Object System.Random 13
  $placed = 0
  while ($placed -lt 16) {
    $px = $rand.Next([int](66 * $s), [int]($size - 66 * $s))
    $py = $rand.Next([int](66 * $s), [int]($size - 66 * $s))
    $dx = ($px - $cx) / ($size * 0.335)
    $dy = ($py - $size * 0.485) / ($size * 0.355)
    if (($dx * $dx + $dy * $dy) -lt 1.0) { continue }
    $r = (3.0 + $rand.NextDouble() * 6.0) * $s
    $col = if ($placed % 3 -eq 0) { New-Color '#ffffff' 220 } else { New-Color '#ffe9a8' 230 }
    $st = New-Object System.Drawing.SolidBrush $col
    $pts = @(
      (New-Object System.Drawing.PointF $px, ($py - $r * 2.2)),
      (New-Object System.Drawing.PointF ($px + $r * 0.42), ($py - $r * 0.42)),
      (New-Object System.Drawing.PointF ($px + $r * 2.2), $py),
      (New-Object System.Drawing.PointF ($px + $r * 0.42), ($py + $r * 0.42)),
      (New-Object System.Drawing.PointF $px, ($py + $r * 2.2)),
      (New-Object System.Drawing.PointF ($px - $r * 0.42), ($py + $r * 0.42)),
      (New-Object System.Drawing.PointF ($px - $r * 2.2), $py),
      (New-Object System.Drawing.PointF ($px - $r * 0.42), ($py - $r * 0.42))
    )
    $g.FillPolygon($st, $pts)
    $st.Dispose()
    $placed++
  }

  # altın çerçeve
  $pad = 40 * $s
  $frame = New-RoundRect $pad $pad ($size - 2 * $pad) ($size - 2 * $pad) (185 * $s)
  $fp1 = New-Object System.Drawing.Pen (New-Color '#6d4f0c' 245), (9 * $s)
  $fp2 = New-Object System.Drawing.Pen (New-Color '#ffeec2' 235), (3.4 * $s)
  $g.DrawPath($fp1, $frame)
  $g.DrawPath($fp2, $frame)
  $fp1.Dispose(); $fp2.Dispose(); $frame.Dispose()

  $g.Dispose()
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

# ---------------------------------------------------------------------------
#  Açılış ekranı: dikey (portre) — iPhone'larda kırpılmadan görünür
# ---------------------------------------------------------------------------
function Draw-Splash([int]$w, [int]$h, [string]$outPath) {
  $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

  $rect = New-Object System.Drawing.Rectangle 0, 0, $w, $h
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect, (New-Color '#0f5a44'), (New-Color '#02120f'), 90.0)
  $g.FillRectangle($bg, $rect)
  $bg.Dispose()

  # merkezde sicak altin hale
  $glow = New-Object System.Drawing.Drawing2D.GraphicsPath
  $gr = $w * 0.86
  $glow.AddEllipse((($w - $gr) / 2), (($h * 0.42) - $gr / 2), $gr, $gr)
  $pgb = New-Object System.Drawing.Drawing2D.PathGradientBrush $glow
  $pgb.CenterColor = (New-Color '#b3862a' 190)
  $pgb.SurroundColors = @((New-Color '#02120f' 0))
  $g.FillPath($pgb, $glow)
  $pgb.Dispose(); $glow.Dispose()

  # simge: iOS gibi yuvarlatilmis koselerle
  $icon = [System.Drawing.Image]::FromFile((Join-Path $iconOut 'icon-1024.png'))
  try {
    $side = [int]($w * 0.52)
    $ix = [int](($w - $side) / 2)
    $iy = [int]($h * 0.30)

    $shadow = New-Object System.Drawing.Drawing2D.GraphicsPath
    $shadow.AddEllipse(($ix - $side * 0.04), ($iy + $side * 0.90), ($side * 1.08), ($side * 0.14))
    $sgb = New-Object System.Drawing.Drawing2D.PathGradientBrush $shadow
    $sgb.CenterColor = (New-Color '#000000' 140)
    $sgb.SurroundColors = @((New-Color '#000000' 0))
    $g.FillPath($sgb, $shadow)
    $sgb.Dispose(); $shadow.Dispose()

    $state = $g.Save()
    $clip = New-RoundRect $ix $iy $side $side ($side * 0.225)
    $g.SetClip($clip)
    $g.DrawImage($icon, (New-Object System.Drawing.Rectangle $ix, $iy, $side, $side),
      0, 0, $icon.Width, $icon.Height, [System.Drawing.GraphicsUnit]::Pixel)
    $g.Restore($state)
    $clip.Dispose()

    $edge = New-RoundRect $ix $iy $side $side ($side * 0.225)
    $edgePen = New-Object System.Drawing.Pen (New-Color '#f3dda0' 110), ([single]($side * 0.006))
    $g.DrawPath($edgePen, $edge)
    $edgePen.Dispose(); $edge.Dispose()
  } finally { $icon.Dispose() }

  # baslik (Turkce karakterler kod noktasiyla: betik kodlamasindan bagimsiz)
  $title = 'Baklava Crush'
  $sub = 'SARAYIN B' + [char]0x00DC + 'Y' + [char]0x00DC + 'L' + [char]0x00DC + ' LEZZETLER' + [char]0x0130
  $fTitle = New-Object System.Drawing.Font 'Georgia', ([single]($w * 0.085)), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $fSub = New-Object System.Drawing.Font 'Segoe UI', ([single]($w * 0.026)), ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = [System.Drawing.StringAlignment]::Center
  $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center

  $ty = [single]($h * 0.615)
  $tb = New-Object System.Drawing.SolidBrush (New-Color '#f7dfa0')
  $g.DrawString($title, $fTitle, $tb, (New-Object System.Drawing.RectangleF 0, $ty, $w, ($w * 0.12)), $fmt)
  $sb = New-Object System.Drawing.SolidBrush (New-Color '#c9b37a')
  $g.DrawString($sub, $fSub, $sb, (New-Object System.Drawing.RectangleF 0, ($ty + $w * 0.135), $w, ($w * 0.06)), $fmt)

  $tb.Dispose(); $sb.Dispose(); $fmt.Dispose(); $fTitle.Dispose(); $fSub.Dispose()
  $g.Dispose()
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

Write-Host "> App Store simgesi (1024, alfaz)"
Draw-Icon 1024 (Join-Path $iconOut 'icon-1024.png')
Draw-Icon 1024 (Join-Path $iconSet 'AppIcon-512@2x.png')
Copy-Item (Join-Path $iconSet 'AppIcon-512@2x.png') (Join-Path $iconSet 'AppIcon-1024.png') -Force

Write-Host "> Acilis ekrani (portre 1290x2796)"
Draw-Splash 1290 2796 (Join-Path $splashSet 'splash-portrait.png')

Write-Host "> One cikan gorsel (1024x500)"
$fw = 1024; $fh = 500
$fb = New-Object System.Drawing.Bitmap $fw, $fh, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$fg = [System.Drawing.Graphics]::FromImage($fb)
$fg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$fg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$frect = New-Object System.Drawing.Rectangle 0, 0, $fw, $fh
$fbg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
  $frect, (New-Color '#0b3d31'), (New-Color '#02120f'), 30.0)
$fg.FillRectangle($fbg, $frect)
$fbg.Dispose()
$tile = [System.Drawing.Image]::FromFile((Join-Path $iconOut 'icon-1024.png'))
$fg.DrawImage($tile, (New-Object System.Drawing.Rectangle 26, 26, 448, 448))
$tile.Dispose()
$sweet = [System.Drawing.Image]::FromFile($sweetPath)
$fg.DrawImage($sweet, (New-Object System.Drawing.Rectangle 560, 60, 380, 380))
$sweet.Dispose()
$fg.Dispose()
$fb.Save((Join-Path $iconOut 'feature-1024x500.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$fb.Dispose()

Write-Host "> hazir:"
Get-ChildItem $iconOut, $iconSet, $splashSet -File |
  Where-Object { $_.Extension -eq '.png' } |
  ForEach-Object {
    $img = [System.Drawing.Image]::FromFile($_.FullName)
    "{0,-44} {1}x{2}  {3} KB" -f $_.Name, $img.Width, $img.Height, [int]($_.Length / 1024)
    $img.Dispose()
  }
