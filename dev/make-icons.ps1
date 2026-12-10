# ============================================================================
#  make-icons.ps1 - (KULLANIMDAN KALKTI)
# ----------------------------------------------------------------------------
#  Simgeler artik tek kaynaktan uretiliyor: dev/make-brand.ps1
#  Bu dosya yalnizca eski komutlari bozmasin diye yonlendirir.
#
#  Kullanim:  powershell -NoProfile -File dev/make-brand.ps1
# ============================================================================
Write-Host 'make-icons.ps1 kullanilmiyor: simgeler dev/make-brand.ps1 ile uretiliyor.'
& (Join-Path $PSScriptRoot 'make-brand.ps1')
