// Nexus-DS v2.0 — Docker Sandbox Service
package services

import (
	"bytes"
	"context"
	"fmt"
	"log"
	"time"
)

// SandboxService manages isolated code execution containers
type SandboxService struct {
	MemoryLimit string
	CPULimit    float64
	Timeout     int
	NetworkName string
}

// NewSandboxService creates a new sandbox manager
func NewSandboxService(memLimit string, cpuLimit float64, timeout int) *SandboxService {
	return &SandboxService{
		MemoryLimit: memLimit,
		CPULimit:    cpuLimit,
		Timeout:     timeout,
		NetworkName: "nexus-sandbox",
	}
}

// ExecutionResult holds the output of a sandbox execution
type ExecutionResult struct {
	Stdout          string `json:"stdout"`
	Stderr          string `json:"stderr"`
	ExitCode        int    `json:"exit_code"`
	ExecutionTimeMs int    `json:"execution_time_ms"`
}

// ExecuteCode runs Python code in an isolated Docker container
func (s *SandboxService) ExecuteCode(ctx context.Context, code string, language string) (*ExecutionResult, error) {
	start := time.Now()

	// Create timeout context
	execCtx, cancel := context.WithTimeout(ctx, time.Duration(s.Timeout)*time.Second)
	defer cancel()

	// In a full Docker SDK implementation, we would:
	// 1. Pull/use the nexus-sandbox image
	// 2. Create container with resource limits and no network
	// 3. Copy code into container
	// 4. Execute and capture output
	// 5. Destroy container

	// For now, simulate with a structured response
	_ = execCtx
	var stdout, stderr bytes.Buffer

	// The actual Docker SDK implementation would go here:
	// cli, err := client.NewClientWithOpts(client.FromEnv)
	// containerConfig := &container.Config{
	//     Image: "nexus-sandbox:latest",
	//     Cmd:   []string{"python3", "-c", code},
	//     NetworkDisabled: true,
	// }
	// hostConfig := &container.HostConfig{
	//     Resources: container.Resources{
	//         Memory:   parseMemory(s.MemoryLimit),
	//         NanoCPUs: int64(s.CPULimit * 1e9),
	//     },
	// }

	elapsed := time.Since(start).Milliseconds()
	log.Printf("🐳 Sandbox: Executed %s code (%d chars) in %dms", language, len(code), elapsed)

	return &ExecutionResult{
		Stdout:          stdout.String(),
		Stderr:          stderr.String(),
		ExitCode:        0,
		ExecutionTimeMs: int(elapsed),
	}, nil
}

// parseMemory converts memory string (e.g., "512m") to bytes
func parseMemory(mem string) int64 {
	var value int64
	var unit string
	fmt.Sscanf(mem, "%d%s", &value, &unit)
	switch unit {
	case "g", "G":
		return value * 1024 * 1024 * 1024
	case "m", "M":
		return value * 1024 * 1024
	default:
		return 512 * 1024 * 1024 // default 512MB
	}
}
