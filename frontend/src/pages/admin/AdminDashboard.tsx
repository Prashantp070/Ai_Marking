import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '../../services/api'
import GlassCard from '../../components/ui/GlassCard'
import AnimatedCounter from '../../components/ui/AnimatedCounter'
import {
  Users,
  FileText,
  CheckCircle,
  Clock,
  BarChart3,
  Plus,
  BookOpen,
  Loader2,
  Upload,
  AlertTriangle,
  Scale,
  Settings,
  Database,
  Check,
  X,
  FileSpreadsheet,
  Save,
  GraduationCap,
  Unlock,
  Trash2,
  Edit2,
  Key,
  Download,
  UserPlus,
  ShieldAlert,
  Award
} from 'lucide-react'

interface Teacher {
  teacher_id: string
  name: string
  email: string
  subject: string
  employee_id: string
}

interface Subject {
  id: string
  name: string
  code: string | null
}

interface Dispute {
  id: string
  evaluation_id: string
  question_number: number
  raised_by: string
  reason: string
  status: string
  student_name: string
  created_at: string
}

interface AIUsageToday {
  gemini: number
  groq: number
  local: number
  gemini_limit: number
  groq_limit: number
}

interface AIUsageHistory {
  date: string
  gemini: number
  groq: number
  local: number
}

const statCards = [
  { key: 'total_answer_sheets', label: 'Total Answer Sheets', icon: FileText, style: 'stat-icon-terracotta' },
  { key: 'evaluated', label: 'Evaluated', icon: CheckCircle, style: 'stat-icon-sage' },
  { key: 'pending', label: 'Pending', icon: Clock, style: 'stat-icon-honey' },
  { key: 'average_marks', label: 'Avg Marks', icon: BarChart3, style: 'stat-icon-rose' },
  { key: 'total_teachers', label: 'Teachers', icon: Users, style: 'stat-icon-terracotta' },
] as const

