// Nexus-DS v2.0 — Services Tests
package services

import (
	"context"
	"testing"
)

func TestNewSandboxService(t *testing.T) {
	svc := NewSandboxService("512m", 1.0, 120)
	if svc.MemoryLimit != "512m" {
		t.Errorf("Expected 512m, got %s", svc.MemoryLimit)
	}
	if svc.CPULimit != 1.0 {
		t.Errorf("Expected 1.0, got %f", svc.CPULimit)
	}
	if svc.Timeout != 120 {
		t.Errorf("Expected 120, got %d", svc.Timeout)
	}
}

func TestParseMemory(t *testing.T) {
	tests := []struct {
		input    string
		expected int64
	}{
		{"512m", 512 * 1024 * 1024},
		{"1g", 1 * 1024 * 1024 * 1024},
		{"256M", 256 * 1024 * 1024},
		{"2G", 2 * 1024 * 1024 * 1024},
	}

	for _, tt := range tests {
		result := parseMemory(tt.input)
		if result != tt.expected {
			t.Errorf("parseMemory(%q) = %d, want %d", tt.input, result, tt.expected)
		}
	}
}

func TestExecuteCode(t *testing.T) {
	svc := NewSandboxService("512m", 1.0, 120)
	result, err := svc.ExecuteCode(context.Background(), "print('hello')", "python")
	if err != nil {
		t.Fatalf("ExecuteCode failed: %v", err)
	}
	if result.ExitCode != 0 {
		t.Errorf("Expected exit code 0, got %d", result.ExitCode)
	}
}

func TestNewOrchestratorClient(t *testing.T) {
	client := NewOrchestratorClient("http://localhost:8000")
	if client.BaseURL != "http://localhost:8000" {
		t.Errorf("Expected http://localhost:8000, got %s", client.BaseURL)
	}
	if client.HTTPClient == nil {
		t.Error("Expected non-nil HTTP client")
	}
}
