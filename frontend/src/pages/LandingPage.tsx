import { Suspense, useState, useEffect, useRef, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Canvas, useFrame } from '@react-three/fiber'
import { Points, PointMaterial } from '@react-three/drei'
import * as THREE from 'three'
import CanvasErrorBoundary from '../components/ui/CanvasErrorBoundary'
import { api } from '../services/api'
import {
  Sparkles,
  ArrowRight,
  Menu,
  X,
  Cpu,
  ShieldCheck,
  BarChart3,
  Download,
  Terminal,
  Github,
  Mail,
  ExternalLink,
  Send,
  Loader2
} from 'lucide-react'

// ==========================================
// 3D FLOATING PARTICLES SYSTEM
// ==========================================
function BackgroundParticles({ count = 250 }) {
  const pointsRef = useRef<THREE.Points>(null)

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      // Sparse points scattered in a sphere
      const r = 4 + Math.random() * 12
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)

      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pos[i * 3 + 2] = r * Math.cos(phi)
    }
    return pos
  }, [count])

  useFrame((state, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.02
      pointsRef.current.rotation.x += delta * 0.01
    }
  })

  return (
    <Points ref={pointsRef} positions={positions} stride={3}>
      <PointMaterial
        transparent
        color="#D4633A"
        size={0.07}
        sizeAttenuation
        depthWrite={false}
        opacity={0.25}
      />
    </Points>
  )
}

// ==========================================
// 3D DECONSTRUCTING CORE GEOMETRY
// ==========================================
interface EvaluationCoreProps {
  scrollPercent: number
  reducedMotion: boolean
}

function EvaluationCore({ scrollPercent, reducedMotion }: EvaluationCoreProps) {
  const groupRef = useRef<THREE.Group>(null)

  // Icosahedron math vertices
  const phi = (1 + Math.sqrt(5)) / 2
  const vertices = useMemo(() => [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
  ].map(v => {
    const len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2])
    return [v[0] / len, v[1] / len, v[2] / len]
  }), [])

  // 20 faces of regular icosahedron
  const faces = useMemo(() => [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
  ], [])

  // Precompute base positions (centroids) and normal directions
  const shards = useMemo(() => {
    return faces.map((face) => {
      const v0 = vertices[face[0]]
      const v1 = vertices[face[1]]
      const v2 = vertices[face[2]]

      const cx = (v0[0] + v1[0] + v2[0]) / 3
      const cy = (v0[1] + v1[1] + v2[1]) / 3
      const cz = (v0[2] + v1[2] + v2[2]) / 3

      const len = Math.sqrt(cx * cx + cy * cy + cz * cz)
      const dirX = cx / len
      const dirY = cy / len
      const dirZ = cz / len

      const dirVec = new THREE.Vector3(dirX, dirY, dirZ)
      const upVec = new THREE.Vector3(0, 1, 0)
      const quaternion = new THREE.Quaternion()
      quaternion.setFromUnitVectors(upVec, dirVec)

      const tumbleSpeed = {
        x: (Math.random() - 0.5) * 2.5,
        y: (Math.random() - 0.5) * 2.5,
        z: (Math.random() - 0.5) * 2.5
      }

      return {
        basePos: new THREE.Vector3(dirX * 1.5, dirY * 1.5, dirZ * 1.5),
        dir: dirVec,
        quaternion,
        tumbleSpeed
      }
    })
  }, [vertices, faces])

  useFrame((state, delta) => {
    if (!groupRef.current) return

    // 1. Slow self-rotation (disabled or frozen if reducedMotion is true)
    if (!reducedMotion) {
      groupRef.current.rotation.y += delta * 0.08
      groupRef.current.rotation.x += delta * 0.03

      // 2. Mouse Parallax (Tilting core to track pointer)
      const mouseX = state.pointer.x
      const mouseY = state.pointer.y
      const targetRotX = mouseY * 0.3
      const targetRotY = mouseX * 0.3
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, 0.05)
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, 0.05)
    } else {
      // Locked static aesthetic angle for prefers-reduced-motion
      groupRef.current.rotation.x = 0.5
      groupRef.current.rotation.y = 0.6
    }

    // 3. Shard displacement (deconstruction based on scrollPercent)
    const children = groupRef.current.children
    shards.forEach((shard, idx) => {
      const mesh = children[idx] as THREE.Mesh
      if (!mesh) return

      const expansion = scrollPercent * 4.0
      const targetPos = shard.basePos.clone().addScaledVector(shard.dir, expansion)
      mesh.position.lerp(targetPos, 0.1)

      // Tumbling effect
      if (!reducedMotion && scrollPercent > 0.02) {
        const rotAmount = scrollPercent * 3.0
        const targetRot = new THREE.Euler(
          shard.tumbleSpeed.x * rotAmount,
          shard.tumbleSpeed.y * rotAmount,
          shard.tumbleSpeed.z * rotAmount
        )
        const qTumble = new THREE.Quaternion().setFromEuler(targetRot)
        const finalQ = shard.quaternion.clone().multiply(qTumble)
        mesh.quaternion.slerp(finalQ, 0.1)
      } else {
        mesh.quaternion.slerp(shard.quaternion, 0.1)
      }
    })
  })

  return (
    <group ref={groupRef}>
      {shards.map((shard, idx) => (
        <mesh key={idx} position={shard.basePos} quaternion={shard.quaternion}>
          {/* Triangular pyramid (Cone with 3 segments) */}
          <coneGeometry args={[0.3, 0.6, 3]} />
          <meshStandardMaterial
            color="#EAE6DF"
            roughness={0.15}
            metalness={0.85}
            flatShading
          />
        </mesh>
      ))}
    </group>
  )
}

