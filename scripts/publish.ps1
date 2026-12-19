#requires -Version 5.1
$ErrorActionPreference = "Stop"

Push-Location (Resolve-Path (Join-Path $PSScriptRoot ".."))
try {
    Write-Host "[TaskPilot] Building agent..." -ForegroundColor Cyan
    pnpm --dir agent install
    pnpm --dir agent build

    Write-Host "[TaskPilot] Publishing API..." -ForegroundColor Cyan
    dotnet publish src/TaskPilot.Api -c Release -o artifacts/api

    Write-Host "[TaskPilot] Publishing Desktop..." -ForegroundColor Cyan
    dotnet publish src/TaskPilot.Desktop -c Release -o artifacts/desktop

    Write-Host "[TaskPilot] Publish completed: artifacts/" -ForegroundColor Green
}
finally {
    Pop-Location
}
