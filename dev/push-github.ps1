# ============================================================================
#  dev/push-github.ps1 - depoyu GitHub'a bagla ve gonder
# ----------------------------------------------------------------------------
#  GitHub Actions test IPA hattinin calismasi icin depo bir uzak sunucuda
#  olmali. Bu betik tek komutla yapar:
#
#    powershell -ExecutionPolicy Bypass -File dev/push-github.ps1 -Repo https://github.com/kullanici/baklava-crush.git
#
#  Not: Depoyu once github.com'da BOS olarak acmalisin (README eklemeden).
#       Public depo = sinirsiz Actions dakikasi.
#
#  NOT: Bu dosya bilerek ASCII tutulur. Windows PowerShell 5.1, BOM'suz
#  dosyalari ANSI okur; Turkce/ok isaretleri bozulup sozdizimini kirar.
# ============================================================================
param(
  [Parameter(Mandatory = $true)]
  [string]$Repo,
  [string]$Branch = 'main',
  [string]$Message = 'Baklava Crush: iOS test IPA hatti'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $root

if (-not (Test-Path '.git')) {
  Write-Host '-> git deposu baslatiliyor' -ForegroundColor Cyan
  git init | Out-Null
}

$existing = @(git remote 2>$null)
if ($existing -contains 'origin') {
  Write-Host '-> origin adresi guncelleniyor' -ForegroundColor Cyan
  git remote set-url origin $Repo
} else {
  Write-Host '-> origin ekleniyor' -ForegroundColor Cyan
  git remote add origin $Repo
}

git branch -M $Branch

$dirty = git status --porcelain
if ($dirty) {
  Write-Host '-> degisiklikler commit ediliyor' -ForegroundColor Cyan
  git add -A
  git commit -q -m $Message
}

Write-Host "-> $Branch dali gonderiliyor: $Repo" -ForegroundColor Cyan
git push -u origin $Branch

Write-Host ''
Write-Host 'OK - gonderildi.' -ForegroundColor Green
Write-Host '  1) GitHub > Actions > iOS - test IPA > Run workflow' -ForegroundColor Yellow
Write-Host '  2) Bitince: Artifacts > BaklavaCrush-test-ipa' -ForegroundColor Yellow
Write-Host '  3) Kurulum adimlari: IPA-TEST.md' -ForegroundColor Yellow