// ==========================================
// MAIN LANDING PAGE COMPONENT
// ==========================================
export default function LandingPage() {
  const [scrollPercent, setScrollPercent] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const [demoForm, setDemoForm] = useState({
    institution_name: '',
    contact_name: '',
    contact_email: '',
    institution_size: '100-500 students'
  })
  const [demoSubmitted, setDemoSubmitted] = useState(false)
  const [demoLoading, setDemoLoading] = useState(false)

  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setDemoLoading(true)
    try {
      await api.post('/api/demo-request', demoForm)
      setDemoSubmitted(true)
    } catch (err) {
      alert('Failed to submit demo request')
    } finally {
      setDemoLoading(false)
    }
  }

  // Track window scroll percentage
  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight
      const pct = maxScroll > 0 ? scrolled / maxScroll : 0
      setScrollPercent(pct)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })

    // Check accessibility reduced motion state
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mediaQuery.matches)
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mediaQuery.addEventListener('change', listener)

    return () => {
      window.removeEventListener('scroll', handleScroll)
      mediaQuery.removeEventListener('change', listener)
    }
  }, [])

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false)
    const element = document.getElementById(id)
    element?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen text-[#F2F0EA] font-sans selection:bg-[#D4633A]/30 selection:text-white relative bg-[#0A0A0C]">
      
      {/* 1. THREE.JS CANVAS BACKGROUND */}
      <div className="fixed inset-0 -z-10 pointer-events-none w-full h-full bg-[#0A0A0C]">
        <CanvasErrorBoundary>
          <Suspense fallback={null}>
            <Canvas camera={{ position: [0, 0, 5], fov: 60 }} dpr={[1, 2]}>
              <ambientLight intensity={0.4} />
              <directionalLight position={[5, 8, 5]} intensity={1.5} color="#F2F0EA" />
              <pointLight position={[-5, -5, -2]} intensity={0.8} color="#D4633A" />
              <BackgroundParticles />
              <EvaluationCore scrollPercent={scrollPercent} reducedMotion={reducedMotion} />
            </Canvas>
          </Suspense>
        </CanvasErrorBoundary>
      </div>

      {/* 2. PREMIUM NAVIGATION HEADER */}
      <header className="fixed top-0 left-0 w-full h-20 border-b border-white/[0.04] bg-[#0A0A0C]/70 backdrop-blur-md z-50 px-6 md:px-12 flex justify-between items-center">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => scrollToSection('hero')}>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#D4633A] to-amber-500 flex items-center justify-center shadow-lg shadow-[#D4633A]/10">
            <Sparkles size={16} className="text-white" />
          </div>
          <span className="font-display font-semibold tracking-tight text-white text-sm md:text-base">
            NEURAL EVALUATOR
          </span>
        </div>

        {/* Desktop Nav links */}
        <nav className="hidden md:flex items-center gap-8">
          {['About', 'Features', 'Stack', 'Contact'].map((item) => (
            <button
              key={item}
              onClick={() => scrollToSection(item.toLowerCase())}
              className="text-xs font-mono-accent text-[#3D4048] hover:text-[#F2F0EA] transition focus:outline-none focus:text-[#F2F0EA] focus:ring-1 focus:ring-[#D4633A]/50 px-2 py-1 rounded"
            >
              {item.toUpperCase()}
            </button>
          ))}
          <Link
            to="/login"
            className="px-4 py-2 border border-[#D4633A]/30 text-[#F2F0EA] bg-white/[0.02] hover:bg-[#D4633A]/10 text-xs font-mono-accent rounded-lg transition-all duration-300 hover:border-[#D4633A]/60 focus:outline-none focus:ring-2 focus:ring-[#D4633A]/50"
            data-cursor="hover"
          >
            LAUNCH CONSOLE
          </Link>
        </nav>

        {/* Mobile menu trigger */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 text-[#F2F0EA] focus:outline-none"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 left-0 w-full bg-[#0A0A0C] border-b border-white/[0.05] z-40 py-6 px-8 flex flex-col gap-5 md:hidden"
          >
            {['About', 'Features', 'Stack', 'Contact'].map((item) => (
              <button
                key={item}
                onClick={() => scrollToSection(item.toLowerCase())}
                className="text-left text-sm font-mono-accent text-[#3D4048] hover:text-[#F2F0EA]"
              >
                // {item.toUpperCase()}
              </button>
            ))}
            <Link
              to="/login"
              className="w-full text-center py-2.5 bg-[#D4633A] hover:bg-[#b54f2a] text-white text-xs font-mono-accent rounded-lg transition"
            >
              LAUNCH CONSOLE
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. HERO SECTION */}
      <section
        id="hero"
        className="min-h-screen w-full flex flex-col justify-center items-start px-6 md:px-24 pt-20 relative max-w-7xl mx-auto"
      >
        <div className="max-w-2xl space-y-6">
          <span className="text-[10px] font-mono-accent tracking-[0.25em] text-[#D4633A] bg-[#D4633A]/10 border border-[#D4633A]/20 px-3 py-1 rounded-full uppercase">
            Product Platform Reveal
          </span>
          <h1 className="font-display font-extrabold text-5xl md:text-7xl leading-tight text-white">
            AI-POWERED ANSWER SHEETS
          </h1>
          <p className="text-sm md:text-base text-sand-400 font-light leading-relaxed max-w-xl">
            State-of-the-art academic evaluation driven by Google Gemini LLM feedback and Sentence-Transformers semantic analysis.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Link
              to="/login"
              className="px-6 py-3 bg-[#D4633A] hover:bg-[#c2542e] text-white text-xs font-mono-accent rounded-xl shadow-lg shadow-[#D4633A]/20 flex items-center justify-center gap-2 group transition duration-300 focus:ring-2 focus:ring-[#D4633A]/50 focus:outline-none"
            >
              LAUNCH PORTAL CONSOLE
              <ArrowRight size={14} className="group-hover:translate-x-1 transition" />
            </Link>
            <button
              onClick={() => scrollToSection('about')}
              className="px-6 py-3 border border-white/[0.08] hover:border-white/[0.2] bg-white/[0.02] text-[#F2F0EA] text-xs font-mono-accent rounded-xl transition"
            >
              EXPLORE ARCHITECTURE
            </button>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-10 left-6 md:left-24 flex items-center gap-3 animate-bounce">
          <div className="w-1.5 h-1.5 rounded-full bg-[#D4633A]" />
          <span className="text-[9px] font-mono-accent text-[#3D4048] tracking-widest uppercase">
            SCROLL TO DECONSTRUCT CORE
          </span>
        </div>
      </section>

      {/* 4. ABOUT US SECTION */}
      <section
        id="about"
        className="min-h-[80vh] w-full flex items-center justify-start px-6 md:px-24 max-w-7xl mx-auto"
      >
        <div className="max-w-2xl space-y-6 z-10">
          <div className="flex items-center gap-2 text-[#D4633A]">
            <Terminal size={14} />
            <span className="text-[10px] font-mono-accent tracking-widest uppercase">01 / CAPABILITIES</span>
          </div>

          <div className="p-8 rounded-[24px] border border-white/[0.04] bg-white/[0.02] backdrop-blur-2xl space-y-6">
            <h2 className="font-display font-bold text-2xl md:text-3xl text-white">
              Intelligent Academic Verification
            </h2>
            <p className="text-xs md:text-sm text-sand-300 leading-relaxed font-light">
              Neural Evaluator solves the bottleneck of institutional grading. By processing uploads through a layered pipeline (Image Preprocessing → Tesseract OCR/Vision API → Hybrid Scoring Similarity Matrix → Plagiarism Detection), the platform awards grades and feeds back diagnostic commentary with human-level reliability.
            </p>
            <p className="text-xs md:text-sm text-sand-300 leading-relaxed font-light">
              Designed as a professional creative-technologist tool, it implements dual API failovers (Gemini + Groq Cloud) and persistent Beanie database storage to remain 100% online under high volume workloads.
            </p>
          </div>
        </div>
      </section>

      {/* 5. FEATURES SECTION */}
      <section
        id="features"
        className="min-h-screen w-full py-20 px-6 md:px-24 max-w-7xl mx-auto space-y-12"
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[#D4633A]">
            <Cpu size={14} />
            <span className="text-[10px] font-mono-accent tracking-widest uppercase">02 / CORE ARCHITECTURE</span>
          </div>
          <h2 className="font-display font-bold text-3xl text-white">System Subsystems</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
          
          {/* Card 1 */}
          <div className="p-8 rounded-[24px] border border-white/[0.04] bg-white/[0.02] backdrop-blur-2xl hover:border-white/[0.1] hover:bg-white/[0.04] transition-all duration-500 group relative flex flex-col justify-between min-h-[220px]">
            <div className="space-y-4">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
                <Cpu size={18} />
              </div>
              <h3 className="font-display font-bold text-lg text-white">AI Evaluation Engine</h3>
              <p className="text-xs text-sand-400 font-light leading-relaxed">
                Applies a 40% keyword, 60% semantic similarity weight. Retries rate-limited Gemini queries automatically with Groq cloud LLM fallbacks.
              </p>
            </div>
            <div className="flex gap-2 pt-4">
              <span className="text-[9px] font-mono-accent text-purple-400 bg-purple-500/5 px-2 py-0.5 rounded border border-purple-500/10">GEMINI</span>
              <span className="text-[9px] font-mono-accent text-purple-400 bg-purple-500/5 px-2 py-0.5 rounded border border-purple-500/10">GROQ</span>
            </div>
          </div>

          {/* Card 2 */}
          <div className="p-8 rounded-[24px] border border-white/[0.04] bg-white/[0.02] backdrop-blur-2xl hover:border-white/[0.1] hover:bg-white/[0.04] transition-all duration-500 group relative flex flex-col justify-between min-h-[220px]">
            <div className="space-y-4">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center">
                <ShieldCheck size={18} />
              </div>
              <h3 className="font-display font-bold text-lg text-white">Plagiarism Auditing</h3>
              <p className="text-xs text-sand-400 font-light leading-relaxed">
                Runs comparative semantic checks and structural n-gram overlaps across the entire student batch to flag copycats.
              </p>
            </div>
            <div className="flex gap-2 pt-4">
              <span className="text-[9px] font-mono-accent text-red-400 bg-red-500/5 px-2 py-0.5 rounded border border-red-500/10">SEMANTIC MATRICES</span>
              <span className="text-[9px] font-mono-accent text-red-400 bg-red-500/5 px-2 py-0.5 rounded border border-red-500/10">N-GRAMS</span>
            </div>
          </div>

          {/* Card 3 */}
          <div className="p-8 rounded-[24px] border border-white/[0.04] bg-white/[0.02] backdrop-blur-2xl hover:border-white/[0.1] hover:bg-white/[0.04] transition-all duration-500 group relative flex flex-col justify-between min-h-[220px]">
            <div className="space-y-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
                <BarChart3 size={18} />
              </div>
              <h3 className="font-display font-bold text-lg text-white">Performance Analytics</h3>
              <p className="text-xs text-sand-400 font-light leading-relaxed">
                Generates score distributions, student performance charts, and predictive warning flags for at-risk students.
              </p>
            </div>
            <div className="flex gap-2 pt-4">
              <span className="text-[9px] font-mono-accent text-blue-400 bg-blue-500/5 px-2 py-0.5 rounded border border-blue-500/10">RECHARTS</span>
              <span className="text-[9px] font-mono-accent text-blue-400 bg-blue-500/5 px-2 py-0.5 rounded border border-blue-500/10">PREDICTIVE</span>
            </div>
          </div>

          {/* Card 4 */}
          <div className="p-8 rounded-[24px] border border-white/[0.04] bg-white/[0.02] backdrop-blur-2xl hover:border-white/[0.1] hover:bg-white/[0.04] transition-all duration-500 group relative flex flex-col justify-between min-h-[220px]">
            <div className="space-y-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                <Download size={18} />
              </div>
              <h3 className="font-display font-bold text-lg text-white">Export & Reporting</h3>
              <p className="text-xs text-sand-400 font-light leading-relaxed">
                Builds downloadable PDF student report cards and compile marksheets in formatted multi-sheet Excel workbooks.
              </p>
            </div>
            <div className="flex gap-2 pt-4">
              <span className="text-[9px] font-mono-accent text-amber-400 bg-amber-500/5 px-2 py-0.5 rounded border border-amber-500/10">REPORTLAB PDF</span>
              <span className="text-[9px] font-mono-accent text-amber-400 bg-amber-500/5 px-2 py-0.5 rounded border border-amber-500/10">OPENPYXL</span>
            </div>
          </div>

        </div>
      </section>

      {/* 6. TECH STACK / SKILLS SECTION */}
      <section
        id="stack"
        className="min-h-[80vh] w-full py-20 px-6 md:px-24 max-w-7xl mx-auto space-y-12"
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[#D4633A]">
            <Terminal size={14} />
            <span className="text-[10px] font-mono-accent tracking-widest uppercase">03 / IMPLEMENTATION STACK</span>
          </div>
          <h2 className="font-display font-bold text-3xl text-white">System Technologies</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 pt-4">
          {[
            { label: 'FASTAPI', cat: 'Backend Core' },
            { label: 'PYTHON 3.11', cat: 'Logic' },
            { label: 'REACT 18', cat: 'Frontend Framework' },
            { label: 'THREE.JS / FIBER', cat: '3D Visuals' },
            { label: 'CELERY', cat: 'Async Task Manager' },
            { label: 'REDIS', cat: 'Message Broker' },
            { label: 'MONGODB / BEANIE', cat: 'Database odm' },
            { label: 'PYTESSERACT', cat: 'OCR Engine' },
            { label: 'GEMINI 2.5 FLASH', cat: 'Cognitive AI' },
            { label: 'GROQ LLAMA 3.1', cat: 'Failover AI' },
            { label: 'TAILWIND CSS', cat: 'Styling' },
            { label: 'DOCKER', cat: 'Containerization' },
            { label: 'SENTRY SDK', cat: 'Audit Monitoring' },
            { label: 'LOCUST', cat: 'Load Testing' }
          ].map((tech) => (
            <div
              key={tech.label}
              className="p-4 rounded-xl border border-white/[0.04] bg-white/[0.01] backdrop-blur-md flex flex-col justify-between hover:border-white/[0.1] hover:bg-white/[0.03] transition duration-300"
            >
              <span className="font-mono-accent text-xs text-white font-semibold">{tech.label}</span>
              <span className="text-[9px] font-mono-accent text-[#3D4048] mt-1.5 uppercase">{tech.cat}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 7. CONTACT & CTA SECTION */}
      <section
        id="contact"
        className="min-h-[90vh] w-full flex flex-col justify-center items-center px-6 text-center max-w-5xl mx-auto space-y-8"
      >
        <div className="space-y-4 max-w-xl">
          <div className="flex justify-center items-center gap-2 text-[#D4633A] mx-auto">
            <Mail size={14} />
            <span className="text-[10px] font-mono-accent tracking-widest uppercase">04 / ACCESS PORTAL</span>
          </div>
          <h2 className="font-display font-extrabold text-4xl md:text-5xl text-white">
            Secure Platform Console
          </h2>
          <p className="text-xs md:text-sm text-sand-400 font-light leading-relaxed">
            Onboard your educational institution, configure custom grading rubrics, and run automated evaluations at scale.
          </p>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row gap-4 items-center justify-center w-full">
          <Link
            to="/login"
            className="w-full sm:w-auto px-8 py-4 bg-[#D4633A] hover:bg-[#c2542e] text-white text-xs font-mono-accent font-semibold rounded-xl transition duration-300 shadow-lg shadow-[#D4633A]/20 focus:ring-2 focus:ring-[#D4633A]/50 focus:outline-none"
          >
            ENTER PLATFORM CONSOLE
          </Link>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="w-full sm:w-auto px-8 py-4 border border-white/[0.08] hover:border-white/[0.15] bg-white/[0.01] text-xs font-mono-accent rounded-xl transition flex items-center justify-center gap-2"
          >
            <Github size={14} />
            GITHUB SOURCE
          </a>
        </div>

        {/* Request Demo Glass Form */}
        <div className="w-full max-w-md glass-panel p-6 border border-white/[0.08] rounded-2xl bg-white/[0.01] backdrop-blur-2xl text-left mt-8">
          <h3 className="font-display font-bold text-lg text-white mb-2 text-center">Request a Custom Demo</h3>
          <p className="text-xs text-sand-400 font-light text-center mb-4">Provide details to preview with sample answer sheets.</p>
          
          {demoSubmitted ? (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-center text-xs font-semibold"
            >
              Request submitted! Our sales contact will reach out shortly.
            </motion.div>
          ) : (
            <form onSubmit={handleDemoSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-1">Institution Name</label>
                <input
                  type="text"
                  required
                  value={demoForm.institution_name}
                  onChange={(e) => setDemoForm({ ...demoForm, institution_name: e.target.value })}
                  className="w-full bg-background/80 border border-white/[0.08] rounded-lg p-2 text-white text-xs focus:outline-none focus:border-[#D4633A]"
                  placeholder="e.g. Stanford University"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-1">Contact Name</label>
                  <input
                    type="text"
                    required
                    value={demoForm.contact_name}
                    onChange={(e) => setDemoForm({ ...demoForm, contact_name: e.target.value })}
                    className="w-full bg-background/80 border border-white/[0.08] rounded-lg p-2 text-white text-xs focus:outline-none focus:border-[#D4633A]"
                    placeholder="e.g. John Doe"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-1">Contact Email</label>
                  <input
                    type="email"
                    required
                    value={demoForm.contact_email}
                    onChange={(e) => setDemoForm({ ...demoForm, contact_email: e.target.value })}
                    className="w-full bg-background/80 border border-white/[0.08] rounded-lg p-2 text-white text-xs focus:outline-none focus:border-[#D4633A]"
                    placeholder="e.g. dean@stanford.edu"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-1">Institution Size</label>
                <select
                  value={demoForm.institution_size}
                  onChange={(e) => setDemoForm({ ...demoForm, institution_size: e.target.value })}
                  className="w-full bg-background/80 border border-white/[0.08] rounded-lg p-2 text-white text-xs focus:outline-none focus:border-[#D4633A]"
                >
                  <option value="Under 100 students">Under 100 students</option>
                  <option value="100-500 students">100-500 students</option>
                  <option value="500-2000 students">500-2000 students</option>
                  <option value="Over 2000 students">Over 2000 students</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={demoLoading}
                className="w-full py-2 bg-[#D4633A] hover:bg-[#c2542e] text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                {demoLoading ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                Submit Demo Request
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <footer className="w-full pt-20 pb-8 border-t border-white/[0.04] flex flex-col sm:flex-row justify-between items-center gap-4 text-[#3D4048] text-[10px] font-mono-accent">
          <span>© 2026 NEURAL EVALUATOR PLATFORM. ALL RIGHTS RESERVED.</span>
          <div className="flex gap-6">
            <button onClick={() => scrollToSection('about')} className="hover:text-sand-400">ABOUT</button>
            <button onClick={() => scrollToSection('features')} className="hover:text-sand-400">FEATURES</button>
            <Link to="/login" className="hover:text-sand-400">CONSOLE</Link>
          </div>
        </footer>
      </section>

    </div>
  )
}




