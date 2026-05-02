import { useState, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import useAnalysisStore from '../store/analysisStore'
import { motion } from 'framer-motion'
import { UploadCloud, AlertCircle } from 'lucide-react'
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

export default function NewAnalysis() {
  const [query, setQuery] = useState('')
  const [file, setFile] = useState(null)
  const [estimatedTier, setEstimatedTier] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false) // Local state for button safety

  const { submitAnalysis } = useAnalysisStore()
  const navigate = useNavigate()

  const estimateTier = (q) => {
    const lower = q.toLowerCase()
    if (lower.includes('cause') || lower.includes('causal') || lower.includes('effect') || lower.includes('dag')) return 'tier_3'
    if (lower.includes('predict') || lower.includes('model') || lower.includes('forecast')) return 'tier_2'
    return 'tier_1'
  }

  const handleQueryChange = (e) => {
    setQuery(e.target.value)
    if (e.target.value.length > 10) setEstimatedTier(estimateTier(e.target.value))
    else setEstimatedTier(null)
  }

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) setFile(e.target.files[0])
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!query.trim()) return
    setErrorMsg('')
    setIsSubmitting(true)

    try {
      const analysis = await submitAnalysis(query, file)
      navigate(`/analysis/${analysis.task_id}`)
    } catch (err) {
      console.error("Submission error:", err)
      setErrorMsg(err.response?.data?.error || err.message || "Failed to communicate with the Control Plane.")
    } finally {
      setIsSubmitting(false) // Guarantees the button stops spinning!
    }
  }

  const tierInfo = {
    tier_1: { label: 'T1 Exploratory', desc: 'Distributions & Profiling', color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30' },
    tier_2: { label: 'T2 Predictive', desc: 'Standard ML Pipelines', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
    tier_3: { label: 'T3 Scientific', desc: 'Deep Causal Inference', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
  }

  const examples = [
    { query: 'Predict which customers are likely to churn next quarter', tier: 'tier_2' },
    { query: 'What is the causal effect of our marketing spend on revenue growth?', tier: 'tier_3' },
  ]

  return (
    <div className="relative min-h-[90vh]">
      {/* 3D Background */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-30 flex items-center justify-center">
        <Canvas camera={{ position: [0, 0, 10], fov: 50 }}><StructuredNexus /></Canvas>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 max-w-[800px] mx-auto pt-12 pb-20">
        <div className="bg-[#0A0F16]/95 backdrop-blur-2xl border border-white/[0.08] p-10 rounded-2xl shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 blur-[60px] pointer-events-none" />

          <div className="mb-10">
            <h2 className="text-3xl font-light tracking-tight text-white mb-2">Initiate Protocol</h2>
            <p className="text-[13px] text-gray-400 font-light">Describe your hypothesis in natural language and attach the raw data core.</p>
          </div>

          {/* Error Display Box */}
          {errorMsg && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="text-xs font-mono uppercase tracking-widest text-red-400 mb-1">Execution Failed</h4>
                <p className="text-sm font-light text-red-200">{errorMsg}</p>
              </div>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8 relative z-10">
            <div>
              <textarea className="w-full bg-[#030508] border border-white/10 rounded-xl p-5 text-[15px] font-light text-white focus:outline-none focus:border-cyan-400 transition-colors placeholder-gray-600 resize-none" value={query} onChange={handleQueryChange} placeholder="e.g., What is the causal effect of pricing changes on customer demand?" rows={4} required />
            </div>

            <div>
              <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-3">Dataset Payload (CSV/XLSX)</label>
              <div className="border border-dashed border-white/20 rounded-xl p-8 text-center bg-white/[0.01] hover:bg-white/[0.03] hover:border-cyan-400 transition-all cursor-pointer group" onClick={() => document.getElementById('dataset-upload').click()}>
                <input id="dataset-upload" type="file" accept=".csv, .xlsx" onChange={handleFileChange} className="hidden" />
                <UploadCloud className="w-8 h-8 text-gray-500 group-hover:text-cyan-400 mx-auto mb-3 transition-colors" />
                {file ? <div className="text-cyan-400 text-sm font-mono">{file.name} <span className="text-gray-500 ml-2">({(file.size / 1024).toFixed(1)} KB)</span></div> : <div className="text-sm font-light text-gray-400">Click to upload raw data or drop file here</div>}
              </div>
            </div>

            {estimatedTier && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className={`flex items-center p-5 rounded-xl border ${tierInfo[estimatedTier].bg} ${tierInfo[estimatedTier].border}`}>
                <div className="flex-1">
                  <div className={`text-[11px] font-mono uppercase tracking-widest mb-1 ${tierInfo[estimatedTier].color}`}>{tierInfo[estimatedTier].label}</div>
                  <div className="text-[13px] font-light text-gray-300">{tierInfo[estimatedTier].desc}</div>
                </div>
              </motion.div>
            )}

            <button type="submit" disabled={isSubmitting || !query.trim()} className="w-full py-4 bg-white text-black text-sm font-bold uppercase tracking-widest rounded-xl hover:bg-cyan-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              {isSubmitting ? 'Processing...' : 'Execute Workflow'}
            </button>
          </form>
        </div>

        <div className="mt-10 px-4">
          <h3 className="text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-4">Sample Prompts</h3>
          <div className="space-y-3">
            {examples.map((ex, i) => (
              <div key={i} onClick={() => { setQuery(ex.query); setEstimatedTier(ex.tier) }} className="p-4 bg-[#0A0F16]/95 backdrop-blur-2xl border border-white/5 rounded-xl cursor-pointer hover:border-cyan-500/30 transition-all flex items-center justify-between group">
                <span className="text-[13px] font-light text-gray-400 group-hover:text-gray-200 transition-colors">{ex.query}</span>
                <span className={`text-[9px] font-mono uppercase tracking-widest border px-2 py-0.5 rounded ${tierInfo[ex.tier].bg} ${tierInfo[ex.tier].color} ${tierInfo[ex.tier].border}`}>{tierInfo[ex.tier].label.split(' ')[0]}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}