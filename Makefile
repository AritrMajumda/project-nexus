# ═══════════════════════════════════════════════
# Nexus-DS v2.0 — Development Makefile
# ═══════════════════════════════════════════════

.PHONY: help dev stop build test clean setup

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# ─── Setup ───────────────────────────────────

setup: ## Initial project setup
	@echo "🔧 Setting up Nexus-DS v2.0..."
	@cp -n .env.example .env 2>/dev/null || true
	@echo "📦 Installing frontend dependencies..."
	@cd frontend && npm install
	@echo "🐍 Installing orchestrator dependencies..."
	@cd orchestrator && pip install -r requirements.txt
	@echo "✅ Setup complete! Run 'make dev' to start."

# ─── Development ─────────────────────────────

dev: ## Start all services with Docker Compose
	docker-compose up --build

dev-frontend: ## Start frontend dev server only
	cd frontend && npm run dev

dev-orchestrator: ## Start Python orchestrator only
	cd orchestrator && uvicorn orchestrator.main:app --reload --host 0.0.0.0 --port 8000

dev-control-plane: ## Start Go control plane only
	cd control-plane && go run main.go

# ─── Infrastructure ──────────────────────────

infra: ## Start only infrastructure (Postgres, Redis)
	docker-compose up -d postgres redis

stop: ## Stop all Docker services
	docker-compose down

clean: ## Stop services and remove volumes
	docker-compose down -v --remove-orphans

logs: ## Show logs for all services
	docker-compose logs -f

# ─── Build ───────────────────────────────────

build: ## Build all Docker images
	docker-compose build

build-go: ## Build Go binary
	cd control-plane && go build -o nexus-control-plane .

build-sandbox: ## Build sandbox Docker image
	docker build -t nexus-sandbox:latest ./sandbox

build-frontend: ## Build frontend for production
	cd frontend && npm run build

# ─── Testing ─────────────────────────────────

test: test-python test-go ## Run all tests

test-python: ## Run Python tests
	cd orchestrator && python -m pytest tests/ -v

test-go: ## Run Go tests
	cd control-plane && go test ./... -v

# ─── Database ────────────────────────────────

db-reset: ## Reset database (destructive!)
	docker-compose down -v postgres
	docker-compose up -d postgres
	@echo "⏳ Waiting for Postgres..."
	@sleep 5
	@echo "✅ Database reset complete"

db-shell: ## Open psql shell
	docker-compose exec postgres psql -U nexus -d nexus_ds
