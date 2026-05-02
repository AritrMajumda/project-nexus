// Nexus-DS v2.0 — Config Tests
package config

import (
	"os"
	"testing"
)

func TestLoad_Defaults(t *testing.T) {
	// Clear any env vars that might interfere
	os.Unsetenv("PORT")
	os.Unsetenv("DATABASE_URL")

	cfg := Load()

	if cfg.Port != "8080" {
		t.Errorf("Expected default port 8080, got %s", cfg.Port)
	}
	if cfg.JWTSecret == "" {
		t.Error("Expected non-empty JWT secret")
	}
	if cfg.SandboxTimeout != 120 {
		t.Errorf("Expected default timeout 120, got %d", cfg.SandboxTimeout)
	}
}

func TestLoad_FromEnv(t *testing.T) {
	os.Setenv("PORT", "9090")
	os.Setenv("JWT_SECRET", "custom-secret")
	defer func() {
		os.Unsetenv("PORT")
		os.Unsetenv("JWT_SECRET")
	}()

	cfg := Load()

	if cfg.Port != "9090" {
		t.Errorf("Expected port 9090, got %s", cfg.Port)
	}
	if cfg.JWTSecret != "custom-secret" {
		t.Errorf("Expected 'custom-secret', got %s", cfg.JWTSecret)
	}
}

func TestGetEnv_Default(t *testing.T) {
	os.Unsetenv("NEXUS_TEST_VAR")
	result := getEnv("NEXUS_TEST_VAR", "default_value")
	if result != "default_value" {
		t.Errorf("Expected 'default_value', got %s", result)
	}
}

func TestGetEnv_FromEnv(t *testing.T) {
	os.Setenv("NEXUS_TEST_VAR", "env_value")
	defer os.Unsetenv("NEXUS_TEST_VAR")

	result := getEnv("NEXUS_TEST_VAR", "default_value")
	if result != "env_value" {
		t.Errorf("Expected 'env_value', got %s", result)
	}
}
