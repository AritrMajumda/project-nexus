// Nexus-DS v2.0 — Auth Handlers
package handlers

import (
	"database/sql"
	"net/http"

	"nexus-ds/control-plane/middleware"
	"nexus-ds/control-plane/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

type AuthHandler struct {
	DB        *sql.DB
	JWTSecret string
}

func NewAuthHandler(db *sql.DB, jwtSecret string) *AuthHandler {
	return &AuthHandler{DB: db, JWTSecret: jwtSecret}
}

// Login authenticates a user and returns a JWT
func (h *AuthHandler) Login(c *gin.Context) {
	var req models.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var user models.User
	var passwordHash string
	err := h.DB.QueryRow(
		"SELECT id, email, password_hash, display_name, role, created_at FROM users WHERE email = $1",
		req.Email,
	).Scan(&user.ID, &user.Email, &passwordHash, &user.DisplayName, &user.Role, &user.CreatedAt)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(req.Password)); err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	token, expiresAt, err := middleware.GenerateToken(
		user.ID, user.Email, user.DisplayName, user.Role, h.JWTSecret,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Token generation failed"})
		return
	}

	c.JSON(http.StatusOK, models.TokenResponse{
		Token:     token,
		ExpiresAt: expiresAt,
		User:      user,
	})
}

// Register creates a new user account
func (h *AuthHandler) Register(c *gin.Context) {
	var req models.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Password hashing failed"})
		return
	}

	userID := uuid.New()
	_, err = h.DB.Exec(
		"INSERT INTO users (id, email, password_hash, display_name, role) VALUES ($1, $2, $3, $4, $5)",
		userID, req.Email, string(hashedPassword), req.DisplayName, "analyst",
	)
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "Email already registered"})
		return
	}

	token, expiresAt, _ := middleware.GenerateToken(
		userID, req.Email, req.DisplayName, "analyst", h.JWTSecret,
	)

	c.JSON(http.StatusCreated, models.TokenResponse{
		Token:     token,
		ExpiresAt: expiresAt,
		User: models.User{
			ID:          userID,
			Email:       req.Email,
			DisplayName: req.DisplayName,
			Role:        "analyst",
		},
	})
}
