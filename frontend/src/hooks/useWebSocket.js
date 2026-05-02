import { useEffect, useRef, useCallback, useState } from 'react'

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws'

export default function useWebSocket(taskId, onMessage) {
  const wsRef = useRef(null)
  const [isConnected, setIsConnected] = useState(false)
  const reconnectTimer = useRef(null)
  // FIX: Use a ref for onMessage to avoid infinite reconnection loops.
  // Without this, `onMessage` (which comes from a Zustand selector) creates a
  // new function reference on every render, causing `connect` to be recreated,
  // which causes the useEffect cleanup to fire, closing and reopening the WS.
  const onMessageRef = useRef(onMessage)
  onMessageRef.current = onMessage

  const connect = useCallback(() => {
    if (!taskId) return
    try {
      const ws = new WebSocket(`${WS_URL}/${taskId}`)
      wsRef.current = ws

      ws.onopen = () => {
        setIsConnected(true)
        console.log(`🔌 WebSocket connected for task: ${taskId}`)
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          onMessageRef.current?.(data)
        } catch (e) {
          console.error('WebSocket parse error:', e)
        }
      }

      ws.onclose = () => {
        setIsConnected(false)
        // Auto-reconnect after 3 seconds
        reconnectTimer.current = setTimeout(connect, 3000)
      }

      ws.onerror = (err) => {
        console.error('WebSocket error:', err)
        ws.close()
      }
    } catch (err) {
      console.error('WebSocket connection failed:', err)
    }
  }, [taskId]) // Only re-create when taskId changes

  useEffect(() => {
    connect()
    return () => {
      clearTimeout(reconnectTimer.current)
      wsRef.current?.close()
    }
  }, [connect])

  const sendMessage = useCallback((message) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
    }
  }, [])

  return { isConnected, sendMessage }
}
