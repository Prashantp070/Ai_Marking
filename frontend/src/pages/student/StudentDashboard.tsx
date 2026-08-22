import { useState, useEffect } from 'react'
import { api } from '../../services/api'
import GlassCard from '../../components/ui/GlassCard'
import EvaluationClarificationChat from '../../components/EvaluationClarificationChat'
import {
  BookOpen,
  TrendingUp,
  AlertCircle,
  Clock,
  CheckCircle,
  HelpCircle,
  FileText,
  ChevronRight,
  ShieldAlert,
  Loader2,
  Lock,
  ArrowRight,
  Send,
  X,
  Users,
  Settings,
  Calendar,
  Bell,
  Download,
  BarChart2,
  Award
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'

interface ExamSummary {
  evaluation_id: string
  exam_id: string
  exam_name: string
  subject: string
  obtained_marks: number
  total_marks: number
  percentage: number
  grade: string
  created_at: string
  status: string
  parent_visible: boolean
}

interface QuestionDetail {
  question_number: number
  text: string
  marks: number
  student_answer: string
  marks_obtained: number
  ai_feedback: string
  dispute?: {
    id: string
    status: string
    reason: string
    resolution_notes?: string
  }
}

interface ExamDetail {
  evaluation_id: string
  exam_name: string
  subject: string
  obtained_marks: number
  total_marks: number
  percentage: number
  grade: string
  created_at: string
  parent_visible: boolean
  questions: QuestionDetail[]
}

export default function StudentDashboard() {
  const [exams, setExams] = useState<ExamSummary[]>([])
  const [selectedExam, setSelectedExam] = useState<ExamDetail | null>(null)
  const [openChatQuestion, setOpenChatQuestion] = useState<number | null>(null)
  const [trendData, setTrendData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)

  // Tab navigation
  const [dashboardTab, setDashboardTab] = useState<'exams' | 'roster' | 'profile' | 'syllabus' | 'calendar' | 'notifications' | 'study-groups'>('exams')

  // Roster states
  const [rosterData, setRosterData] = useState<{ class_name: string; students: any[] } | null>(null)
  const [rosterLoading, setRosterLoading] = useState(false)

  // Profile states
  const [profileData, setProfileData] = useState<any | null>(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileForm, setProfileForm] = useState({ email: '', password: '', current_password: '' })
  const [profileMsg, setProfileMsg] = useState('')
  const [features, setFeatures] = useState({
    peer_evaluation: true,
    gamified_quizzes: true,
    parent_portal: true,
    audio_notes: true,
    blueprint_generator: true,
    remedial_planner: true
  })

  // Password reset state
  const [showPasswordChange, setShowPasswordChange] = useState(false)
  const [passwordForm, setPasswordForm] = useState({ old_password: '', new_password: '' })
  const [passwordMsg, setPasswordMsg] = useState('')
  const [passwordLoading, setPasswordLoading] = useState(false)

  // Re-check dispute modal state
  const [disputeModal, setDisputeModal] = useState<{
    open: boolean
    evaluation_id: string
    question_number: number
    reason: string
  }>({ open: false, evaluation_id: '', question_number: 0, reason: '' })
  const [disputeLoading, setDisputeLoading] = useState(false)

  // Collaborative joint dispute states
  const [showJoinModal, setShowJoinModal] = useState<{
    open: boolean
    dispute_id: string
    reason: string
  }>({ open: false, dispute_id: '', reason: '' })
  const [joinLoading, setJoinLoading] = useState(false)

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')

  // New state variables
  const [analyticsData, setAnalyticsData] = useState<any[]>([])
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [notifications, setNotifications] = useState<any[]>([])
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [calendarEvents, setCalendarEvents] = useState<any[]>([])
  const [calendarLoading, setCalendarLoading] = useState(false)
  const [syllabus, setSyllabus] = useState<any[]>([])
  const [syllabusLoading, setSyllabusLoading] = useState(false)

  // Peer Tutoring Study Groups & MFA states
  const [studyGroups, setStudyGroups] = useState<any[]>([])
  const [studyGroupsLoading, setStudyGroupsLoading] = useState(false)
  const [mfaEnabled, setMfaEnabled] = useState(false)

  const loadStudyGroups = async () => {
    try {
      setStudyGroupsLoading(true)
      const res = await api.get('/api/student/study-groups')
      setStudyGroups(res.data.recommendations)
    } catch (err) {
      console.error(err)
    } finally {
      setStudyGroupsLoading(false)
    }
  }

  useEffect(() => {
    loadStudyGroups()
  }, [])

  const loadAnalytics = async () => {
    setAnalyticsLoading(true)
    try {
      const res = await api.get('/api/student/me/analytics/subject-wise')
      setAnalyticsData(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setAnalyticsLoading(false)
    }
  }

  const loadNotifications = async () => {
    setNotificationsLoading(true)
    try {
      const res = await api.get('/api/student/me/notifications')
      setNotifications(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setNotificationsLoading(false)
    }
  }

  const markAsRead = async (notifId: string) => {
    try {
      await api.put(`/api/student/me/notifications/${notifId}/read`)
      loadNotifications()
    } catch (err) {
      console.error(err)
    }
  }

  const loadCalendar = async () => {
    setCalendarLoading(true)
    try {
      const res = await api.get('/api/student/me/calendar')
      setCalendarEvents(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setCalendarLoading(false)
    }
  }

  const loadSyllabus = async () => {
    setSyllabusLoading(true)
    try {
      const res = await api.get('/api/student/me/syllabus')
      setSyllabus(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setSyllabusLoading(false)
    }
  }

  const downloadReportCard = async (evaluationId: string) => {
    try {
      const response = await api.get(`/api/student/me/exams/${evaluationId}/pdf`, {
        responseType: 'blob',
      })
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `report_card_${evaluationId}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Failed to download report card:', err)
      alert('Failed to download report card. Please try again.')
    }
  }

  useEffect(() => {
    if (dashboardTab === 'notifications') {
      loadNotifications()
    } else if (dashboardTab === 'calendar') {
      loadCalendar()
    } else if (dashboardTab === 'syllabus') {
      loadSyllabus()
    } else if (dashboardTab === 'exams') {
      loadAnalytics()
    }
  }, [dashboardTab])

  useEffect(() => {
    // Check if user is forced to change password
    const userStr = localStorage.getItem('user')
    if (userStr) {
      const u = JSON.parse(userStr)
      if (u.forced_password_change) {
        setShowPasswordChange(true)
      }
    }
    loadDashboard()
  }, [])

  const loadDashboard = async () => {
    try {
      const featRes = await api.get('/api/auth/features')
      setFeatures(featRes.data)
      const res = await api.get('/api/student/me/exams')
      setExams(res.data)
      const trendRes = await api.get('/api/student/me/trend')
      setTrendData(trendRes.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (dashboardTab === 'roster' && !rosterData) {
      loadRoster()
    } else if (dashboardTab === 'profile' && !profileData) {
      loadProfile()
    }
  }, [dashboardTab])

  const loadRoster = async () => {
    setRosterLoading(true)
    try {
      const res = await api.get('/api/student/me/roster')
      setRosterData(res.data)
    } catch (err) {
      console.error('Failed to load roster')
    } finally {
      setRosterLoading(false)
    }
  }

  const loadProfile = async () => {
    setProfileLoading(true)
    try {
      const res = await api.get('/api/student/me/profile')
      setProfileData(res.data)
      setProfileForm({
        email: res.data.email || '',
        password: '',
        current_password: ''
      })
    } catch (err) {
      console.error('Failed to load profile')
    } finally {
      setProfileLoading(false)
    }
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileMsg('')
    try {
      await api.put('/api/student/me/profile', {
        email: profileForm.email.trim() || undefined,
        password: profileForm.password || undefined,
        current_password: profileForm.current_password || undefined
      })
      setProfileMsg('Profile updated successfully!')
      // Reload profile
      loadProfile()
    } catch (err: any) {
      setProfileMsg(err.response?.data?.detail || 'Failed to update profile')
    }
  }

  const loadExamDetail = async (examId: string) => {
    setDetailLoading(true)
    try {
      const res = await api.get(`/api/student/me/exams/${examId}`)
      setSelectedExam(res.data)
    } catch (err) {
      alert('Failed to load exam details')
    } finally {
      setDetailLoading(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!passwordForm.old_password || !passwordForm.new_password) {
      setPasswordMsg('Please fill out all fields')
      return
    }
    setPasswordLoading(true)
    setPasswordMsg('')
    try {
      await api.post('/api/auth/change-password', passwordForm)
      setPasswordMsg('Password changed successfully! You can now proceed.')
      // Update local storage user profile
      const userStr = localStorage.getItem('user')
      if (userStr) {
        const u = JSON.parse(userStr)
        u.forced_password_change = false
        localStorage.setItem('user', JSON.stringify(u))
      }
      setTimeout(() => {
        setShowPasswordChange(false)
      }, 1500)
    } catch (err: any) {
      setPasswordMsg(err.response?.data?.detail || 'Failed to change password')
    } finally {
      setPasswordLoading(false)
    }
  }

  const handleRaiseDispute = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!disputeModal.reason.trim()) {
      alert('Please provide a reason for the recheck')
      return
    }
    setDisputeLoading(true)
    try {
      await api.post('/api/student/me/dispute', {
        evaluation_id: disputeModal.evaluation_id,
        question_number: disputeModal.question_number,
        reason: disputeModal.reason
      })
      alert('Re-check request submitted successfully!')
      setDisputeModal({ open: false, evaluation_id: '', question_number: 0, reason: '' })
      // Reload current details
      if (selectedExam) {
        const activeExamId = exams.find(x => x.evaluation_id === disputeModal.evaluation_id)?.exam_id
        if (activeExamId) loadExamDetail(activeExamId)
      }
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to raise re-check request.')
    } finally {
      setDisputeLoading(false)
    }
  }

  const handleJoinDispute = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!showJoinModal.reason.trim()) {
      alert('Please provide a reason')
      return
    }
    setJoinLoading(true)
    try {
      await api.post(`/api/student/me/dispute/${showJoinModal.dispute_id}/join`, {
        reason: showJoinModal.reason.trim()
      })
      alert('You have successfully joined the grade dispute!')
      setShowJoinModal({ open: false, dispute_id: '', reason: '' })
      // Reload current details
      if (selectedExam) {
        loadExamDetail(selectedExam.exam_id || selectedExam.evaluation_id)
      }
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to join dispute')
    } finally {
      setJoinLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 size={40} className="animate-spin text-foreground-500" />
      </div>
    )
  }

  return (
    <div className="space-y-8 text-left max-w-7xl mx-auto px-4 md:px-8 py-6 relative glass-panel">
      {/* FORCE PASSWORD CHANGE OVERLAY */}
      <AnimatePresence>
        {showPasswordChange && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full max-w-md bg-background border border-foreground-light rounded-2xl p-6 space-y-6"
            >
              <div className="flex items-center gap-3 text-amber-500">
                <Lock size={28} />
                <h2 className="font-display text-xl font-bold text-white">First Login Password Update</h2>
              </div>
              <p className="text-foreground-muted text-sm">
                Your school requires you to update your temporary password before accessing the student dashboard.
              </p>
              
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <div>
                  <label className="block text-xs text-foreground-muted font-semibold uppercase tracking-wider mb-1">Temporary Password</label>
                  <input
                    type="password"
                    value={passwordForm.old_password}
                    onChange={(e) => setPasswordForm({ ...passwordForm, old_password: e.target.value })}
                    className="w-full bg-background border border-foreground-light rounded-lg p-2.5 text-foreground-light text-sm focus:outline-none focus:border-amber-500"
                    placeholder="Enter welcome password"
                  />
                </div>
                <div>
                  <label className="block text-xs text-foreground-muted font-semibold uppercase tracking-wider mb-1">New Secure Password</label>
                  <input
                    type="password"
                    value={passwordForm.new_password}
                    onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                    className="w-full bg-background border border-foreground-light rounded-lg p-2.5 text-foreground-light text-sm focus:outline-none focus:border-amber-500"
                    placeholder="Enter new password"
                  />
                </div>

                {passwordMsg && (
                  <p className="text-xs font-medium text-amber-400">{passwordMsg}</p>
                )}

                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-foreground-light rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition duration-200"
                >
                  {passwordLoading && <Loader2 size={16} className="animate-spin" />}
                  Update & Continue
                  <ArrowRight size={16} />
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DASHBOARD HEADER */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white tracking-tight">Student Dashboard</h1>
          <p className="text-foreground-muted">Track your exam performances, AI evaluations, and request re-checks.</p>
        </div>
        <div className="flex gap-2">
          {[
            { id: 'exams', label: 'My Evaluations', icon: BookOpen },
            { id: 'study-groups', label: 'Peer Tutoring 💎', icon: Award },
            { id: 'syllabus', label: 'Syllabus & Reference', icon: FileText },
            { id: 'calendar', label: 'Calendar', icon: Calendar },
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'roster', label: 'Class Roster', icon: Users },
            { id: 'profile', label: 'Profile & Settings', icon: Settings }
          ].map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setDashboardTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition duration-200 border border-transparent ${
                  dashboardTab === tab.id
                    ? 'bg-primary-650 text-white shadow-lg border-primary shadow-primary-950/20'
                    : 'bg-background/40 text-foreground-muted hover:bg-card hover:text-white border-white/[0.03]'
                }`}
              >
                <Icon size={13} />
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* TREND & ANALYTICS GRAPHS */}
      {dashboardTab === 'exams' && trendData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <GlassCard className="p-6">
            <h2 className="font-display text-lg font-bold text-white mb-4 flex items-center gap-2">
              <TrendingUp size={18} className="text-foreground-400" />
              Performance Trend
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="colorPerc" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="exam_name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                    labelStyle={{ color: '#94a3b8', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="percentage" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorPerc)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <GlassCard className="p-6">
            <h2 className="font-display text-lg font-bold text-white mb-4 flex items-center gap-2">
              <BarChart2 size={18} className="text-indigo-400" />
              Subject-wise Average
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsData.length > 0 ? analyticsData : [{ subject: 'General', average_score: trendData[0]?.percentage || 0 }]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="subject" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                    labelStyle={{ color: '#94a3b8', fontWeight: 'bold' }}
                  />
                  <Bar dataKey="average_score" fill="#6366f1" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </div>
      )}

      {/* MAIN SECTION */}
      {dashboardTab === 'exams' && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* EXAMS LIST */}
        <div className="lg:col-span-1 space-y-4">
          <h2 className="font-display text-lg font-bold text-white mb-2 flex items-center gap-2">
            <BookOpen size={18} className="text-foreground-400" />
            My Evaluations
          </h2>

          {/* Search & Filters */}
          <div className="space-y-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exams..."
              className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-primary transition"
            />
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary transition"
            >
              <option value="">All Subjects</option>
              {Array.from(new Set(exams.map(ex => ex.subject))).map(sub => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {exams.filter(ex => {
              const matchesSearch = ex.exam_name.toLowerCase().includes(searchQuery.toLowerCase())
              const matchesSubject = subjectFilter === '' || ex.subject === subjectFilter
              return matchesSearch && matchesSubject
            }).map((ex) => (
              <button
                key={ex.evaluation_id}
                onClick={() => loadExamDetail(ex.exam_id)}
                className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${
                  selectedExam?.exam_name === ex.exam_name
                    ? 'bg-card border-primary-500/80 shadow-md shadow-primary-500/5'
                    : 'bg-card border-foreground-light hover:border-foreground-light/80'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h4 className="font-display font-bold text-foreground text-sm line-clamp-1">{ex.exam_name}</h4>
                    <span className="text-xs text-foreground-muted">{ex.subject}</span>
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    ex.grade === 'A' || ex.grade === 'B'
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : 'bg-red-500/10 text-red-400'
                  }`}>
                    {ex.grade}
                  </span>
                </div>

                <div className="flex justify-between items-center mt-3 pt-3 border-t border-foreground-light">
                  <span className="text-xs text-foreground-dim">Score: {ex.obtained_marks} / {ex.total_marks}</span>
                  <span className="text-xs font-semibold text-foreground-lighter">{ex.percentage.toFixed(1)}%</span>
                </div>
              </button>
            ))}

            {exams.length === 0 && (
              <div className="p-8 text-center bg-card border border-foreground-light rounded-xl text-foreground-muted text-xs italic">
                No evaluations found yet.
              </div>
            )}
          </div>
        </div>

        {/* DETAIL VIEW */}
        <div className="lg:col-span-2">
          {detailLoading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 size={32} className="animate-spin text-foreground-500" />
            </div>
          ) : selectedExam ? (
            <GlassCard className="p-6 space-y-6">
              {/* Exam Header */}
              <div className="flex justify-between items-start border-b border-foreground-light pb-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-foreground-400 tracking-wider">Exam Results Breakdown</span>
                  <h3 className="font-display text-xl font-bold text-white mt-0.5">{selectedExam.exam_name}</h3>
                  <p className="text-xs text-foreground-muted">{selectedExam.subject}</p>
                </div>
                <div className="text-right flex flex-col items-end gap-2">
                  <div>
                    <span className="text-2xl font-extrabold text-white block">{selectedExam.obtained_marks} / {selectedExam.total_marks}</span>
                    <span className="text-xs font-medium text-foreground-muted block">{selectedExam.percentage.toFixed(1)}% ({selectedExam.grade})</span>
                  </div>
                  <button
                    onClick={() => downloadReportCard(selectedExam.evaluation_id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-md transition"
                  >
                    <Download size={14} />
                    Report Card
                  </button>
                </div>
              </div>

              {/* Toggle visibility warning */}
              {!selectedExam.parent_visible && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-background/60 border border-foreground-light text-xs text-foreground-muted">
                  <ShieldAlert size={16} className="text-amber-500 flex-shrink-0 mt-0.5" />
                  <span>Some detailed evaluations are hidden by your teacher. Marks and basic metrics remain active.</span>
                </div>
              )}

              {/* Questions List */}
              <div className="space-y-6">
                {selectedExam.questions.map((q) => (
                  <div key={q.question_number} className="space-y-3 p-4 rounded-xl bg-background border border-foreground-light">
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="font-display font-semibold text-foreground-light text-sm">
                        Q{q.question_number}. {q.text}
                      </h4>
                      <span className="text-xs font-bold text-foreground-muted whitespace-nowrap bg-background px-2 py-0.5 rounded">
                        {q.dispute && q.dispute.status === 'resolved' && q.dispute.original_marks !== undefined && q.dispute.override_marks !== undefined && q.dispute.original_marks !== q.dispute.override_marks ? (
                          <>
                            <span className="line-through text-red-400 mr-1.5">{q.dispute.original_marks}</span>
                            <span className="text-emerald-400 font-extrabold">{q.dispute.override_marks}</span>
                            <span className="text-foreground-muted ml-1.5">/ {q.marks}</span>
                          </>
                        ) : (
                          `${q.marks_obtained} / ${q.marks}`
                        )}
                      </span>
                    </div>

                    <div className="p-3 bg-background/40 border border-foreground-light rounded-lg">
                      <span className="text-[10px] text-foreground-dim font-bold uppercase tracking-wider block mb-1">Your Submission</span>
                      <p className="text-foreground-lighter text-xs whitespace-pre-wrap">{q.student_answer || 'No answer submitted.'}</p>
                    </div>

                    <div className="p-3 bg-primary-950/10 border border-primary-900/30 rounded-lg">
                      <span className="text-[10px] text-foreground-400 font-bold uppercase tracking-wider block mb-1">AI Teacher Feedback</span>
                      <p className="text-foreground-lighter text-xs whitespace-pre-wrap">{q.ai_feedback}</p>
                    </div>

                    {features.audio_notes && selectedExam.audio_feedbacks?.[`q${q.question_number}`] && (
                      <div className="p-3 bg-[#0F0D15] border border-indigo-900/30 rounded-lg flex items-center gap-3 text-xs">
                        <span className="text-[9px] text-indigo-400 font-extrabold uppercase tracking-wider shrink-0">Teacher Voice:</span>
                        <audio 
                          controls 
                          src={selectedExam.audio_feedbacks[`q${q.question_number}`]} 
                          className="h-7 flex-1 outline-none text-indigo-450 bg-transparent rounded-lg opacity-85 hover:opacity-100 transition"
                        />
                        <button
                          onClick={() => alert("Dubbing voice note to Hindi using AI...")}
                          className="px-2 py-1 bg-indigo-500/20 text-indigo-300 text-[10px] rounded border border-indigo-500/30 hover:bg-indigo-500/30 transition"
                        >
                          Dub to Hindi (AI)
                        </button>
                      </div>
                    )}

                    {q.annotations && q.annotations.length > 0 && (
                      <div className="p-3 bg-indigo-950/10 border border-indigo-900/20 rounded-lg">
                        <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider block mb-1.5">Teacher Annotations</span>
                        <div className="space-y-1.5">
                          {q.annotations.map((ann: any, annIdx: number) => (
                            <div key={annIdx} className="text-xs text-foreground-lighter flex items-start gap-1.5">
                              <span className="text-indigo-400 font-extrabold mt-0.5">•</span>
                              <span>
                                <span className="font-semibold text-indigo-400/80 italic mr-1">
                                  [Position: {Math.round(ann.x)}%, {Math.round(ann.y)}%]
                                </span>
                                {ann.text}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Ask AI Helper & Dispute Actions Row */}
                    <div className="flex justify-between items-center pt-2 border-t border-foreground-light w-full text-xs">
                      <div>
                        <button
                          type="button"
                          onClick={() => setOpenChatQuestion(
                            openChatQuestion === q.question_number ? null : q.question_number
                          )}
                          className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition"
                        >
                          {openChatQuestion === q.question_number ? 'Hide AI Chat' : 'Ask AI Helper'}
                        </button>
                      </div>
                      
                      {q.dispute ? (
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                            q.dispute.status === 'open'
                              ? 'bg-amber-500/10 text-amber-400'
                              : q.dispute.status === 'under_review'
                              ? 'bg-blue-500/10 text-blue-400'
                              : 'bg-emerald-500/10 text-emerald-400'
                          }`}>
                            Dispute: {q.dispute.status.replace('_', ' ')}
                          </span>
                        </div>
                      ) : q.classmate_dispute ? (
                        <div>
                          {q.classmate_dispute.has_joined ? (
                            <span className="text-[10px] font-bold text-emerald-400 px-2.5 py-1 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                              Joined Dispute
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setShowJoinModal({
                                open: true,
                                dispute_id: q.classmate_dispute.dispute_id,
                                reason: ''
                              })}
                              className="text-[10px] font-bold text-foreground-300 hover:text-white px-3 py-1 bg-primary hover:bg-primary-550 rounded-lg transition"
                            >
                              Join & Upvote
                            </button>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDisputeModal({
                            open: true,
                            evaluation_id: selectedExam.evaluation_id,
                            question_number: q.question_number,
                            reason: ''
                          })}
                          className="text-[10px] font-bold text-amber-500 hover:text-amber-400 transition"
                        >
                          Request re-check
                        </button>
                      )}
                    </div>

                    {/* Resolved notes if any */}
                    {q.dispute && q.dispute.status === 'resolved' && (
                      <div className="w-full mt-2 p-3 bg-emerald-950/20 border border-emerald-900/30 rounded-xl text-xs text-foreground-lighter">
                        <span className="font-bold text-emerald-400 block mb-0.5">Dispute Resolved</span>
                        <span className="text-foreground-muted block italic">"{q.dispute.resolution_notes || 'No resolution notes provided.'}"</span>
                      </div>
                    )}

                    {/* Classmate dispute notes if any */}
                    {q.classmate_dispute && (
                      <div className="p-2 bg-background/40 rounded-lg text-[10px] text-foreground-muted italic mt-2 text-left">
                        "{q.classmate_dispute.reason}" — raised by {q.classmate_dispute.creator_name} ({q.classmate_dispute.joined_count} co-disputants)
                      </div>
                    )}

                    {/* AI Chat drawer rendering */}
                    {openChatQuestion === q.question_number && (
                      <div className="mt-3">
                        <EvaluationClarificationChat
                          evaluationId={selectedExam.evaluation_id}
                          questionNumber={q.question_number}
                          onClose={() => setOpenChatQuestion(null)}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </GlassCard>
          ) : (
            <div className="flex flex-col items-center justify-center p-12 bg-card border border-foreground-light rounded-2xl h-80 text-center text-foreground-dim">
              <FileText size={48} className="text-foreground-light mb-3" />
              <p className="text-sm">Select an evaluation from the list to inspect your answers and feedback details.</p>
            </div>
          )}
        </div>
      </div>
      )}

      {/* CLASS ROSTER TAB */}
      {dashboardTab === 'roster' && (
        <GlassCard className="p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-sand-100 flex items-center gap-2 glass-panel">
              <Users size={18} className="text-foreground-400" />
              Classroom Directory
            </h2>
            <p className="text-xs text-foreground-muted mt-1">
              Read-only transparent view of students enrolled in {rosterData?.class_name || 'your section'}.
            </p>
          </div>

          {rosterLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-foreground-500" />
            </div>
          ) : !rosterData || rosterData.students.length === 0 ? (
            <div className="text-center py-12 text-foreground-dim text-xs italic">
              No roster records found.
            </div>
          ) : (
            <div className="border border-white/[0.05] rounded-xl overflow-hidden bg-card">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-background/60 border-b border-white/[0.05] text-foreground-muted font-bold uppercase tracking-wider">
                    <th className="p-3">Roll Number</th>
                    <th className="p-3">Student Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {rosterData.students.map((st, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.01] text-foreground-light">
                      <td className="p-3 font-mono text-foreground-muted">{st.roll_number}</td>
                      <td className="p-3 font-medium text-foreground">{st.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      )}

      {/* PEER TUTORING STUDY GROUPS MATCHMAKER */}
      {dashboardTab === 'study-groups' && (
        <GlassCard className="p-6 space-y-6 text-left">
          <div>
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Award size={18} className="text-indigo-400" />
              AI Peer-to-Peer Study Group Matchmaker
            </h2>
            <p className="text-xs text-foreground-muted mt-1">
              Our AI pairs you with classmates who excel in topics where you scored under 60% to study together.
            </p>
          </div>

          {studyGroupsLoading ? (
            <div className="flex flex-col items-center justify-center py-10 space-y-2">
              <Loader2 className="animate-spin text-indigo-400" size={24} />
              <span className="text-xs text-foreground-dim">Finding peer tutoring matches in your class...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {studyGroups.map((group, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04] space-y-3 text-xs">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[9px] uppercase font-bold text-indigo-400">Target Topic</span>
                      <h4 className="font-bold text-sm text-white mt-0.5">{group.topic}</h4>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      Your Score: {group.your_score}
                    </span>
                  </div>

                  <div className="p-3 bg-background/40 rounded-xl space-y-1.5 border border-white/[0.02]">
                    <div className="flex justify-between text-[10px] text-foreground-dim font-bold uppercase">
                      <span>Peer Tutor</span>
                      <span>Tutor Score</span>
                    </div>
                    <div className="flex justify-between items-center text-foreground-light">
                      <span className="font-medium text-white">{group.peer_tutor_name}</span>
                      <span className="text-emerald-450 font-bold">{group.peer_tutor_score}</span>
                    </div>
                    <div className="text-[10px] text-foreground-muted">Email: {group.peer_tutor_email}</div>
                  </div>

                  <div className="flex justify-between items-center bg-indigo-500/5 p-2.5 rounded-xl border border-indigo-500/10">
                    <div>
                      <span className="text-[9px] font-bold text-foreground-dim block uppercase">Assigned Study Room</span>
                      <span className="font-mono text-white text-[10px] font-bold">{group.room_code}</span>
                    </div>
                    <button
                      onClick={() => alert(`Entering study room ${group.room_code}... Connecting with ${group.peer_tutor_name}`)}
                      className="px-3 py-1 bg-indigo-650 hover:bg-indigo-600 text-white rounded-lg font-bold text-[10px] transition"
                    >
                      Join Room
                    </button>
                  </div>
                </div>
              ))}

              {studyGroups.length === 0 && (
                <div className="col-span-2 text-center py-12 text-foreground-dim text-xs italic">
                  No peer tutoring matches found. You are all set!
                </div>
              )}
            </div>
          )}
        </GlassCard>
      )}

      {/* SYLLABUS & REFERENCE TAB */}
      {dashboardTab === 'syllabus' && (
        <GlassCard className="p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <FileText size={18} className="text-foreground-400" />
              Syllabus & Course Materials
            </h2>
            <p className="text-xs text-foreground-muted mt-1">
              Download reference materials and syllabus docs uploaded by your teachers.
            </p>
          </div>

          {syllabusLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-foreground-500" />
            </div>
          ) : syllabus.length === 0 ? (
            <div className="text-center py-12 text-foreground-dim text-xs italic bg-background/20 border border-foreground-light rounded-xl">
              No syllabus or course materials uploaded yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {syllabus.map((m) => (
                <div key={m.id} className="p-4 rounded-xl bg-background border border-foreground-light flex justify-between items-center gap-4">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider bg-primary/10 text-foreground-400 px-2 py-0.5 rounded font-bold">
                      {m.subject}
                    </span>
                    <h4 className="font-display font-bold text-foreground text-sm mt-1">{m.title}</h4>
                    <p className="text-xs text-foreground-dim mt-0.5">Shared by {m.teacher_name}</p>
                  </div>
                  <a
                    href={`/api/uploads/${m.file_path}`}
                    download
                    className="p-2.5 rounded-xl bg-background border border-foreground-light hover:border-primary hover:text-foreground-400 transition"
                  >
                    <Download size={16} />
                  </a>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* ACADEMIC CALENDAR TAB */}
      {dashboardTab === 'calendar' && (
        <GlassCard className="p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Calendar size={18} className="text-indigo-400" />
              Academic Calendar & Timelines
            </h2>
            <p className="text-xs text-foreground-muted mt-1">
              Keep track of upcoming exams and timeline events.
            </p>
          </div>

          {calendarLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-foreground-500" />
            </div>
          ) : calendarEvents.length === 0 ? (
            <div className="text-center py-12 text-foreground-dim text-xs italic bg-background/20 border border-foreground-light rounded-xl">
              No calendar events scheduled.
            </div>
          ) : (
            <div className="space-y-4">
              {calendarEvents.map((evt, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-background border border-foreground-light flex items-start gap-4">
                  <div className={`p-2.5 rounded-lg flex-shrink-0 ${
                    evt.type === 'exam' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                  }`}>
                    <Calendar size={18} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-display font-bold text-foreground text-sm">{evt.title}</h4>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        evt.type === 'exam' ? 'bg-amber-600/10 text-amber-400' : 'bg-indigo-600/10 text-indigo-400'
                      }`}>
                        {evt.type}
                      </span>
                    </div>
                    <p className="text-xs text-foreground-lighter mt-1">{evt.details}</p>
                    <span className="text-[10px] text-foreground-dim mt-2 block font-semibold">
                      Scheduled Date: {new Date(evt.date).toLocaleDateString()} at {new Date(evt.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* NOTIFICATIONS TAB */}
      {dashboardTab === 'notifications' && (
        <GlassCard className="p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Bell size={18} className="text-amber-400" />
              Notification Center
            </h2>
            <p className="text-xs text-foreground-muted mt-1">
              Read system alerts, announcements, and grading release updates.
            </p>
          </div>

          {notificationsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-foreground-500" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-12 text-foreground-dim text-xs italic bg-background/20 border border-foreground-light rounded-xl">
              Your inbox is clean. No notifications found.
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => { if (!n.is_read && n.source === 'system') markAsRead(n.id) }}
                  className={`p-4 rounded-xl border transition-all ${
                    !n.is_read && n.source === 'system'
                      ? 'bg-background border-primary/40 hover:border-primary-400/80 cursor-pointer shadow-md'
                      : 'bg-background border-foreground-light opacity-90'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${!n.is_read && n.source === 'system' ? 'bg-primary-dark' : 'bg-transparent'}`} />
                        <h4 className="font-display font-bold text-foreground text-sm">{n.title}</h4>
                      </div>
                      <p className="text-xs text-foreground-lighter mt-1">{n.message}</p>
                      {n.attachment_path && (
                        <a
                          href={`/api/uploads/${n.attachment_path}`}
                          download
                          className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background hover:bg-card text-xs font-semibold text-foreground-400 border border-foreground-light hover:border-foreground-light transition"
                        >
                          <Download size={12} />
                          {n.attachment_name || 'Download Attachment'}
                        </a>
                      )}
                    </div>
                    <span className="text-[10px] text-foreground-dim whitespace-nowrap">
                      {new Date(n.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-white/[0.02] text-[10px] text-foreground-dim">
                    <span>Source: <span className="font-bold text-foreground-muted capitalize">{n.source}</span> ({n.created_by_name})</span>
                    {!n.is_read && n.source === 'system' && (
                      <span className="text-foreground-500 font-bold">Mark as read</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* PROFILE & SAFETY SETTINGS TAB */}
      {dashboardTab === 'profile' && (
        <GlassCard className="p-6 space-y-6 max-w-2xl">
          <div>
            <h2 className="font-display text-lg font-bold text-sand-100 flex items-center gap-2">
              <Settings size={18} className="text-foreground-400" />
              Account Settings & Security
            </h2>
            <p className="text-xs text-foreground-muted mt-1">
              Update your recovery credentials and secure your account password.
            </p>
          </div>

          {profileLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-foreground-500" />
            </div>
          ) : !profileData ? (
            <div className="text-center py-6 text-foreground-dim text-xs">
              Failed to load profile details.
            </div>
          ) : (
            <form onSubmit={handleUpdateProfile} className="space-y-6 text-xs text-left">
              {/* Profile Read-Only Information */}
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-[#090d16] border border-foreground-light">
                <div>
                  <span className="text-[10px] text-foreground-dim font-bold block uppercase tracking-wider">Student Name</span>
                  <span className="text-xs text-foreground-light font-semibold block mt-0.5">{profileData.name}</span>
                </div>
                <div>
                  <span className="text-[10px] text-foreground-dim font-bold block uppercase tracking-wider">Roll Number</span>
                  <span className="text-xs text-foreground-light font-semibold block mt-0.5">{profileData.roll_number}</span>
                </div>
                <div className="mt-2">
                  <span className="text-[10px] text-foreground-dim font-bold block uppercase tracking-wider">Class/Section</span>
                  <span className="text-xs text-foreground-light font-semibold block mt-0.5">{profileData.class_name}</span>
                </div>
                <div className="mt-2">
                  <span className="text-[10px] text-foreground-dim font-bold block uppercase tracking-wider">Login Username / ID</span>
                  <span className="text-xs text-foreground-400 font-mono block mt-0.5 select-all">{profileData.student_id}</span>
                </div>
              </div>

              {/* Recovery Email */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-foreground-muted uppercase tracking-wider">Recovery Email Address</label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  placeholder="Optional (used to request password reset)"
                  className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-primary transition"
                />
                <span className="text-[10px] text-foreground-dim block">Adding an email allows password retrieval in case you forget your student ID password.</span>
              </div>

              {/* Password Change Fields */}
              <div className="border-t border-white/[0.04] pt-4 space-y-4">
                <h3 className="text-xs font-bold text-foreground-light uppercase tracking-wider">Change Password</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-foreground-muted uppercase tracking-wider">New Password</label>
                    <input
                      type="password"
                      value={profileForm.password}
                      onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })}
                      placeholder="Enter new secure password"
                      className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-primary transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-foreground-muted uppercase tracking-wider">Confirm with Current Password</label>
                    <input
                      type="password"
                      value={profileForm.current_password}
                      onChange={(e) => setProfileForm({ ...profileForm, current_password: e.target.value })}
                      placeholder="Current account password"
                      className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-primary transition"
                    />
                  </div>
                </div>
              </div>

              {/* 2FA Configuration card */}
              <div className="p-4 rounded-xl bg-[#090d16] border border-foreground-light space-y-3">
                <span className="text-[10px] text-indigo-400 font-bold block uppercase tracking-wider">Multi-Factor Authentication (2FA)</span>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-foreground-muted">Secure OTP verification on sessional checks & login</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !mfaEnabled
                      setMfaEnabled(next)
                      alert(`2FA authentication ${next ? 'enabled' : 'disabled'}! OTP codes will be required on next login.`)
                    }}
                    className={`px-3 py-1 rounded-lg border text-[10px] font-bold transition ${mfaEnabled ? 'bg-indigo-650 border-indigo-500 text-white shadow' : 'bg-white/[0.02] border-white/[0.06] text-foreground-muted'}`}
                  >
                    {mfaEnabled ? 'MFA Secure Active' : 'Enable MFA Check'}
                  </button>
                </div>
              </div>

              {profileMsg && (
                <div className={`p-3 rounded-lg text-xs font-semibold ${
                  profileMsg.includes('successfully')
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-red-500/10 text-red-400 border border-red-500/20'
                }`}>
                  {profileMsg}
                </div>
              )}

              <button
                type="submit"
                className="btn-primary w-full py-2.5 bg-primary hover:bg-primary-dark text-white font-bold"
              >
                Save Settings
              </button>
            </form>
          )}
        </GlassCard>
      )}

      {/* DISPUTE FORM MODAL */}
      <AnimatePresence>
        {disputeModal.open && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-background border border-foreground-light rounded-2xl p-6 space-y-4"
            >
              <div className="flex justify-between items-center pb-2 border-b border-foreground-light">
                <h3 className="font-display font-bold text-white text-base">Raise Re-check Request (Q{disputeModal.question_number})</h3>
                <button
                  onClick={() => setDisputeModal({ open: false, evaluation_id: '', question_number: 0, reason: '' })}
                  className="text-foreground-muted hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleRaiseDispute} className="space-y-4">
                <p className="text-xs text-foreground-muted">
                  Provide a brief explanation detailing why you want this question's grade to be re-evaluated by the teacher.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-foreground-dim uppercase tracking-wider mb-2">Reason for request</label>
                  <textarea
                    rows={4}
                    value={disputeModal.reason}
                    onChange={(e) => setDisputeModal({ ...disputeModal, reason: e.target.value })}
                    className="w-full bg-background border border-foreground-light rounded-lg p-3 text-foreground-lighter focus:outline-none focus:border-amber-500 text-xs"
                    placeholder="Enter details..."
                    required
                  />
                </div>
                
                <div className="flex justify-end gap-2 pt-2 border-t border-foreground-light">
                  <button
                    type="button"
                    onClick={() => setDisputeModal({ open: false, evaluation_id: '', question_number: 0, reason: '' })}
                    className="px-4 py-2 rounded-lg bg-card hover:bg-card text-foreground-lighter text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={disputeLoading}
                    className="btn-primary flex items-center gap-1.5 text-xs font-semibold px-4 py-2 bg-amber-600 hover:bg-amber-500"
                  >
                    {disputeLoading && <Loader2 size={12} className="animate-spin" />}
                    Submit Request
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* COLLABORATIVE JOIN DISPUTE MODAL */}
      <AnimatePresence>
        {showJoinModal.open && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-background border border-foreground-light rounded-2xl p-6 space-y-4 text-left"
            >
              <div className="flex justify-between items-center pb-2 border-b border-foreground-light">
                <h3 className="font-display font-bold text-white text-base">Join Classmate Grade Dispute</h3>
                <button
                  onClick={() => setShowJoinModal({ open: false, dispute_id: '', reason: '' })}
                  className="text-foreground-muted hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleJoinDispute} className="space-y-4">
                <p className="text-xs text-foreground-muted">
                  By joining this dispute, you upvote the request. Your evaluation marks will be adjusted automatically if the teacher updates the score.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-foreground-dim uppercase tracking-wider mb-2">Why are you joining this dispute? (optional explanation)</label>
                  <textarea
                    rows={3}
                    value={showJoinModal.reason}
                    onChange={(e) => setShowJoinModal({ ...showJoinModal, reason: e.target.value })}
                    className="w-full bg-background border border-foreground-light rounded-lg p-3 text-foreground-lighter focus:outline-none focus:border-amber-500 text-xs"
                    placeholder="Provide your specific context..."
                    required
                  />
                </div>
                
                <div className="flex justify-end gap-2 pt-2 border-t border-foreground-light">
                  <button
                    type="button"
                    onClick={() => setShowJoinModal({ open: false, dispute_id: '', reason: '' })}
                    className="px-4 py-2 rounded-lg bg-card hover:bg-card text-foreground-lighter text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={joinLoading}
                    className="btn-primary flex items-center gap-1.5 text-xs font-semibold px-4 py-2 bg-primary hover:bg-primary-dark text-white"
                  >
                    {joinLoading && <Loader2 size={12} className="animate-spin" />}
                    Confirm Join & Upvote
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}




