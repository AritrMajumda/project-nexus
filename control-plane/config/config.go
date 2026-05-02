// Nexus-DS v2.0 — Configuration
package config

import (
	"os"
	"strconv"
)

// Config holds all application configuration
type Config struct {
	// Server
	Port string
	Mode string

	// Database
	DatabaseURL string

	// Redis
	RedisURL string

	// Orchestrator
	OrchestratorURL string

	// JWT
	JWTSecret string

	// Sandbox
	SandboxMemoryLimit string
	SandboxCPULimit    float64
	SandboxTimeout     int
}

// Load reads configuration from environment variables
func Load() *Config {
	cpuLimit, _ := strconv.ParseFloat(getEnv("SANDBOX_CPU_LIMIT", "1.0"), 64)
	timeout, _ := strconv.Atoi(getEnv("SANDBOX_TIMEOUT", "120"))

	return &Config{
		Port:               getEnv("PORT", "8080"),
		Mode:               getEnv("GIN_MODE", "debug"),
		DatabaseURL:        getEnv("DATABASE_URL", "postgres://nexus:nexus_secret@localhost:5432/nexus_ds?sslmode=disable"),
		RedisURL:           getEnv("REDIS_URL", "redis://localhost:6379/0"),
		OrchestratorURL:    getEnv("ORCHESTRATOR_URL", "http://localhost:8000"),
		JWTSecret:          getEnv("JWT_SECRET", "nexus-jwt-secret-change-me"),
		SandboxMemoryLimit: getEnv("SANDBOX_MEMORY_LIMIT", "512m"),
		SandboxCPULimit:    cpuLimit,
		SandboxTimeout:     timeout,
	}
}

func getEnv(key, defaultVal string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultVal
}
