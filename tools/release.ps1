param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^\d+\.\d+\.\d+$')]
  [string]$Version
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot
Set-Location $RootDir

$Status = git status --porcelain
if ($Status) {
  throw "El árbol de trabajo tiene cambios sin commit. Haz commit o stash antes de crear el release."
}

$CurrentBranch = (git branch --show-current).Trim()
if ($CurrentBranch -ne "develop") {
  Write-Host "Cambiando a rama develop..." -ForegroundColor Yellow
  git checkout develop
}

Write-Host "=== Validando contenido, tests, tipos y build ===" -ForegroundColor Cyan
cmd.exe /c "npm test && npm run validate && npx tsc --noEmit && npm run build"
if ($LASTEXITCODE -ne 0) { throw "La validación previa al release falló." }

$ReleaseBranch = "release/v$Version"
Write-Host "=== Creando rama $ReleaseBranch ===" -ForegroundColor Cyan
git checkout -b $ReleaseBranch

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

# Actualizar package.json y desktop/package.json (sin BOM UTF-8)
foreach ($pkgPath in @("package.json", "desktop/package.json")) {
  $full = Join-Path $RootDir $pkgPath
  $json = Get-Content $full -Raw | ConvertFrom-Json
  $json.version = $Version
  $jsonText = ($json | ConvertTo-Json -Depth 10) + "`n"
  [System.IO.File]::WriteAllText($full, $jsonText, $Utf8NoBom)
}

# Prepend entry in CHANGELOG.md if missing
$Today = Get-Date -Format "yyyy-MM-dd"
$ChangelogPath = Join-Path $RootDir "CHANGELOG.md"
$Changelog = Get-Content $ChangelogPath -Raw
if ($Changelog -notmatch "\[$Version\]") {
  $Entry = "`n## [$Version] - $Today`n`n### Cambios`n- Release v$Version.`n"
  $Changelog = $Changelog -replace "(?m)^(# Changelog.*?\r?\n\r?\n.*?\r?\n)", "`$1$Entry"
  [System.IO.File]::WriteAllText($ChangelogPath, $Changelog, $Utf8NoBom)
}

git add package.json desktop/package.json CHANGELOG.md
git commit -m "chore(release): prepare v$Version"

Write-Host "=== Fusionando a main y etiquetando v$Version ===" -ForegroundColor Cyan
git checkout main
git merge --no-ff $ReleaseBranch -m "Merge release/v$Version into main"
git tag -a "v$Version" -m "Release v$Version"

Write-Host "=== Re-fusionando a develop ===" -ForegroundColor Cyan
git checkout develop
git merge --no-ff $ReleaseBranch -m "Merge release/v$Version back into develop"
git branch -d $ReleaseBranch

Write-Host "`n[LISTO] Release v$Version creado en local con GitFlow." -ForegroundColor Green
Write-Host "Para publicar en GitHub y disparar el compilador de .exe ejecuta:" -ForegroundColor Cyan
Write-Host "  git push origin main develop --tags" -ForegroundColor White
