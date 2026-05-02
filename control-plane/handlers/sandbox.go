// Nexus-DS v2.0 — Sandbox Handler
// Handles code execution requests via the Docker sandbox.
package handlers

import (
	"context"
	"net/http"
	"time"

	"nexus-ds/control-plane/models"
	"nexus-ds/control-plane/services"

	"github.com/gin-gonic/gin"
)

// SandboxHandler manages code execution requests
type SandboxHandler struct {
	Sandbox *services.SandboxService
}

// NewSandboxHandler creates a new sandbox handler
func NewSandboxHandler(sandbox *services.SandboxService) *SandboxHandler {
	return &SandboxHandler{Sandbox: sandbox}
}

// ExecuteCode handles POST /api/v1/sandbox/execute
func (h *SandboxHandler) ExecuteCode(c *gin.Context) {
	// Check admin role
	role, exists := c.Get("user_role")
	if !exists || role != "admin" {
		c.JSON(http.StatusForbidden, gin.H{"error": "Admin access required for direct sandbox execution"})
		return
	}

	var req models.SandboxRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if req.Language == "" {
		req.Language = "python"
	}
	if req.Timeout == 0 {
		req.Timeout = h.Sandbox.Timeout
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), time.Duration(req.Timeout)*time.Second)
	defer cancel()

	result, err := h.Sandbox.ExecuteCode(ctx, req.Code, req.Language)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":  "Sandbox execution failed",
			"detail": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, models.SandboxResponse{
		Stdout:          result.Stdout,
		Stderr:          result.Stderr,
		ExitCode:        result.ExitCode,
		ExecutionTimeMs: result.ExecutionTimeMs,
	})
}

// InternalExecute handles execution requests from the orchestrator (no auth required)
func (h *SandboxHandler) InternalExecute(c *gin.Context) {
	var req models.SandboxRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if req.Language == "" {
		req.Language = "python"
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), time.Duration(h.Sandbox.Timeout)*time.Second)
	defer cancel()

	result, err := h.Sandbox.ExecuteCode(ctx, req.Code, req.Language)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":  "Execution failed",
			"detail": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, models.SandboxResponse{
		Stdout:          result.Stdout,
		Stderr:          result.Stderr,
		ExitCode:        result.ExitCode,
		ExecutionTimeMs: result.ExecutionTimeMs,
	})
}
