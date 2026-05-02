// Nexus-DS v2.0 — WebSocket Handler
package handlers

import (
	"log"
	"net/http"
	"sync"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin:     func(r *http.Request) bool { return true },
}

// WSHub manages WebSocket connections
type WSHub struct {
	clients map[string]map[*websocket.Conn]bool
	mu      sync.RWMutex
}

// NewWSHub creates a new WebSocket hub
func NewWSHub() *WSHub {
	return &WSHub{
		clients: make(map[string]map[*websocket.Conn]bool),
	}
}

// HandleWebSocket upgrades HTTP connection to WebSocket
func (hub *WSHub) HandleWebSocket(c *gin.Context) {
	taskID := c.Param("task_id")
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Printf("WebSocket upgrade error: %v", err)
		return
	}

	hub.mu.Lock()
	if hub.clients[taskID] == nil {
		hub.clients[taskID] = make(map[*websocket.Conn]bool)
	}
	hub.clients[taskID][conn] = true
	hub.mu.Unlock()

	log.Printf("WebSocket connected for task: %s", taskID)

	defer func() {
		hub.mu.Lock()
		delete(hub.clients[taskID], conn)
		if len(hub.clients[taskID]) == 0 {
			delete(hub.clients, taskID)
		}
		hub.mu.Unlock()
		conn.Close()
	}()

	// Read messages from client
	for {
		_, _, err := conn.ReadMessage()
		if err != nil {
			break
		}
	}
}

// Broadcast sends a message to all clients watching a task
func (hub *WSHub) Broadcast(taskID string, message interface{}) {
	hub.mu.RLock()
	clients := hub.clients[taskID]
	hub.mu.RUnlock()

	for conn := range clients {
		if err := conn.WriteJSON(message); err != nil {
			conn.Close()
			hub.mu.Lock()
			delete(hub.clients[taskID], conn)
			hub.mu.Unlock()
		}
	}
}