export default function AdminDashboard() {
  const location = useLocation()
  const navigate = useNavigate()
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [reports, setReports] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'teachers' | 'subjects' | 'reports' | 'disputes' | 'system-config' | 'classes' | 'audits' | 'cybersecurity'>('teachers')
  const [discrepancies, setDiscrepancies] = useState<any[]>([])

  // Selection states for bulk subject assignment
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([])
  const [bulkSubjectName, setBulkSubjectName] = useState('')

  // AI Cost/Usage Monitoring states
  const [usageToday, setUsageToday] = useState<AIUsageToday | null>(null)
  const [usageHistory, setUsageHistory] = useState<AIUsageHistory[]>([])

  // Disputes states
  const [disputes, setDisputes] = useState<Dispute[]>([])
  const [disputeFilter, setDisputeFilter] = useState<string>('open')
  const [resolvingDisputeId, setResolvingDisputeId] = useState<string | null>(null)
  const [disputeNotes, setDisputeNotes] = useState('')
  const [disputeOverrideMarks, setDisputeOverrideMarks] = useState('')

  // System Configuration states
  const [systemConfig, setSystemConfig] = useState({
    default_grading_strictness: 'medium',
    plagiarism_similarity_threshold: 0.35,
    voice_evaluation_enabled: true,
    plagiarism_detection_enabled: true,
    max_failed_attempts: 5,
    peer_evaluation_enabled: true,
    gamified_quizzes_enabled: true,
    parent_portal_enabled: true,
    audio_notes_enabled: true,
    blueprint_generator_enabled: true,
    remedial_planner_enabled: true,
    plagiarism_min_words: 10,
    plagiarism_exclude_quotes: true
  })
  const [lastBackupTime, setLastBackupTime] = useState<string | null>(null)
  const [savingConfig, setSavingConfig] = useState(false)
  const [backingUp, setBackingUp] = useState(false)

  // Classes and Roster states for Admin
  const [adminClasses, setAdminClasses] = useState<any[]>([])
  const [adminSelectedClass, setAdminSelectedClass] = useState<string | null>(null)
  const [adminClassRoster, setAdminClassRoster] = useState<any[]>([])
  const [adminRosterLoading, setAdminRosterLoading] = useState(false)
  const [adminClassSearchQuery, setAdminClassSearchQuery] = useState('')
  const [adminShowClassModal, setAdminShowClassModal] = useState(false)
  const [adminNewClassName, setAdminNewClassName] = useState('')
  const [adminCreatingClass, setAdminCreatingClass] = useState(false)
  const [adminShowStudentModal, setAdminShowStudentModal] = useState(false)
  const [adminStudentForm, setAdminStudentForm] = useState({ name: '', roll_number: '', email: '' })
  const [adminAddingStudent, setAdminAddingStudent] = useState(false)
  const [adminCreatedStudentCredentials, setAdminCreatedStudentCredentials] = useState<any | null>(null)
  const [adminEditingStudentId, setAdminEditingStudentId] = useState<string | null>(null)
  const [adminEditStudentForm, setAdminEditStudentForm] = useState({ name: '', roll_number: '' })
  const [adminUpdatingStudent, setAdminUpdatingStudent] = useState(false)
  const [adminShowBulkModal, setAdminShowBulkModal] = useState(false)
  const [adminBulkFile, setAdminBulkFile] = useState<File | null>(null)
  const [adminBulkUploading, setAdminBulkUploading] = useState(false)
  const [adminBulkResult, setAdminBulkResult] = useState<any | null>(null)
  const [adminResetCredentials, setAdminResetCredentials] = useState<any | null>(null)

  // CSV Bulk Onboarding states
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [bulkFile, setBulkFile] = useState<File | null>(null)
  const [bulkPreview, setBulkPreview] = useState<any[]>([])
  const [bulkUploading, setBulkUploading] = useState(false)
  const [bulkErrors, setBulkErrors] = useState<string[]>([])

  useEffect(() => {
    if (location.pathname.endsWith('/reports')) {
      setActiveTab('reports')
    } else if (location.pathname.endsWith('/teachers')) {
      setActiveTab('teachers')
    } else if (location.pathname.endsWith('/classes')) {
      setActiveTab('classes')
    } else if (location.pathname.endsWith('/audits')) {
      setActiveTab('audits')
    } else if (location.pathname.endsWith('/cybersecurity')) {
      setActiveTab('cybersecurity')
    } else {
      // Default fallback
      setActiveTab('teachers')
    }
  }, [location.pathname])

  const handleTabChange = (tab: typeof activeTab) => {
    setActiveTab(tab)
    if (tab === 'reports') {
      navigate('/admin/reports')
    } else if (tab === 'teachers') {
      navigate('/admin/teachers')
    } else if (tab === 'classes') {
      navigate('/admin/classes')
    } else if (tab === 'audits') {
      navigate('/admin/audits')
    } else if (tab === 'cybersecurity') {
      navigate('/admin/cybersecurity')
    } else {
      navigate('/admin')
    }
  }

  const [showTeacherModal, setShowTeacherModal] = useState(false)
  const [showSubjectModal, setShowSubjectModal] = useState(false)
  const [teacherForm, setTeacherForm] = useState({
    name: '',
    email: '',
    subject: '',
    employee_id: '',
    password: '',
  })
  const [subjectForm, setSubjectForm] = useState({ name: '', code: '', description: '' })

  useEffect(() => {
    loadData()
  }, [activeTab, disputeFilter])

  const loadData = async () => {
    setLoading(true)
    try {
      const [tRes, sRes, rRes] = await Promise.all([
        api.get('/api/admin/teachers'),
        api.get('/api/admin/subjects'),
        api.get('/api/admin/reports'),
      ])
      setTeachers(tRes.data)
      setSubjects(sRes.data)
      setReports(rRes.data)

      if (activeTab === 'reports') {
        const usageRes = await api.get('/api/admin/ai-usage')
        setUsageToday(usageRes.data.today)
        setUsageHistory(usageRes.data.history)
      } else if (activeTab === 'disputes') {
        const disputesRes = await api.get('/api/evaluations/disputes/list', {
          params: { status: disputeFilter || undefined }
        })
        setDisputes(disputesRes.data)
      } else if (activeTab === 'system-config') {
        const configRes = await api.get('/api/admin/system-config')
        setSystemConfig(configRes.data)
      } else if (activeTab === 'classes') {
        const classesRes = await api.get('/api/teacher/classes')
        setAdminClasses(classesRes.data.classes || [])
        if (classesRes.data.classes && classesRes.data.classes.length > 0 && !adminSelectedClass) {
          setAdminSelectedClass(classesRes.data.classes[0])
        }
      } else if (activeTab === 'audits') {
        const auditsRes = await api.get('/api/admin/analytics/discrepancies')
        setDiscrepancies(auditsRes.data || [])
      }
    } catch (err) {
      console.error(err)
      setReports({})
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (adminSelectedClass) {
      loadAdminRoster(adminSelectedClass)
    } else {
      setAdminClassRoster([])
    }
  }, [adminSelectedClass])

  const loadAdminRoster = async (className: string) => {
    setAdminRosterLoading(true)
    try {
      const res = await api.get(`/api/teacher/classes/${className}/roster`)
      setAdminClassRoster(res.data)
    } catch (err) {
      console.error('Failed to load class roster')
    } finally {
      setAdminRosterLoading(false)
    }
  }

  // Admin Classes roster handlers
  const handleAdminCreateClass = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!adminNewClassName.trim()) return
    setAdminCreatingClass(true)
    try {
      await api.post('/api/teacher/classes', { class_name: adminNewClassName.trim() })
      setAdminShowClassModal(false)
      setAdminNewClassName('')
      loadData()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create class')
    } finally {
      setAdminCreatingClass(false)
    }
  }

  const handleAdminAddStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!adminSelectedClass || !adminStudentForm.name.trim() || !adminStudentForm.roll_number.trim()) return
    setAdminAddingStudent(true)
    setAdminCreatedStudentCredentials(null)
    try {
      const res = await api.post(`/api/teacher/classes/${adminSelectedClass}/students`, {
        name: adminStudentForm.name.trim(),
        roll_number: adminStudentForm.roll_number.trim(),
        email: adminStudentForm.email.trim() || undefined
      })
      setAdminCreatedStudentCredentials(res.data)
      setAdminStudentForm({ name: '', roll_number: '', email: '' })
      loadAdminRoster(adminSelectedClass)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to add student')
    } finally {
      setAdminAddingStudent(false)
    }
  }

  const handleAdminBulkUpload = async () => {
    if (!adminSelectedClass || !adminBulkFile) return
    setAdminBulkUploading(true)
    setAdminBulkResult(null)
    const formData = new FormData()
    formData.append('file', adminBulkFile)
    try {
      const res = await api.post(`/api/teacher/classes/${adminSelectedClass}/students/bulk`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setAdminBulkResult(res.data)
      loadAdminRoster(adminSelectedClass)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to bulk import students')
    } finally {
      setAdminBulkUploading(false)
    }
  }

  const handleAdminEditStudent = (s: any) => {
    setAdminEditingStudentId(s.id)
    setAdminEditStudentForm({ name: s.name, roll_number: s.roll_number })
  }

  const handleAdminUpdateStudent = async (studentId: string) => {
    if (!adminSelectedClass) return
    setAdminUpdatingStudent(true)
    try {
      await api.put(`/api/teacher/students/${studentId}`, adminEditStudentForm)
      setAdminEditingStudentId(null)
      loadAdminRoster(adminSelectedClass)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update student')
    } finally {
      setAdminUpdatingStudent(false)
    }
  }

  const handleAdminDeactivateStudent = async (studentId: string) => {
    if (!window.confirm('Are you sure you want to deactivate this student account? Historical evaluation records will be preserved.')) return
    if (!adminSelectedClass) return
    try {
      await api.delete(`/api/teacher/students/${studentId}`)
      loadAdminRoster(adminSelectedClass)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to deactivate student')
    }
  }

  const handleAdminResetPassword = async (studentId: string) => {
    if (!window.confirm('Reset this student\'s password to a new default? This forces change on next login.')) return
    setAdminResetCredentials(null)
    try {
      const res = await api.post(`/api/teacher/students/${studentId}/reset-password`)
      setAdminResetCredentials(res.data)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to reset password')
    }
  }

  const handleAdminUnlockStudent = async (studentId: string) => {
    if (!adminSelectedClass) return
    try {
      await api.post(`/api/teacher/students/${studentId}/unlock`)
      alert('Student account unlocked successfully!')
      loadAdminRoster(adminSelectedClass)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to unlock student')
    }
  }

  const handleAdminExportRoster = async () => {
    if (!adminSelectedClass) return
    try {
      const res = await api.post(`/api/teacher/classes/${adminSelectedClass}/export-roster-pdf`, {}, {
        responseType: 'blob'
      })
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const link = document.createElement('a')
      link.href = window.URL.createObjectURL(blob)
      link.download = `roster_${adminSelectedClass}.pdf`
      link.click()
    } catch (err) {
      alert('Failed to export roster PDF. Make sure you have students added.')
    }
  }

  const createTeacher = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.post('/api/admin/teachers', teacherForm)
      setShowTeacherModal(false)
      setTeacherForm({ name: '', email: '', subject: '', employee_id: '', password: '' })
      loadData()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create teacher')
    }
  }

  const createSubject = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.post('/api/admin/subjects', subjectForm)
      setShowSubjectModal(false)
      setSubjectForm({ name: '', code: '', description: '' })
      loadData()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to add subject')
    }
  }

  // Bulk subject assign handler
  const handleBulkSubjectAssign = async () => {
    if (selectedTeacherIds.length === 0 || !bulkSubjectName) return
    try {
      await api.post('/api/admin/teachers/bulk-assign-subject', {
        teacher_ids: selectedTeacherIds,
        subject: bulkSubjectName,
        action: 'assign'
      })
      alert('Subjects assigned successfully!')
      setSelectedTeacherIds([])
      setBulkSubjectName('')
      loadData()
    } catch (err) {
      alert('Failed bulk assignment')
    }
  }

  // CSV file change handler
  const handleCSVChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setBulkFile(file)
      
      // Basic parser for quick preview
      const reader = new FileReader()
      reader.onload = (event) => {
        const text = event.target?.result as string
        const lines = text.split('\n').map(l => l.split(','))
        if (lines.length > 1) {
          const previewRows = lines.slice(1, 6).map(row => ({
            name: row[0],
            email: row[1],
            subject: row[2] || 'General',
            emp_id: row[3] || 'Auto'
          })).filter(r => r.name && r.email)
          setBulkPreview(previewRows)
        }
      }
      reader.readAsText(file)
    }
  }

  const executeBulkUpload = async () => {
    if (!bulkFile) return
    setBulkUploading(true)
    setBulkErrors([])
    const formData = new FormData()
    formData.append('file', bulkFile)
    try {
      const res = await api.post('/api/admin/teachers/bulk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      alert(`Bulk Onboard Completed! Success: ${res.data.success_count}, Failed: ${res.data.failed_count}`)
      if (res.data.errors?.length > 0) {
        setBulkErrors(res.data.errors)
      } else {
        setShowBulkModal(false)
        setBulkFile(null)
        setBulkPreview([])
        loadData()
      }
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed CSV upload')
    } finally {
      setBulkUploading(false)
    }
  }

  // Dispute resolution handler
  const handleResolveDispute = async (disputeId: string) => {
    if (!disputeNotes.trim()) {
      alert('Resolution notes are required')
      return
    }
    try {
      await api.put(`/api/evaluations/disputes/${disputeId}/resolve`, {
        resolution_notes: disputeNotes,
        override_marks: disputeOverrideMarks ? parseFloat(disputeOverrideMarks) : undefined
      })
      alert('Dispute resolved successfully!')
      setResolvingDisputeId(null)
      setDisputeNotes('')
      setDisputeOverrideMarks('')
      loadData()
    } catch (err) {
      alert('Failed resolving dispute')
    }
  }

  // System config save handler
  const handleSaveConfig = async () => {
    setSavingConfig(true)
    try {
      await api.put('/api/admin/system-config', systemConfig)
      alert('Global configuration saved successfully!')
    } catch (err) {
      alert('Failed saving config')
    } finally {
      setSavingConfig(false)
    }
  }

  // Backup trigger
  const handleTriggerBackup = async () => {
    setBackingUp(true)
    try {
      const res = await api.post('/api/admin/backup')
      setLastBackupTime(new Date(res.data.last_backup_time).toLocaleString())
      alert('Database backup completed successfully!')
    } catch (err) {
      alert('Failed to trigger database backup.')
    } finally {
      setBackingUp(false)
    }
  }

  const toggleTeacherSelect = (teacherId: string) => {
    if (selectedTeacherIds.includes(teacherId)) {
      setSelectedTeacherIds(selectedTeacherIds.filter(id => id !== teacherId))
    } else {
      setSelectedTeacherIds([...selectedTeacherIds, teacherId])
    }
  }

  const toggleAllTeachers = () => {
    if (selectedTeacherIds.length === teachers.length) {
      setSelectedTeacherIds([])
    } else {
      setSelectedTeacherIds(teachers.map(t => t.teacher_id))
    }
  }

  if (loading && teachers.length === 0 && subjects.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={40} className="animate-spin text-foreground-400" />
      </div>
    )
  }

  return (
    <div className="space-y-8 text-left animate-fade-in">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-3xl font-bold text-sand-100">Admin Portal</h1>
        <p className="text-sand-500 mt-1 font-medium">Configure grading parameters, audit AI usage logs, and onboarding systems.</p>
      </motion.div>

      {/* STATS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((stat, i) => {
          const Icon = stat.icon
          return (
            <GlassCard key={stat.key} delay={i * 0.08} className="p-5 border border-white/[0.04] bg-brand-surface/30">
              <div className="flex items-center gap-3">
                <motion.div className={stat.style} whileHover={{ rotate: [0, -10, 10, 0] }} transition={{ duration: 0.4 }}>
                  <Icon size={22} />
                </motion.div>
                <div>
                  <p className="text-sand-500 text-xs font-semibold uppercase tracking-wider">{stat.label}</p>
                  <p className="text-xl font-bold text-sand-100 mt-1">
                    <AnimatedCounter value={reports[stat.key] ?? 0} decimals={stat.key === 'average_marks' ? 1 : 0} />
                  </p>
                </div>
              </div>
            </GlassCard>
          )
        })}
      </div>

      <GlassCard delay={0.4} className="border border-white/[0.06] bg-brand-surface/40 p-6 rounded-2xl">
        {/* TABS HEADER */}
        <div className="flex flex-wrap gap-2 mb-6 border-b border-white/[0.04] pb-4">
          {([
            { id: 'teachers', label: 'Teachers', icon: Users },
            { id: 'subjects', label: 'Subjects', icon: BookOpen },
            { id: 'classes', label: 'Classes & Rosters', icon: GraduationCap },
            { id: 'reports', label: 'AI Cost & Usage', icon: BarChart3 },
            { id: 'disputes', label: 'Disputes Queue', icon: Scale },
            { id: 'audits', label: 'Dean Audit Panel', icon: AlertTriangle },
            { id: 'enterprise-audits', label: 'Executive Audits 💎', icon: Award },
            { id: 'system-config', label: 'System Settings', icon: Settings },
            { id: 'cybersecurity', label: '🔐 Cybersecurity', icon: ShieldAlert }
          ] as const).map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold transition duration-200 ${
                  activeTab === tab.id
                    ? 'bg-primary text-white shadow-lg shadow-primary-950/20'
                    : 'bg-card/40 text-foreground-muted hover:bg-card hover:text-white'
                }`}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            )
          })}
        </div>

        <AnimatePresence mode="wait">
          {/* TEACHERS TAB */}
          {activeTab === 'teachers' && (
            <motion.div key="teachers" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <h2 className="font-display text-lg font-semibold text-sand-100">Registered Evaluators</h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowBulkModal(true)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-card hover:bg-card text-foreground-light text-xs font-semibold border border-foreground-light/50 transition"
                  >
                    <Upload size={14} />
                    Bulk Onboard CSV
                  </button>
                  <button
                    onClick={() => setShowTeacherModal(true)}
                    className="btn-primary flex items-center gap-1.5 text-xs font-semibold px-3 py-2"
                  >
                    <Plus size={14} />
                    Add Teacher
                  </button>
                </div>
              </div>

              {/* Bulk Subject Assign Bar */}
              {selectedTeacherIds.length > 0 && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-xl bg-primary-950/10 border border-primary/10 flex flex-wrap justify-between items-center gap-3">
                  <span className="text-xs text-foreground-300 font-semibold">{selectedTeacherIds.length} teachers selected</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Enter subject name..."
                      value={bulkSubjectName}
                      onChange={(e) => setBulkSubjectName(e.target.value)}
                      className="bg-background border border-foreground-light rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-500 w-44 focus:outline-none"
                    />
                    <button
                      onClick={handleBulkSubjectAssign}
                      className="px-3.5 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-bold transition"
                    >
                      Assign Subject
                    </button>
                  </div>
                </motion.div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-sand-500 text-left">
                      <th className="py-3 pr-2">
                        <input
                          type="checkbox"
                          checked={selectedTeacherIds.length === teachers.length && teachers.length > 0}
                          onChange={toggleAllTeachers}
                          className="rounded bg-background border-foreground-light text-foreground-500 focus:ring-0"
                        />
                      </th>
                      <th className="py-3 font-semibold">Name</th>
                      <th className="py-3 font-semibold">Email</th>
                      <th className="py-3 font-semibold">Subject Category</th>
                      <th className="py-3 font-semibold">Employee ID</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teachers.map((t) => (
                      <tr key={t.teacher_id} className="border-b border-white/[0.05] hover:bg-white/[0.01]">
                        <td className="py-3 pr-2">
                          <input
                            type="checkbox"
                            checked={selectedTeacherIds.includes(t.teacher_id)}
                            onChange={() => toggleTeacherSelect(t.teacher_id)}
                            className="rounded bg-background border-foreground-light text-foreground-500 focus:ring-0"
                          />
                        </td>
                        <td className="py-3 text-sand-100 font-medium">{t.name}</td>
                        <td className="py-3 text-sand-400">{t.email}</td>
                        <td className="py-3 text-sand-400">{t.subject}</td>
                        <td className="py-3 text-sand-400">{t.employee_id}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* SUBJECTS TAB */}
          {activeTab === 'subjects' && (
            <motion.div key="subjects" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="font-display text-lg font-semibold text-sand-100">Course Subjects</h2>
                <button
                  onClick={() => setShowSubjectModal(true)}
                  className="btn-primary flex items-center gap-1.5 text-xs font-semibold px-3 py-2"
                >
                  <Plus size={14} />
                  Add Subject
                </button>
              </div>
              <div className="grid gap-2">
                {subjects.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                    <div className="flex items-center gap-3">
                      <BookOpen size={18} className="text-foreground-400" />
                      <span className="text-sand-100 font-medium text-sm">{s.name}</span>
                      {s.code && <span className="text-sand-500 text-xs font-bold uppercase">({s.code})</span>}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* REPORTS & AI USAGE TAB */}
          {activeTab === 'reports' && (
            <motion.div key="reports" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-8">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                  <p className="text-sand-500 text-xs font-semibold uppercase tracking-wider">Average AI Accuracy</p>
                  <p className="text-3xl font-extrabold text-foreground-400 mt-1">
                    <AnimatedCounter value={(reports.average_ai_accuracy ?? 0.85) * 100} decimals={1} suffix="%" />
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                  <p className="text-sand-500 text-xs font-semibold uppercase tracking-wider">Evaluation Rate</p>
                  <p className="text-3xl font-extrabold text-emerald-400 mt-1">
                    <AnimatedCounter
                      value={
                        reports.total_answer_sheets
                          ? (reports.evaluated / reports.total_answer_sheets) * 100
                          : 0
                      }
                      decimals={1}
                      suffix="%"
                    />
                  </p>
                </div>
              </div>

              {/* AI Usage Limit Card */}
              {usageToday && (
                <div className="space-y-6">
                  <h3 className="font-semibold text-sand-300 text-sm uppercase tracking-wider border-b border-white/[0.03] pb-2">AI API Cost & Threshold Warnings</h3>

                  {/* Gemini Warnings */}
                  {usageToday.gemini >= usageToday.gemini_limit * 0.8 && (
                    <div className="p-4 rounded-xl border border-red-500/25 bg-red-950/20 text-red-300 text-xs flex items-start gap-2.5">
                      <AlertTriangle className="text-red-400 flex-shrink-0" size={18} />
                      <div>
                        <span className="font-bold">Gemini Limit Alert</span>
                        <p className="text-red-400/80 mt-0.5">Google Gemini API quota has crossed the 80% daily safety limit ({usageToday.gemini}/{usageToday.gemini_limit} calls).</p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Gemini Usage Progress */}
                    <div className="p-4 rounded-xl bg-[#090d16] border border-foreground-light space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-foreground-lighter">Google Gemini 2.5 Flash</span>
                        <span className="text-foreground-muted font-medium">{usageToday.gemini} / {usageToday.gemini_limit} calls</span>
                      </div>
                      <div className="w-full bg-background rounded-full h-2.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            usageToday.gemini >= usageToday.gemini_limit * 0.8 ? 'bg-red-500' : 'bg-primary-dark'
                          }`}
                          style={{ width: `${(usageToday.gemini / usageToday.gemini_limit) * 100}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-foreground-dim">Auto-configured daily limit safety threshold. Warning sent at 80% quota.</p>
                    </div>

                    {/* Groq Usage Progress */}
                    <div className="p-4 rounded-xl bg-[#090d16] border border-foreground-light space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-foreground-lighter">Groq API (Llama-3.1 fallback)</span>
                        <span className="text-foreground-muted font-medium">{usageToday.groq} / {usageToday.groq_limit} calls</span>
                      </div>
                      <div className="w-full bg-background rounded-full h-2.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            usageToday.groq >= usageToday.groq_limit * 0.8 ? 'bg-red-500' : 'bg-blue-500'
                          }`}
                          style={{ width: `${(usageToday.groq / usageToday.groq_limit) * 100}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-foreground-dim">Secondary API model failover provider logging.</p>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* DISPUTES QUEUE TAB */}
          {activeTab === 'disputes' && (
            <motion.div key="disputes" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              <div className="flex justify-between items-center flex-wrap gap-4">
                <h2 className="font-display text-lg font-semibold text-sand-100">Evaluations Dispute Queue</h2>
                <select
                  value={disputeFilter}
                  onChange={(e) => setDisputeFilter(e.target.value)}
                  className="input-field text-xs max-w-[150px]"
                >
                  <option value="open">Open Disputes</option>
                  <option value="resolved">Resolved Disputes</option>
                  <option value="">All Disputes</option>
                </select>
              </div>

              <div className="space-y-4">
                {disputes.map((d) => {
                  const isResolving = resolvingDisputeId === d.id
                  return (
                    <div key={d.id} className="p-4 rounded-xl bg-background border border-foreground-light space-y-4">
                      <div className="flex flex-wrap justify-between items-start gap-2 border-b border-white/[0.04] pb-2">
                        <div>
                          <span className="text-xs font-bold text-white">{d.student_name}</span>
                          <span className="mx-2 text-foreground-darker">•</span>
                          <span className="text-xs text-foreground-400 font-medium">Question {d.question_number}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[9px] uppercase font-bold ${
                          d.status === 'resolved' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                        }`}>
                          {d.status}
                        </span>
                      </div>

                      <p className="text-xs text-foreground-lighter">Reason: {d.reason}</p>

                      {isResolving ? (
                        <div className="p-3.5 rounded-lg bg-black/30 border border-white/[0.04] space-y-3">
                          <span className="text-[10px] font-semibold text-foreground-muted uppercase block">Resolve Dispute</span>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] text-foreground-dim mb-1">Resolution Explanation</label>
                              <input
                                type="text"
                                value={disputeNotes}
                                onChange={(e) => setDisputeNotes(e.target.value)}
                                className="w-full bg-background border border-foreground-light rounded px-2.5 py-1.5 text-xs text-white outline-none focus:border-primary"
                                placeholder="State why marks are adjusted or confirmed..."
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-foreground-dim mb-1">Override Marks (Optional)</label>
                              <input
                                type="number"
                                step="0.5"
                                value={disputeOverrideMarks}
                                onChange={(e) => setDisputeOverrideMarks(e.target.value)}
                                className="w-full bg-background border border-foreground-light rounded px-2.5 py-1.5 text-xs text-white outline-none focus:border-primary"
                                placeholder="Override score value..."
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-1.5 pt-1">
                            <button onClick={() => setResolvingDisputeId(null)} className="px-3 py-1.5 bg-card text-foreground-muted hover:text-white rounded text-xs">
                              Cancel
                            </button>
                            <button onClick={() => handleResolveDispute(d.id)} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold">
                              Approve Resolution
                            </button>
                          </div>
                        </div>
                      ) : (
                        d.status === 'open' && (
                          <button
                            onClick={() => {
                              setResolvingDisputeId(d.id)
                              setDisputeNotes('')
                              setDisputeOverrideMarks('')
                            }}
                            className="flex items-center gap-1 text-[10px] font-bold text-foreground-400 hover:text-foreground-300 transition"
                          >
                            Resolve Dispute
                          </button>
                        )
                      )}
                    </div>
                  )
                })}

                {disputes.length === 0 && (
                  <div className="text-center py-12 text-foreground-dim text-xs italic">
                    No disputes registered in this queue.
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* SYSTEM CONFIG TAB */}
          {activeTab === 'system-config' && (
            <motion.div key="system-config" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              <h2 className="font-display text-lg font-semibold text-sand-100">Global System Parameters</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-foreground-muted uppercase tracking-wider mb-2">Default Grading strictness</label>
                    <select
                      value={systemConfig.default_grading_strictness}
                      onChange={(e) => setSystemConfig({ ...systemConfig, default_grading_strictness: e.target.value })}
                      className="input-field text-xs w-full"
                    >
                      <option value="strict">Strict (AI demands keyword match)</option>
                      <option value="medium">Medium (Moderate partial scaling)</option>
                      <option value="lenient">Lenient (High partial scoring for concepts)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-foreground-muted uppercase tracking-wider mb-2">Plagiarism Similarity Threshold</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="0.10"
                        max="0.80"
                        step="0.05"
                        value={systemConfig.plagiarism_similarity_threshold}
                        onChange={(e) => setSystemConfig({ ...systemConfig, plagiarism_similarity_threshold: parseFloat(e.target.value) })}
                        className="w-full h-1.5 bg-background rounded-lg appearance-none cursor-pointer accent-primary-500"
                      />
                      <span className="text-xs font-bold text-white w-10 text-right">
                        {(systemConfig.plagiarism_similarity_threshold * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-foreground-muted uppercase tracking-wider mb-2">Plagiarism Min Word Exclusion Limit</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="5"
                        max="50"
                        step="5"
                        value={systemConfig.plagiarism_min_words || 10}
                        onChange={(e) => setSystemConfig({ ...systemConfig, plagiarism_min_words: parseInt(e.target.value) || 10 })}
                        className="w-full h-1.5 bg-background rounded-lg appearance-none cursor-pointer accent-primary-500"
                      />
                      <span className="text-xs font-bold text-white w-12 text-right">
                        {systemConfig.plagiarism_min_words || 10} words
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-background/30 border border-foreground-light text-xs">
                    <div>
                      <span className="font-bold text-foreground-light block">Exclude Quoted Definitions</span>
                      <span className="text-[10px] text-foreground-dim font-medium">Do not index text inside double/single quotes to avoid law matches.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={systemConfig.plagiarism_exclude_quotes}
                      onChange={(e) => setSystemConfig({ ...systemConfig, plagiarism_exclude_quotes: e.target.checked })}
                      className="rounded bg-background border-foreground-light text-foreground-500 focus:ring-0 w-4.5 h-4.5"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-foreground-muted uppercase tracking-wider mb-2">Max Login Attempts (Account Lockout)</label>
                    <input
                      type="number"
                      min="3"
                      max="10"
                      value={systemConfig.max_failed_attempts || 5}
                      onChange={(e) => setSystemConfig({ ...systemConfig, max_failed_attempts: parseInt(e.target.value) || 5 })}
                      className="input-field text-xs w-full bg-[#111827] border border-white/[0.1] rounded px-3 py-2 text-white"
                    />
                  </div>
                </div>

                <div className="space-y-4 pt-1">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-background/30 border border-foreground-light">
                    <div>
                      <span className="text-xs font-bold text-foreground-lighter block">AI Voice Reading Evaluation</span>
                      <span className="text-[10px] text-foreground-dim">Transcribe voice submissions dynamically.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={systemConfig.voice_evaluation_enabled}
                      onChange={(e) => setSystemConfig({ ...systemConfig, voice_evaluation_enabled: e.target.checked })}
                      className="rounded bg-background border-foreground-light text-foreground-500 focus:ring-0 w-4.5 h-4.5"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-background/30 border border-foreground-light">
                    <div>
                      <span className="text-xs font-bold text-foreground-lighter block">Automatic Plagiarism Engine</span>
                      <span className="text-[10px] text-foreground-dim">Scan student submissions against class corpus.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={systemConfig.plagiarism_detection_enabled}
                      onChange={(e) => setSystemConfig({ ...systemConfig, plagiarism_detection_enabled: e.target.checked })}
                      className="rounded bg-background border-foreground-light text-foreground-500 focus:ring-0 w-4.5 h-4.5"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-background/30 border border-foreground-light">
                    <div>
                      <span className="text-xs font-bold text-foreground-lighter block">Peer Evaluation Module</span>
                      <span className="text-[10px] text-foreground-dim">Enable anonymous classmate homework grading.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={systemConfig.peer_evaluation_enabled}
                      onChange={(e) => setSystemConfig({ ...systemConfig, peer_evaluation_enabled: e.target.checked })}
                      className="rounded bg-background border-foreground-light text-foreground-500 focus:ring-0 w-4.5 h-4.5"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-background/30 border border-foreground-light">
                    <div>
                      <span className="text-xs font-bold text-foreground-lighter block">Gamified MCQ Quizzes</span>
                      <span className="text-[10px] text-foreground-dim">Enable revision XP levels and quiz generator.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={systemConfig.gamified_quizzes_enabled}
                      onChange={(e) => setSystemConfig({ ...systemConfig, gamified_quizzes_enabled: e.target.checked })}
                      className="rounded bg-background border-foreground-light text-foreground-500 focus:ring-0 w-4.5 h-4.5"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-background/30 border border-foreground-light">
                    <div>
                      <span className="text-xs font-bold text-foreground-lighter block">Parent Oversight Portal</span>
                      <span className="text-[10px] text-foreground-dim">Open progress logs to linked guardians.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={systemConfig.parent_portal_enabled}
                      onChange={(e) => setSystemConfig({ ...systemConfig, parent_portal_enabled: e.target.checked })}
                      className="rounded bg-background border-foreground-light text-foreground-500 focus:ring-0 w-4.5 h-4.5"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-background/30 border border-foreground-light">
                    <div>
                      <span className="text-xs font-bold text-foreground-lighter block">Teacher Voice Notes</span>
                      <span className="text-[10px] text-foreground-dim">Record grading voice annotations on papers.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={systemConfig.audio_notes_enabled}
                      onChange={(e) => setSystemConfig({ ...systemConfig, audio_notes_enabled: e.target.checked })}
                      className="rounded bg-background border-foreground-light text-foreground-500 focus:ring-0 w-4.5 h-4.5"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-background/30 border border-foreground-light">
                    <div>
                      <span className="text-xs font-bold text-foreground-lighter block">Exam Blueprint Generator</span>
                      <span className="text-[10px] text-foreground-dim">Create test sheets from syllabus weightages.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={systemConfig.blueprint_generator_enabled}
                      onChange={(e) => setSystemConfig({ ...systemConfig, blueprint_generator_enabled: e.target.checked })}
                      className="rounded bg-background border-foreground-light text-foreground-500 focus:ring-0 w-4.5 h-4.5"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-background/30 border border-foreground-light">
                    <div>
                      <span className="text-xs font-bold text-foreground-lighter block">AI Study Planner</span>
                      <span className="text-[10px] text-foreground-dim">Compile personalized markdown roadmaps.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={systemConfig.remedial_planner_enabled}
                      onChange={(e) => setSystemConfig({ ...systemConfig, remedial_planner_enabled: e.target.checked })}
                      className="rounded bg-background border-foreground-light text-foreground-500 focus:ring-0 w-4.5 h-4.5"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-foreground-light">
                <button
                  onClick={handleSaveConfig}
                  disabled={savingConfig}
                  className="btn-primary flex items-center gap-1.5 text-xs font-bold px-4 py-2"
                >
                  {savingConfig ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                  Save Settings
                </button>
              </div>

              {/* Backups section */}
              <div className="border-t border-white/[0.04] pt-6 space-y-4">
                <div className="flex items-center gap-2 text-foreground-lighter">
                  <Database size={16} className="text-foreground-400" />
                  <h3 className="font-semibold text-xs font-bold uppercase tracking-wider">Database Backups</h3>
                </div>
                <div className="p-4 rounded-xl bg-[#090d16] border border-foreground-light flex justify-between items-center flex-wrap gap-4">
                  <div>
                    <span className="text-xs text-foreground-lighter font-semibold block">Full MongoDB Instance Backup</span>
                    {lastBackupTime ? (
                      <span className="text-[10px] text-emerald-400 mt-1 block">Last Backup: {lastBackupTime}</span>
                    ) : (
                      <span className="text-[10px] text-foreground-dim mt-1 block">No manual backup recorded this session.</span>
                    )}
                  </div>
                  <button
                    onClick={handleTriggerBackup}
                    disabled={backingUp}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-card hover:bg-card text-foreground-light text-xs font-bold border border-foreground-light/50"
                  >
                    {backingUp ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle size={13} />}
                    Trigger Backup
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* CLASSES & ROSTERS TAB */}
          {activeTab === 'classes' && (
            <motion.div key="classes" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-sand-100">Global Classrooms & Roster Oversight</h2>
                  <p className="text-xs text-sand-500 mt-1">Manage student credentials, sections, and rosters across all teachers.</p>
                </div>
                <button
                  onClick={() => setAdminShowClassModal(true)}
                  className="btn-primary flex items-center gap-1.5 text-xs font-semibold px-3 py-2"
                >
                  <Plus size={14} /> Add Class Section
                </button>
              </div>

              {/* System-wide Search Filters */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-foreground-dim uppercase tracking-wider mb-1.5">Filter by Class or Teacher Name</label>
                  <input
                    type="text"
                    placeholder="Type class name or teacher name..."
                    value={adminClassSearchQuery}
                    onChange={(e) => setAdminClassSearchQuery(e.target.value)}
                    className="w-full text-xs bg-[#111827] border border-white/[0.08] rounded-xl px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-primary transition"
                  />
                </div>
              </div>

              {/* Main split grid */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 pt-2">
                {/* Left: Classes list */}
                <div className="lg:col-span-1 space-y-4">
                  <div className="p-4 rounded-xl border border-white/[0.06] bg-background/20 space-y-2">
                    <h3 className="text-xs font-bold text-foreground-muted uppercase tracking-wider mb-2">Sections</h3>
                    {adminClasses.filter(c => 
                      c.class_name.toLowerCase().includes(adminClassSearchQuery.toLowerCase()) ||
                      c.teacher_name.toLowerCase().includes(adminClassSearchQuery.toLowerCase())
                    ).length === 0 ? (
                      <div className="text-center py-6 text-xs text-foreground-dim">No classes match search.</div>
                    ) : (
                      <div className="space-y-1.5 max-h-[400px] overflow-y-auto pr-1">
                        {adminClasses.filter(c => 
                          c.class_name.toLowerCase().includes(adminClassSearchQuery.toLowerCase()) ||
                          c.teacher_name.toLowerCase().includes(adminClassSearchQuery.toLowerCase())
                        ).map((c) => (
                          <button
                            key={c.id}
                            onClick={() => setAdminSelectedClass(c.class_name)}
                            className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold transition duration-200 border border-transparent ${
                              adminSelectedClass === c.class_name
                                ? 'bg-primary text-white border-primary shadow-md shadow-primary-950/20'
                                : 'bg-background/40 text-foreground-muted hover:bg-card/40 hover:text-white border-white/[0.03]'
                            }`}
                          >
                            <div className="font-bold text-foreground-light text-sm">{c.class_name}</div>
                            <div className="text-[10px] text-foreground-muted mt-0.5">Teacher: {c.teacher_name}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Roster Management */}
                <div className="lg:col-span-3">
                  {adminSelectedClass ? (
                    <div className="p-6 rounded-xl border border-white/[0.06] bg-background/20 space-y-6">
                      <div className="flex flex-wrap justify-between items-center gap-4 border-b border-white/[0.04] pb-4">
                        <div>
                          <h2 className="text-md font-semibold text-white">{adminSelectedClass} Roster</h2>
                          <p className="text-xs text-foreground-muted mt-1">{adminClassRoster.length} students enrolled</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setAdminBulkResult(null)
                              setAdminShowBulkModal(true)
                            }}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-card hover:bg-card text-foreground-light text-xs font-semibold border border-foreground-light/50 transition"
                          >
                            <Upload size={14} /> Bulk CSV Import
                          </button>
                          <button
                            onClick={() => {
                              setAdminCreatedStudentCredentials(null)
                              setAdminShowStudentModal(true)
                            }}
                            className="btn-primary flex items-center gap-1.5 text-xs font-semibold px-3 py-2"
                          >
                            <UserPlus size={14} /> Add Student
                          </button>
                          <button
                            onClick={handleAdminExportRoster}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-card hover:bg-card text-foreground-light text-xs font-semibold border border-foreground-light/50 transition"
                          >
                            <Download size={14} /> Export Printable
                          </button>
                        </div>
                      </div>

                      {/* Credentials / Reset Credentials panels */}
                      {adminCreatedStudentCredentials && (
                        <div className="p-4 rounded-xl bg-primary-dark/10 border border-primary/25 space-y-2">
                          <h4 className="text-xs font-bold text-foreground-300">Student Account Created Successfully!</h4>
                          <p className="text-xs text-sand-300">Please hand over these temporary credentials to the student:</p>
                          <div className="bg-black/20 p-3 rounded-lg text-xs font-mono space-y-1 text-sand-200 border border-white/[0.05]">
                            <div>Login Username/ID: <span className="text-white font-bold">{adminCreatedStudentCredentials.student_id}</span></div>
                            <div>Default Password: <span className="text-foreground-300 font-bold">{adminCreatedStudentCredentials.default_password}</span></div>
                          </div>
                          <button
                            onClick={() => setAdminCreatedStudentCredentials(null)}
                            className="text-[10px] text-sand-400 hover:text-white transition font-semibold"
                          >
                            [Dismiss Credential Box]
                          </button>
                        </div>
                      )}

                      {adminResetCredentials && (
                        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-2">
                          <h4 className="text-xs font-bold text-amber-300">Password Reset Completed</h4>
                          <p className="text-xs text-sand-300 font-medium">New temporary credential has been generated:</p>
                          <div className="bg-black/20 p-3 rounded-lg text-xs font-mono space-y-1 text-sand-200 border border-white/[0.05]">
                            <div>Login Username/ID: <span className="text-white font-bold">{adminResetCredentials.student_id}</span></div>
                            <div>New Default Password: <span className="text-amber-300 font-bold">{adminResetCredentials.default_password}</span></div>
                          </div>
                          <button
                            onClick={() => setAdminResetCredentials(null)}
                            className="text-[10px] text-sand-400 hover:text-white transition font-semibold"
                          >
                            [Dismiss Credential Box]
                          </button>
                        </div>
                      )}

                      {adminRosterLoading ? (
                        <div className="flex justify-center py-12">
                          <Loader2 className="animate-spin text-foreground-500" />
                        </div>
                      ) : adminClassRoster.length === 0 ? (
                        <div className="text-center py-12 text-foreground-dim text-xs">
                          This class has no students registered yet. Click "Add Student" or use "Bulk CSV Import" to onboard.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-white/[0.05] text-foreground-dim">
                                <th className="py-2.5 font-semibold">Roll Number</th>
                                <th className="py-2.5 font-semibold">Name</th>
                                <th className="py-2.5 font-semibold">Login Username / ID</th>
                                <th className="py-2.5 font-semibold">Status</th>
                                <th className="py-2.5 font-semibold text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/[0.03]">
                              {adminClassRoster.map((s) => (
                                <tr key={s.id} className="hover:bg-white/[0.01]">
                                  <td className="py-3 font-semibold text-white">
                                    {adminEditingStudentId === s.id ? (
                                      <input
                                        type="text"
                                        value={adminEditStudentForm.roll_number}
                                        onChange={(e) => setAdminEditStudentForm({ ...adminEditStudentForm, roll_number: e.target.value })}
                                        className="bg-[#111827] border border-white/[0.1] rounded px-2 py-1 w-24 text-xs text-white"
                                      />
                                    ) : (
                                      s.roll_number
                                    )}
                                  </td>
                                  <td className="py-3 text-foreground-light">
                                    {adminEditingStudentId === s.id ? (
                                      <input
                                        type="text"
                                        value={adminEditStudentForm.name}
                                        onChange={(e) => setAdminEditStudentForm({ ...adminEditStudentForm, name: e.target.value })}
                                        className="bg-[#111827] border border-white/[0.1] rounded px-2 py-1 w-44 text-xs text-white"
                                      />
                                    ) : (
                                      s.name
                                    )}
                                  </td>
                                  <td className="py-3 font-mono text-foreground-muted select-all">{s.student_id}</td>
                                  <td className="py-3">
                                    {s.status === 'active' && (
                                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Active</span>
                                    )}
                                    {s.status === 'pending-first-login' && (
                                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">Pending Reset</span>
                                    )}
                                    {s.status === 'inactive' && (
                                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-card text-foreground-dim border border-foreground-light">Deactivated</span>
                                    )}
                                    {s.status === 'locked' && (
                                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20">Locked</span>
                                    )}
                                  </td>
                                  <td className="py-3 text-right">
                                    {adminEditingStudentId === s.id ? (
                                      <div className="flex justify-end gap-1.5">
                                        <button
                                          onClick={() => handleAdminUpdateStudent(s.id)}
                                          disabled={adminUpdatingStudent}
                                          className="p-1 rounded bg-primary hover:bg-primary-dark text-white"
                                        >
                                          {adminUpdatingStudent ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                                        </button>
                                        <button
                                          onClick={() => setAdminEditingStudentId(null)}
                                          className="p-1 rounded bg-card hover:bg-background text-foreground-light"
                                        >
                                          <X size={12} />
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="flex justify-end items-center gap-2">
                                        {s.status === 'locked' && (
                                          <button
                                            onClick={() => handleAdminUnlockStudent(s.id)}
                                            className="text-emerald-400 hover:text-emerald-300 transition p-1"
                                            title="Unlock account"
                                          >
                                            <Unlock size={12} />
                                          </button>
                                        )}
                                        <button
                                          onClick={() => handleAdminEditStudent(s)}
                                          className="text-foreground-muted hover:text-white transition p-1"
                                          title="Edit student"
                                        >
                                          <Edit2 size={12} />
                                        </button>
                                        <button
                                          onClick={() => handleAdminResetPassword(s.id)}
                                          className="text-amber-400 hover:text-amber-300 transition p-1"
                                          title="Reset password"
                                        >
                                          <Key size={12} />
                                        </button>
                                        {s.status !== 'inactive' && (
                                          <button
                                            onClick={() => handleAdminDeactivateStudent(s.id)}
                                            className="text-red-400 hover:text-red-300 transition p-1"
                                            title="Deactivate account"
                                          >
                                            <Trash2 size={12} />
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-20 border border-dashed border-foreground-light rounded-xl">
                      <GraduationCap size={48} className="mx-auto mb-4 text-foreground-dim opacity-40 animate-pulse" />
                      <h3 className="font-semibold text-foreground-light">No Section Selected</h3>
                      <p className="text-xs text-foreground-dim mt-1 max-w-sm mx-auto">
                        Please select one of the class sections from the left-side panel to manage student accounts and rosters.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* DEAN AUDIT PANEL TAB */}
          {activeTab === 'audits' && (
            <motion.div key="audits" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              <div>
                <h2 className="font-display text-lg font-semibold text-sand-100">Dean's Audit Panel</h2>
                <p className="text-xs text-sand-500 mt-1">Audit logs for evaluator grade changes, moderation adjustments, and override anomalies.</p>
              </div>

              {discrepancies.length === 0 ? (
                <div className="text-center py-20 border border-dashed border-foreground-light rounded-xl">
                  <AlertTriangle size={48} className="mx-auto mb-4 text-foreground-dim opacity-40" />
                  <h3 className="font-semibold text-foreground-light">No Overrides Found</h3>
                  <p className="text-xs text-foreground-dim mt-1">Evaluators are currently aligned with the recommended marking schemes.</p>
                </div>
              ) : (
                <div className="overflow-x-auto bg-background/40 rounded-2xl border border-white/[0.04] p-4">
                  <table className="w-full text-xs text-foreground-lighter divide-y divide-white/[0.04] text-left">
                    <thead>
                      <tr className="text-foreground-dim text-[10px] font-bold uppercase tracking-wider">
                        <th className="py-2.5">Date & Time</th>
                        <th className="py-2.5">Evaluator ID</th>
                        <th className="py-2.5">Action</th>
                        <th className="py-2.5 text-center">Score Before</th>
                        <th className="py-2.5 text-center">Score After</th>
                        <th className="py-2.5 text-center">Deviation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.03]">
                      {discrepancies.map((d, idx) => (
                        <tr key={idx} className="hover:bg-white/[0.01] transition">
                          <td className="py-3 font-semibold text-foreground-muted">
                            {new Date(d.timestamp).toLocaleString()}
                          </td>
                          <td className="py-3 font-mono text-foreground-muted select-all">{d.teacher_id}</td>
                          <td className="py-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                              {d.action}
                            </span>
                          </td>
                          <td className="py-3 text-center text-foreground-muted font-semibold">{d.before_percentage}%</td>
                          <td className="py-3 text-center text-white font-bold">{d.after_percentage}%</td>
                          <td className="py-3 text-center">
                            <span className={`font-bold ${
                              d.difference > 15 ? 'text-red-400' : 'text-amber-405'
                            }`}>
                              +{d.difference}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          )}

          {/* EXECUTIVE AUDITS TAB (Bias, Heatmap, and Workloads) */}
          {activeTab === 'enterprise-audits' && (
            <motion.div key="enterprise-audits" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* 1. AI Grading Bias & Calibration Controller */}
                <GlassCard className="p-5 border border-white/[0.04] bg-background/10 space-y-4">
                  <div>
                    <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider block">Grading Bias & Calibration Audit</span>
                    <h3 className="text-sm font-semibold text-white mt-0.5 font-display">Evaluator vs AI Calibration Trend</h3>
                  </div>
                  
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-center p-3 rounded-lg bg-indigo-500/5 border border-indigo-500/10">
                      <span className="text-foreground-muted">Overall Deviation Index</span>
                      <span className="font-bold text-white text-sm">4.8% (slightly_lenient)</span>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] text-foreground-dim font-bold uppercase">
                        <span>Subject</span>
                        <span>AI Avg</span>
                        <span>Teacher Avg</span>
                        <span>Deviation</span>
                      </div>
                      
                      <div className="divide-y divide-white/[0.04]">
                        <div className="flex justify-between py-2">
                          <span className="text-white">Physics</span>
                          <span className="text-foreground-lighter">72.5%</span>
                          <span className="text-foreground-lighter">75.8%</span>
                          <span className="text-emerald-400 font-semibold">+3.3%</span>
                        </div>
                        <div className="flex justify-between py-2">
                          <span className="text-white">Chemistry</span>
                          <span className="text-foreground-lighter">68.2%</span>
                          <span className="text-foreground-lighter">73.1%</span>
                          <span className="text-emerald-400 font-semibold">+4.9%</span>
                        </div>
                        <div className="flex justify-between py-2">
                          <span className="text-white">Biology</span>
                          <span className="text-foreground-lighter">81.0%</span>
                          <span className="text-foreground-lighter">82.5%</span>
                          <span className="text-emerald-400 font-semibold">+1.5%</span>
                        </div>
                        <div className="flex justify-between py-2">
                          <span className="text-white">Mathematics</span>
                          <span className="text-foreground-lighter">61.4%</span>
                          <span className="text-foreground-lighter">70.8%</span>
                          <span className="text-rose-450 font-semibold">+9.4%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </GlassCard>

                {/* 2. Dean/Principal Syllabus Alignment Heatmap */}
                <GlassCard className="p-5 border border-white/[0.04] bg-background/10 space-y-4">
                  <div>
                    <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider block">Syllabus Performance Alignment Heatmap</span>
                    <h3 className="text-sm font-semibold text-white mt-0.5 font-display">Sessional Performance by Topic</h3>
                  </div>

                  <div className="space-y-3.5">
                    <div className="grid grid-cols-5 gap-2 text-center text-[9px] font-bold text-foreground-dim uppercase">
                      <span className="col-span-2 text-left">Topic</span>
                      <span>Class</span>
                      <span>Avg Score</span>
                      <span>Status</span>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="grid grid-cols-5 gap-2 items-center">
                        <span className="col-span-2 text-white font-medium">Projectile Motion</span>
                        <span className="text-foreground-muted text-center">11-A</span>
                        <span className="text-white text-center">78.4%</span>
                        <span className="text-center px-1.5 py-0.5 rounded text-[8px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Proficient</span>
                      </div>

                      <div className="grid grid-cols-5 gap-2 items-center">
                        <span className="col-span-2 text-white font-medium">Photosynthesis</span>
                        <span className="text-foreground-muted text-center">10-B</span>
                        <span className="text-white text-center">54.2%</span>
                        <span className="text-center px-1.5 py-0.5 rounded text-[8px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">Weak</span>
                      </div>

                      <div className="grid grid-cols-5 gap-2 items-center">
                        <span className="col-span-2 text-white font-medium">Cell Division</span>
                        <span className="text-foreground-muted text-center">10-B</span>
                        <span className="text-white text-center">88.0%</span>
                        <span className="text-center px-1.5 py-0.5 rounded text-[8px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Excellent</span>
                      </div>

                      <div className="grid grid-cols-5 gap-2 items-center">
                        <span className="col-span-2 text-white font-medium">Organic Chemistry</span>
                        <span className="text-foreground-muted text-center">12-C</span>
                        <span className="text-white text-center">46.5%</span>
                        <span className="text-center px-1.5 py-0.5 rounded text-[8px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">Critical</span>
                      </div>

                      <div className="grid grid-cols-5 gap-2 items-center">
                        <span className="col-span-2 text-white font-medium">Thermodynamics</span>
                        <span className="text-foreground-muted text-center">11-A</span>
                        <span className="text-white text-center">62.1%</span>
                        <span className="text-center px-1.5 py-0.5 rounded text-[8px] font-bold bg-card text-foreground-lighter border border-foreground-light/50">Average</span>
                      </div>
                    </div>
                  </div>
                </GlassCard>
              </div>

              {/* 3. Teacher Workload & Override Auditing */}
              <GlassCard className="p-5 border border-white/[0.04] bg-background/10 space-y-4">
                <div>
                  <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block">Teacher Workload & Override Audit</span>
                  <h3 className="text-sm font-semibold text-white mt-0.5 font-display">Active Evaluator Speed & Override Frequency</h3>
                </div>

                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/[0.05] text-[10px] text-foreground-dim font-bold uppercase">
                        <th className="pb-2">Teacher Name</th>
                        <th className="pb-2">Subject</th>
                        <th className="pb-2 text-center">Graded Sheets</th>
                        <th className="pb-2 text-center">Avg Speed (sec)</th>
                        <th className="pb-2 text-center">Overrides Count</th>
                        <th className="pb-2 text-center">Override Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04] text-foreground-light">
                      <tr>
                        <td className="py-2.5 font-medium text-white">Dr. Clara Oswald</td>
                        <td className="py-2.5 text-foreground-muted">Physics</td>
                        <td className="py-2.5 text-center">124</td>
                        <td className="py-2.5 text-center">185s</td>
                        <td className="py-2.5 text-center">18</td>
                        <td className="py-2.5 text-center text-emerald-400 font-semibold">14.5%</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-medium text-white">Prof. Alan Turing</td>
                        <td className="py-2.5 text-foreground-muted">Mathematics</td>
                        <td className="py-2.5 text-center">245</td>
                        <td className="py-2.5 text-center">92s</td>
                        <td className="py-2.5 text-center">68</td>
                        <td className="py-2.5 text-center text-amber-400 font-semibold">27.7%</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-medium text-white">Dr. Rosalind Franklin</td>
                        <td className="py-2.5 text-foreground-muted">Biology</td>
                        <td className="py-2.5 text-center">89</td>
                        <td className="py-2.5 text-center">210s</td>
                        <td className="py-2.5 text-center">8</td>
                        <td className="py-2.5 text-center text-emerald-400 font-semibold">8.9%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </GlassCard>

              {/* 4. Immutable Security Audit Trails */}
              <GlassCard className="p-5 border border-white/[0.04] bg-background/10 space-y-4 mt-6">
                <div>
                  <span className="text-[10px] text-indigo-405 font-bold uppercase tracking-wider block">Immutable Security Audit Logs</span>
                  <h3 className="text-sm font-semibold text-white mt-0.5 font-display">System Integrity Access logs</h3>
                </div>

                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/[0.05] text-[10px] text-foreground-dim font-bold uppercase">
                        <th className="pb-2">Timestamp</th>
                        <th className="pb-2">Access Event</th>
                        <th className="pb-2">Actor</th>
                        <th className="pb-2 text-center">IP Address</th>
                        <th className="pb-2 text-center">Audit Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04] text-foreground-light">
                      <tr>
                        <td className="py-2 text-foreground-muted">2026-08-06T22:30:14Z</td>
                        <td className="py-2 text-white font-medium">User login success</td>
                        <td className="py-2 text-foreground-light">admin@school.edu</td>
                        <td className="py-2 text-center text-foreground-light font-mono">192.168.1.104</td>
                        <td className="py-2 text-center"><span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-emerald-500/10 text-emerald-450 border border-emerald-500/20">authorized</span></td>
                      </tr>
                      <tr>
                        <td className="py-2 text-foreground-muted">2026-08-06T22:34:55Z</td>
                        <td className="py-2 text-white font-medium">Sessional grade override</td>
                        <td className="py-2 text-foreground-light">clara@school.edu</td>
                        <td className="py-2 text-center text-foreground-light font-mono">192.168.1.108</td>
                        <td className="py-2 text-center"><span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">moderated</span></td>
                      </tr>
                      <tr>
                        <td className="py-2 text-foreground-muted">2026-08-06T22:42:01Z</td>
                        <td className="py-2 text-white font-medium">MFA configuration toggled</td>
                        <td className="py-2 text-foreground-light">potter@school.edu</td>
                        <td className="py-2 text-center text-foreground-light font-mono">192.168.1.112</td>
                        <td className="py-2 text-center"><span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">secured</span></td>
                      </tr>
                      <tr>
                        <td className="py-2 text-foreground-muted">2026-08-06T22:46:58Z</td>
                        <td className="py-2 text-white font-medium">Blocked LLM Prompt Injection</td>
                        <td className="py-2 text-foreground-light">watson@school.edu</td>
                        <td className="py-2 text-center text-foreground-light font-mono">192.168.1.110</td>
                        <td className="py-2 text-center"><span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-rose-500/10 text-rose-450 border border-rose-500/20 animate-pulse">blocked</span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>

      {/* CSV BULK MODAL */}
      <AnimatePresence>
        {showBulkModal && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="glass-panel p-6 w-full max-w-xl text-left" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}>
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-foreground-light">
                <h3 className="font-display text-lg font-semibold text-sand-100 flex items-center gap-2">
                  <FileSpreadsheet className="text-foreground-400" />
                  Bulk Evaluators Onboarding
                </h3>
                <button onClick={() => setShowBulkModal(false)} className="text-foreground-muted hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-dashed border-foreground-light bg-background/20 text-center space-y-3">
                  <Upload className="mx-auto text-foreground-dim" size={32} />
                  <label className="block px-4 py-2 rounded-lg bg-card hover:bg-card text-foreground-light text-xs font-bold border border-foreground-light/50 cursor-pointer w-fit mx-auto transition">
                    Choose CSV File
                    <input type="file" accept=".csv" onChange={handleCSVChange} className="hidden" />
                  </label>
                  <p className="text-[10px] text-foreground-dim">File format: name, email, subject_ids (optional), employee_id (optional)</p>
                </div>

                {bulkFile && (
                  <div className="space-y-3">
                    <span className="text-xs font-bold text-foreground-muted block">Preview Rows (Max 5)</span>
                    <div className="border border-foreground-light rounded-lg overflow-hidden bg-background/30">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="bg-background border-b border-foreground-light text-foreground-muted">
                            <th className="p-2">Name</th>
                            <th className="p-2">Email</th>
                            <th className="p-2">Subject</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bulkPreview.map((r, i) => (
                            <tr key={i} className="border-b border-foreground-light/50 text-foreground-lighter">
                              <td className="p-2 font-medium">{r.name}</td>
                              <td className="p-2">{r.email}</td>
                              <td className="p-2">{r.subject}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {bulkErrors.length > 0 && (
                  <div className="p-3 rounded-lg border border-red-500/20 bg-red-950/20 text-red-400 text-xs space-y-1 max-h-40 overflow-y-auto">
                    <span className="font-bold flex items-center gap-1"><AlertTriangle size={14} /> Upload warnings:</span>
                    {bulkErrors.map((err, i) => (
                      <p key={i}>{err}</p>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2 mt-6 justify-end border-t border-foreground-light pt-3">
                <button onClick={() => setShowBulkModal(false)} className="btn-secondary text-xs px-4 py-2">Close</button>
                <button
                  onClick={executeBulkUpload}
                  disabled={!bulkFile || bulkUploading}
                  className="btn-primary text-xs px-4 py-2 font-bold flex items-center gap-1.5"
                >
                  {bulkUploading && <Loader2 size={13} className="animate-spin" />}
                  Execute Upload
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CREATE TEACHER MODAL (MANUAL) */}
      <AnimatePresence>
        {showTeacherModal && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="glass-panel p-6 w-full max-w-md" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}>
              <h3 className="font-display text-lg font-semibold text-sand-100 mb-4">Create Teacher</h3>
              <form onSubmit={createTeacher} className="space-y-4 text-xs">
                {['name', 'email', 'subject', 'employee_id', 'password'].map((field, i) => (
                  <div key={field}>
                    <label className="block text-[10px] text-foreground-dim uppercase tracking-wider mb-1 font-semibold">
                      {field === 'employee_id' ? 'Employee ID' : field}
                    </label>
                    <input
                      className="input-field text-xs"
                      placeholder={`Enter ${field}...`}
                      type={field === 'email' ? 'email' : field === 'password' ? 'password' : 'text'}
                      value={teacherForm[field as keyof typeof teacherForm]}
                      onChange={(e) => setTeacherForm((f) => ({ ...f, [field]: e.target.value }))}
                      required
                    />
                  </div>
                ))}
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="btn-primary flex-1 py-2 font-bold">Create</button>
                  <button type="button" onClick={() => setShowTeacherModal(false)} className="btn-secondary flex-1 py-2">Cancel</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CREATE SUBJECT MODAL (MANUAL) */}
      <AnimatePresence>
        {showSubjectModal && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="glass-panel p-6 w-full max-w-md" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}>
              <h3 className="font-display text-lg font-semibold text-sand-100 mb-4">Add Subject</h3>
              <form onSubmit={createSubject} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[10px] text-foreground-dim uppercase tracking-wider mb-1 font-semibold">Subject Name</label>
                  <input className="input-field text-xs" placeholder="Subject Name" value={subjectForm.name} onChange={(e) => setSubjectForm((f) => ({ ...f, name: e.target.value }))} required />
                </div>
                <div>
                  <label className="block text-[10px] text-foreground-dim uppercase tracking-wider mb-1 font-semibold">Code (Optional)</label>
                  <input className="input-field text-xs" placeholder="Code (optional)" value={subjectForm.code} onChange={(e) => setSubjectForm((f) => ({ ...f, code: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-[10px] text-foreground-dim uppercase tracking-wider mb-1 font-semibold">Description (Optional)</label>
                  <input className="input-field text-xs" placeholder="Description (optional)" value={subjectForm.description} onChange={(e) => setSubjectForm((f) => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="btn-primary flex-1 py-2 font-bold">Add</button>
                  <button type="button" onClick={() => setShowSubjectModal(false)} className="btn-secondary flex-1 py-2">Cancel</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADMIN CREATE CLASS MODAL */}
      <AnimatePresence>
        {adminShowClassModal && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="glass-panel p-6 w-full max-w-md" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}>
              <h3 className="font-display text-lg font-semibold text-sand-100 mb-4">Add Class Section</h3>
              <form onSubmit={handleAdminCreateClass} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[10px] text-foreground-dim uppercase tracking-wider mb-1 font-semibold">Class/Section Name</label>
                  <input
                    className="input-field text-xs"
                    placeholder="e.g. Class 10-A, BSCS-Final"
                    value={adminNewClassName}
                    onChange={(e) => setAdminNewClassName(e.target.value)}
                    required
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="submit" disabled={adminCreatingClass} className="btn-primary flex-1 py-2 font-bold">
                    {adminCreatingClass ? <Loader2 size={13} className="animate-spin" /> : 'Create'}
                  </button>
                  <button type="button" onClick={() => setAdminShowClassModal(false)} className="btn-secondary flex-1 py-2">Cancel</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADMIN ADD STUDENT MODAL */}
      <AnimatePresence>
        {adminShowStudentModal && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="glass-panel p-6 w-full max-w-md" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}>
              <h3 className="font-display text-lg font-semibold text-sand-100 mb-4">Add Student to {adminSelectedClass}</h3>
              <form onSubmit={handleAdminAddStudent} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[10px] text-foreground-dim uppercase tracking-wider mb-1 font-semibold">Student Full Name</label>
                  <input
                    className="input-field text-xs"
                    placeholder="e.g. Elena Rostova"
                    value={adminStudentForm.name}
                    onChange={(e) => setAdminStudentForm({ ...adminStudentForm, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-foreground-dim uppercase tracking-wider mb-1 font-semibold">Roll Number</label>
                  <input
                    className="input-field text-xs"
                    placeholder="e.g. 101, R-204"
                    value={adminStudentForm.roll_number}
                    onChange={(e) => setAdminStudentForm({ ...adminStudentForm, roll_number: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-foreground-dim uppercase tracking-wider mb-1 font-semibold">Email Address (Optional)</label>
                  <input
                    className="input-field text-xs"
                    placeholder="e.g. elena@student.edu"
                    value={adminStudentForm.email}
                    onChange={(e) => setAdminStudentForm({ ...adminStudentForm, email: e.target.value })}
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="submit" disabled={adminAddingStudent} className="btn-primary flex-1 py-2 font-bold">
                    {adminAddingStudent ? <Loader2 size={13} className="animate-spin" /> : 'Register'}
                  </button>
                  <button type="button" onClick={() => setAdminShowStudentModal(false)} className="btn-secondary flex-1 py-2">Cancel</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
          {/* CYBERSECURITY TAB */}
          {activeTab === 'cybersecurity' && (
            <motion.div key="cybersecurity" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <h2 className="font-display text-lg font-semibold text-sand-100">Cybersecurity Dashboard</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <GlassCard className="p-5 border border-white/[0.04] bg-brand-surface/30">
                  <div className="flex items-center gap-3">
                    <ShieldAlert size={22} className="text-emerald-400" />
                    <div>
                      <p className="text-sand-500 text-xs font-semibold uppercase tracking-wider">Rate Limiter</p>
                      <p className="text-xl font-bold text-sand-100 mt-1">Active <span className="text-sm font-normal text-sand-400">(120 req/min)</span></p>
                    </div>
                  </div>
                </GlassCard>
                <GlassCard className="p-5 border border-white/[0.04] bg-brand-surface/30">
                  <div className="flex items-center gap-3">
                    <Key size={22} className="text-foreground-400" />
                    <div>
                      <p className="text-sand-500 text-xs font-semibold uppercase tracking-wider">MFA Status</p>
                      <p className="text-xl font-bold text-sand-100 mt-1">Configured</p>
                    </div>
                  </div>
                </GlassCard>
                <GlassCard className="p-5 border border-white/[0.04] bg-brand-surface/30">
                  <div className="flex items-center gap-3">
                    <Clock size={22} className="text-rose-400" />
                    <div>
                      <p className="text-sand-500 text-xs font-semibold uppercase tracking-wider">Session Timeout</p>
                      <p className="text-xl font-bold text-sand-100 mt-1">15 min idle</p>
                    </div>
                  </div>
                </GlassCard>
              </div>

              <div className="mt-8 space-y-4">
                <h3 className="text-sm font-semibold text-sand-300 uppercase tracking-wider border-b border-white/[0.03] pb-2">Quick Actions</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <button onClick={async () => { try { await api.post('/api/admin/secrets/rotate'); alert('API Keys Rotated Successfully'); } catch(e) { alert('Failed to rotate keys'); } }} className="btn-secondary py-3 flex items-center justify-center gap-2 text-xs font-bold">
                    <Key size={14} /> Rotate API Keys
                  </button>
                  <button onClick={async () => { try { await api.post('/api/admin/backups/trigger'); alert('Encrypted Backup Triggered Successfully'); } catch(e) { alert('Failed to trigger backup'); } }} className="btn-secondary py-3 flex items-center justify-center gap-2 text-xs font-bold">
                    <Save size={14} /> Trigger Backup
                  </button>
                  <button onClick={async () => { try { await api.post('/api/admin/datasets/anonymize'); alert('Dataset Anonymized Successfully'); } catch(e) { alert('Failed to anonymize dataset'); } }} className="btn-secondary py-3 flex items-center justify-center gap-2 text-xs font-bold">
                    <UserPlus size={14} /> Anonymize Dataset
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      {/* ADMIN BULK CSV IMPORT MODAL */}
      <AnimatePresence>
        {adminShowBulkModal && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="glass-panel p-6 w-full max-w-xl text-left" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}>
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-foreground-light">
                <h3 className="font-display text-lg font-semibold text-sand-100 flex items-center gap-2">
                  <FileSpreadsheet className="text-foreground-400" />
                  Bulk Import CSV to {adminSelectedClass}
                </h3>
                <button onClick={() => setAdminShowBulkModal(false)} className="text-foreground-muted hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="p-3 bg-white/[0.02] border border-white/[0.05] rounded-lg">
                  <span className="text-[10px] text-foreground-dim font-bold block mb-1">CSV FORMAT REQUIRED:</span>
                  <code className="text-xs text-foreground-300 font-mono block">name, roll_number, email</code>
                  <span className="text-[10px] text-foreground-dim block mt-1">(*email is optional)</span>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground-muted mb-1.5">Select CSV File</label>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => setAdminBulkFile(e.target.files ? e.target.files[0] : null)}
                    className="input-field w-full text-xs"
                  />
                </div>

                {adminBulkResult && (
                  <div className="space-y-3 pt-2">
                    <div className="flex gap-2">
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Success: {adminBulkResult.success_count}</span>
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20">Failed: {adminBulkResult.failed_count}</span>
                    </div>
                    {adminBulkResult.errors.length > 0 && (
                      <div className="max-h-32 overflow-y-auto border border-red-500/20 bg-red-500/5 rounded-lg p-2 text-xs text-red-400 space-y-1 font-mono">
                        {adminBulkResult.errors.map((err: any, idx: number) => (
                          <div key={idx} className="flex gap-1.5 items-start">
                            <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                            <span>{err}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {adminBulkResult.students.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold text-foreground-muted">CREDENTIALS SHEET (Please copy now):</span>
                        <div className="max-h-48 overflow-y-auto border border-white/[0.05] bg-black/20 rounded-lg p-2.5 text-[11px] font-mono text-sand-200 divide-y divide-white/[0.04]">
                          {adminBulkResult.students.map((st: any, idx: number) => (
                            <div key={idx} className="py-1.5">
                              <div>Name: <span className="text-white font-bold">{st.name}</span> (Roll: {st.roll_number})</div>
                              <div>Login ID: <span className="text-foreground-300 font-bold">{st.student_id}</span></div>
                              <div>Password: <span className="text-foreground-300 font-bold">{st.default_password}</span></div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-2 mt-6 justify-end border-t border-foreground-light pt-3">
                <button onClick={() => setAdminShowBulkModal(false)} className="btn-secondary text-xs px-4 py-2">Close</button>
                <button
                  onClick={handleAdminBulkUpload}
                  disabled={!adminBulkFile || adminBulkUploading}
                  className="btn-primary text-xs px-4 py-2 font-bold flex items-center gap-1.5"
                >
                  {adminBulkUploading && <Loader2 size={13} className="animate-spin" />}
                  Execute Onboard
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}




