# PlanAI Field — çalışan web sürümü yedekle (büyük düzenleme öncesi)
# Kullanım:
#   .\scripts\snapshot-field-web.ps1
#   .\scripts\snapshot-field-web.ps1 -Label "onizleme-calisan"
#   .\scripts\snapshot-field-web.ps1 -Label "phase0-oncesi" -Note "DB v3, replay v1.3.5"

param(
  [string]$Label = '',
  [string]$Note = ''
)

$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\config.ps1"

$root = $PLANAI_FIELD_ROOT
$date = Get-Date -Format 'yyyy-MM-dd'
$appVer = 'unknown'
$indexPath = Join-Path $root 'index.html'
if (Test-Path -LiteralPath $indexPath) {
  $m = [regex]::Match([IO.File]::ReadAllText($indexPath), 'app\.js\?v=([^"]+)')
  if ($m.Success) { $appVer = $m.Groups[1].Value }
}

if (-not $Label) {
  $Label = "v$appVer-$date"
}
$Label = ($Label -replace '[\\/:*?"<>|]', '-').Trim()
$dest = Join-Path $root "yedek\snapshot-$Label"

if (Test-Path -LiteralPath $dest) {
  Write-Error "Snapshot already exists: $dest`nUse a different -Label or remove the old folder."
}

New-Item -ItemType Directory -Path $dest -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $dest 'css') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $dest 'js\replay') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $dest 'js\demo') -Force | Out-Null

$files = @(
  'index.html',
  'manifest.json',
  'integrity-manifest.json',
  'css\app.css',
  'js\app.js',
  'js\demo\FieldReportSimulation.js'
)
$replay = @(
  'FieldReplayAssets.js',
  'FieldSafeReplay.js',
  'FieldReplaySafariRoute.js',
  'FieldReplayPreviewDiagnostics.js',
  'FieldCinematicReport.js'
)

foreach ($f in $files) {
  $src = Join-Path $root $f
  if (Test-Path -LiteralPath $src) {
    $out = Join-Path $dest $f
    $dir = Split-Path $out -Parent
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    Copy-Item -LiteralPath $src -Destination $out -Force
    Write-Host "OK $f"
  } else {
    Write-Warning "Skipped (missing): $f"
  }
}

foreach ($f in $replay) {
  $src = Join-Path $root "js\replay\$f"
  if (Test-Path -LiteralPath $src) {
    Copy-Item -LiteralPath $src -Destination (Join-Path $dest "js\replay\$f") -Force
    Write-Host "OK js/replay/$f"
  }
}

$versionTxt = @(
  "PlanAI Field web snapshot",
  "Created: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')",
  "Label: snapshot-$Label",
  "app.js cache: v$appVer",
  "Source: $root",
  "Note: $Note",
  "",
  "Restore (from field root):",
  "  Copy-Item -Recurse -Force yedek\snapshot-$Label\* .",
  "  Remove <base href=`"/demo/`"> from index.html for local file:// testing",
  ""
)
$versionTxt | Set-Content -Path (Join-Path $dest 'VERSION.txt') -Encoding UTF8

Write-Host ""
Write-Host "Snapshot saved: $dest"
Write-Host "See VERSION.txt for restore notes."
