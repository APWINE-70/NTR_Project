$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$OutDir = Join-Path $RepoRoot "web\out"

if (-not (Test-Path (Join-Path $OutDir "index.html"))) {
    Write-Host "Building Next.js static export..." -ForegroundColor Cyan
    Push-Location (Join-Path $RepoRoot "web")
    cmd /c npm install
    cmd /c npm run build
    Pop-Location
}

Write-Host "Serving SmartRetail Thailand Dashboard at http://localhost:8080" -ForegroundColor Green
Write-Host "Judge Demo Login -> judge@smartretail.co.th / SmartRetail2025!" -ForegroundColor Yellow
Start-Process "http://localhost:8080"
python -m http.server 8080 --directory $OutDir
