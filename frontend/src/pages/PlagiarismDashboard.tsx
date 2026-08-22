import { useState, useEffect } from 'react'
import { api } from '../services/api'
import GlassCard from '../components/ui/GlassCard'
import {
  ShieldAlert,
  Loader2,
  User,
  ExternalLink,
  Download,
  AlertTriangle,
  ChevronRight,
  Eye,
  CheckCircle2,
  FileSpreadsheet
} from 'lucide-react'

interface FlaggedSubmission {
  report_id: string
  evaluation_id: string
  student_name: string
  student_roll: string | null
  exam_id: string
  overall_similarity: number
  created_at: string
}

interface PeerMatch {
  peer_evaluation_id: string
  student_name: string
  student_roll: string | null
  similarity_score: number
  severity: string
  flagged: boolean
}

interface PlagiarismDetail {
  evaluation_id: string
  overall_similarity: number
  severity_level: string
  is_flagged: boolean
  peer_matches: PeerMatch[]
  web_matches: any[]
}

export default function PlagiarismDashboard() {
  const [flagged, setFlagged] = useState<FlaggedSubmission[]>([])
  const [selectedReport, setSelectedReport] = useState<FlaggedSubmission | null>(null)
  const [reportDetail, setReportDetail] = useState<PlagiarismDetail | null>(null)
  
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    fetchFlagged()
  }, [])

  const fetchFlagged = async () => {
    setLoading(true)
    try {
      const res = await api.get('/api/plagiarism/flagged')
      setFlagged(res.data)
      if (res.data.length > 0) {
        handleViewReport(res.data[0])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleViewReport = async (rep: FlaggedSubmission) => {
    setSelectedReport(rep)
    setDetailLoading(true)
    try {
      const res = await api.get(`/api/plagiarism/report/${rep.evaluation_id}`)
      setReportDetail(res.data)
    } catch (err) {
      console.error(err)
      setReportDetail(null)
    } finally {
      setDetailLoading(false)
    }
  }

  const handleExportCSV = () => {
    if (!reportDetail || !selectedReport) return
    
    // Create CSV content
    const headers = ['Matched Student', 'Roll Number', 'Similarity Score', 'Severity', 'Flagged']
    const rows = reportDetail.peer_matches.map(m => [
      m.student_name,
      m.student_roll || 'N/A',
      `${round(m.similarity_score * 100, 2)}%`,
      m.severity.toUpperCase(),
      m.flagged ? 'YES' : 'NO'
    ])
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
      
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `plagiarism_report_${selectedReport.student_name.replace(/\s+/g, '_')}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-8 text-left max-w-7xl mx-auto">
      <div>
        <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent">
          Plagiarism & Integrity Audit
        </h1>
        <p className="text-sm text-sand-400 mt-1">
          Monitor peer-to-peer semantic similarity matrices and flags indicating suspicious copying thresholds.
        </p>
      </div>

      {loading ? (
        <div className="min-h-[300px] flex items-center justify-center">
          <Loader2 className="animate-spin text-foreground-500" size={32} />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* FLAGGED SUBMISSIONS PANEL */}
          <div className="space-y-5">
            <GlassCard className="p-5 border border-white/[0.06] bg-brand-surface/40 rounded-2xl h-full space-y-4">
              <div>
                <h3 className="font-semibold text-sm text-sand-200 flex items-center gap-1.5">
                  <ShieldAlert className="text-red-400" size={16} />
                  Flagged Submissions ({flagged.length})
                </h3>
                <p className="text-[10px] text-sand-500 mt-1">
                  Exams with average peer matching {'>'}= 85%.
                </p>
              </div>

              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {flagged.map((f) => (
                  <div
                    key={f.report_id}
                    onClick={() => handleViewReport(f)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all duration-300 ${
                      selectedReport?.report_id === f.report_id
                        ? 'border-red-500/30 bg-red-500/5 text-white'
                        : 'border-white/[0.04] bg-[#1B2430]/40 hover:bg-[#1B2430]/80 text-sand-300'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-xs font-bold">{f.student_name}</h4>
                        <span className="text-[9px] text-sand-500 mt-0.5 block">{f.student_roll || 'Roll: N/A'}</span>
                      </div>
                      <span className="text-xs font-bold text-red-400 bg-red-400/10 px-2 py-0.5 rounded">
                        {round(f.overall_similarity * 100, 1)}% Match
                      </span>
                    </div>
                  </div>
                ))}

                {flagged.length === 0 && (
                  <div className="py-20 text-center text-sand-500 text-xs">
                    <CheckCircle2 size={32} className="mx-auto mb-2 text-emerald-400 opacity-60" />
                    <h4 className="font-semibold text-sand-300">All submissions are clean!</h4>
                    <p className="text-[10px] text-sand-500 mt-1">No peer-to-peer copying flags triggered.</p>
                  </div>
                )}
              </div>
            </GlassCard>
          </div>

          {/* DETAILED PLAGIARISM INVESTIGATION REPORT */}
          <div className="lg:col-span-2 space-y-5">
            {selectedReport && reportDetail ? (
              <GlassCard className="p-6 border border-white/[0.06] bg-brand-surface/40 rounded-2xl space-y-6">
                
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-white/[0.04]">
                  <div>
                    <span className="text-[10px] font-semibold text-red-400 bg-red-400/10 border border-red-500/20 px-2 py-0.5 rounded uppercase">
                      Integrity Audit Alert
                    </span>
                    <h2 className="text-lg font-bold text-white mt-2">
                      Investigation: {selectedReport.student_name}
                    </h2>
                    <p className="text-[10px] text-sand-500 mt-0.5">
                      Roll Number: {selectedReport.student_roll || 'N/A'} | Exam Blueprint ID: {selectedReport.exam_id}
                    </p>
                  </div>

                  <button
                    onClick={handleExportCSV}
                    className="btn-secondary flex items-center gap-1.5 text-xs font-semibold px-3 py-2 self-start sm:self-center"
                  >
                    <Download size={14} />
                    Export CSV
                  </button>
                </div>

                {/* Match Severity Status Card */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/20 text-left">
                    <p className="text-[9px] font-semibold text-red-400 uppercase tracking-wider">Overall Similarity</p>
                    <h3 className="text-3xl font-extrabold text-white mt-1">
                      {round(reportDetail.overall_similarity * 100, 2)}%
                    </h3>
                  </div>

                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.04] text-left flex flex-col justify-center">
                    <p className="text-[9px] font-semibold text-sand-500 uppercase tracking-wider">Risk Classification</p>
                    <h3 className="text-lg font-bold text-red-400 mt-1 capitalize">
                      {reportDetail.severity_level} Severity Flag
                    </h3>
                  </div>
                </div>

                {/* Peer matches list */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-xs text-sand-200 uppercase tracking-wider">Peer Matching Breakdown</h3>
                  
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {reportDetail.peer_matches.map((m, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-white/[0.04] bg-[#111827]/40 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-white/[0.03] border border-white/[0.04] rounded-lg text-sand-400">
                            <User size={15} />
                          </div>
                          <div>
                            <h4 className="text-xs font-semibold text-white">{m.student_name}</h4>
                            <span className="text-[9px] text-sand-500">Roll: {m.student_roll || 'N/A'}</span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className={`text-xs font-bold ${m.flagged ? 'text-red-400' : 'text-amber-400'}`}>
                            {round(m.similarity_score * 100, 2)}% Match
                          </span>
                          <span className="text-[9px] text-sand-500 block mt-0.5 capitalize">{m.severity} Severity</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </GlassCard>
            ) : detailLoading ? (
              <div className="py-24 flex items-center justify-center">
                <Loader2 className="animate-spin text-foreground-500" size={24} />
              </div>
            ) : (
              <GlassCard className="py-24 border border-white/[0.06] bg-brand-surface/40 rounded-2xl text-center text-sand-500 text-xs">
                <AlertTriangle size={32} className="mx-auto mb-2 opacity-30 text-sand-400 animate-pulse" />
                <p>Select a flagged student from the queue to run deep plagiarism diagnostics.</p>
              </GlassCard>
            )}
          </div>
          
        </div>
      )}
    </div>
  )
}

function round(val: number, decimals: number): number {
  return Number(val.toFixed(decimals))
}




