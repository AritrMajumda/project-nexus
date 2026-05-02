// Nexus-DS v2.0 — Analysis Handlers
package handlers

import (
	"bytes"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"nexus-ds/control-plane/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type AnalysisHandler struct {
	OrchestratorURL string
}

func NewAnalysisHandler(orchestratorURL string) *AnalysisHandler {
	// Ensure uploads directory exists
	os.MkdirAll("/app/uploads", 0755)
	return &AnalysisHandler{OrchestratorURL: orchestratorURL}
}

// SubmitAnalysis forwards a new analysis request to the orchestrator
func (h *AnalysisHandler) SubmitAnalysis(c *gin.Context) {
	// Check if it's multipart
	contentType := c.GetHeader("Content-Type")
	var req models.AnalysisRequest
	var filePath string
	schemaInfo := make(map[string]interface{})

	if strings.HasPrefix(contentType, "multipart/form-data") {
		// Handle Multipart Form
		query := c.PostForm("query")
		req.Query = query

		file, err := c.FormFile("dataset")
		if err == nil && file != nil {
			// Save the uploaded file
			filename := fmt.Sprintf("%s_%s", uuid.New().String(), file.Filename)
			fullPath := filepath.Join("/app/uploads", filename)
			if err := c.SaveUploadedFile(file, fullPath); err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save file"})
				return
			}
			filePath = fullPath

			// Parse basic schema info if CSV
			if strings.HasSuffix(strings.ToLower(file.Filename), ".csv") {
				f, _ := os.Open(fullPath)
				reader := csv.NewReader(f)
				headers, _ := reader.Read()
				f.Close()
				schemaInfo = map[string]interface{}{
					"columns": headers,
					"type":    "csv",
				}
			}
		}
	} else {
		// Fallback to JSON
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		if req.SchemaInfo != nil {
			schemaInfo = req.SchemaInfo
		}
	}

	userID, _ := c.Get("user_id")
	payload := map[string]interface{}{
		"query":       req.Query,
		"schema_info": schemaInfo,
		"user_id":     fmt.Sprintf("%s", userID),
		"file_path":   filePath,
	}

	body, _ := json.Marshal(payload)
	resp, err := http.Post(h.OrchestratorURL+"/run", "application/json", bytes.NewReader(body))
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": "Orchestrator unavailable"})
		return
	}
	defer resp.Body.Close()

	var result map[string]interface{}
	respBody, _ := io.ReadAll(resp.Body)
	json.Unmarshal(respBody, &result)

	c.JSON(resp.StatusCode, result)
}

// GetAnalysisStatus retrieves the status of an analysis from the orchestrator
func (h *AnalysisHandler) GetAnalysisStatus(c *gin.Context) {
	taskID := c.Param("id")
	if _, err := uuid.Parse(taskID); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid task ID"})
		return
	}

	// FIX: Route must match the orchestrator's actual endpoint: /analysis/{task_id}
	resp, err := http.Get(fmt.Sprintf("%s/analysis/%s", h.OrchestratorURL, taskID))
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": "Orchestrator unavailable"})
		return
	}
	defer resp.Body.Close()

	var result map[string]interface{}
	respBody, _ := io.ReadAll(resp.Body)
	json.Unmarshal(respBody, &result)
	c.JSON(resp.StatusCode, result)
}

// ListAnalyses returns all historical analyses from the orchestrator
func (h *AnalysisHandler) ListAnalyses(c *gin.Context) {
	resp, err := http.Get(fmt.Sprintf("%s/analyses", h.OrchestratorURL))
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": "Orchestrator unavailable"})
		return
	}
	defer resp.Body.Close()

	var result []map[string]interface{}
	respBody, _ := io.ReadAll(resp.Body)
	json.Unmarshal(respBody, &result)
	c.JSON(resp.StatusCode, result)
}

// ApproveDAG forwards DAG approval to the orchestrator (HITL)
func (h *AnalysisHandler) ApproveDAG(c *gin.Context) {
	taskID := c.Param("id")
	var req models.DAGApprovalRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	body, _ := json.Marshal(req)
	// FIX: Route must match the orchestrator's actual endpoint: /analysis/{task_id}/approve-dag
	resp, err := http.Post(
		fmt.Sprintf("%s/analysis/%s/approve-dag", h.OrchestratorURL, taskID),
		"application/json", bytes.NewReader(body),
	)
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": "Orchestrator unavailable"})
		return
	}
	defer resp.Body.Close()

	var result map[string]interface{}
	respBody, _ := io.ReadAll(resp.Body)
	json.Unmarshal(respBody, &result)
	c.JSON(resp.StatusCode, result)
}
