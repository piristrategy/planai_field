# D:\planai\field → D:\planai\planai_web\demo (www.planai.tr/demo kaynağı)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\config.ps1"

$demoRoot = 'D:\planai\planai_web\demo'
$publishScript = 'D:\planai\planai_web\scripts\package-github-pages-demo.ps1'

if (-not (Test-Path $demoRoot)) {
  Write-Error "Demo root not found: $demoRoot"
}

Write-Host "Kaynak:  $PLANAI_FIELD_ROOT"
Write-Host "Hedef:   $demoRoot"
Write-Host ""

$files = @('index.html', 'manifest.json', 'integrity-manifest.json', 'LICENSE', 'NOTICE', 'README.md')
$dirs = @('assets', 'css', 'js', 'libs', 'mpyy')

foreach ($f in $files) {
  $src = Join-Path $PLANAI_FIELD_ROOT $f
  if (Test-Path $src) {
    Copy-Item -Force $src (Join-Path $demoRoot $f)
    Write-Host "OK $f"
  }
}

foreach ($d in $dirs) {
  $src = Join-Path $PLANAI_FIELD_ROOT $d
  $dst = Join-Path $demoRoot $d
  if (-not (Test-Path $src)) {
    Write-Warning "Missing: $d"
    continue
  }
  if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
  Copy-Item -Recurse -Force $src $dst
  Write-Host "OK $d/"
}

# Cinematic replay templates (MapLibre shell — required for template preload on /demo)
$interaktifDst = Join-Path $demoRoot 'interaktif'
New-Item -ItemType Directory -Path $interaktifDst -Force | Out-Null
$tplFiles = @(
  'Field_Journey_18_06_2026_interaktif.html',
  'Field_Journey_17_06_2026_interaktif.html'
)
foreach ($tf in $tplFiles) {
  $src = Join-Path $PLANAI_FIELD_ROOT "interaktif\$tf"
  if (Test-Path $src) {
    Copy-Item -Force $src (Join-Path $interaktifDst $tf)
    Write-Host "OK interaktif/$tf"
  } else {
    Write-Warning "Missing cinematic template: interaktif/$tf"
  }
}

if (Test-Path $publishScript) {
  Write-Host ""
  Write-Host "GitHub Pages demo packaging..."
  & $publishScript -InPlace
} else {
  Write-Warning "Publish script not found: $publishScript"
}

Write-Host ""
Write-Host "Demo sync complete. Commit + push from D:\planai\planai_web:"
Write-Host "  git add demo"
Write-Host "  git commit -m \"Update planai.tr/demo from field\""
Write-Host "  git push origin main"
