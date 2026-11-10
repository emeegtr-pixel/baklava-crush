# Baklava Crush - uygulama simgesi ve acilis ekrani uretici
# ---------------------------------------------------------------------------
# Windows'ta System.Drawing ile calisir; Mac/Xcode gerekmez.
#   - App Store simgesi 1024x1024 (ALFA KANALI YOK - App Store sarti)
#   - PWA apple-touch-icon 180x180
#   - Acilis ekrani (splash) 2732x2732
# Kullanim:  powershell -ExecutionPolicy Bypass -File dev/make-icons.ps1
# ---------------------------------------------------------------------------
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$sweet = Join-Path $root 'assets\sweets\baklava.png'
if (-not (Test-Path $sweet)) { throw "Tatli gorseli yok: $sweet" }

function New-Canvas([int]$size, [double]$sweetRatio) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'
    $g.InterpolationMode = 'HighQualityBicubic'
    $g.PixelOffsetMode = 'HighQuality'
    $g.CompositingQuality = 'HighQuality'

    # zemin: sedefli beyazdan gumuse
    $rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
    $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $rect,
        [System.Drawing.Color]::FromArgb(255, 255, 255, 255),
        [System.Drawing.Color]::FromArgb(255, 230, 236, 245),
        90.0)
    $g.FillRectangle($bg, $rect)

    # yumusak altin hale (merkez)
    $glowR = [int]($size * 0.46)
    $cx = [int]($size / 2)
    $cy = [int]($size / 2)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddEllipse(($cx - $glowR), ($cy - $glowR), ($glowR * 2), ($glowR * 2))
    $halo = New-Object System.Drawing.Drawing2D.PathGradientBrush($path)
    $halo.CenterColor = [System.Drawing.Color]::FromArgb(150, 249, 232, 176)
    $halo.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 249, 232, 176))
    $g.FillPath($halo, $path)

    # altin ve gumus halkalar
    $ringOuter = [int]($size * 0.455)
    $penGold = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(210, 201, 162, 39), [float]($size * 0.008))
    $g.DrawEllipse($penGold, ($cx - $ringOuter), ($cy - $ringOuter), ($ringOuter * 2), ($ringOuter * 2))
    $ringInner = [int]($size * 0.425)
    $penSilver = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(140, 183, 192, 204), [float]($size * 0.004))
    $g.DrawEllipse($penSilver, ($cx - $ringInner), ($cy - $ringInner), ($ringInner * 2), ($ringInner * 2))

    # baklava dilimi (ortada)
    $img = [System.Drawing.Image]::FromFile($sweet)
    $target = [int]($size * $sweetRatio)
    $x = [int](($size - $target) / 2)
    $y = [int](($size - $target) / 2)
    $shadow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(28, 90, 100, 120))
    $g.FillEllipse($shadow, ($x + [int]($target * 0.12)), ($y + [int]($target * 0.80)), ([int]($target * 0.76)), ([int]($target * 0.14)))
    $g.DrawImage($img, $x, $y, $target, $target)
    $img.Dispose()

    $penGold.Dispose()
    $penSilver.Dispose()
    $halo.Dispose()
    $path.Dispose()
    $bg.Dispose()
    $g.Dispose()
    return $bmp
}

function Save-Png($bmp, [string]$path, [bool]$keepAlpha) {
    $dir = Split-Path -Parent $path
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }

    if ($keepAlpha) {
        $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
        $bmp.Dispose()
    } else {
        $flat = New-Object System.Drawing.Bitmap($bmp.Width, $bmp.Height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
        $g2 = [System.Drawing.Graphics]::FromImage($flat)
        $g2.DrawImage($bmp, 0, 0, $bmp.Width, $bmp.Height)
        $g2.Dispose()
        $bmp.Dispose()
        $flat.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
        $flat.Dispose()
    }
    $kb = [math]::Round((Get-Item $path).Length / 1KB)
    Write-Host ("  OK  {0}  ({1} KB)" -f $path.Replace($root + '\', ''), $kb)
}

Write-Host "Baklava Crush - simge uretimi"

# 1) App Store simgesi: 1024x1024, ALFASIZ
Save-Png (New-Canvas -size 1024 -sweetRatio 0.62) (Join-Path $root 'ios\App\App\Assets.xcassets\AppIcon.appiconset\AppIcon-512@2x.png') $false

# 2) PWA / apple-touch-icon: 180x180
Save-Png (New-Canvas -size 180 -sweetRatio 0.62) (Join-Path $root 'apple-touch-icon.png') $true

# 3) Paylasim / yedek: 512x512
Save-Png (New-Canvas -size 512 -sweetRatio 0.62) (Join-Path $root 'assets\app-icon-512.png') $true

# 4) Acilis ekrani: 2732x2732
foreach ($n in @('splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png')) {
    Save-Png (New-Canvas -size 2732 -sweetRatio 0.32) (Join-Path $root ('ios\App\App\Assets.xcassets\Splash.imageset\' + $n)) $true
}

Write-Host "Bitti."
