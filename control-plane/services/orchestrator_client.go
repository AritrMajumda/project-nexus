// Nexus-DS v2.0 — Orchestrator Client
package services

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

// OrchestratorClient communicates with the Python orchestrator
type OrchestratorClient struct {
	BaseURL    string
	HTTPClient *http.Client
}

// NewOrchestratorClient creates a new orchestrator HTTP client
func NewOrchestratorClient(baseURL string) *OrchestratorClient {
	return &OrchestratorClient{
		BaseURL: baseURL,
		HTTPClient: &http.Client{
			Timeout: 300 * time.Second,
		},
	}
}

// SubmitTask sends a new analysis task to the orchestrator
func (c *OrchestratorClient) SubmitTask(query string, schemaInfo map[string]interface{}, userID string) (map[string]interface{}, error) {
	payload := map[string]interface{}{
		"query":       query,
		"schema_info": schemaInfo,
		"user_id":     userID,
	}
	return c.post("/run", payload)
}

// GetStatus retrieves task status from the orchestrator
func (c *OrchestratorClient) GetStatus(taskID string) (map[string]interface{}, error) {
	return c.get(fmt.Sprintf("/analysis/%s", taskID))
}

// ApproveDAG sends DAG approval to the orchestrator
func (c *OrchestratorClient) ApproveDAG(taskID string, approved bool, nodes, edges []map[string]interface{}) (map[string]interface{}, error) {
	payload := map[string]interface{}{
		"approved":     approved,
		"edited_nodes": nodes,
		"edited_edges": edges,
	}
	return c.post(fmt.Sprintf("/analysis/%s/approve-dag", taskID), payload)
}

// Health checks orchestrator availability
func (c *OrchestratorClient) Health() error {
	_, err := c.get("/health")
	return err
}

func (c *OrchestratorClient) get(path string) (map[string]interface{}, error) {
	resp, err := c.HTTPClient.Get(c.BaseURL + path)
	if err != nil {
		return nil, fmt.Errorf("orchestrator request failed: %w", err)
	}
	defer resp.Body.Close()
	return parseResponse(resp)
}

func (c *OrchestratorClient) post(path string, payload interface{}) (map[string]interface{}, error) {
	body, _ := json.Marshal(payload)
	resp, err := c.HTTPClient.Post(c.BaseURL+path, "application/json", bytes.NewReader(body))
	if err != nil {
		return nil, fmt.Errorf("orchestrator request failed: %w", err)
	}
	defer resp.Body.Close()
	return parseResponse(resp)
}

func parseResponse(resp *http.Response) (map[string]interface{}, error) {
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	var result map[string]interface{}
	if err := json.Unmarshal(body, &result); err != nil {
		return nil, err
	}
	return result, nil
}
