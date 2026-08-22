import { useState, useEffect } from 'react'
import { api } from '../../services/api'
import { mockDb } from '../../services/mockData'
import GlassCard from '../../components/ui/GlassCard'
import {
  FileSpreadsheet,
  Download,
  Loader2,
  FileText,
  ChevronRight,
  TrendingUp,
  Percent,
  CheckCircle,
  Users,
  Award
} from 'lucide-react'

export default function Reports() {
  const [papers, setPapers] = useState<any[]>([])
  const [selectedPaper, setSelectedPaper] = useState<string>('')
  const [sheets, setSheets] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadPapers()
  }, [])

  useEffect(() => {
    if (selectedPaper) {
      loadSheets(selectedPaper)
    } else {
      setSheets([])
    }
  }, [selectedPaper])

  const loadPapers = async () => {
    try {
      const res = await api.get('/api/teacher/question-papers')
      setPapers(res.data)
      if (res.data.length > 0) {
        setSelectedPaper(res.data[0].id)
      }
    } catch {
      setPapers([])
    } finally {
      setLoading(false)
    }
  }

  const loadSheets = async (pid: string) => {
    setLoading(true)
    try {
      const res = await api.get(`/api/teacher/evaluation-reports/${pid}`)
      setSheets(res.data)
    } catch {
      // Fallback
      setSheets(mockDb.getEvaluationReports(pid))
    } finally {
      setLoading(false)
    }
  }

  // Calculate statistics
  const getStats = () => {
    if (sheets.length === 0) return { max: 0, min: 0, avg: 0, passRate: 0, total: 0 }
    
    const marks = sheets.map(s => s.total_marks)
    const max = Math.max(...marks)
    const min = Math.min(...marks)
    const total = sheets.length
    const sum = marks.reduce((acc, c) => acc + c, 0)
    const avg = parseFloat((sum / total).toFixed(1))
    
    // Pass mark defined as >= 15 out of 30 (50%)
    const passes = sheets.filter(s => s.total_marks >= 15).length
    const passRate = parseFloat(((passes / total) * 100).toFixed(1))

    return { max, min, avg, passRate, total }
  }

  const stats = getStats()

  return (
    <div className="space-y-8 text-left">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent">
            Evaluation Reports
          </h1>
          <p className="text-sm text-sand-400 mt-1">
            Aggregate student outcomes and export academic indices.
          </p>
        </div>
      </div>

      {/* Blueprint Selector */}
      <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-5 rounded-2xl">
        <label className="block text-xs font-semibold text-sand-400 uppercase tracking-wider mb-2">Select Exam Blueprint</label>
        <select
          value={selectedPaper}
          onChange={(e) => setSelectedPaper(e.target.value)}
          className="input-field text-sm max-w-md"
        >
          <option value="">-- Choose Blueprint --</option>
          {papers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.exam_name} ({p.subject})
            </option>
          ))}
        </select>
      </GlassCard>

      {selectedPaper && (
        <div className="space-y-6">
          {/* STATS CARDS ROW */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <GlassCard className="bg-[#1B2430]/50 p-5 rounded-xl border border-white/[0.04]">
              <span className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider block">Class Average</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-white">{stats.avg.toFixed(1)}</span>
                <span className="text-xs text-sand-500">/ 30.0 marks</span>
              </div>
            </GlassCard>

            <GlassCard className="bg-[#1B2430]/50 p-5 rounded-xl border border-white/[0.04]">
              <span className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider block">Highest Mark</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-white">{stats.max.toFixed(1)}</span>
                <span className="text-xs text-sand-500">/ 30.0 marks</span>
              </div>
            </GlassCard>

            <GlassCard className="bg-[#1B2430]/50 p-5 rounded-xl border border-white/[0.04]">
              <span className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider block">Pass rate</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-emerald-400">{stats.passRate}%</span>
                <span className="text-xs text-sand-500">(&gt;50% threshold)</span>
              </div>
            </GlassCard>

            <GlassCard className="bg-[#1B2430]/50 p-5 rounded-xl border border-white/[0.04]">
              <span className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider block">Total Submissions</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-white">{stats.total}</span>
                <span className="text-xs text-sand-500">student sheets</span>
              </div>
            </GlassCard>
          </div>

          {/* DUAL COLUMN DETAILS */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* TABLE LIST OF OUTCOMES */}
            <GlassCard className="lg:col-span-2 overflow-hidden border border-white/[0.06] bg-brand-surface/40 p-6 rounded-2xl" delay={0.1}>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="font-semibold text-sm text-sand-200">Grades Summary</h3>
                  <p className="text-xs text-sand-500 mt-0.5">Individual results list under this blueprint.</p>
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => alert('Exporting grades to Excel Spreadsheet...')}
                    className="p-2 rounded-lg bg-white/[0.03] border border-white/[0.06] text-sand-400 hover:text-white transition"
                    title="Export Excel"
                    data-cursor="hover"
                  >
                    <FileSpreadsheet size={15} />
                  </button>
                  <button
                    onClick={() => alert('Exporting evaluation logs as PDF booklet...')}
                    className="p-2 rounded-lg bg-white/[0.03] border border-white/[0.06] text-sand-400 hover:text-white transition"
                    title="Export PDF"
                    data-cursor="hover"
                  >
                    <Download size={15} />
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="py-12 flex justify-center">
                  <Loader2 size={24} className="animate-spin text-foreground-500" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-sand-300">
                    <thead>
                      <tr className="border-b border-white/[0.06] text-sand-500 font-semibold text-[10px] uppercase tracking-wider">
                        <th className="pb-3 pl-2">Student</th>
                        <th className="pb-3">Marks Obtained</th>
                        <th className="pb-3">Result Class</th>
                        <th className="pb-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sheets.map((s, idx) => {
                        const score = s.total_marks
                        const isPass = score >= 15
                        return (
                          <tr key={s.id || idx} className="border-b border-white/[0.04] hover:bg-white/[0.01]">
                            <td className="py-3.5 pl-2 font-medium text-white">{s.student_name}</td>
                            <td className="py-3.5 font-bold text-foreground-400">{score.toFixed(1)} / 30.0</td>
                            <td className="py-3.5">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                isPass ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                              }`}>
                                {isPass ? 'Pass' : 'Remedial'}
                              </span>
                            </td>
                            <td className="py-3.5 text-right">
                              <Link
                                to={`/teacher/results?sheet=${s.id}`}
                                className="text-xs text-foreground-300 hover:underline"
                                data-cursor="hover"
                              >
                                View Sheet
                              </Link>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </GlassCard>

            {/* DISTRIBUTION STATS */}
            <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-6 rounded-2xl space-y-6" delay={0.2}>
              <div>
                <h3 className="font-semibold text-sm text-sand-200">Outcomes Distribution</h3>
                <p className="text-xs text-sand-500 mt-1">Breakdown of student grading groupings.</p>
              </div>

              <div className="space-y-4">
                {[
                  { range: 'Excellent (24 - 30)', count: sheets.filter(s => s.total_marks >= 24).length, color: '#8b5cf6' },
                  { range: 'Good (18 - 24)', count: sheets.filter(s => s.total_marks >= 18 && s.total_marks < 24).length, color: '#3b82f6' },
                  { range: 'Satisfactory (15 - 18)', count: sheets.filter(s => s.total_marks >= 15 && s.total_marks < 18).length, color: '#10b981' },
                  { range: 'Fail (0 - 15)', count: sheets.filter(s => s.total_marks < 15).length, color: '#ef4444' }
                ].map((group, idx) => {
                  const pct = stats.total > 0 ? (group.count / stats.total) * 100 : 0
                  return (
                    <div key={idx} className="space-y-1.5 text-left">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span className="text-sand-300">{group.range}</span>
                        <span className="text-white">{group.count} student(s) ({pct.toFixed(0)}%)</span>
                      </div>
                      <div className="w-full h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: group.color
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  )
}




