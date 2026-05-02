import { useRef, useMemo } from 'react'
import { useParams } from 'react-router-dom'
import ConfidenceGauge from '../components/Charts/ConfidenceGauge'
import DistributionPlot from '../components/Charts/DistributionPlot'
import AuditTrail from '../components/Report/AuditTrail'
import XAINarrative from '../components/Report/XAINarrative'
import DAGEditor from '../components/DAGEditor/DAGEditor'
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

const demoReport = {
  executive_summary: 'Analysis reveals that marketing spend has a statistically significant causal effect on revenue growth, with an average treatment effect (ATE) of +12.3% per $10K increase in spend. The finding survived all three refutation tests with a confidence score of 94%.',
  xai_narrative: 'Our analysis found that increasing marketing spend directly causes higher revenue. Specifically, for every $10,000 increase in marketing budget, revenue increases by approximately 12.3%. This effect holds even after accounting for seasonal patterns and competitor pricing strategies. The key insight is that Marketing Spend is the primary driver of the 12.3% increase in quarterly revenue. Importantly, this is a causal relationship, not just a correlation — we verified this by running placebo tests and removing portions of the data to ensure the finding is robust.',
  confidence_score: 0.94,
  tier: 'tier_3',
  key_findings: [
    { finding: 'Marketing spend causally increases revenue by 12.3% per $10K', impact: 'high', confidence: 0.94 },
    { finding: 'Seasonality accounts for 18% of revenue variance', impact: 'medium', confidence: 0.89 },
    { finding: 'Competitor pricing has minimal direct impact on our revenue', impact: 'low', confidence: 0.72 },
  ],
  audit_summary: [
    { test: 'placebo_test', result: 'passed', p_value: 0.82 },
    { test: 'subset_validation', result: 'passed', p_value: 0.03 },
    { test: 'random_common_cause', result: 'passed', p_value: 0.91 },
  ],
  dag_visualization: {
    nodes: [
      { id: '1', type: 'treatment', data: { label: 'Marketing Spend' }, position: { x: 250, y: 0 } },
      { id: '2', type: 'outcome', data: { label: 'Revenue' }, position: { x: 250, y: 300 } },
      { id: '3', type: 'confounder', data: { label: 'Seasonality' }, position: { x: 0, y: 150 } },
      { id: '4', type: 'confounder', data: { label: 'Competitor Price' }, position: { x: 500, y: 150 } },
    ],
    edges: [
      { id: 'e1-2', source: '1', target: '2', animated: true }, { id: 'e3-1', source: '3', target: '1' }, { id: 'e3-2', source: '3', target: '2' }, { id: 'e4-2', source: '4', target: '2' },
    ],
  },
  chart_data: [{ type: 'distribution', title: 'Revenue Distribution by Marketing Tier', data: [{ x: '0-5K', y: 42 }, { x: '5-10K', y: 68 }, { x: '10-20K', y: 95 }, { x: '20-50K', y: 124 }, { x: '50K+', y: 87 }] }],
}

export default function ReportView() {
  const { id } = useParams(); const report = demoReport

  return (
    <div className="relative min-h-[90vh]">
      <div className="fixed inset-0 z-0 pointer-events-none opacity-30 flex items-center justify-center">
        <Canvas camera={{ position: [0, 0, 10], fov: 50 }}><StructuredNexus /></Canvas>
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative z-10 max-w-[1200px] mx-auto pt-8 pb-20">
        <div className="bg-[#0A0F16]/95 backdrop-blur-2xl border border-white/[0.08] rounded-2xl p-10 mb-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-cyan-400 shadow-[0_0_20px_#00F0FF]" />
          <div className="flex items-start justify-between">
            <div className="max-w-3xl">
              <div className="flex gap-4 mb-6">
                <span className="px-3 py-1 bg-white/5 border border-white/10 text-[10px] font-mono text-white uppercase tracking-widest rounded">Tier 3 Compute</span>
                <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono text-emerald-400 uppercase tracking-widest rounded">Status: Validated</span>
              </div>
              <h2 className="text-3xl font-light tracking-tight text-white mb-6">Causal Analysis Report</h2>
              <p className="text-[15px] font-light text-gray-300 leading-relaxed border-l border-white/10 pl-5">{report.executive_summary}</p>
            </div>
            <div className="flex-shrink-0 ml-8 bg-[#030508] p-6 rounded-xl border border-white/5">
              <div className="text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-3 text-center">Confidence Score</div>
              <div className="text-5xl font-light text-cyan-400">{(report.confidence_score * 100)}<span className="text-2xl text-gray-600">%</span></div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-[#0A0F16]/95 backdrop-blur-2xl border border-white/[0.08] rounded-xl p-8 shadow-2xl">
            <h3 className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-6">Explainable AI (XAI) Synthesis</h3>
            <XAINarrative narrative={report.xai_narrative} findings={report.key_findings} />
          </div>
          <div className="bg-[#0A0F16]/95 backdrop-blur-2xl border border-white/[0.08] rounded-xl p-8 shadow-2xl flex flex-col">
            <h3 className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-6">Validated Causal Architecture</h3>
            <div className="flex-1 rounded-xl overflow-hidden border border-white/[0.05] bg-[#030508] min-h-[300px]">
              <DAGEditor initialNodes={report.dag_visualization.nodes} initialEdges={report.dag_visualization.edges} readOnly />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-[#0A0F16]/95 backdrop-blur-2xl border border-white/[0.08] rounded-xl p-8 shadow-2xl">
            <h3 className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-6">{report.chart_data[0]?.title || 'Distribution Data'}</h3>
            <div className="h-[300px]"><DistributionPlot data={report.chart_data[0]?.data || []} /></div>
          </div>
          <div className="bg-[#05080C]/95 backdrop-blur-2xl border border-white/[0.08] rounded-xl p-8 shadow-2xl">
            <h3 className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-6">Refutation Protocol Audit</h3>
            <AuditTrail results={report.audit_summary} />
          </div>
        </div>
      </motion.div>
    </div>
  )
}