#requires -Version 5.1
$ErrorActionPreference = "Stop"

Push-Location (Resolve-Path (Join-Path $PSScriptRoot ".."))
try {
    Write-Host "[TaskPilot] Building TypeScript agent..." -ForegroundColor Cyan
    pnpm --dir agent install
    pnpm --dir agent build
    pnpm --dir agent test
}
finally {
    Pop-Location
}
