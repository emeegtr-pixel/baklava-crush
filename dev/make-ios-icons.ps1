# ============================================================================
#  make-ios-icons.ps1 - (KULLANIMDAN KALKTI)
# ----------------------------------------------------------------------------
#  iOS/App Store gorselleri artik marka logosundan uretiliyor:
#    ios/.../AppIcon.appiconset/*.png, Splash.imageset/*.png,
#    assets/appstore/icon-1024.png, assets/appstore/feature-1024x500.png
#  Tek kaynak: dev/make-brand.ps1
#
#  Kullanim:  powershell -NoProfile -File dev/make-brand.ps1
# ============================================================================
Write-Host 'make-ios-icons.ps1 kullanilmiyor: gorseller dev/make-brand.ps1 ile uretiliyor.'
& (Join-Path $PSScriptRoot 'make-brand.ps1')
