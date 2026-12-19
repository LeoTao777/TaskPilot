#requires -Version 5.1
$ErrorActionPreference = "Stop"

Push-Location (Resolve-Path (Join-Path $PSScriptRoot ".."))
try {
    Write-Host "[TaskPilot] Restoring .NET solution..." -ForegroundColor Cyan
    dotnet restore TaskPilot.sln

    Write-Host "[TaskPilot] Installing TypeScript agent dependencies..." -ForegroundColor Cyan
    pnpm --dir agent install

    Write-Host "[TaskPilot] Building TypeScript agent..." -ForegroundColor Cyan
    pnpm --dir agent build

    Write-Host "[TaskPilot] Bootstrap completed." -ForegroundColor Green
}
finally {
    Pop-Location
}
