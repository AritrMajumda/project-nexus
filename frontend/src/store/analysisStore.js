import { create } from 'zustand'
import api from '../services/api'

const useAnalysisStore = create((set, get) => ({
  // ── Auth ──
  isAuthenticated: !!localStorage.getItem('nexus_token'),
  user: JSON.parse(localStorage.getItem('nexus_user') || 'null'),
  token: localStorage.getItem('nexus_token'),

  login: async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password })
      const { token, user } = res.data
      localStorage.setItem('nexus_token', token)
      localStorage.setItem('nexus_user', JSON.stringify(user))
      set({ isAuthenticated: true, user, token })
      return { success: true }
    } catch (err) {
      return { success: false, error: err.response?.data?.error || 'Login failed' }
    }
  },

  register: async (email, password, displayName) => {
    try {
      const res = await api.post('/auth/register', { email, password, display_name: displayName })
      const { token, user } = res.data
      localStorage.setItem('nexus_token', token)
      localStorage.setItem('nexus_user', JSON.stringify(user))
      set({ isAuthenticated: true, user, token })
      return { success: true }
    } catch (err) {
      return { success: false, error: err.response?.data?.error || 'Registration failed' }
    }
  },

  logout: () => {
    localStorage.removeItem('nexus_token')
    localStorage.removeItem('nexus_user')
    set({ isAuthenticated: false, user: null, token: null })
  },

  // ── Analyses ──
  analyses: [],
  currentAnalysis: null,
  isLoading: false,

  fetchAnalyses: async () => {
    try {
      const res = await api.get('/analyses')
      set({ analyses: res.data })
    } catch (err) {
      console.error('Failed to fetch historical analyses:', err)
    }
  },

  submitAnalysis: async (query, file = null) => {
    set({ isLoading: true })
    try {
      let res;
      // FIX: Use FormData exactly as the Golang backend expects
      if (file) {
        const formData = new FormData();
        formData.append('query', query);
        formData.append('dataset', file);

        res = await api.post('/analysis', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        res = await api.post('/analysis', { query, schema_info: {} });
      }

      const analysis = res.data;

      set((s) => ({
        analyses: [analysis, ...s.analyses],
        currentAnalysis: analysis,
        isLoading: false,
      }))

      return analysis
    } catch (err) {
      set({ isLoading: false })
      throw err
    }
  },

  fetchAnalysisStatus: async (taskId) => {
    try {
      const res = await api.get(`/analysis/${taskId}`)
      set({ currentAnalysis: res.data })
      return res.data
    } catch (err) {
      console.error('Failed to fetch status:', err)
    }
  },

  approveDAG: async (taskId, approved, editedNodes, editedEdges) => {
    try {
      const res = await api.post(`/analysis/${taskId}/approve-dag`, {
        approved,
        edited_nodes: editedNodes,
        edited_edges: editedEdges,
      })
      return res.data
    } catch (err) {
      console.error('DAG approval failed:', err)
      throw err
    }
  },

  updateAnalysisFromWS: (msg) => {
    set((s) => {
      const updates = {}

      let newAnalysisData = {}
      if (msg.type === 'node_update') {
        newAnalysisData = {
          current_node: msg.node,
          ...msg.data
        }
        if (msg.data?.messages) {
          const existing = s.currentAnalysis?.task_id === msg.task_id ? (s.currentAnalysis.messages || []) : []
          newAnalysisData.messages = [...existing, ...msg.data.messages]
        }
      } else if (msg.type === 'node_started') {
        newAnalysisData = { current_node: msg.node }
      } else if (msg.type === 'completed') {
        newAnalysisData = { status: 'completed' }
      } else if (msg.type === 'error') {
        newAnalysisData = { status: 'failed', error_message: msg.error }
      }

      if (s.currentAnalysis?.task_id === msg.task_id) {
        updates.currentAnalysis = { ...s.currentAnalysis, ...newAnalysisData }
      }

      const analysisExists = s.analyses.some(a => a.task_id === msg.task_id)
      if (analysisExists) {
        updates.analyses = s.analyses.map(a =>
          a.task_id === msg.task_id ? { ...a, ...newAnalysisData } : a
        )
      } else {
        updates.analyses = [{ task_id: msg.task_id, ...newAnalysisData }, ...s.analyses]
      }

      return updates
    })
  },
}))

export default useAnalysisStore