// Nexus-DS v2.0 — Control Plane Entry Point
package main

import (
	"database/sql"
	"log"
	"net/http"
	"strings"

	"nexus-ds/control-plane/config"
	"nexus-ds/control-plane/handlers"
	"nexus-ds/control-plane/middleware"
	"nexus-ds/control-plane/services"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	_ "github.com/lib/pq"
)

func main() {
	// Load configuration
	cfg := config.Load()

	// Set Gin mode
	gin.SetMode(cfg.Mode)

	// Connect to PostgreSQL
	db, err := sql.Open("postgres", cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("❌ Database connection failed: %v", err)
	}
	defer db.Close()
	if err := db.Ping(); err != nil {
		log.Printf("⚠️  Database not ready: %v (will retry on request)", err)
	} else {
		log.Println("✅ Database connected")
	}

	// Initialize services
	sandboxSvc := services.NewSandboxService(cfg.SandboxMemoryLimit, cfg.SandboxCPULimit, cfg.SandboxTimeout)

	// Initialize handlers
	authHandler := handlers.NewAuthHandler(db, cfg.JWTSecret)
	analysisHandler := handlers.NewAnalysisHandler(cfg.OrchestratorURL)
	sandboxHandler := handlers.NewSandboxHandler(sandboxSvc)
	wsHub := handlers.NewWSHub()

	// Create router
	r := gin.New()
	r.Use(gin.Logger())
	r.Use(gin.Recovery())

	// CORS
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		AllowCredentials: true,
	}))

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"status":  "healthy",
			"service": "nexus-control-plane",
			"version": "2.0.0",
		})
	})

	// ─── Public Routes ───
	auth := r.Group("/api/v1/auth")
	{
		auth.POST("/login", authHandler.Login)
		auth.POST("/register", authHandler.Register)
	}

	// ─── Protected Routes ───
	api := r.Group("/api/v1")
	api.Use(middleware.AuthMiddleware(cfg.JWTSecret))
	api.Use(middleware.PIIProxyMiddleware())
	{
		// Analysis endpoints
		api.GET("/analyses", analysisHandler.ListAnalyses)
		api.POST("/analysis", analysisHandler.SubmitAnalysis)
		api.GET("/analysis/:id", analysisHandler.GetAnalysisStatus)
		api.POST("/analysis/:id/approve-dag", analysisHandler.ApproveDAG)

		// Sandbox endpoint (admin-only direct execution)
		api.POST("/sandbox/execute", sandboxHandler.ExecuteCode)
	}

	// ─── Internal Routes (no auth — for orchestrator service-to-service) ───
	internal := r.Group("/internal/v1")
	{
		internal.POST("/sandbox/execute", sandboxHandler.InternalExecute)
	}

	// ─── WebSocket ─── (Proxy to Python Orchestrator)
	var wsUpgrader = websocket.Upgrader{
		ReadBufferSize:  1024,
		WriteBufferSize: 1024,
		CheckOrigin:     func(r *http.Request) bool { return true },
	}

	r.GET("/ws/:task_id", func(c *gin.Context) {
		taskID := c.Param("task_id")

		// Upgrade the client connection
		clientConn, err := wsUpgrader.Upgrade(c.Writer, c.Request, nil)
		if err != nil {
			log.Printf("WebSocket upgrade error: %v", err)
			return
		}
		defer clientConn.Close()

		// Connect to the Python orchestrator's WebSocket
		orchestratorWS := strings.Replace(cfg.OrchestratorURL, "http://", "ws://", 1)
		orchestratorWS = strings.Replace(orchestratorWS, "https://", "wss://", 1)
		backendURL := orchestratorWS + "/ws/" + taskID

		backendConn, _, err := websocket.DefaultDialer.Dial(backendURL, nil)
		if err != nil {
			log.Printf("Failed to connect to orchestrator WS: %v", err)
			// Fallback: keep the connection open but notify the client
			clientConn.WriteJSON(map[string]string{"type": "error", "error": "Orchestrator WebSocket unavailable"})
			return
		}
		defer backendConn.Close()

		log.Printf("WebSocket proxy connected for task: %s", taskID)

		// Forward backend → client
		go func() {
			defer clientConn.Close()
			for {
				msgType, msg, err := backendConn.ReadMessage()
				if err != nil {
					return
				}
				if err := clientConn.WriteMessage(msgType, msg); err != nil {
					return
				}
			}
		}()

		// Forward client → backend
		for {
			msgType, msg, err := clientConn.ReadMessage()
			if err != nil {
				return
			}
			if err := backendConn.WriteMessage(msgType, msg); err != nil {
				return
			}
		}
	})

	// Keep legacy hub WS handler available for direct internal use
	_ = wsHub

	// Start server
	addr := ":" + cfg.Port
	log.Printf("🚀 Nexus-DS Control Plane starting on %s", addr)
	log.Printf("📡 Orchestrator: %s", cfg.OrchestratorURL)
	if err := r.Run(addr); err != nil {
		log.Fatalf("❌ Server failed: %v", err)
	}
}
