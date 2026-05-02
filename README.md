# 🧬 Nexus-DS v2.0

> **Autonomous Multi-Agent Data Science Platform**  
> From data discovery to causal modeling — with built-in scientific rigor.

![Architecture](https://img.shields.io/badge/Architecture-Multi--Agent-blueviolet)
![Stack](https://img.shields.io/badge/Stack-Go%20%7C%20Python%20%7C%20React-blue)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    React Frontend                        │
│         (Vite + React Flow + TailwindCSS)               │
├─────────────────────────────────────────────────────────┤
│                 Golang Control Plane                     │
│        (Gin API · PII Proxy · Auth · Sandbox Mgmt)      │
├─────────────────────────────────────────────────────────┤
│              Python Orchestrator (LangGraph)              │
│   ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│   │ Architect │ │  Causal  │ │  Coder   │ │ Auditor  │  │
│   │  Router   │ │ Proposer │ │ Engineer │ │(Refuter) │  │
│   └──────────┘ └──────────┘ └──────────┘ └──────────┘  │
├─────────────────────────────────────────────────────────┤
│  PostgreSQL  │   Redis    │  ChromaDB  │  Docker Sandbox │
└─────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- OpenAI API Key

### Setup

```bash
# 1. Clone and configure
cp .env.example .env
# Edit .env with your OPENAI_API_KEY

# 2. Start all services
docker-compose up --build

# 3. Access the application
# Frontend:       http://localhost:3000
# Control Plane:  http://localhost:8080
# Orchestrator:   http://localhost:8000
```

### Default Credentials
- **Email:** admin@nexus-ds.io
- **Password:** admin123

---

## 📁 Project Structure

```
nexus-ds/
├── control-plane/          # Golang API server
│   ├── handlers/           # HTTP & WebSocket handlers
│   ├── middleware/          # Auth, PII proxy
│   ├── services/           # Sandbox, orchestrator client
│   └── models/             # Data models
├── orchestrator/           # Python LangGraph agents
│   ├── agents/             # Router, Causal, Coder, Auditor
│   ├── memory/             # Vector store & Redis state
│   ├── tools/              # Sandbox executor, DB tools
│   └── report/             # Report generator
├── frontend/               # React + Vite dashboard
│   ├── src/components/     # DAG editor, charts, layout
│   └── src/pages/          # Dashboard, analysis, reports
├── database/               # PostgreSQL schema
├── sandbox/                # Isolated code execution
└── docker-compose.yml      # Full stack orchestration
```

## 🔬 How It Works

### Phase 1: Discovery & Classification
1. Submit a natural language query
2. The **Architect Agent** scans schemas and classifies complexity (Tier 1-3)
3. **Episodic Memory** recalls past hypotheses and business rules

### Phase 2: Scientific Modeling
4. **Causal Proposer** generates a DAG mapping variable relationships
5. **HITL Gateway** — you approve/edit the DAG in the React Flow editor
6. **Code Engineer** generates and executes analysis scripts

### Phase 3: Refutation Audit
7. **Auditor** runs Placebo Tests and Subset Validation
8. Results that fail stress tests trigger automatic retry
9. Final report with Confidence Score is generated

## 🛡️ Security
- **PII Proxy**: Sensitive data is masked before reaching LLMs
- **Zero-Network Sandbox**: Code execution containers have no internet access
- **JWT Authentication**: All API endpoints are protected

## 📚 Tech Stack
| Layer | Technologies |
|-------|-------------|
| Frontend | React, Vite, TailwindCSS, React Flow, Recharts |
| Control Plane | Go, Gin, Docker SDK, JWT |
| Orchestration | Python, LangGraph, FastAPI |
| Causal/ML | DoWhy, EconML, Polars, SHAP, SciPy |
| Databases | PostgreSQL, Redis, ChromaDB |
| Infrastructure | Docker, Docker Compose |
