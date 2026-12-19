#requires -Version 5.1
$ErrorActionPreference = "Stop"

Push-Location (Resolve-Path (Join-Path $PSScriptRoot ".."))
try {
    Write-Host "[TaskPilot] Starting API on http://localhost:5261 ..." -ForegroundColor Cyan
    $api = Start-Process dotnet -ArgumentList @(
        "run",
        "--project", "src/TaskPilot.Api",
        "--launch-profile", "http"
    ) -PassThru

    try {
        Start-Sleep -Seconds 3
        Write-Host "[TaskPilot] Starting WPF desktop client..." -ForegroundColor Cyan
        dotnet run --project src/TaskPilot.Desktop
    }
    finally {
        if ($api) {
            & taskkill.exe /PID $api.Id /T /F 2>$null | Out-Null
        }
    }
}
finally {
    Pop-Location
}
