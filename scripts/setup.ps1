# ═══════════════════════════════════════════════
# Nexus-DS v2.0 — Windows Development Setup Script
# ═══════════════════════════════════════════════

Write-Host "🧬 Nexus-DS v2.0 — Development Setup" -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray

# 1. Copy env file
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "✅ Created .env from template" -ForegroundColor Green
} else {
    Write-Host "ℹ️  .env already exists" -ForegroundColor Yellow
}

# 2. Install frontend dependencies
Write-Host "`n📦 Installing frontend dependencies..." -ForegroundColor Cyan
Push-Location frontend
npm install
Pop-Location
Write-Host "✅ Frontend dependencies installed" -ForegroundColor Green

# 3. Install Python dependencies
Write-Host "`n🐍 Setting up Python orchestrator..." -ForegroundColor Cyan
if (Get-Command python -ErrorAction SilentlyContinue) {
    Push-Location orchestrator
    python -m pip install -r requirements.txt 2>$null
    Pop-Location
    Write-Host "✅ Python dependencies installed" -ForegroundColor Green
} else {
    Write-Host "⚠️  Python not found. Install Python 3.11+ and run:" -ForegroundColor Yellow
    Write-Host "   cd orchestrator && pip install -r requirements.txt" -ForegroundColor Gray
}

# 4. Check Go
Write-Host "`n🔷 Checking Go installation..." -ForegroundColor Cyan
if (Get-Command go -ErrorAction SilentlyContinue) {
    Push-Location control-plane
    go mod download 2>$null
    Pop-Location
    Write-Host "✅ Go modules downloaded" -ForegroundColor Green
} else {
    Write-Host "⚠️  Go not found. Install Go 1.22+ and run:" -ForegroundColor Yellow
    Write-Host "   cd control-plane && go mod download" -ForegroundColor Gray
}

# 5. Check Docker
Write-Host "`n🐳 Checking Docker..." -ForegroundColor Cyan
if (Get-Command docker -ErrorAction SilentlyContinue) {
    $dockerRunning = docker info 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Docker is running" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Docker is installed but not running. Start Docker Desktop." -ForegroundColor Yellow
    }
} else {
    Write-Host "⚠️  Docker not found. Install Docker Desktop for full stack deployment." -ForegroundColor Yellow
}

Write-Host "`n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host "🚀 Setup complete! Development commands:" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Frontend only:    cd frontend && npm run dev" -ForegroundColor White
Write-Host "  Full stack:       docker-compose up --build" -ForegroundColor White
Write-Host "  Infra only:       docker-compose up -d postgres redis" -ForegroundColor White
Write-Host "  Python tests:     cd orchestrator && python -m pytest tests/ -v" -ForegroundColor White
Write-Host ""
