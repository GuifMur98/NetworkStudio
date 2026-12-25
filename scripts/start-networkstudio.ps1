param(
  [ValidateSet("dev", "start")]
  [string]$Mode = "dev",
  [int]$Port = 3000
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot
Set-Location $RootDir

$Host.UI.RawUI.WindowTitle = "NetworkStudio — Servidor Web ($Mode · Puerto $Port)"

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " NetworkStudio — Ejecucion Visible (Sin procesos ocultos)" -ForegroundColor Cyan
Write-Host " Modo: $Mode | Puerto: $Port | PID consola: $PID" -ForegroundColor Gray
Write-Host " URL:  http://localhost:$Port" -ForegroundColor Green
Write-Host " Pulsa Ctrl+C en esta ventana para detener todo limpiamente." -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Cyan

$env:PORT = "$Port"
if ($Mode -eq "start") {
  if (-not (Test-Path ".next\BUILD_ID")) {
    Write-Host "Compilando aplicacion antes de iniciar..." -ForegroundColor Yellow
    cmd.exe /c "npm run build"
    if ($LASTEXITCODE -ne 0) { throw "npm run build fallo." }
  }
  & npx next start -p $Port
} else {
  & npx next dev -p $Port
}
