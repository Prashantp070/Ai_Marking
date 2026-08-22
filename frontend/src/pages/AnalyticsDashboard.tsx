import { useState, useEffect } from 'react'
import { api } from '../services/api'
import GlassCard from '../components/ui/GlassCard'
import { CardSkeleton, ChartSkeleton } from '../components/ui/LoadingSkeleton'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend
} from 'recharts'
import {
  TrendingUp,
  Users,
  Award,
  AlertTriangle,
  ArrowDownRight,
  Search,
  Sparkles,
  HelpCircle
} from 'lucide-react'

interface StudentScore {
  student_name: string
  student_roll: string | null
  obtained_marks: number
  percentage: number
  grade: string
  evaluation_id: string
}

interface QuestionStat {
  question_id: string
  question_number: number
  question_text: string
  max_marks: number
  average_score: number
  success_rate: number
  difficulty: string
}

interface AtRiskStudent {
  student_name: string
  student_roll: string | null
  percentage: number
  grade: string
  reason: string
  recommendation: string
}

export default function AnalyticsDashboard() {
  const [papers, setPapers] = useState<any[]>([])
  const [selectedPaper, setSelectedPaper] = useState<string>('')
  const [loading, setLoading] = useState(true)
  
  // Analytics Data
  const [stats, setStats] = useState<any>(null)
  const [questions, setQuestions] = useState<QuestionStat[]>([])
  const [atRisk, setAtRisk] = useState<AtRiskStudent[]>([])
  
  // Filtering
  const [filterText, setFilterText] = useState('')

  useEffect(() => {
    loadPapers()
  }, [])

  useEffect(() => {
    if (selectedPaper) {
      fetchAnalytics(selectedPaper)
    }
  }, [selectedPaper])

  const loadPapers = async () => {
    try {
      const res = await api.get('/api/teacher/question-papers')
      setPapers(res.data)
      if (res.data.length > 0) {
        setSelectedPaper(res.data[0].id)
      } else {
        setLoading(false)
      }
    } catch (err) {
      console.error(err)
      setLoading(false)
    }
  }

  const fetchAnalytics = async (examId: string) => {
    setLoading(true)
    try {
      // 1. Fetch class analytics
      const statsRes = await api.get(`/api/analytics/class/placeholder?exam_id=${examId}`)
      setStats(statsRes.data)

      // 2. Fetch question analytics
      const qRes = await api.get(`/api/analytics/questions/${examId}`)
      setQuestions(qRes.data.questions || [])

      // 3. Fetch at-risk students
      const riskRes = await api.get(`/api/analytics/at-risk-students/placeholder?exam_id=${examId}`)
      setAtRisk(riskRes.data || [])
    } catch (err) {
      console.error("Failed to load analytics data", err)
    } finally {
      setLoading(false)
    }
  }

  // Prep chart data
  const gradeChartData = stats?.grade_distribution
    ? Object.entries(stats.grade_distribution).map(([grade, count]) => ({
        grade,
        count
      }))
    : []

  const questionChartData = questions.map(q => ({
    name: `Q${q.question_number}`,
    'Success Rate (%)': q.success_rate,
    difficulty: q.difficulty
  }))

  const filteredStudents = stats?.student_scores
    ? stats.student_scores.filter((s: StudentScore) =>
        s.student_name.toLowerCase().includes(filterText.toLowerCase()) ||
        (s.student_roll && s.student_roll.toLowerCase().includes(filterText.toLowerCase()))
      )
    : []

  if (loading && !stats) {
    return (
      <div className="space-y-8 max-w-7xl mx-auto text-left">
        <div className="flex justify-between items-center">
          <div className="space-y-2 w-1/4">
            <div className="animate-pulse bg-white/[0.04] h-8 rounded w-3/4" />
            <div className="animate-pulse bg-white/[0.04] h-4 rounded w-1/2" />
          </div>
          <div className="animate-pulse bg-white/[0.04] h-10 rounded w-48" />
        </div>
        
        {/* Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>

        {/* List Skeletons */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="animate-pulse bg-white/[0.04] h-[300px] rounded-2xl" />
          </div>
          <div className="animate-pulse bg-white/[0.04] h-[300px] rounded-2xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 text-left max-w-7xl mx-auto">
      {/* Header & Blueprint Selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent">
            Academic Performance Analytics
          </h1>
          <p className="text-sm text-sand-400 mt-1">
            Track average exam scores, difficulty indexes, grades distribution, and at-risk student intervention alerts.
          </p>
        </div>
        <div className="w-full sm:w-64">
          <select
            value={selectedPaper}
            onChange={(e) => setSelectedPaper(e.target.value)}
            className="input-field text-xs bg-brand-surface/60"
          >
            {papers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.exam_name} ({p.subject})
              </option>
            ))}
          </select>
        </div>
      </div>

      {papers.length === 0 ? (
        <GlassCard className="p-12 text-center flex flex-col items-center justify-center border border-white/[0.06] bg-brand-surface/40 rounded-2xl">
          <HelpCircle size={48} className="text-sand-500 mb-4 opacity-50" />
          <h2 className="text-lg font-semibold text-sand-200">No Analytics Data Available</h2>
          <p className="text-sm text-sand-400 mt-2 max-w-md">
            Please upload a question paper and evaluate student answer sheets first. Analytics will generate automatically once evaluation results are present in the system.
          </p>
        </GlassCard>
      ) : stats ? (
        <>
          {/* STATS SUMMARY GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <GlassCard className="p-5 border border-white/[0.06] bg-brand-surface/40 flex items-center justify-between rounded-2xl">
              <div>
                <p className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider">Class Average</p>
                <h3 className="text-2xl font-bold text-white mt-1">
                  {stats.average_score} <span className="text-xs text-sand-400">/ {stats.total_possible_marks}</span>
                </h3>
              </div>
              <div className="p-3 bg-primary-dark/10 rounded-xl text-foreground-400 border border-primary/20">
                <Award size={20} />
              </div>
            </GlassCard>

            <GlassCard className="p-5 border border-white/[0.06] bg-brand-surface/40 flex items-center justify-between rounded-2xl">
              <div>
                <p className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider">Median Score</p>
                <h3 className="text-2xl font-bold text-white mt-1">{stats.median_score}</h3>
              </div>
              <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400 border border-blue-500/20">
                <TrendingUp size={20} />
              </div>
            </GlassCard>

            <GlassCard className="p-5 border border-white/[0.06] bg-brand-surface/40 flex items-center justify-between rounded-2xl">
              <div>
                <p className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider">Highest / Lowest</p>
                <h3 className="text-xl font-bold text-white mt-1">
                  {stats.highest_score} <span className="text-xs text-sand-500">/</span> {stats.lowest_score}
                </h3>
              </div>
              <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
                <Users size={20} />
              </div>
            </GlassCard>

            <GlassCard className="p-5 border border-white/[0.06] bg-brand-surface/40 flex items-center justify-between rounded-2xl">
              <div>
                <p className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider">At-Risk Alerts</p>
                <h3 className="text-2xl font-bold text-red-400 mt-1">{atRisk.length}</h3>
              </div>
              <div className="p-3 bg-red-500/10 rounded-xl text-red-400 border border-red-500/20">
                <AlertTriangle size={20} />
              </div>
            </GlassCard>
          </div>

          {/* VISUAL CHARTS GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Grade Distribution */}
            <GlassCard className="p-6 border border-white/[0.06] bg-brand-surface/40 rounded-2xl space-y-4">
              <h3 className="font-semibold text-sm text-sand-200">Grade Distribution</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={gradeChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" />
                    <XAxis dataKey="grade" stroke="#A0AEC0" />
                    <YAxis stroke="#A0AEC0" />
                    <Tooltip contentStyle={{ backgroundColor: '#1A202C', borderColor: '#2D3748', borderRadius: '8px' }} />
                    <Bar dataKey="count" fill="#4299E1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* Question Wise Success Rates */}
            <GlassCard className="p-6 border border-white/[0.06] bg-brand-surface/40 rounded-2xl space-y-4">
              <h3 className="font-semibold text-sm text-sand-200">Question Wise Performance</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={questionChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" />
                    <XAxis dataKey="name" stroke="#A0AEC0" />
                    <YAxis stroke="#A0AEC0" />
                    <Tooltip contentStyle={{ backgroundColor: '#1A202C', borderColor: '#2D3748', borderRadius: '8px' }} />
                    <Bar dataKey="Success Rate (%)" fill="#48BB78" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          {/* TABULAR LAYOUT & PREDICTIVE ALERTS */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Student Marksheet Table */}
            <div className="lg:col-span-2 space-y-4">
              <GlassCard className="p-5 border border-white/[0.06] bg-brand-surface/40 rounded-2xl space-y-4 h-full">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <h3 className="font-semibold text-sm text-sand-200">Student Marksheet</h3>
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-2.5 text-sand-500" size={14} />
                    <input
                      type="text"
                      placeholder="Search student or roll..."
                      value={filterText}
                      onChange={(e) => setFilterText(e.target.value)}
                      className="input-field text-xs pl-9"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.06] text-sand-400 font-semibold">
                        <th className="pb-3">Student Name</th>
                        <th className="pb-3">Roll Number</th>
                        <th className="pb-3">Obtained Marks</th>
                        <th className="pb-3">Percentage</th>
                        <th className="pb-3">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.03]">
                      {filteredStudents.map((s, idx) => (
                        <tr key={idx} className="hover:bg-white/[0.01] transition">
                          <td className="py-3 font-semibold text-white">{s.student_name}</td>
                          <td className="py-3 text-sand-400">{s.student_roll || 'N/A'}</td>
                          <td className="py-3 text-foreground-400 font-bold">{s.obtained_marks}</td>
                          <td className="py-3 text-sand-300">{s.percentage}%</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              s.grade === 'A' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                              s.grade === 'B' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                              s.grade === 'C' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                              s.grade === 'D' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
                              'bg-red-500/10 text-red-400 border border-red-500/20'
                            }`}>{s.grade}</span>
                          </td>
                        </tr>
                      ))}
                      {filteredStudents.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-sand-500">No matching student logs found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </GlassCard>
            </div>

            {/* At-Risk Intervention Alert Panel */}
            <div className="space-y-6">
              <GlassCard className="p-5 border border-white/[0.06] bg-brand-surface/40 rounded-2xl space-y-4 flex flex-col justify-between">
                <div>
                  <h3 className="font-semibold text-sm text-sand-200 flex items-center gap-1.5">
                    <AlertTriangle className="text-red-400" size={16} />
                    Predictive Risk Audits
                  </h3>
                  <p className="text-xs text-sand-500 mt-1 leading-relaxed">
                    System enlists students exhibiting declining trends or failing scores, recommending targeted instruction.
                  </p>
                </div>

                <div className="mt-4 space-y-3 max-h-[300px] overflow-y-auto pr-1 flex-1">
                  {atRisk.map((s, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border border-red-500/10 bg-red-500/5 space-y-2 text-left"
                    >
                      <div className="flex justify-between items-center">
                        <h4 className="text-xs font-bold text-white">{s.student_name}</h4>
                        <span className="text-[10px] text-red-400 font-semibold uppercase">{s.reason}</span>
                      </div>
                      <p className="text-[10px] text-sand-400">
                        <b>Score:</b> {s.percentage}% ({s.grade})
                      </p>
                      <div className="pt-2 border-t border-white/[0.04] text-[10px] text-sand-300 italic flex items-center gap-1">
                        <Sparkles size={11} className="text-foreground-400" />
                        <span>{s.recommendation}</span>
                      </div>
                    </div>
                  ))}

                  {atRisk.length === 0 && (
                    <div className="py-16 text-center text-sand-500 text-xs">
                      <HelpCircle size={28} className="mx-auto mb-2 opacity-30 text-emerald-400 animate-bounce" />
                      <h4 className="font-semibold text-sand-300">Class is safe!</h4>
                      <p className="text-[10px] text-sand-500 mt-1">All evaluated sheets meet basic proficiency metrics.</p>
                    </div>
                  )}
                </div>
              </GlassCard>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}

function Loader2({ className, size }: { className?: string, size?: number }) {
  return <div className={`w-${size} h-${size} rounded-full border-2 border-primary/20 border-t-primary-500 animate-spin ${className}`} />
}




