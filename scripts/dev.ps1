# ═══════════════════════════════════════════════
# Nexus-DS v2.0 — Dev Start Script (Windows)
# Starts the frontend, and optionally infrastructure.
# ═══════════════════════════════════════════════

param(
    [switch]$All,
    [switch]$Frontend,
    [switch]$Infra,
    [switch]$Orchestrator
)

Write-Host "🧬 Nexus-DS v2.0 — Development Server" -ForegroundColor Cyan

if ($All) {
    Write-Host "Starting all services with Docker Compose..." -ForegroundColor Yellow
    docker-compose up --build
    exit
}

if ($Infra) {
    Write-Host "Starting infrastructure (Postgres + Redis)..." -ForegroundColor Yellow
    docker-compose up -d postgres redis
    Write-Host "✅ Infrastructure started" -ForegroundColor Green
}

if ($Orchestrator) {
    Write-Host "Starting Python orchestrator..." -ForegroundColor Yellow
    Push-Location orchestrator
    python -m uvicorn orchestrator.main:app --reload --host 0.0.0.0 --port 8000
    Pop-Location
}

if ($Frontend -or (-not $All -and -not $Infra -and -not $Orchestrator)) {
    Write-Host "Starting frontend dev server..." -ForegroundColor Yellow
    Push-Location frontend
    npm run dev
    Pop-Location
}
