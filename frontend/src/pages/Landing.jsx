import React, { useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight, Lock, Layers, GitMerge, ShieldAlert, Terminal, ChevronRight, Activity, Cpu } from 'lucide-react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Points, PointMaterial } from '@react-three/drei';
import * as THREE from 'three';

// --- High-End Neural Network / Causal Graph Background ---
const StructuredNexus = () => {
  const pointsRef = useRef();
  const linesRef = useRef();

  // Generate a mathematical web of connected nodes
  const { positions, linePositions } = useMemo(() => {
    const count = 400; // Fewer points, but much larger and connected
    const p = new Float32Array(count * 3);
    const pts = [];

    // Create nodes in a hollow sphere structure
    for (let i = 0; i < count; i++) {
      const r = 4.5 + Math.random() * 0.5; // Radius of the network
      const theta = Math.random() * 2 * Math.PI;
      const phi = Math.acos(2 * Math.random() - 1);

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);

      p[i * 3] = x;
      p[i * 3 + 1] = y;
      p[i * 3 + 2] = z;
      pts.push(new THREE.Vector3(x, y, z));
    }

    // Connect nodes that are close to each other with lines
    const lines = [];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (pts[i].distanceTo(pts[j]) < 2.0) { // Connection threshold
          lines.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
        }
      }
    }

    return { positions: p, linePositions: new Float32Array(lines) };
  }, []);

  useFrame((state, delta) => {
    if (pointsRef.current && linesRef.current) {
      // Smooth, majestic rotation
      pointsRef.current.rotation.y += delta * 0.03;
      pointsRef.current.rotation.x += delta * 0.01;
      linesRef.current.rotation.y += delta * 0.03;
      linesRef.current.rotation.x += delta * 0.01;
    }
  });

  return (
    <group scale={1.2}>
      {/* Glowing Nodes */}
      <Points ref={pointsRef} positions={positions} stride={3} frustumCulled={false}>
        <PointMaterial
          transparent
          color="#00F0FF" // Cyan nodes
          size={0.08} // Much larger, visible dots
          depthWrite={false}
          opacity={0.8}
          blending={THREE.AdditiveBlending}
        />
      </Points>
      {/* Interconnecting Neural Web */}
      <lineSegments ref={linesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={linePositions.length / 3}
            array={linePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial
          transparent
          color="#00FF66" // Emerald connecting lines
          opacity={0.15}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>
    </group>
  );
};

// --- Bespoke UI Components ---
const SectionHeading = ({ children, eyebrow }) => (
  <div className="mb-16">
    {eyebrow && <span className="text-cyan-400 font-mono text-[10px] uppercase tracking-widest block mb-4">{eyebrow}</span>}
    <h2 className="text-4xl md:text-5xl font-light tracking-tight text-white leading-tight">
      {children}
    </h2>
  </div>
);

const Landing = () => {
  const navigate = useNavigate();
  const { scrollYProgress } = useScroll();
  const yBg = useTransform(scrollYProgress, [0, 1], ['0%', '20%']);

  const fadeUp = { hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0, transition: { duration: 1, ease: [0.16, 1, 0.3, 1] } } };
  const fadeLeft = { hidden: { opacity: 0, x: 40 }, visible: { opacity: 1, x: 0, transition: { duration: 1, ease: [0.16, 1, 0.3, 1] } } };

  return (
    <div className="bg-[#030508] text-white min-h-screen font-inter overflow-x-hidden selection:bg-cyan-500/30 relative">

      {/* Dynamic Cinematic Lighting */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-cyan-900/20 blur-[150px] rounded-full mix-blend-screen" />
        <div className="absolute bottom-[20%] right-[-10%] w-[40%] h-[60%] bg-emerald-900/10 blur-[150px] rounded-full mix-blend-screen" />
      </div>

      {/* 3D Canvas Layer */}
      <motion.div style={{ y: yBg }} className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center opacity-70">
        {/* Pushed camera back slightly to fit the massive network */}
        <Canvas camera={{ position: [0, 0, 10], fov: 50 }}>
          <StructuredNexus />
        </Canvas>
      </motion.div>

      {/* Developer Credit - Fixed Bottom Right */}
      <div className="fixed bottom-8 right-8 z-50 flex items-center gap-4 pointer-events-none">
        <div className="w-12 h-px bg-gradient-to-r from-transparent to-cyan-500/50" />
        <span className="font-mono text-[10px] text-gray-500 uppercase tracking-widest">
          A Project by <span className="text-white font-medium">Aritra Majumdar</span>
        </span>
      </div>

      {/* Minimalist Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-8 py-6 flex items-center justify-between backdrop-blur-md bg-[#030508]/60 border-b border-white/[0.02]">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 border-2 border-cyan-400 rounded-sm transform rotate-45 flex items-center justify-center"><div className="w-1.5 h-1.5 bg-white" /></div>
          <span className="font-semibold text-sm tracking-widest uppercase">Project<span className="font-light text-gray-400 ml-2">Nexus</span></span>
        </div>

        <div className="hidden md:flex items-center gap-8 text-[12px] font-medium text-gray-400 uppercase tracking-wider">
          <a href="#platform" className="hover:text-white transition-colors">Platform</a>
          <a href="#blueprint" className="hover:text-white transition-colors">Architecture</a>
          <a href="#reports" className="hover:text-white transition-colors">Reports</a>
        </div>

        <button onClick={() => navigate('/login')} className="group relative px-6 py-2.5 bg-white text-black text-[12px] font-semibold uppercase tracking-wider overflow-hidden">
          <div className="absolute inset-0 w-full h-full bg-cyan-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500 ease-out" />
          <span className="relative flex items-center gap-2 group-hover:text-white transition-colors duration-500"><Lock size={14} /> Launch App</span>
        </button>
      </nav>

      <div className="relative z-10 w-full max-w-[1400px] mx-auto px-6">

        {/* --- HERO: 2-Column Split --- */}
        <main className="pt-[22vh] pb-[15vh] min-h-screen flex flex-col lg:flex-row justify-between gap-16 lg:gap-8">

          {/* Left Column: Main Typography & Steps */}
          <motion.div variants={fadeUp} initial="hidden" animate="visible" className="w-full lg:w-[55%]">
            <h1 className="text-[4rem] sm:text-[5.5rem] font-light tracking-tighter leading-[0.95] mb-8 text-transparent bg-clip-text bg-gradient-to-br from-white via-white to-gray-500">
              Autonomous.<br />
              <span className="font-semibold text-white">Scientific.</span>
            </h1>
            <p className="text-[16px] md:text-[18px] text-gray-400 max-w-[500px] leading-relaxed font-light mb-16">
              A self-correcting multi-agent engine. Project Nexus executes Do-Calculus, builds causal models, and aggressively stress-tests its own findings before delivering final intelligence.
            </p>

            {/* Expanded Step-by-Step Process */}
            <div className="flex flex-col gap-8 border-l border-white/10 pl-6 relative">
              <div className="relative">
                <div className="absolute -left-[29px] top-1.5 w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#00F0FF]" />
                <span className="block text-white text-xl font-sans font-light mb-1">01 Discovery</span>
                <p className="text-xs text-gray-500 max-w-[400px] leading-relaxed font-mono">
                  Architect Agent scans database schemas. System queries Long-Term Memory (Vector DB) to recall past hypotheses and business rules.
                </p>
              </div>
              <div className="relative">
                <div className="absolute -left-[29px] top-1.5 w-1.5 h-1.5 rounded-full bg-white/20" />
                <span className="block text-white text-xl font-sans font-light mb-1">02 Modeling</span>
                <p className="text-xs text-gray-500 max-w-[400px] leading-relaxed font-mono">
                  Causal Scientist builds a Directed Acyclic Graph (DAG) for HITL approval. Code Engineer autonomously generates safe Polars/SciPy scripts.
                </p>
              </div>
              <div className="relative">
                <div className="absolute -left-[29px] top-1.5 w-1.5 h-1.5 rounded-full bg-white/20" />
                <span className="block text-white text-xl font-sans font-light mb-1">03 Audit</span>
                <p className="text-xs text-gray-500 max-w-[400px] leading-relaxed font-mono">
                  Auditor Agent runs the Refutation Protocol. Injects Placebo noise and removes data subsets to ensure findings are causal, not correlational.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Blank Space Filled with "Levels of Report Generation" UI */}
          <motion.div variants={fadeLeft} initial="hidden" animate="visible" className="w-full lg:w-[45%] flex lg:justify-end items-center mt-12 lg:mt-0">
            <div className="w-full max-w-[480px] bg-[#030508]/40 backdrop-blur-xl border border-white/10 p-8 rounded-xl shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 blur-[50px]" />

              <div className="flex items-center gap-3 mb-8">
                <Activity size={18} className="text-cyan-400" />
                <h3 className="text-sm font-mono uppercase tracking-widest text-gray-300">Levels of Report Generation</h3>
              </div>

              <div className="space-y-4">
                {/* Tier 1 */}
                <div className="p-5 border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition-colors rounded-lg group">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-mono text-cyan-400 bg-cyan-400/10 px-2 py-0.5 rounded">TIER 1</span>
                    <span className="text-xs text-gray-500 font-mono">Fast Execution</span>
                  </div>
                  <h4 className="text-white font-medium mb-1 group-hover:text-cyan-300 transition-colors">Exploratory Data Analysis (EDA)</h4>
                  <p className="text-[11px] text-gray-400 leading-relaxed">
                    Lightweight statistical summaries, basic distributions, and initial data profiling without deep causal routing.
                  </p>
                </div>

                {/* Tier 2 */}
                <div className="p-5 border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition-colors rounded-lg group">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded">TIER 2</span>
                    <span className="text-xs text-gray-500 font-mono">Standard Compute</span>
                  </div>
                  <h4 className="text-white font-medium mb-1 group-hover:text-amber-300 transition-colors">Predictive Modeling</h4>
                  <p className="text-[11px] text-gray-400 leading-relaxed">
                    Deployment of standard machine learning algorithms (Regression, NLP Classifiers) to forecast trends based on historical correlations.
                  </p>
                </div>

                {/* Tier 3 */}
                <div className="p-5 border border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent rounded-lg relative overflow-hidden">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-cyan-400 shadow-[0_0_15px_#00F0FF]" />
                  <div className="flex justify-between items-center mb-2 pl-3">
                    <span className="text-[10px] font-mono text-white bg-white/10 px-2 py-0.5 rounded border border-white/20">TIER 3</span>
                    <span className="text-xs text-cyan-400 font-mono animate-pulse">Maximum Compute</span>
                  </div>
                  <h4 className="text-white font-medium mb-1 pl-3">Deep Causal Inference</h4>
                  <p className="text-[11px] text-gray-300 leading-relaxed pl-3">
                    Full autonomous science. Generates interactive DAG visuals, explainability narratives (XAI), and complete Refutation Audit confidence scores.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </main>

        {/* --- ARCHITECTURE BLUEPRINT --- */}
        <section id="blueprint" className="py-32 border-t border-white/[0.03]">
          <SectionHeading eyebrow="01 / The Blueprint">Stateful Modular Architecture</SectionHeading>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
            <div className="md:col-span-5 flex flex-col gap-4">
              {[
                { name: 'Control Layer', desc: 'Golang / PII Proxy & Routing', icon: ShieldAlert, color: 'text-cyan-400' },
                { name: 'Reasoning Layer', desc: 'LangGraph / Agent Swarm State', icon: GitMerge, color: 'text-white' },
                { name: 'Logic Layer', desc: 'DoWhy & EconML / Causal Engine', icon: Layers, color: 'text-white' },
                { name: 'Execution Layer', desc: 'Docker Sandbox / Code Compute', icon: Terminal, color: 'text-white' }
              ].map((layer, idx) => (
                <motion.div key={idx} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} transition={{ delay: idx * 0.1 }}
                  className="p-6 border border-white/[0.05] bg-gradient-to-r from-white/[0.02] to-transparent flex items-start gap-4 group hover:border-white/20 transition-colors"
                >
                  <layer.icon className={`w-5 h-5 mt-0.5 ${layer.color} opacity-70 group-hover:opacity-100 transition-opacity`} />
                  <div>
                    <h4 className="text-sm font-medium text-gray-200 uppercase tracking-wider mb-1">{layer.name}</h4>
                    <p className="text-xs text-gray-500 font-mono">{layer.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="md:col-span-7 flex items-center">
              <motion.p variants={fadeLeft} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-[1.1rem] leading-relaxed font-light text-gray-400">
                Built to strictly separate high-level reasoning from secure code execution. The <strong className="text-white font-normal">Control Layer</strong> masks sensitive data before it reaches the models.
                Our <strong className="text-white font-normal">Reasoning Engine</strong> manages a swarm of specialized agents, ensuring they can loop back and correct errors. Finally, generated Python and SQL code is detonated safely inside isolated execution sandboxes.
              </motion.p>
            </div>
          </div>
        </section>

        {/* --- CAUSAL WORKFLOW --- */}
        <section className="py-32 border-t border-white/[0.03]">
          <SectionHeading eyebrow="02 / The Workflow">Human-in-the-Loop Routing</SectionHeading>

          <div className="relative">
            <div className="absolute left-[27px] top-4 bottom-4 w-px bg-gradient-to-b from-cyan-500/50 via-white/10 to-transparent" />

            <div className="space-y-16">
              <motion.div variants={fadeLeft} initial="hidden" whileInView="visible" viewport={{ once: true }} className="relative pl-20">
                <div className="absolute left-0 w-14 h-14 bg-[#030508] border border-cyan-500/30 flex items-center justify-center font-mono text-cyan-400 text-sm z-10 rounded-sm">01</div>
                <h3 className="text-2xl font-light mb-3 text-white">Discovery & Routing</h3>
                <p className="text-sm text-gray-400 font-light max-w-2xl leading-relaxed">
                  The Architect Agent scans database schemas. Memory is recalled from the Vector DB regarding past failed hypotheses. The task is then seamlessly routed to the appropriate Complexity Tier.
                </p>
              </motion.div>

              <motion.div variants={fadeLeft} initial="hidden" whileInView="visible" viewport={{ once: true }} className="relative pl-20">
                <div className="absolute left-0 w-14 h-14 bg-[#030508] border border-white/10 flex items-center justify-center font-mono text-white text-sm z-10 rounded-sm">02</div>
                <h3 className="text-2xl font-light mb-3 text-white">Causal Modeling (HITL)</h3>
                <p className="text-sm text-gray-400 font-light max-w-2xl leading-relaxed">
                  For complex problems, the Causal Scientist builds a Directed Acyclic Graph (DAG) to map variable influence. <strong className="text-cyan-400 font-normal">The system pauses here.</strong> You must approve the logic in the UI before the agent generates mathematical scripts.
                </p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* --- REFUTATION AUDIT --- */}
        <section id="reports" className="py-32 border-t border-white/[0.03]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
            <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}>
              <SectionHeading eyebrow="03 / Validation">The Refutation Audit</SectionHeading>
              <p className="text-gray-400 text-[15px] leading-relaxed font-light mb-8">
                Before generating a final report, the Auditor Agent aggressively attempts to break the results using the Refutation Protocol. It injects random noise (Placebo Tests) and removes data subsets to guarantee findings are rooted in actual causation.
              </p>
              <ul className="space-y-4">
                {['Interactive Visuals & DAGs', 'XAI Plain-English Narratives', 'Mathematical Confidence Scores'].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm text-gray-300 font-light">
                    <ChevronRight size={14} className="text-cyan-400" /> {item}
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Abstract UI representation of an audit passing */}
            <motion.div variants={fadeLeft} initial="hidden" whileInView="visible" viewport={{ once: true }} className="relative h-[400px] border border-white/[0.05] bg-[#05080c] flex flex-col justify-between p-8 rounded-xl shadow-2xl">
              <div className="flex justify-between items-start">
                <div className="font-mono text-xs text-gray-500 flex items-center gap-2"><Cpu size={14} /> SYSTEM.AUDIT_RUN</div>
                <div className="flex flex-col items-end gap-2">
                  <div className="text-[10px] uppercase tracking-widest text-emerald-400 bg-emerald-400/10 px-3 py-1 rounded">Passed</div>
                  <div className="text-[9px] uppercase tracking-widest text-gray-600 font-mono">demo values</div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="w-full h-px bg-white/[0.05]" />
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-gray-400">Placebo_Injection_Test</span>
                  <span className="text-white">0.0001 p-val</span>
                </div>
                <div className="w-full h-px bg-white/[0.05]" />
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-gray-400">Subset_Validation</span>
                  <span className="text-white">Robust</span>
                </div>
                <div className="w-full h-px bg-white/[0.05]" />
              </div>

              <div className="mt-8">
                <div className="text-[10px] text-gray-500 uppercase tracking-widest mb-2">Final Confidence</div>
                <div className="text-4xl font-light text-white">98.4<span className="text-xl text-gray-500">%</span></div>
              </div>
            </motion.div>
          </div>
        </section>

      </div>
    </div>
  );
};

export default Landing;