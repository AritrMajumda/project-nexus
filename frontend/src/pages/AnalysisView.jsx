import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useParams } from 'react-router-dom'
import useAnalysisStore from '../store/analysisStore'
import useWebSocket from '../hooks/useWebSocket'
import DAGEditor from '../components/DAGEditor/DAGEditor'
import ReportViewer from '../components/Report/ReportViewer'
import { motion } from 'framer-motion'
import { Canvas, useFrame } from '@react-three/fiber'
import { Points, PointMaterial } from '@react-three/drei'
import * as THREE from 'three'

// --- 3D Background ---
const StructuredNexus = () => {
  const pointsRef = useRef(); const linesRef = useRef()
  const { positions, linePositions } = useMemo(() => {
    const count = 400; const p = new Float32Array(count * 3); const pts = []
    for (let i = 0; i < count; i++) {
      const r = 4.5 + Math.random() * 0.5, theta = Math.random() * 2 * Math.PI, phi = Math.acos(2 * Math.random() - 1)
      const x = r * Math.sin(phi) * Math.cos(theta), y = r * Math.sin(phi) * Math.sin(theta), z = r * Math.cos(phi)
      p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; pts.push(new THREE.Vector3(x, y, z))
    }
    const lines = []; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[i].distanceTo(pts[j]) < 2.0) lines.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z)
    return { positions: p, linePositions: new Float32Array(lines) }
  }, [])
  useFrame((state, delta) => {
    if (pointsRef.current && linesRef.current) {
      pointsRef.current.rotation.y += delta * 0.02; pointsRef.current.rotation.x += delta * 0.01
      linesRef.current.rotation.y += delta * 0.02; linesRef.current.rotation.x += delta * 0.01
    }
  })
  return (
    <group scale={1.2}>
      <Points ref={pointsRef} positions={positions} stride={3} frustumCulled={false}><PointMaterial transparent color="#00F0FF" size={0.06} depthWrite={false} opacity={0.6} blending={THREE.AdditiveBlending} /></Points>
      <lineSegments ref={linesRef}><bufferGeometry><bufferAttribute attach="attributes-position" count={linePositions.length / 3} array={linePositions} itemSize={3} /></bufferGeometry><lineBasicMaterial transparent color="#00FF66" opacity={0.1} blending={THREE.AdditiveBlending} /></lineSegments>
    </group>
  )
}

const pipelineStages = [
  { key: 'router', label: 'Classification', phase: 1 }, { key: 'memory_recall', label: 'Memory Recall', phase: 1 },
  { key: 'causal_proposer', label: 'DAG Proposal', phase: 2 }, { key: 'hitl_gateway', label: 'HITL Approval', phase: 2 },
  { key: 'coder', label: 'Code Generation', phase: 2 }, { key: 'sandbox_executor', label: 'Execution', phase: 2 },
  { key: 'auditor', label: 'Refutation Audit', phase: 3 }, { key: 'report_generator', label: 'Report', phase: 3 },
]

