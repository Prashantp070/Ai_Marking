import { useState } from 'react'
import GlassCard from '../../components/ui/GlassCard'
import {
  TrendingUp,
  Cpu,
  Brain,
  Percent,
  CheckCircle,
  Activity,
  Layers,
  ChevronRight
} from 'lucide-react'

export default function Analytics() {
  const [activeSegment, setActiveSegment] = useState<string | null>(null)

  return (
    <div className="space-y-8 text-left">
      {/* Header */}
      <div>
        <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent">
          Evaluation Analytics
        </h1>
        <p className="text-sm text-sand-400 mt-1">
          Explore AI model performance, character recognition accuracy, and grading discrepancy curves.
        </p>
      </div>

      {/* METRIC ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="bg-[#1B2430]/50 p-5 rounded-xl border border-white/[0.04]">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider block">OCR Confidence</span>
            <span className="p-1 rounded bg-blue-500/10 text-blue-400 text-xs">
              <Cpu size={12} />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-1">98.2%</p>
          <span className="text-[9px] text-emerald-400 mt-1 block">Character match threshold</span>
        </GlassCard>

        <GlassCard className="bg-[#1B2430]/50 p-5 rounded-xl border border-white/[0.04]">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider block">Semantic Core Match</span>
            <span className="p-1 rounded bg-primary-dark/10 text-foreground-400 text-xs">
              <Brain size={12} />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-1">94.6%</p>
          <span className="text-[9px] text-emerald-400 mt-1 block">Cosine vector alignment</span>
        </GlassCard>

        <GlassCard className="bg-[#1B2430]/50 p-5 rounded-xl border border-white/[0.04]">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider block">Discrepancy margin</span>
            <span className="p-1 rounded bg-amber-500/10 text-amber-400 text-xs">
              <Activity size={12} />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-1">&plusmn; 0.8</p>
          <span className="text-[9px] text-sand-500 mt-1 block">AI vs Teacher grade deviation</span>
        </GlassCard>

        <GlassCard className="bg-[#1B2430]/50 p-5 rounded-xl border border-white/[0.04]">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider block">Auto-Approved</span>
            <span className="p-1 rounded bg-emerald-500/10 text-emerald-400 text-xs">
              <CheckCircle size={12} />
            </span>
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-1">82.4%</p>
          <span className="text-[9px] text-sand-500 mt-1 block">Sheets above similarity criteria</span>
        </GlassCard>
      </div>

      {/* DETAILED CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CHART 1: COMPARISON CURVE */}
        <GlassCard className="flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-sand-200">AI vs Teacher Score Alignment</h3>
            <p className="text-xs text-sand-500 mt-0.5">Deviation curves across different question difficulty ranges.</p>
          </div>

          <div className="h-64 mt-6 relative w-full flex items-end">
            <svg viewBox="0 0 500 200" className="w-full h-full overflow-visible">
              {/* Grid */}
              <line x1="40" y1="20" x2="480" y2="20" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              <line x1="40" y1="70" x2="480" y2="70" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              <line x1="40" y1="120" x2="480" y2="120" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              <line x1="40" y1="170" x2="480" y2="170" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />

              {/* Labels */}
              <text x="15" y="25" fill="#6b7280" fontSize="8">Max</text>
              <text x="15" y="95" fill="#6b7280" fontSize="8">Median</text>
              <text x="15" y="175" fill="#6b7280" fontSize="8">Min</text>

              {/* AI Path (Purple) */}
              <path
                d="M 50 160 C 130 140, 190 90, 270 70 C 350 50, 410 40, 460 30"
                fill="none"
                stroke="#8b5cf6"
                strokeWidth="2.5"
                strokeDasharray="4 4"
                className="opacity-70"
              />

              {/* Teacher Path (Blue) */}
              <path
                d="M 50 165 C 130 135, 190 95, 270 65 C 350 55, 410 38, 460 28"
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2.5"
              />

              {/* Axis Labels */}
              <text x="50" y="190" fill="#6b7280" fontSize="8" textAnchor="middle">Q1 (Basic)</text>
              <text x="270" y="190" fill="#6b7280" fontSize="8" textAnchor="middle">Q5 (Intermediate)</text>
              <text x="460" y="190" fill="#6b7280" fontSize="8" textAnchor="middle">Q10 (Complex)</text>
            </svg>
            
            {/* Legend */}
            <div className="absolute top-2 right-2 flex gap-3">
              <span className="text-[9px] text-sand-400 flex items-center gap-1">
                <span className="w-2 h-0.5 bg-primary-dark border border-dashed border-primary" /> AI Estimate
              </span>
              <span className="text-[9px] text-sand-400 flex items-center gap-1">
                <span className="w-2 h-0.5 bg-blue-500" /> Teacher Revised
              </span>
            </div>
          </div>
        </GlassCard>

        {/* CHART 2: SIMILARITY SCATTER DENSITIES */}
        <GlassCard className="flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-sand-200">Semantic Cosine Distribution Map</h3>
            <p className="text-xs text-sand-500 mt-0.5">Vector proximity scoring of student answers against the keys.</p>
          </div>

          <div className="h-64 mt-6 relative w-full flex items-end">
            <svg viewBox="0 0 500 200" className="w-full h-full overflow-visible">
              <rect x="40" y="10" width="440" height="160" fill="rgba(255,255,255,0.01)" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
              
              {/* Threshold line */}
              <line x1="40" y1="90" x2="480" y2="90" stroke="#ef4444" strokeWidth="1" strokeDasharray="3 3" />
              <text x="45" y="85" fill="#ef4444" fontSize="8" fontWeight="bold">Auto-approval Threshold (60%)</text>

              {/* Scatter Points */}
              {[
                { x: 80, y: 30, score: 0.91 },
                { x: 120, y: 45, score: 0.82 },
                { x: 150, y: 70, score: 0.74 },
                { x: 180, y: 55, score: 0.85 },
                { x: 220, y: 120, score: 0.42 }, // below threshold
                { x: 260, y: 35, score: 0.88 },
                { x: 300, y: 80, score: 0.68 },
                { x: 340, y: 135, score: 0.35 }, // below threshold
                { x: 380, y: 60, score: 0.78 },
                { x: 420, y: 40, score: 0.86 },
                { x: 450, y: 50, score: 0.81 }
              ].map((pt, i) => {
                const color = pt.score >= 0.6 ? '#8b5cf6' : '#ef4444'
                return (
                  <circle
                    key={i}
                    cx={pt.x}
                    cy={pt.y}
                    r="6"
                    fill={color}
                    className="opacity-75 hover:scale-150 transition cursor-pointer"
                    title={`Similarity: ${(pt.score * 100).toFixed(0)}%`}
                  />
                )
              })}
              
              {/* Axis labels */}
              <text x="260" y="190" fill="#6b7280" fontSize="8" textAnchor="middle">Evaluated Answer Sheets Index</text>
            </svg>
          </div>
        </GlassCard>
      </div>
    </div>
  )
}




