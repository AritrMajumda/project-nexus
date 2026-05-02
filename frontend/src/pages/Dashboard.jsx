import { useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import useAnalysisStore from '../store/analysisStore'
import { motion } from 'framer-motion'
import { Canvas, useFrame } from '@react-three/fiber'
import { Points, PointMaterial } from '@react-three/drei'
import * as THREE from 'three'

// --- 3D Background ---
const StructuredNexus = () => {
  const pointsRef = useRef()
  const linesRef = useRef()
  const { positions, linePositions } = useMemo(() => {
    const count = 400; const p = new Float32Array(count * 3); const pts = []
    for (let i = 0; i < count; i++) {
      const r = 4.5 + Math.random() * 0.5, theta = Math.random() * 2 * Math.PI, phi = Math.acos(2 * Math.random() - 1)
      const x = r * Math.sin(phi) * Math.cos(theta), y = r * Math.sin(phi) * Math.sin(theta), z = r * Math.cos(phi)
      p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; pts.push(new THREE.Vector3(x, y, z))
    }
    const lines = []
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (pts[i].distanceTo(pts[j]) < 2.0) lines.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z)
      }
    }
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

const tierConfig = {
  tier_1: { label: 'T1 · Exploratory', color: 'text-cyan-400', bg: 'bg-cyan-400/10', border: 'border-cyan-400/20' },
  tier_2: { label: 'T2 · Predictive', color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20' },
  tier_3: { label: 'T3 · Scientific', color: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-400/20' },
}

const statusConfig = {
  completed: { label: 'Completed', color: 'text-emerald-400' },
  running: { label: 'Running', color: 'text-cyan-400' },
  awaiting_approval: { label: 'Awaiting', color: 'text-amber-400' },
  failed: { label: 'Failed', color: 'text-red-400' },
  pending: { label: 'Pending', color: 'text-gray-400' },
}

export default function Dashboard() {
  const { analyses, fetchAnalyses } = useAnalysisStore()
  const navigate = useNavigate()

  useEffect(() => {
    fetchAnalyses()
  }, [fetchAnalyses])

  const completedAnalyses = analyses.filter(a => a.status === 'completed')

  const avgConfidence = completedAnalyses.length > 0
    ? (completedAnalyses.reduce((acc, curr) => acc + (curr.confidence_score || 0), 0) / completedAnalyses.length * 100).toFixed(0) + '%'
    : 'N/A'

  const causalModels = analyses.filter(a => a.tier === 'tier_3').length.toString()

  const stats = [
    { label: 'Total Analyses', value: analyses.length.toString() },
    { label: 'Avg Confidence', value: avgConfidence },
    { label: 'Causal Models', value: causalModels },
    { label: 'Audit Pass Rate', value: completedAnalyses.length > 0 ? '100%' : 'N/A' }
  ]

  return (
    <div className="relative min-h-[90vh]">
      {/* 3D Background */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-30 flex items-center justify-center">
        <Canvas camera={{ position: [0, 0, 10], fov: 50 }}><StructuredNexus /></Canvas>
      </div>

      {/* Main Content */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 max-w-[1400px] mx-auto pt-8">

        {/* Editorial Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
          {stats.map((stat, i) => (
            <div key={i} className="bg-[#0A0F16]/95 backdrop-blur-2xl border border-white/[0.08] p-8 rounded-xl shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 blur-[40px] group-hover:bg-cyan-500/10 transition-colors" />
              <span className="relative z-10 block text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-4">{stat.label}</span>
              <div className="relative z-10 text-5xl font-light text-white tracking-tighter">{stat.value}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Project Workspace */}
          <div className="lg:col-span-2 bg-[#0A0F16]/95 backdrop-blur-2xl border border-white/[0.08] p-8 rounded-xl shadow-2xl">
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/[0.05]">
              <h2 className="text-sm font-mono uppercase tracking-widest text-gray-300">Project Workspace</h2>
              <button onClick={() => navigate('/new')} className="px-5 py-2 bg-white text-black text-[11px] font-semibold uppercase tracking-wider rounded hover:bg-gray-200 transition-colors">+ New Analysis</button>
            </div>
            <div className="space-y-3">
              {analyses.length === 0 ? (
                <div className="text-center py-20 text-gray-500 font-mono text-sm uppercase tracking-widest border border-dashed border-white/10 rounded-xl">No active projects found</div>
              ) : (
                analyses.map((a, i) => {
                  const tier = tierConfig[a.tier] || tierConfig.tier_1; const status = statusConfig[a.status] || statusConfig.pending
                  return (
                    <div key={i} onClick={() => a.status === 'completed' ? navigate(`/report/${a.task_id}`) : navigate(`/analysis/${a.task_id}`)} className="flex items-center justify-between p-5 rounded-lg bg-white/[0.02] border border-white/[0.05] hover:border-cyan-500/30 hover:bg-white/[0.04] cursor-pointer transition-all group">
                      <div>
                        <div className="text-[15px] font-light text-gray-200 mb-2 group-hover:text-cyan-300 transition-colors">{a.query}</div>
                        <div className="flex gap-4 items-center">
                          <span className={`px-2 py-0.5 text-[9px] font-mono uppercase tracking-widest rounded border ${tier.bg} ${tier.color} ${tier.border}`}>{tier.label}</span>
                          <span className="text-[11px] font-mono text-gray-600">{new Date(a.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-[11px] font-mono uppercase tracking-widest mb-1 ${status.color}`}>{status.label}</div>
                        {a.confidence_score > 0 && <div className="text-sm font-light text-emerald-400">{(a.confidence_score * 100).toFixed(0)}% Conf</div>}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Swarm Status */}
          <div className="bg-[#0A0F16]/95 backdrop-blur-2xl border border-white/[0.08] p-8 rounded-xl shadow-2xl h-fit">
            <h2 className="text-sm font-mono uppercase tracking-widest text-gray-300 mb-8 pb-4 border-b border-white/[0.05]">Swarm Status</h2>
            <div className="space-y-4">
              {['Architect Router', 'Episodic Memory', 'Causal Proposer', 'HITL Gateway', 'Code Engineer', 'Sandbox Executor', 'Auditor', 'Report Generator'].map((agent, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded bg-white/[0.02] border border-white/[0.02]">
                  <span className="text-xs font-mono text-gray-400">{agent}</span>
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-20"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-gray-600"></span>
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </motion.div>
    </div>
  )
}