export default function AnalysisView() {
  const { id } = useParams()
  const { currentAnalysis, fetchAnalysisStatus, updateAnalysisFromWS, approveDAG } = useAnalysisStore()
  const [messages, setMessages] = useState([]); const [activeStage, setActiveStage] = useState('router')
  const data = currentAnalysis

  const onWSMessage = useCallback((msg) => {
    if (msg.type === 'node_update') { setActiveStage(msg.node); if (msg.data?.messages) setMessages((prev) => [...prev, ...msg.data.messages]) }
    if (msg.type === 'node_started') { setActiveStage(msg.node) }
    updateAnalysisFromWS(msg)
  }, [updateAnalysisFromWS])

  const { isConnected } = useWebSocket(id, onWSMessage)

  useEffect(() => { if (id && id !== 'demo-new') fetchAnalysisStatus(id) }, [id])

  // FIX: Sync activeStage from polling data so pipeline dots update even without WS
  useEffect(() => {
    if (data?.current_node) {
      setActiveStage(data.current_node)
    }
  }, [data?.current_node])

  // FIX: Poll for status updates as a fallback when WebSocket is not connected
  useEffect(() => {
    if (!id || id === 'demo-new') return
    const interval = setInterval(() => {
      fetchAnalysisStatus(id)
    }, 3000)
    // Stop polling once status is terminal
    if (data?.status === 'completed' || data?.status === 'failed') {
      clearInterval(interval)
    }
    return () => clearInterval(interval)
  }, [id, data?.status])

  if (!data) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-gray-400 relative z-10">
      <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mb-4" />
      <div className="font-mono text-sm tracking-widest uppercase text-cyan-400">Connecting to Orchestrator...</div>
      <div className="text-xs mt-2 font-light">Initializing Analysis Pipeline</div>
    </div>
  )

  const currentStageIdx = pipelineStages.findIndex((s) => s.key === (data.current_node || activeStage))

  return (
    <div className="relative min-h-[90vh]">
      {/* 3D Background Layer */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-30 flex items-center justify-center">
        <Canvas camera={{ position: [0, 0, 10], fov: 50 }}><StructuredNexus /></Canvas>
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative z-10 max-w-[1400px] mx-auto pt-8 pb-20">
        <div className="bg-[#0A0F16]/95 backdrop-blur-2xl border border-white/[0.08] rounded-xl p-8 mb-8 shadow-2xl">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-mono uppercase tracking-widest text-gray-300">Pipeline Telemetry</h2><div className="h-px w-12 bg-white/10" />
            </div>
            <div className="flex gap-3">
              {data.tier && <span className="px-3 py-1 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[10px] font-mono uppercase tracking-widest rounded">{data.tier.replace('_', ' ')}</span>}
              <span className={`px-3 py-1 border text-[10px] font-mono uppercase tracking-widest rounded ${data.status === 'awaiting_approval' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'}`}>{data.status?.replace('_', ' ')}</span>
            </div>
          </div>
          <div className="flex items-center w-full">
            {pipelineStages.map((stage, i) => {
              const isActive = i === currentStageIdx, isComplete = i < currentStageIdx, isPending = i > currentStageIdx
              return (
                <div key={stage.key} className="flex items-center flex-1">
                  <div className={`flex flex-col items-center flex-1 transition-all duration-300 ${isActive ? 'opacity-100 scale-110' : isPending ? 'opacity-30' : 'opacity-100'}`}>
                    <div className={`w-3 h-3 rounded-full mb-3 ${isActive ? 'bg-cyan-400 shadow-[0_0_15px_#00F0FF]' : isComplete ? 'bg-emerald-400' : 'bg-gray-700'}`} />
                    <span className={`text-[10px] font-mono uppercase tracking-widest text-center ${isActive ? 'text-cyan-400' : isComplete ? 'text-gray-400' : 'text-gray-600'}`}>{stage.label}</span>
                  </div>
                  {i < pipelineStages.length - 1 && <div className={`h-px flex-1 mx-2 ${isComplete ? 'bg-gradient-to-r from-emerald-400 to-emerald-400/50' : 'bg-gray-800'}`} />}
                </div>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-[#05080C]/95 backdrop-blur-2xl border border-white/[0.08] rounded-xl p-6 shadow-2xl h-[600px] flex flex-col">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/[0.05]">
              <h3 className="text-xs font-mono uppercase tracking-widest text-gray-400">System.Terminal_Log</h3>
              <div className="flex gap-2"><div className="w-2.5 h-2.5 rounded-full bg-red-500/50" /><div className="w-2.5 h-2.5 rounded-full bg-amber-500/50" /><div className="w-2.5 h-2.5 rounded-full bg-emerald-500/50" /></div>
            </div>
            <div className="flex-1 overflow-y-auto space-y-3 font-mono text-[12px] pr-2">
              {(data.messages || []).map((msg, i) => (
                <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} key={i} className="text-gray-300 border-l-2 pl-3 py-1 bg-white/[0.02]" style={{ borderLeftColor: msg.includes('[Architect]') ? '#00F0FF' : msg.includes('[Causal]') ? '#FBBF24' : msg.includes('[Auditor]') ? '#00FF66' : '#8B5CF6' }}>
                  <span className="text-gray-600 mr-3">{new Date().toLocaleTimeString([], { hour12: false })}</span>{typeof msg === 'string' ? msg : msg.content || JSON.stringify(msg)}
                </motion.div>
              ))}
            </div>
          </div>

          <div className="bg-[#0A0F16]/95 backdrop-blur-2xl border border-white/[0.08] rounded-xl p-8 shadow-2xl h-[600px] flex flex-col">
            {data.report ? (
              <ReportViewer report={data.report} />
            ) : data.dag_proposal ? (
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xs font-mono uppercase tracking-widest text-gray-300">Causal DAG Proposal</h3>
                  <div className="flex gap-3">
                    <button onClick={() => approveDAG(id, true)} className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 text-[11px] font-mono uppercase tracking-widest rounded transition-colors">Approve DAG</button>
                    <button className="px-4 py-2 bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-[11px] font-mono uppercase tracking-widest rounded transition-colors">Reject</button>
                  </div>
                </div>
                <div className="flex-1 rounded-xl overflow-hidden border border-white/[0.05] bg-[#030508]">
                  <DAGEditor initialNodes={data.dag_proposal.nodes} initialEdges={data.dag_proposal.edges} />
                </div>
                <div className="mt-4 p-4 bg-white/[0.02] border border-white/[0.05] rounded-lg text-xs font-mono text-gray-400 flex flex-wrap gap-4">
                  <div><span className="text-cyan-400">Treatment:</span> {data.dag_proposal.treatment}</div><div><span className="text-emerald-400">Outcome:</span> {data.dag_proposal.outcome}</div><div className="w-full"><span className="text-amber-400">Confounders:</span> {(data.dag_proposal.confounders || []).join(', ')}</div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-500 space-y-4"><div className="w-16 h-16 border border-white/10 rounded-2xl flex items-center justify-center"><span className="text-2xl opacity-50">⬡</span></div><span className="font-mono text-xs uppercase tracking-widest">Awaiting DAG Generation</span></div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  )
}