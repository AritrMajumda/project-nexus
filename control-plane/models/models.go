// Nexus-DS v2.0 — Data Models
package models

import (
	"time"

	"github.com/google/uuid"
)

// User represents an authenticated user
type User struct {
	ID           uuid.UUID `json:"id" db:"id"`
	Email        string    `json:"email" db:"email"`
	PasswordHash string    `json:"-" db:"password_hash"`
	DisplayName  string    `json:"display_name" db:"display_name"`
	Role         string    `json:"role" db:"role"`
	CreatedAt    time.Time `json:"created_at" db:"created_at"`
}

// LoginRequest for authentication
type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
}

// RegisterRequest for user registration
type RegisterRequest struct {
	Email       string `json:"email" binding:"required,email"`
	Password    string `json:"password" binding:"required,min=6"`
	DisplayName string `json:"display_name" binding:"required"`
}

// TokenResponse for JWT auth responses
type TokenResponse struct {
	Token     string `json:"token"`
	ExpiresAt int64  `json:"expires_at"`
	User      User   `json:"user"`
}

// AnalysisRequest to submit a new analysis
type AnalysisRequest struct {
	Query      string                 `json:"query" binding:"required"`
	SchemaInfo map[string]interface{} `json:"schema_info"`
}

// AnalysisTask represents a running analysis
type AnalysisTask struct {
	ID              uuid.UUID              `json:"id"`
	UserID          uuid.UUID              `json:"user_id"`
	Query           string                 `json:"query"`
	Status          string                 `json:"status"`
	Tier            string                 `json:"tier,omitempty"`
	ResultsJSON     map[string]interface{} `json:"results,omitempty"`
	ReportJSON      map[string]interface{} `json:"report,omitempty"`
	ConfidenceScore float64                `json:"confidence_score"`
	ErrorMessage    string                 `json:"error_message,omitempty"`
	RetryCount      int                    `json:"retry_count"`
	CreatedAt       time.Time              `json:"created_at"`
	CompletedAt     *time.Time             `json:"completed_at,omitempty"`
}

// DAGProposal represents a causal DAG awaiting approval
type DAGProposal struct {
	ID           uuid.UUID              `json:"id"`
	AnalysisID   uuid.UUID              `json:"analysis_id"`
	NodesJSON    []map[string]interface{} `json:"nodes"`
	EdgesJSON    []map[string]interface{} `json:"edges"`
	GraphDot     string                 `json:"graph_dot"`
	Treatment    string                 `json:"treatment"`
	Outcome      string                 `json:"outcome"`
	Confounders  []string               `json:"confounders"`
	IsApproved   bool                   `json:"is_approved"`
}

// DAGApprovalRequest for HITL approval
type DAGApprovalRequest struct {
	Approved    bool                     `json:"approved"`
	EditedNodes []map[string]interface{} `json:"edited_nodes,omitempty"`
	EditedEdges []map[string]interface{} `json:"edited_edges,omitempty"`
}

// AuditResult from refutation tests
type AuditResult struct {
	ID               uuid.UUID `json:"id"`
	AnalysisID       uuid.UUID `json:"analysis_id"`
	TestType         string    `json:"test_type"`
	Result           string    `json:"result"`
	OriginalEstimate float64   `json:"original_estimate"`
	RefutedEstimate  float64   `json:"refuted_estimate"`
	PValue           float64   `json:"p_value"`
}

// SandboxRequest for code execution
type SandboxRequest struct {
	Code     string `json:"code" binding:"required"`
	Language string `json:"language"`
	Timeout  int    `json:"timeout"`
}

// SandboxResponse from code execution
type SandboxResponse struct {
	Stdout          string `json:"stdout"`
	Stderr          string `json:"stderr"`
	ExitCode        int    `json:"exit_code"`
	ExecutionTimeMs int    `json:"execution_time_ms"`
}

// WebSocketMessage for real-time communication
type WebSocketMessage struct {
	Type   string                 `json:"type"`
	TaskID string                 `json:"task_id"`
	Node   string                 `json:"node,omitempty"`
	Data   map[string]interface{} `json:"data,omitempty"`
	Error  string                 `json:"error,omitempty"`
}
