// Nexus-DS v2.0 — Middleware Tests
package middleware

import (
	"testing"

	"github.com/google/uuid"
)

// ═══════════════════════════════════════════════
// PII Proxy Tests
// ═══════════════════════════════════════════════

func TestMaskPII_Email(t *testing.T) {
	input := "Contact john.doe@example.com for details"
	result := MaskPII(input)
	expected := "Contact [EMAIL_REDACTED] for details"
	if result != expected {
		t.Errorf("Expected %q, got %q", expected, result)
	}
}

func TestMaskPII_SSN(t *testing.T) {
	input := "SSN: 123-45-6789"
	result := MaskPII(input)
	expected := "SSN: [SSN_REDACTED]"
	if result != expected {
		t.Errorf("Expected %q, got %q", expected, result)
	}
}

func TestMaskPII_Phone(t *testing.T) {
	input := "Call 555-123-4567"
	result := MaskPII(input)
	expected := "Call [PHONE_REDACTED]"
	if result != expected {
		t.Errorf("Expected %q, got %q", expected, result)
	}
}

func TestMaskPII_CreditCard(t *testing.T) {
	input := "Card: 4111-1111-1111-1111"
	result := MaskPII(input)
	expected := "Card: [CC_REDACTED]"
	if result != expected {
		t.Errorf("Expected %q, got %q", expected, result)
	}
}

func TestMaskPII_NoChanges(t *testing.T) {
	input := "This is a normal sentence with no PII"
	result := MaskPII(input)
	if result != input {
		t.Errorf("Expected no changes, got %q", result)
	}
}

func TestMaskPII_MultiplePII(t *testing.T) {
	input := "Email: test@test.com, SSN: 123-45-6789"
	result := MaskPII(input)
	if result == input {
		t.Error("Expected multiple PII items to be masked")
	}
}

func TestContainsPII_True(t *testing.T) {
	if !ContainsPII("test@example.com") {
		t.Error("Expected ContainsPII to detect email")
	}
}

func TestContainsPII_False(t *testing.T) {
	if ContainsPII("just a normal sentence") {
		t.Error("Expected ContainsPII to return false for normal text")
	}
}

func TestMaskField_LongValue(t *testing.T) {
	result := MaskField("hello world")
	if len(result) != len("hello world") {
		t.Errorf("Expected same length, got %d", len(result))
	}
	// First 2 and last 2 should be visible
	if result[:2] != "he" || result[len(result)-2:] != "ld" {
		t.Errorf("Unexpected masking: %q", result)
	}
}

func TestMaskField_ShortValue(t *testing.T) {
	result := MaskField("ab")
	if result != "**" {
		t.Errorf("Expected '**', got %q", result)
	}
}

// ═══════════════════════════════════════════════
// JWT Auth Tests
// ═══════════════════════════════════════════════

func TestGenerateToken_Success(t *testing.T) {
	testUUID := uuid.New()
	token, expiresAt, err := GenerateToken(
		testUUID,
		"test@example.com",
		"Test User",
		"analyst",
		"test-secret-key",
	)

	if err != nil {
		t.Fatalf("GenerateToken failed: %v", err)
	}
	if token == "" {
		t.Error("Expected non-empty token")
	}
	if expiresAt == 0 {
		t.Error("Expected non-zero expiration")
	}
}

func TestGenerateToken_DifferentSecrets(t *testing.T) {
	testUUID := uuid.New()
	token1, _, _ := GenerateToken(testUUID, "test@example.com", "Test", "analyst", "secret-1")
	token2, _, _ := GenerateToken(testUUID, "test@example.com", "Test", "analyst", "secret-2")

	if token1 == token2 {
		t.Error("Tokens with different secrets should be different")
	}
}
