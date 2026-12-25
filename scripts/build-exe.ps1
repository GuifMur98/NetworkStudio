$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
Set-Location $RootDir

Write-Host "=== [1/5] Validando contenido y TypeScript ===" -ForegroundColor Cyan
cmd.exe /c "npm run validate && npx tsc --noEmit"
if ($LASTEXITCODE -ne 0) { throw "Validacion previa fallo." }

Write-Host "=== [2/5] Compilando Next.js en modo Standalone ===" -ForegroundColor Cyan
if (Test-Path ".next") { Remove-Item -Recurse -Force ".next" }
$env:NEXT_STANDALONE = "1"
cmd.exe /c "npx next build"
Remove-Item Env:NEXT_STANDALONE -ErrorAction SilentlyContinue
if ($LASTEXITCODE -ne 0) { throw "next build standalone fallo." }

Write-Host "=== [3/5] Preparando staging de Desktop + Node Runtime ===" -ForegroundColor Cyan
$StagingDir = Join-Path $RootDir "desktop\staging"
if (Test-Path $StagingDir) { Remove-Item -Recurse -Force $StagingDir }
New-Item -ItemType Directory -Force -Path "$StagingDir\standalone" | Out-Null
New-Item -ItemType Directory -Force -Path "$StagingDir\content" | Out-Null
New-Item -ItemType Directory -Force -Path "$StagingDir\node-runtime" | Out-Null

function Invoke-Robocopy {
  param([string[]]$ArgsList)
  & robocopy @ArgsList | Out-Null
  if ($LASTEXITCODE -ge 8) {
    throw "robocopy fallo con codigo $LASTEXITCODE ($($ArgsList[0]) -> $($ArgsList[1]))."
  }
}

# Copiar standalone + static + public sin arrastrar .env*, OVA-GNS3 ni data/content duplicados
$StandaloneSrc = Join-Path $RootDir ".next\standalone"
Invoke-Robocopy @($StandaloneSrc, "$StagingDir\standalone", "/E", "/XD", "$StandaloneSrc\data", "$StandaloneSrc\content", "$StandaloneSrc\desktop", "$StandaloneSrc\dist", "$StandaloneSrc\tools", "$StandaloneSrc\.git", "$StandaloneSrc\.next-dev", "$StandaloneSrc\public\OVA-GNS3", "/XF", ".env", ".env.local", ".env.*.local", "*.ova", "*.ovf", "*.vmdk", "*.qcow2")
Remove-Item -Path "$StagingDir\standalone\.env*" -Force -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force "$StagingDir\standalone\public\OVA-GNS3" -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path "$StagingDir\standalone\.next\static" | Out-Null
Invoke-Robocopy @("$RootDir\.next\static", "$StagingDir\standalone\.next\static", "/E")
if (Test-Path "$RootDir\public") {
  New-Item -ItemType Directory -Force -Path "$StagingDir\standalone\public" | Out-Null
  Invoke-Robocopy @("$RootDir\public", "$StagingDir\standalone\public", "/E", "/XD", "$RootDir\public\OVA-GNS3", "/XF", "*.ova", "*.ovf", "*.vmdk", "*.qcow2")
}
Invoke-Robocopy @("$RootDir\content", "$StagingDir\content", "/E")
Copy-Item -Force "$RootDir\desktop\server-bootstrap.cjs" "$StagingDir\standalone\server-bootstrap.cjs"

$NodeExe = (Get-Command node).Source
$ServerExe = Join-Path $StagingDir "node-runtime\NetworkStudio-Server.exe"
Copy-Item -Force $NodeExe $ServerExe
Write-Host "Runtime dedicado NetworkStudio-Server.exe copiado desde: $NodeExe"

$PkgVersion = (Get-Content "$RootDir\desktop\package.json" -Raw | ConvertFrom-Json).version
$RceditExe = Get-ChildItem -Path "$env:LOCALAPPDATA\electron-builder\Cache\winCodeSign" -Recurse -Filter "rcedit-x64.exe" -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
$IconIco = Join-Path $RootDir "desktop\build\icon.ico"
if ($RceditExe -and (Test-Path $IconIco)) {
  & $RceditExe $ServerExe `
    --set-icon $IconIco `
    --set-version-string "ProductName" "NetworkStudio" `
    --set-version-string "FileDescription" "NetworkStudio Local Server" `
    --set-version-string "CompanyName" "NetworkStudio" `
    --set-version-string "InternalName" "NetworkStudio-Server" `
    --set-version-string "OriginalFilename" "NetworkStudio-Server.exe" `
    --set-file-version $PkgVersion `
    --set-product-version $PkgVersion
  if ($LASTEXITCODE -eq 0) {
    Write-Host "Metadatos e icono aplicados a NetworkStudio-Server.exe (v$PkgVersion)." -ForegroundColor Green
  } else {
    Write-Warning "rcedit retorno codigo $LASTEXITCODE; continuando con ejecutable base."
  }
}

Write-Host "=== [4/5] Instalando dependencias Electron (desktop/) ===" -ForegroundColor Cyan
Push-Location "$RootDir\desktop"
if (-not (Test-Path "node_modules")) {
  cmd.exe /c "npm install"
  if ($LASTEXITCODE -ne 0) { Pop-Location; throw "npm install en desktop fallo." }
}

Write-Host "=== [5/5] Generando ejecutables Windows (.exe) ===" -ForegroundColor Cyan
$env:NODE_OPTIONS = "--dns-result-order=ipv4first"
cmd.exe /c "npx electron-builder --win --publish never"
$buildExit = $LASTEXITCODE
Pop-Location
if ($buildExit -ne 0) { throw "electron-builder fallo con codigo $buildExit." }

Write-Host "`n[EXITO] Ejecutables generados en $RootDir\dist\" -ForegroundColor Green
Get-ChildItem "$RootDir\dist" -Filter "*.exe" | Select-Object Name,@{N="SizeMB";E={[math]::Round($_.Length/1MB,1)}}
