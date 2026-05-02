-- ═══════════════════════════════════════════════
-- Nexus-DS v2.0 — PostgreSQL Schema
-- ═══════════════════════════════════════════════

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────
-- Users & Authentication
-- ─────────────────────────────────────────────
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    display_name    VARCHAR(128) NOT NULL,
    role            VARCHAR(32) DEFAULT 'analyst',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);

-- ─────────────────────────────────────────────
-- Analysis Tasks
-- ─────────────────────────────────────────────
CREATE TYPE analysis_status AS ENUM (
    'pending',
    'routing',
    'memory_recall',
    'causal_proposal',
    'awaiting_approval',
    'executing',
    'auditing',
    'completed',
    'failed',
    'retrying'
);

CREATE TYPE complexity_tier AS ENUM ('tier_1', 'tier_2', 'tier_3');

CREATE TABLE analyses (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    query           TEXT NOT NULL,
    status          analysis_status DEFAULT 'pending',
    tier            complexity_tier,
    
    -- Results
    results_json    JSONB,
    report_json     JSONB,
    confidence_score DECIMAL(5,4),
    
    -- Metadata
    error_message   TEXT,
    retry_count     INTEGER DEFAULT 0,
    max_retries     INTEGER DEFAULT 3,
    
    -- Timestamps
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_analyses_user ON analyses(user_id);
CREATE INDEX idx_analyses_status ON analyses(status);
CREATE INDEX idx_analyses_created ON analyses(created_at DESC);

-- ─────────────────────────────────────────────
-- DAG Proposals (Human-in-the-Loop)
-- ─────────────────────────────────────────────
CREATE TABLE dag_proposals (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    analysis_id     UUID NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    
    -- DAG Structure (React Flow compatible)
    nodes_json      JSONB NOT NULL,
    edges_json      JSONB NOT NULL,
    
    -- DoWhy graph string
    graph_dot       TEXT NOT NULL,
    
    -- Variables
    treatment       VARCHAR(255),
    outcome         VARCHAR(255),
    confounders     JSONB,
    
    -- Approval
    is_approved     BOOLEAN DEFAULT FALSE,
    approved_at     TIMESTAMPTZ,
    user_edits_json JSONB,
    
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_dag_analysis ON dag_proposals(analysis_id);

-- ─────────────────────────────────────────────
-- Audit Results (Refutation Protocol)
-- ─────────────────────────────────────────────
CREATE TYPE refutation_type AS ENUM (
    'placebo_test',
    'subset_validation',
    'random_common_cause',
    'data_subset_refuter',
    'bootstrap_refuter'
);

CREATE TYPE refutation_result AS ENUM ('passed', 'failed', 'inconclusive');

CREATE TABLE audit_results (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    analysis_id     UUID NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    
    test_type       refutation_type NOT NULL,
    result          refutation_result NOT NULL,
    
    -- Statistical details
    original_estimate   DECIMAL(15,6),
    refuted_estimate    DECIMAL(15,6),
    p_value             DECIMAL(10,8),
    effect_size         DECIMAL(15,6),
    
    details_json    JSONB,
    
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_analysis ON audit_results(analysis_id);

-- ─────────────────────────────────────────────
-- Memory Entries (Institutional Knowledge)
-- ─────────────────────────────────────────────
CREATE TYPE memory_type AS ENUM (
    'business_rule',
    'failed_hypothesis',
    'successful_pipeline',
    'technical_constraint',
    'known_confounder'
);

CREATE TABLE memory_entries (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    analysis_id     UUID REFERENCES analyses(id) ON DELETE SET NULL,
    
    entry_type      memory_type NOT NULL,
    title           VARCHAR(512) NOT NULL,
    content         TEXT NOT NULL,
    
    -- For vector similarity search metadata
    domain          VARCHAR(128),
    tags            JSONB DEFAULT '[]',
    embedding_id    VARCHAR(255),  -- Reference to vector store
    
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_memory_type ON memory_entries(entry_type);
CREATE INDEX idx_memory_domain ON memory_entries(domain);

-- ─────────────────────────────────────────────
-- Execution Logs (Sandbox runs)
-- ─────────────────────────────────────────────
CREATE TABLE execution_logs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    analysis_id     UUID NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    
    code            TEXT NOT NULL,
    language        VARCHAR(32) DEFAULT 'python',
    
    stdout          TEXT,
    stderr          TEXT,
    exit_code       INTEGER,
    execution_time_ms INTEGER,
    
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_exec_analysis ON execution_logs(analysis_id);

-- ─────────────────────────────────────────────
-- Seed default admin user (password: admin123)
-- ─────────────────────────────────────────────
INSERT INTO users (email, password_hash, display_name, role)
VALUES (
    'admin@nexus-ds.io',
    crypt('admin123', gen_salt('bf')),
    'Admin',
    'admin'
);
