import { useState, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import useAnalysisStore from '../store/analysisStore'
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
      <lineSegments ref={linesRef}><bufferGeometry><bufferAttribute attach="attributes-position" count={linePositions.length / 3} array={linePositions} itemSize={3} /></bufferGeometry><lineBasicMaterial transparent color="#00FF66" opacity={0.15} blending={THREE.AdditiveBlending} /></lineSegments>
    </group>
  )
}

export default function Login() {
  const [isRegister, setIsRegister] = useState(false); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [displayName, setDisplayName] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(false)
  const { login, register } = useAnalysisStore()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true)
    const result = isRegister ? await register(email, password, displayName) : await login(email, password)
    setLoading(false)
    if (result.success) navigate('/')
    else setError(result.error)
  }

  const handleDemoLogin = () => {
    localStorage.setItem('nexus_token', 'demo-token'); localStorage.setItem('nexus_user', JSON.stringify({ display_name: 'Demo User', email: 'demo@nexus-ds.io', role: 'analyst' }))
    useAnalysisStore.setState({ isAuthenticated: true, user: { display_name: 'Demo User', email: 'demo@nexus-ds.io', role: 'analyst' }, token: 'demo-token' })
    navigate('/')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#030508] relative overflow-hidden selection:bg-cyan-500/30">
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-cyan-900/20 blur-[150px] rounded-full mix-blend-screen" />
        <div className="absolute bottom-[20%] right-[-10%] w-[40%] h-[60%] bg-emerald-900/10 blur-[150px] rounded-full mix-blend-screen" />
      </div>

      <div className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center opacity-60">
        <Canvas camera={{ position: [0, 0, 10], fov: 50 }}><StructuredNexus /></Canvas>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-[420px] z-10 relative">
        <div className="bg-[#0A0F16]/95 backdrop-blur-2xl border border-white/[0.08] p-10 rounded-2xl shadow-2xl relative">
          <div className="mb-10 flex flex-col items-center">
            <div className="w-12 h-12 border border-cyan-400/50 rounded-lg transform rotate-45 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(0,240,255,0.2)]">
              <div className="w-3 h-3 bg-cyan-400 shadow-[0_0_10px_#00F0FF]" />
            </div>
            <h1 className="text-2xl font-light text-white tracking-tight uppercase">System Access</h1>
            <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest mt-2"><span className="font-semibold tracking-widest uppercase text-white">Project<span className="font-light text-gray-400 ml-2">Nexus</span></span></p>
          </div>
          {error && <div className="p-3 mb-6 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-mono rounded">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <div>
                <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-2">Display Name</label>
                <input className="w-full bg-[#030508] border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors" type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
              </div>
            )}
            <div>
              <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-2">Identifier</label>
              <input className="w-full bg-[#030508] border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@nexus.io" required />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-2">Passcode</label>
              <input className="w-full bg-[#030508] border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            <button className="w-full py-3.5 bg-white text-black text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-cyan-400 hover:text-black transition-colors mt-4" type="submit" disabled={loading}>
              {loading ? 'Authenticating...' : isRegister ? 'Initialize User' : 'Authorize'}
            </button>
          </form>
          <button onClick={handleDemoLogin} className="w-full py-3 mt-3 bg-transparent border border-white/20 text-white text-xs font-mono uppercase tracking-widest rounded-lg hover:bg-white/5 transition-colors">Bypass to Demo</button>
          <div className="mt-8 text-center border-t border-white/5 pt-6">
            <button onClick={() => setIsRegister(!isRegister)} className="text-[10px] font-mono text-gray-500 hover:text-cyan-400 uppercase tracking-widest transition-colors">
              {isRegister ? 'Return to Authorization' : "Request New Credentials"}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Developer Credit - Fixed Bottom Right */}
      <div className="fixed bottom-8 right-8 z-50 flex items-center gap-4 pointer-events-none">
        <div className="w-12 h-px bg-gradient-to-r from-transparent to-cyan-500/50" />
        <span className="font-mono text-[10px] text-gray-500 uppercase tracking-widest">
          A Project by <span className="text-white font-medium">Aritra Majumdar</span>
        </span>
      </div>
    </div>
  )
}