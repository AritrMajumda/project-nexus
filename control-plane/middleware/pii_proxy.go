// Nexus-DS v2.0 — PII Proxy Middleware
// Masks sensitive data before forwarding to the orchestrator.
package middleware

import (
	"bytes"
	"io"
	"regexp"
	"strings"

	"github.com/gin-gonic/gin"
)

// PII patterns to detect and mask
var piiPatterns = []struct {
	Name    string
	Pattern *regexp.Regexp
	Mask    string
}{
	{"email", regexp.MustCompile(`[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}`), "[EMAIL_REDACTED]"},
	{"ssn", regexp.MustCompile(`\b\d{3}-\d{2}-\d{4}\b`), "[SSN_REDACTED]"},
	{"phone", regexp.MustCompile(`\b(\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b`), "[PHONE_REDACTED]"},
	{"credit_card", regexp.MustCompile(`\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b`), "[CC_REDACTED]"},
	{"ip_address", regexp.MustCompile(`\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b`), "[IP_REDACTED]"},
}

// PIIProxyMiddleware scans request bodies and masks PII before processing
func PIIProxyMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.Request.Body == nil || c.Request.ContentLength == 0 {
			c.Next()
			return
		}

		bodyBytes, err := io.ReadAll(c.Request.Body)
		if err != nil {
			c.Next()
			return
		}
		c.Request.Body.Close()

		bodyStr := string(bodyBytes)
		masked := MaskPII(bodyStr)

		// Replace body with masked version
		c.Request.Body = io.NopCloser(bytes.NewBufferString(masked))
		c.Request.ContentLength = int64(len(masked))

		// Track if PII was found
		if masked != bodyStr {
			c.Set("pii_detected", true)
			c.Set("pii_types", detectPIITypes(bodyStr))
		}

		c.Next()
	}
}

// MaskPII replaces PII patterns in text with redaction markers
func MaskPII(text string) string {
	result := text
	for _, p := range piiPatterns {
		result = p.Pattern.ReplaceAllString(result, p.Mask)
	}
	return result
}

// detectPIITypes returns which types of PII were found
func detectPIITypes(text string) []string {
	var types []string
	for _, p := range piiPatterns {
		if p.Pattern.MatchString(text) {
			types = append(types, p.Name)
		}
	}
	return types
}

// ContainsPII checks if a string contains any PII
func ContainsPII(text string) bool {
	for _, p := range piiPatterns {
		if p.Pattern.MatchString(text) {
			return true
		}
	}
	return false
}

// MaskField masks a specific field value (e.g., for logging)
func MaskField(value string) string {
	if len(value) <= 4 {
		return strings.Repeat("*", len(value))
	}
	return value[:2] + strings.Repeat("*", len(value)-4) + value[len(value)-2:]
}
