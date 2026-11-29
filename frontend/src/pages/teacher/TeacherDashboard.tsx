import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '../../services/api'
import { mockDb } from '../../services/mockData'
import GlassCard from '../../components/ui/GlassCard'
import AnimatedCounter from '../../components/ui/AnimatedCounter'
import {
  FileText,
  Upload,
  CheckCircle,
  BarChart3,
  Cpu,
  TrendingUp,
  AlertCircle,
  Clock,
  Sparkles,
  ChevronRight,
  FileSpreadsheet,
  Download,
  Play,
  CheckCircle2,
  XCircle,
  Loader2,
  UserCheck,
  ClipboardList,
  Flag,
  MessageSquare
} from 'lucide-react'

// Sparkline datasets
const sparklinesData = {
  papers: [12, 14, 13, 15, 18, 17, 20],
  sheets: [45, 52, 60, 58, 65, 78, 85],
  evals: [22, 34, 40, 48, 62, 70, 82],
  marks: [62.5, 63.8, 64.2, 63.9, 65.1, 66.8, 67.5],
  accuracy: [93.2, 93.8, 94.1, 94.0, 94.4, 94.5, 94.6],
  pending: [8, 12, 9, 6, 7, 5, 3]
}

export default function TeacherDashboard() {
  const [stats, setStats] = useState<any>({
    total_question_papers: 0,
    total_evaluated_sheets: 0,
    average_marks: 0,
    accuracy: 94.6,
    pending_reviews: 0,
    total_submissions: 0
  })
  const [recentEvaluations, setRecentEvaluations] = useState<any[]>([])
  const [activities, setActivities] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Live evaluation simulation state
  const [evalProgress, setEvalProgress] = useState(0)
  const [evaluating, setEvaluating] = useState(false)
  const [evalStatusText, setEvalStatusText] = useState('')
  const [evalTimer, setEvalTimer] = useState(0)

  // Chart hover state
  const [activeChartPoint, setActiveChartPoint] = useState<any>(null)

  // New widget states
  const [gradingPattern, setGradingPattern] = useState<any>(null)
  const [pendingBatches, setPendingBatches] = useState<any[]>([])
  const [followUps, setFollowUps] = useState<any[]>([])
  const [pendingOpinions, setPendingOpinions] = useState<any[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  const [warnings, setWarnings] = useState<any[]>([])
  
  // Announcements
  const [announcementTitle, setAnnouncementTitle] = useState('')
  const [announcementMsg, setAnnouncementMsg] = useState('')
  const [announcementClass, setAnnouncementClass] = useState('')
  const [broadcasting, setBroadcasting] = useState(false)
  const [classesList, setClassesList] = useState<any[]>([])

  // Syllabus upload
  const [syllabusTitle, setSyllabusTitle] = useState('')
  const [syllabusSubject, setSyllabusSubject] = useState('')
  const [syllabusFile, setSyllabusFile] = useState<File | null>(null)
  const [uploadingSyllabus, setUploadingSyllabus] = useState(false)
  const [syllabusList, setSyllabusList] = useState<any[]>([])

  // Blueprint & Peer Moderation states
  const [blueprintForm, setBlueprintForm] = useState({ class_id: '', subject: '', topics: '' })
  const [generatingBlueprint, setGeneratingBlueprint] = useState(false)
  const [blueprintResult, setBlueprintResult] = useState<any | null>(null)
  
  const [peerReviews, setPeerReviews] = useState<any[]>([])
  const [moderatingSubId, setModeratingSubId] = useState<string | null>(null)
  const [moderatedMarks, setModeratedMarks] = useState('')
  const [moderationReason, setModerationReason] = useState('')
  const [submittingModeration, setSubmittingModeration] = useState(false)
  const [features, setFeatures] = useState({
    peer_evaluation: true,
    gamified_quizzes: true,
    parent_portal: true,
    audio_notes: true,
    blueprint_generator: true,
    remedial_planner: true
  })

  const handleGenerateBlueprint = async () => {
    if (!blueprintForm.class_id || !blueprintForm.subject || !blueprintForm.topics) {
      alert('Please fill out all blueprint criteria.')
      return
    }
    try {
      setGeneratingBlueprint(true)
      setBlueprintResult(null)
      const topicsList = blueprintForm.topics.split(',').map(t => t.trim()).filter(t => t.length > 0)
      const res = await api.post('/api/teacher/blueprints/generate', {
        class_id: blueprintForm.class_id,
        subject: blueprintForm.subject,
        topics: topicsList,
        total_marks: 100.0,
        difficulty_ratio: { easy: 0.4, medium: 0.4, hard: 0.2 }
      })
      setBlueprintResult(res.data)
      alert(`Successfully generated question paper! ID: ${res.data.paper_id}`)
    } catch {
      alert('Blueprint generation failed.')
    } finally {
      setGeneratingBlueprint(false)
    }
  }

  const [rubricForm, setRubricForm] = useState({ subject: '', topic: '', max_marks: '10' })
  const [generatingRubric, setGeneratingRubric] = useState(false)
  const [suggestedRubrics, setSuggestedRubrics] = useState<any[] | null>(null)

  // 1. Board Rubrics state and handler
  const [boardName, setBoardName] = useState('CBSE')
  const [importingBoard, setImportingBoard] = useState(false)
  
  const handleImportBoardRubrics = async () => {
    if (!rubricForm.subject) {
      alert('Please enter a subject name first.')
      return
    }
    try {
      setImportingBoard(true)
      const res = await api.post('/api/teacher/rubrics/import-board', {
        board_name: boardName,
        subject: rubricForm.subject,
        max_marks: parseFloat(rubricForm.max_marks) || 10.0
      })
      setSuggestedRubrics(res.data.rubrics)
      alert(`Successfully imported ${res.data.board_name} standard rubrics!`)
    } catch {
      alert('Failed to import board standards.')
    } finally {
      setImportingBoard(false)
    }
  }

  // 2. Offline Mobile Scanner Emulator states and handler
  const [offlineQueue, setOfflineQueue] = useState<any[]>([
    { studentName: 'Harry Potter', examName: 'Defence Against Dark Arts', file: 'DADA_sheet_01.jpg', size: '142KB' },
    { studentName: 'Hermione Granger', examName: 'Ancient Runes Sessional', file: 'Runes_sheet_02.jpg', size: '254KB' }
  ])
  const [syncingOffline, setSyncingOffline] = useState(false)

  const handleSyncOfflineQueue = () => {
    setSyncingOffline(true)
    setTimeout(() => {
      setOfflineQueue([])
      setSyncingOffline(false)
      alert('Offline scanner queue successfully synchronized to cloud!')
    }, 2000)
  }

  // 3. Wellness Sentiment states and handler
  const [wellnessList, setWellnessList] = useState<any[]>([])
  const [loadingWellness, setLoadingWellness] = useState(false)

  const fetchWellnessSentiment = async () => {
    try {
      setLoadingWellness(true)
      const res = await api.get('/api/teacher/students-sentiment')
      setWellnessList(res.data.students)
    } catch {
      console.error('Failed to load student wellness sentiment.')
    } finally {
      setLoadingWellness(false)
    }
  }

  useEffect(() => {
    fetchWellnessSentiment()
  }, [])

  const handleGenerateRubrics = async () => {
    if (!rubricForm.subject || !rubricForm.topic) {
      alert('Please fill out subject and topic for rubrics suggestion.')
      return
    }
    try {
      setGeneratingRubric(true)
      setSuggestedRubrics(null)
      const res = await api.post('/api/teacher/rubrics/generate', {
        subject: rubricForm.subject,
        topic: rubricForm.topic,
        max_marks: parseFloat(rubricForm.max_marks) || 10.0
      })
      setSuggestedRubrics(res.data.rubrics)
    } catch {
      alert('Failed to generate AI rubrics. Showing fallbacks.')
    } finally {
      setGeneratingRubric(false)
    }
  }

  const handleModeratePeerReview = async (subId: string) => {
    if (!moderatedMarks) return
    try {
      setSubmittingModeration(true)
      await api.post(`/api/teacher/peer-reviews/${subId}/moderate`, {
        final_marks: parseFloat(moderatedMarks) || 0.0,
        override_reason: moderationReason || 'Grade moderated by teacher override.'
      })
      alert('Peer evaluation moderated successfully!')
      setModeratingSubId(null)
      setModeratedMarks('')
      setModerationReason('')
      // Reload lists
      loadDashboardData()
    } catch {
      alert('Failed to submit moderation.')
    } finally {
      setSubmittingModeration(false)
    }
  }

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    setLoading(true)
    try {
      const featRes = await api.get('/api/auth/features')
      setFeatures(featRes.data)

      const statsRes = await api.get('/api/teacher/dashboard')
      setStats(statsRes.data)
      
      const patternRes = await api.get('/api/teacher/grading-pattern')
      setGradingPattern(patternRes.data)
      
      const batchesRes = await api.get('/api/teacher/dashboard/pending-batches')
      const batchesData = Array.isArray(batchesRes.data) ? batchesRes.data : [];
      setPendingBatches(batchesData);
      
      const followUpsRes = await api.get('/api/teacher/dashboard/follow-ups')
      setFollowUps(followUpsRes.data)
      
      const opinionsRes = await api.get('/api/teacher/second-opinion/pending')
      setPendingOpinions(opinionsRes.data)
      
      const classesRes = await api.get('/api/teacher/classes')
      setClassesList(classesRes.data.classes || [])
      
      const syllabusRes = await api.get('/api/teacher/syllabus')
      setSyllabusList(syllabusRes.data || [])
      
      const warningsRes = await api.get('/api/teacher/analytics/early-warning')
      setWarnings(warningsRes.data || [])
      
      const notifsRes = await api.get('/api/notifications')
      setNotifications(notifsRes.data || [])
      
      const peerReviewsRes = await api.get('/api/teacher/peer-reviews/moderate')
      setPeerReviews(peerReviewsRes.data || [])
      
      // Instead of mockDb, we will load recent sheets if available
      try {
        const recentRes = await api.get('/api/teacher/results')
        if (recentRes.data) {
          setRecentEvaluations(recentRes.data.slice(0, 5))
        }
      } catch (e) {
        setRecentEvaluations([])
      }
      // Since activities are not tracked in backend, we can clear them or keep a static empty list
      setActivities([])
    } catch (err) {
      console.error(err)
      const mockStats = mockDb.getDashboardStats()
      setStats(mockStats)
      setRecentEvaluations(mockDb.evaluations.slice(0, 5))
      setActivities(mockDb.activities.slice(0, 5))
    } finally {
      setLoading(false)
    }
  }

  const handleBroadcastAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!announcementTitle.trim() || !announcementMsg.trim() || !announcementClass) {
      alert('Please fill out all fields and select a class.')
      return
    }
    setBroadcasting(true)
    try {
      await api.post(`/api/teacher/classes/${announcementClass}/announcements`, {
        title: announcementTitle.trim(),
        message: announcementMsg.trim()
      })
      alert('Announcement broadcast successfully!')
      setAnnouncementTitle('')
      setAnnouncementMsg('')
    } catch (err) {
      alert('Failed to broadcast announcement.')
    } finally {
      setBroadcasting(false)
    }
  }

  const handleUploadSyllabus = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!syllabusTitle.trim() || !syllabusSubject.trim() || !syllabusFile) {
      alert('Please fill out all fields and select a file.')
      return
    }
    setUploadingSyllabus(true)
    const formData = new FormData()
    formData.append('title', syllabusTitle.trim())
    formData.append('subject', syllabusSubject.trim())
    formData.append('file', syllabusFile)
    
    try {
      await api.post('/api/teacher/syllabus', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      alert('Syllabus material uploaded successfully!')
      setSyllabusTitle('')
      setSyllabusSubject('')
      setSyllabusFile(null)
      const syllabusRes = await api.get('/api/teacher/syllabus')
      setSyllabusList(syllabusRes.data || [])
    } catch (err) {
      alert('Failed to upload syllabus material.')
    } finally {
      setUploadingSyllabus(false)
    }
  }

  const handleRespondSecondOpinion = async (requestId: string, opinion: string) => {
    if (!opinion.trim()) return
    try {
      await api.post(`/api/teacher/second-opinion/${requestId}/respond`, {
        opinion: opinion.trim()
      })
      alert('Second opinion feedback submitted successfully!')
      // reload
      const opinionsRes = await api.get('/api/teacher/second-opinion/pending')
      setPendingOpinions(opinionsRes.data)
    } catch (e) {
      alert('Failed to respond to peer request.')
    }
  }

  // Trigger interactive AI evaluation simulation
  const handleStartEvaluation = () => {
    if (evaluating) return
    setEvaluating(true)
    setEvalProgress(0)
    setEvalTimer(10)
    
    // Create a processing activity
    mockDb.activities.unshift({
      id: `act-${Date.now()}`,
      title: 'AI Started evaluating batch #104 (3 pending answer sheets)',
      time: 'Just now',
      type: 'eval_start'
    })
    setActivities(mockDb.activities.slice(0, 5))

    const stages = [
      'Extracting student handwritten text...',
      'Mapping structures to question paper rubrics...',
      'Calculating semantic similarity scoring...',
      'Validating marks allocation thresholds...',
      'Finalizing marks allocation and grading...'
    ]

    let currentProgress = 0
    const interval = setInterval(() => {
      currentProgress += 5
      setEvalProgress(currentProgress)
      setEvalTimer(Math.max(0, Math.ceil((100 - currentProgress) * 0.1)))

      const stageIndex = Math.min(
        Math.floor(currentProgress / 20),
        stages.length - 1
      )
      setEvalStatusText(stages[stageIndex])

      if (currentProgress >= 100) {
        clearInterval(interval)
        setEvaluating(false)
        setEvalProgress(0)
        
        // Update mock db status from pending/processing to completed
        mockDb.evaluations.forEach(ev => {
          if (ev.status === 'Pending' || ev.status === 'Processing') {
            ev.status = 'Completed'
            // generate dynamic marks if empty
            if (!ev.details || ev.details.length === 0) {
              ev.details = [
                {
                  id: `d-${ev.id}-0`,
                  question: 'Explain the difference between stack and queue data structures.',
                  reference_answer: 'Sample stack and queue answer.',
                  max_marks: 10,
                  student_answer: 'Stack is LIFO, queue is FIFO.',
                  similarity_score: 0.88,
                  marks_obtained: 8.5
                }
              ]
              ev.total_marks = 8.5
            }
          }
        })
        
        mockDb.activities.unshift({
          id: `act-${Date.now()}`,
          title: 'AI Batch evaluation completed (3 files parsed)',
          time: 'Just now',
          type: 'eval_end'
        })
        
        mockDb.saveToStorage()
        loadDashboardData()
      }
    }, 500)
  }

  // Mini sparkline SVG generator
  const renderSparkline = (data: number[], strokeColor: string) => {
    const min = Math.min(...data)
    const max = Math.max(...data)
    const range = max - min
    const width = 110
    const height = 32
    const points = data
      .map((val, idx) => {
        const x = (idx / (data.length - 1)) * width
        const y = height - 2 - ((val - min) / (range || 1)) * (height - 4)
        return `${x},${y}`
      })
      .join(' ')

    return (
      <svg width={width} height={height} className="overflow-visible opacity-80">
        {/* Glow path */}
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
          className="opacity-20 blur-[2px]"
        />
        {/* Main path */}
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
      </svg>
    )
  }

  if (loading && stats.total_question_papers === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 size={40} className="animate-spin text-foreground-500 mb-4" />
        <p className="text-sand-400 text-sm">Assembling dashboard panels...</p>
      </div>
    )
  }

  return (
    <div className="space-y-8 pb-12">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent">
            Teacher Dashboard
          </h1>
          <p className="text-sm text-sand-400 mt-1">
            Real-time insights and automated grading controls.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleStartEvaluation}
            disabled={evaluating}
            className={`btn-primary flex items-center gap-2 px-4 py-2 text-xs font-semibold ${
              evaluating ? 'opacity-70 cursor-not-allowed' : ''
            }`}
            data-cursor="hover"
          >
            {evaluating ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                AI Evaluating ({evalProgress}%)
              </>
            ) : (
              <>
                <Cpu size={15} />
                Evaluate Now
              </>
            )}
          </button>
          <Link
            to="/teacher/question-papers"
            className="btn-secondary flex items-center gap-2 px-4 py-2 text-xs font-semibold"
            data-cursor="hover"
          >
            <Upload size={15} />
            Upload Paper
          </Link>
        </div>
      </div>

      {/* STATISTICS CARDS (6 CARDS GRID) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* 1. Question Papers */}
        <GlassCard delay={0} hover className="relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <span className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/15">
              <FileText size={18} />
            </span>
            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded flex items-center gap-0.5">
              <TrendingUp size={10} /> +8%
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[11px] text-sand-500 font-medium uppercase tracking-wider">Question Papers</p>
            <p className="text-2xl font-bold mt-1 text-white">
              <AnimatedCounter value={stats.total_question_papers || 0} />
            </p>
          </div>
          <div className="mt-4 flex justify-end">
            {renderSparkline(sparklinesData.papers, '#3B82F6')}
          </div>
        </GlassCard>

        {/* 2. Answer Sheets */}
        <GlassCard delay={0.05} hover className="relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/15">
              <ClipboardList size={18} />
            </span>
            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded flex items-center gap-0.5">
              <TrendingUp size={10} /> +12%
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[11px] text-sand-500 font-medium uppercase tracking-wider">Answer Sheets</p>
            <p className="text-2xl font-bold mt-1 text-white">
              <AnimatedCounter value={stats.total_submissions ?? 0} />
            </p>
          </div>
          <div className="mt-4 flex justify-end">
            {renderSparkline(sparklinesData.sheets, '#10B981')}
          </div>
        </GlassCard>

        {/* 3. AI Evaluations */}
        <GlassCard delay={0.1} hover className="relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <span className="p-2 rounded-lg bg-primary-dark/10 text-foreground-400 border border-primary/15">
              <Cpu size={18} />
            </span>
            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded flex items-center gap-0.5">
              <TrendingUp size={10} /> +24%
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[11px] text-sand-500 font-medium uppercase tracking-wider">AI Evaluations</p>
            <p className="text-2xl font-bold mt-1 text-white">
              <AnimatedCounter value={stats.total_evaluated_sheets || 0} />
            </p>
          </div>
          <div className="mt-4 flex justify-end">
            {renderSparkline(sparklinesData.evals, '#8B5CF6')}
          </div>
        </GlassCard>

        {/* 4. Average Marks */}
        <GlassCard delay={0.15} hover className="relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <span className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/15">
              <TrendingUp size={18} />
            </span>
            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded flex items-center gap-0.5">
              <TrendingUp size={10} /> +3.2%
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[11px] text-sand-500 font-medium uppercase tracking-wider">Average Marks</p>
            <p className="text-2xl font-bold mt-1 text-white">
              <AnimatedCounter value={stats.average_marks || 0} decimals={1} />
            </p>
          </div>
          <div className="mt-4 flex justify-end">
            {renderSparkline(sparklinesData.marks, '#F59E0B')}
          </div>
        </GlassCard>

        {/* 5. Accuracy Ratio */}
        <GlassCard delay={0.2} hover className="relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/15">
              <UserCheck size={18} />
            </span>
            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded flex items-center gap-0.5">
              <TrendingUp size={10} /> +0.5%
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[11px] text-sand-500 font-medium uppercase tracking-wider">AI Accuracy</p>
            <p className="text-2xl font-bold mt-1 text-white">
              <AnimatedCounter value={stats.accuracy ?? 0} decimals={1} />%
            </p>
          </div>
          <div className="mt-4 flex justify-end">
            {renderSparkline(sparklinesData.accuracy, '#10B981')}
          </div>
        </GlassCard>

        {/* 6. Pending Reviews */}
        <GlassCard delay={0.25} hover className="relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <span className="p-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/15">
              <AlertCircle size={18} />
            </span>
            <span className="text-[10px] font-semibold text-red-400 bg-red-400/10 px-1.5 py-0.5 rounded flex items-center gap-0.5">
              -15%
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[11px] text-sand-500 font-medium uppercase tracking-wider">Pending Reviews</p>
            <p className="text-2xl font-bold mt-1 text-white">
              <AnimatedCounter value={stats.pending_reviews || 0} />
            </p>
          </div>
          <div className="mt-4 flex justify-end">
            {renderSparkline(sparklinesData.pending, '#EF4444')}
          </div>
        </GlassCard>
      </div>

      {/* DYNAMIC PROGRESS & QUICK ACTIONS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* EVALUATION PROGRESS */}
        <GlassCard className="flex flex-col justify-between h-full relative" delay={0.3}>
          <h3 className="text-sm font-semibold text-sand-200 flex items-center gap-2">
            <Sparkles size={16} className="text-foreground-400" />
            Evaluation Engine Status
          </h3>

          <div className="flex flex-col items-center justify-center py-6 flex-1">
            <div className="relative w-36 h-36 flex items-center justify-center">
              {/* Circular Progress Background */}
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="72"
                  cy="72"
                  r="62"
                  className="stroke-white/[0.04] fill-none"
                  strokeWidth="8"
                />
                <motion.circle
                  cx="72"
                  cy="72"
                  r="62"
                  className="stroke-primary-500 fill-none"
                  strokeWidth="8"
                  strokeDasharray="390"
                  strokeDashoffset={390 - (390 * (evaluating ? evalProgress : 100)) / 100}
                  strokeLinecap="round"
                  animate={evaluating ? {} : { strokeDashoffset: 0 }}
                  transition={{ duration: 0.5 }}
                />
              </svg>
              {/* Scanning Glow Ring (only active when evaluating) */}
              {evaluating && (
                <div className="absolute inset-2 border-2 border-dashed border-primary-400/40 rounded-full animate-spin duration-1000" />
              )}
              {/* Inner Circle Label */}
              <div className="absolute text-center">
                <span className="text-2xl font-extrabold text-white">
                  {evaluating ? `${evalProgress}%` : 'Idle'}
                </span>
                <p className="text-[10px] text-sand-500 uppercase mt-1 tracking-wider">
                  {evaluating ? 'Analyzing' : 'Ready'}
                </p>
              </div>
            </div>

            {/* Simulated processing log */}
            <div className="text-center mt-4 min-h-[30px] w-full px-4">
              <AnimatePresence mode="wait">
                {evaluating ? (
                  <motion.div
                    key="evaluating"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="space-y-1"
                  >
                    <p className="text-xs text-sand-300 font-medium truncate">{evalStatusText}</p>
                    <span className="text-[10px] text-sand-500 flex items-center justify-center gap-1">
                      <Clock size={12} /> Est: {evalTimer}s remaining
                    </span>
                  </motion.div>
                ) : (
                  <motion.p
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-xs text-sand-400"
                  >
                    All uploaded papers evaluated. Click <b>Evaluate Now</b> to simulate a batch job.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>
        </GlassCard>

        {/* QUICK ACTIONS */}
        <GlassCard className="flex flex-col h-full justify-between" delay={0.35}>
          <div>
            <h3 className="text-sm font-semibold text-sand-200">Quick Actions</h3>
            <p className="text-xs text-sand-500 mt-1">Frequently used administrative tasks.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 my-4">
            <Link
              to="/teacher/question-papers"
              className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.05] hover:border-primary/25 transition group text-left"
              data-cursor="hover"
            >
              <FileText size={20} className="text-blue-400 mb-2 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-sand-200 block">Question Papers</span>
              <span className="text-[10px] text-sand-500 mt-0.5 block">Review exams list</span>
            </Link>
            
            <Link
              to="/teacher/answer-sheets"
              className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.05] hover:border-primary/25 transition group text-left"
              data-cursor="hover"
            >
              <Upload size={20} className="text-emerald-400 mb-2 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-sand-200 block">Upload ZIP</span>
              <span className="text-[10px] text-sand-500 mt-0.5 block">Bulk imports</span>
            </Link>

            <Link
              to="/teacher/reports"
              className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.05] hover:border-primary/25 transition group text-left"
              data-cursor="hover"
            >
              <FileSpreadsheet size={20} className="text-amber-400 mb-2 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-sand-200 block">Generate Report</span>
              <span className="text-[10px] text-sand-500 mt-0.5 block">Class distribution</span>
            </Link>

            <button
              onClick={() => alert('Exporting evaluation results as PDF...')}
              className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.05] hover:border-primary/25 transition group text-left"
              data-cursor="hover"
            >
              <Download size={20} className="text-foreground-400 mb-2 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-sand-200 block">Export Excel</span>
              <span className="text-[10px] text-sand-500 mt-0.5 block">Download CSV/XLS</span>
            </button>
          </div>
        </GlassCard>

        {/* TIMELINE LOGGER */}
        <GlassCard className="flex flex-col h-full justify-between" delay={0.4}>
          <div>
            <h3 className="text-sm font-semibold text-sand-200">System Logs</h3>
            <p className="text-xs text-sand-500 mt-1">Audit timeline of recent activities.</p>
          </div>
          <div className="mt-4 space-y-3.5 flex-1 max-h-[220px] overflow-y-auto pr-1">
            {activities.map((act, index) => (
              <div key={act.id || index} className="flex gap-3 text-left">
                <div className="flex flex-col items-center">
                  <span className={`w-2 h-2 rounded-full mt-1.5 ring-4 ring-[#1B2430] ${
                    act.type === 'upload' ? 'bg-blue-400' :
                    act.type === 'eval_start' ? 'bg-amber-400 animate-pulse' :
                    act.type === 'eval_end' ? 'bg-primary-400' :
                    act.type === 'grades' ? 'bg-emerald-400' : 'bg-sand-500'
                  }`} />
                  {index < activities.length - 1 && (
                    <div className="w-0.5 h-10 bg-white/[0.04] mt-1" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-sand-300 leading-normal">{act.title}</p>
                  <span className="text-[10px] text-sand-500 block mt-0.5">{act.time}</span>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* INTERACTIVE ANALYTICS SECTION (Line, Area, Bar, Pie charts built with responsive SVGs) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CHART 1: PERFORMANCE OVERVIEW (Area & Line Chart combined) */}
        <GlassCard delay={0.45} className="flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold text-sand-200">Class Performance Grade Over Time</h3>
              <span className="text-xs text-foreground-400 font-semibold flex items-center gap-1">
                Avg: 67.5% <TrendingUp size={12} />
              </span>
            </div>
            <p className="text-xs text-sand-500 mt-0.5">Line vs Area representation of student scores across mid-terms.</p>
          </div>
          
          <div className="h-64 mt-6 relative w-full flex items-end">
            {/* Custom Interactive SVG Graph */}
            <svg viewBox="0 0 500 200" className="w-full h-full overflow-visible">
              {/* Gradients */}
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line x1="40" y1="20" x2="480" y2="20" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              <line x1="40" y1="70" x2="480" y2="70" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              <line x1="40" y1="120" x2="480" y2="120" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              <line x1="40" y1="170" x2="480" y2="170" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />

              {/* Y Axis Labels */}
              <text x="15" y="25" fill="#6b7280" fontSize="9" fontWeight="500">100%</text>
              <text x="15" y="75" fill="#6b7280" fontSize="9" fontWeight="500">75%</text>
              <text x="15" y="125" fill="#6b7280" fontSize="9" fontWeight="500">50%</text>
              <text x="15" y="175" fill="#6b7280" fontSize="9" fontWeight="500">25%</text>

              {/* Area Path */}
              <path
                d="M 50 170 C 120 130, 160 110, 200 130 C 240 150, 280 80, 350 90 C 400 100, 430 40, 470 50 L 470 170 Z"
                fill="url(#areaGrad)"
              />

              {/* Line Path */}
              <path
                d="M 50 170 C 120 130, 160 110, 200 130 C 240 150, 280 80, 350 90 C 400 100, 430 40, 470 50"
                fill="none"
                stroke="url(#lineGrad)"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Data points */}
              {[
                { x: 50, y: 170, label: 'Exam 1', score: '25%' },
                { x: 120, y: 130, label: 'Exam 2', score: '48%' },
                { x: 200, y: 130, label: 'Exam 3', score: '48%' },
                { x: 280, y: 80, label: 'Exam 4', score: '72%' },
                { x: 350, y: 90, label: 'Exam 5', score: '68%' },
                { x: 470, y: 50, label: 'Exam 6', score: '88%' }
              ].map((pt, i) => (
                <g key={i} className="group/pt cursor-pointer" onMouseEnter={() => setActiveChartPoint(pt)} onMouseLeave={() => setActiveChartPoint(null)}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="5"
                    fill="#111827"
                    stroke="#8b5cf6"
                    strokeWidth="2"
                    className="hover:scale-125 transition duration-200"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="9"
                    fill="#8b5cf6"
                    className="opacity-0 group-hover/pt:opacity-20 transition duration-200"
                  />
                  <text x={pt.x} y="190" fill="#6b7280" fontSize="9" textAnchor="middle" fontWeight="500">{pt.label}</text>
                </g>
              ))}
            </svg>

            {/* Interactive Tooltip popup */}
            {activeChartPoint && (
              <div
                className="absolute p-2 bg-brand-surface border border-white/[0.08] rounded-lg shadow-xl text-left pointer-events-none"
                style={{
                  left: `${(activeChartPoint.x / 500) * 100}%`,
                  bottom: `${((200 - activeChartPoint.y) / 200) * 100 + 5}%`,
                  transform: 'translateX(-50%)'
                }}
              >
                <span className="text-[10px] text-sand-500 font-semibold block">{activeChartPoint.label}</span>
                <span className="text-xs font-bold text-white block mt-0.5">Score: {activeChartPoint.score}</span>
              </div>
            )}
          </div>
        </GlassCard>

        {/* CHART 2: SUBJECT PERFORMANCE & DISTRIBUTION (Bar & Pie Charts side by side) */}
        <GlassCard delay={0.5} className="flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-sand-200">Evaluations Metrics & Score Distribution</h3>
            <p className="text-xs text-sand-500 mt-0.5">Bar distributions of marks vs Pie segment of class grades.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6 flex-1">
            {/* Bar Chart Component */}
            <div className="flex flex-col justify-between h-56">
              <span className="text-[10px] text-sand-500 uppercase tracking-wide font-semibold">Grades Frequency</span>
              <div className="flex justify-between items-end h-44 px-2">
                {[
                  { label: 'A', value: 35, color: '#8b5cf6' },
                  { label: 'B', value: 45, color: '#3b82f6' },
                  { label: 'C', value: 20, color: '#10b981' },
                  { label: 'D', value: 12, color: '#f59e0b' },
                  { label: 'F', value: 6, color: '#ef4444' }
                ].map((bar, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-2 group/bar w-8">
                    <div className="text-[9px] font-bold text-sand-300 opacity-0 group-hover/bar:opacity-100 transition-opacity duration-200">
                      {bar.value}%
                    </div>
                    {/* Glowing Bar */}
                    <div
                      className="w-5 rounded-t-md transition-all duration-500 ease-out group-hover/bar:brightness-110"
                      style={{
                        height: `${bar.value * 2.5}px`,
                        background: `linear-gradient(to top, ${bar.color}90, ${bar.color})`,
                        boxShadow: `0 0 10px ${bar.color}15`
                      }}
                    />
                    <span className="text-xs text-sand-500 font-semibold">{bar.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pie Chart Component */}
            <div className="flex flex-col justify-between items-center h-56">
              <span className="text-[10px] text-sand-500 uppercase tracking-wide font-semibold self-start">Accuracy Similarity</span>
              <div className="relative w-36 h-36 flex items-center justify-center">
                {/* SVG Pie Chart using Dasharray rings */}
                <svg width="100%" height="100%" viewBox="0 0 42 42" className="transform -rotate-90">
                  <circle cx="21" cy="21" r="15.915" fill="none" stroke="#ef4444" strokeWidth="4.2" />
                  <circle cx="21" cy="21" r="15.915" fill="none" stroke="#f59e0b" strokeWidth="4.2" strokeDasharray="94 6" strokeDashoffset="0" />
                  <circle cx="21" cy="21" r="15.915" fill="none" stroke="#10b981" strokeWidth="4.2" strokeDasharray="80 20" strokeDashoffset="0" />
                  <circle cx="21" cy="21" r="15.915" fill="none" stroke="#8b5cf6" strokeWidth="4.2" strokeDasharray="60 40" strokeDashoffset="0" />
                </svg>
                <div className="absolute text-center bg-[#1B2430] w-[90px] h-[90px] rounded-full flex flex-col items-center justify-center border border-white/[0.04]">
                  <span className="text-lg font-bold text-white">Gemini</span>
                  <span className="text-[9px] text-sand-400">1.5 Pro</span>
                </div>
              </div>

              {/* Pie Labels Legend */}
              <div className="flex gap-2 flex-wrap justify-center mt-2">
                <span className="text-[9px] text-sand-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-primary-dark" /> &gt;90% match</span>
                <span className="text-[9px] text-sand-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> 80-90%</span>
                <span className="text-[9px] text-sand-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> 60-80%</span>
              </div>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* NEW INTEGRATED DASHBOARD WIDGETS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 my-8">
        
        {/* COLUMN 1: WORKLISTS & REMINDERS */}
        <div className="space-y-8 text-left">
          
          {/* 1. Pending Batches Queue */}
          <GlassCard className="p-6">
            <h3 className="font-display text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Clock size={16} className="text-amber-500" />
              My Pending Batches Queue
            </h3>
            <div className="space-y-3">
              {Array.isArray(pendingBatches) && pendingBatches.length > 0 ? (
                pendingBatches.map(b => (
                  <div key={b.batch_id} className="p-3.5 bg-background border border-foreground-light rounded-xl flex justify-between items-center text-xs">
                    <div>
                      <h4 className="font-bold text-white text-[13px]">{b.exam_name}</h4>
                      <span className="text-[10px] text-foreground-dim">{b.subject} | Status: <span className="font-semibold uppercase text-amber-500">{b.status}</span></span>
                    </div>
                    <div className="text-right flex items-center gap-3">
                      <div>
                        <span className="font-extrabold text-white text-xs block">{b.processed_count} / {b.total_count} Evaluated</span>
                        {b.failed_count > 0 && <span className="text-[9px] font-bold text-red-500 block">{b.failed_count} Failed</span>}
                      </div>
                      <Link
                        to={`/teacher/results`}
                        className="px-2.5 py-1.5 rounded bg-primary hover:bg-primary-dark text-white font-bold text-[10px] uppercase shadow-sm transition"
                      >
                        Audit
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center bg-background/10 border border-foreground-light rounded-xl text-foreground-muted text-xs italic">
                  All uploaded batches have completed grading and audit checks.
                </div>
              )}
            </div>
          </GlassCard>

          {/* 2. Flagged Student Follow-ups */}
          <GlassCard className="p-6">
            <h3 className="font-display text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Flag size={16} className="text-amber-400 fill-amber-400" />
              Follow-up Reminders
            </h3>
            <div className="space-y-3">
              {followUps.map(f => (
                <div key={f.evaluation_id} className="p-3.5 bg-background border border-foreground-light rounded-xl flex justify-between items-center text-xs">
                  <div>
                    <h4 className="font-bold text-white text-[13px]">{f.student_name}</h4>
                    <p className="text-[11px] text-foreground-muted mt-0.5 font-medium italic">"{f.follow_up_reason || 'Needs review check.'}"</p>
                    <span className="text-[9px] text-foreground-dim block mt-0.5">{f.exam_name} | Grade: {f.percentage.toFixed(1)}% ({f.grade})</span>
                  </div>
                  <Link
                    to={`/teacher/results?sheet=${f.evaluation_id}`}
                    className="px-2.5 py-1.5 rounded bg-card hover:bg-card text-foreground-lighter font-semibold text-[10px]"
                  >
                    Inspect
                  </Link>
                </div>
              ))}
              {followUps.length === 0 && (
                <div className="p-6 text-center bg-background/10 border border-foreground-light rounded-xl text-foreground-muted text-xs italic">
                  No student evaluations flagged for follow-up reminders.
                </div>
              )}
            </div>
          </GlassCard>

          {/* Early Warning Alerts */}
          <GlassCard className="p-6">
            <h3 className="font-display text-sm font-bold text-white mb-4 flex items-center gap-2">
              <AlertCircle size={16} className="text-rose-500 fill-rose-500/10" />
              Academic Warning List (At-Risk)
            </h3>
            <div className="space-y-3">
              {warnings.map((w, idx) => (
                <div key={idx} className="p-3 bg-rose-500/5 border border-rose-500/15 rounded-xl flex justify-between items-center text-xs text-left">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-white text-[13px]">{w.student_name}</h4>
                      <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded border uppercase ${
                        w.warning_type === 'Critical Fail' 
                          ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' 
                          : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                      }`}>
                        {w.warning_type}
                      </span>
                    </div>
                    <div className="text-[10px] text-foreground-muted mt-1">
                      Class: {w.class_id} • Subject: {w.subject_id}
                    </div>
                    <div className="text-[10px] text-foreground-dim">
                      Proj: <span className="text-rose-400 font-semibold">{w.predicted_percentage}%</span> (Passing: {w.passing_threshold}%)
                    </div>
                  </div>
                  <Link
                    to="/teacher/term-results"
                    className="px-2.5 py-1.5 rounded bg-card hover:bg-card text-foreground-lighter font-semibold text-[10px]"
                  >
                    Gradebook
                  </Link>
                </div>
              ))}
              {warnings.length === 0 && (
                <div className="p-6 text-center bg-background/10 border border-foreground-light rounded-xl text-foreground-muted text-xs italic">
                  All students projected to pass successfully. Excellent!
                </div>
              )}
            </div>
          </GlassCard>

          {/* 3. Peer opinion Requests pending review */}
          <GlassCard className="p-6">
            <h3 className="font-display text-sm font-bold text-white mb-4 flex items-center gap-2">
              <MessageSquare size={16} className="text-indigo-400" />
              Pending Peer Second Opinion Requests
            </h3>
            <div className="space-y-4">
              {pendingOpinions.map(r => (
                <div key={r.id} className="p-3.5 bg-background border border-foreground-light rounded-xl space-y-3 text-xs">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-white text-[13px]">Request from: {r.requested_by_name}</h4>
                      <span className="text-[9px] text-foreground-dim">{r.exam_name} ({r.subject}) | Q{r.question_number}</span>
                    </div>
                    <span className="text-[10px] text-indigo-400 font-bold bg-indigo-950/20 px-2 py-0.5 rounded border border-indigo-900/10">Advisory Review</span>
                  </div>
                  <div className="p-2.5 bg-background/40 border border-foreground-light rounded-lg text-foreground-muted text-[11px] italic">
                    "{r.message}"
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-bold text-foreground-muted">Student Answer</span>
                    <p className="p-2 bg-background border border-foreground-light rounded text-foreground-lighter leading-relaxed">{r.student_answer}</p>
                  </div>
                  
                  {/* Respond form inline */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      const form = e.currentTarget
                      const input = form.elements.namedItem('opinion') as HTMLInputElement
                      handleRespondSecondOpinion(r.id, input.value)
                      form.reset()
                    }}
                    className="flex gap-2 pt-1"
                  >
                    <input
                      type="text"
                      name="opinion"
                      placeholder="Type your opinion/feedback..."
                      className="flex-1 bg-background border border-foreground-light text-xs px-2.5 py-1 rounded text-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 rounded text-[10px] text-white font-bold uppercase shadow-sm transition"
                    >
                      Submit
                    </button>
                  </form>
                </div>
              ))}
              {pendingOpinions.length === 0 && (
                <div className="p-6 text-center bg-background/10 border border-foreground-light rounded-xl text-foreground-muted text-xs italic">
                  No pending second opinion review requests from co-teachers.
                </div>
              )}
            </div>
          </GlassCard>

        </div>

        {/* COLUMN 2: ANALYTICS TRANSPARENCY & ANNOUNCEMENTS */}
        <div className="space-y-8 text-left">
          
          {/* 1. Grading Pattern Transparency Widget */}
          {gradingPattern && (
            <GlassCard className="p-6">
              <h3 className="font-display text-sm font-bold text-white mb-4 flex items-center gap-2">
                <BarChart3 size={16} className="text-foreground-400" />
                My Grading Pattern & Overrides
              </h3>
              
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="p-3 bg-background border border-foreground-light rounded-xl">
                  <span className="text-[9px] uppercase font-bold text-foreground-dim block">Override Frequency</span>
                  <span className="text-lg font-extrabold text-white mt-1 block">{gradingPattern.override_frequency}%</span>
                  <span className="text-[10px] text-foreground-dim block mt-0.5">Evaluations manual override rate.</span>
                </div>
                <div className="p-3 bg-background border border-foreground-light rounded-xl">
                  <span className="text-[9px] uppercase font-bold text-foreground-dim block">Average Override Delta</span>
                  <span className="text-lg font-extrabold text-white mt-1 block">+{gradingPattern.override_delta} Marks</span>
                  <span className="text-[10px] text-foreground-dim block mt-0.5">Average manual adjustment delta.</span>
                </div>
              </div>

              {/* Subject comparison list */}
              <div className="space-y-4">
                <span className="text-[10px] uppercase font-bold text-foreground-muted block tracking-wider">Subject Average Comparison</span>
                <div className="space-y-3 text-xs">
                  {gradingPattern.subjects.map((sub: any, idx: number) => (
                    <div key={idx} className="space-y-1.5 p-3.5 bg-background border border-foreground-light rounded-xl">
                      <div className="flex justify-between font-bold text-white">
                        <span>{sub.subject}</span>
                        <span>My Avg: {sub.my_average}% | Overall Avg: {sub.subject_average}%</span>
                      </div>
                      
                      {/* Bar comparative gauge */}
                      <div className="space-y-1">
                        <div className="w-full h-2 rounded bg-background overflow-hidden relative">
                          <div className="h-full bg-primary-dark rounded absolute left-0 top-0 transition-all duration-500" style={{ width: `${sub.my_average}%` }} />
                          <div className="h-full w-0.5 bg-amber-400 absolute top-0 z-10" style={{ left: `${sub.subject_average}%` }} title="Overall average marker" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>
          )}

          {/* 2. Admin Spotcheck concern notifications */}
          {notifications.some(n => n.title.includes("Moderation") && !n.is_read) && (
            <GlassCard className="p-6 border border-red-500/20 bg-red-950/10">
              <h3 className="font-display text-sm font-bold text-red-400 mb-4 flex items-center gap-2">
                <AlertCircle size={16} className="text-red-400" />
                Moderation Spotcheck Concerns
              </h3>
              <div className="space-y-3">
                {notifications.filter(n => n.title.includes("Moderation") && !n.is_read).map(n => (
                  <div key={n.id} className="p-3 bg-red-950/20 border border-red-500/10 rounded-xl text-xs text-foreground-lighter">
                    <div className="flex justify-between items-center font-bold text-red-400 mb-1">
                      <span>{n.title}</span>
                      <button
                        onClick={() => api.put(`/api/notifications/${n.id}/read`).then(() => loadDashboardData())}
                        className="text-[9px] uppercase font-bold text-foreground-muted hover:text-white transition"
                      >
                        Dismiss
                      </button>
                    </div>
                    <p>{n.message}</p>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {/* 3. Broadcast Announcement */}
          <GlassCard className="p-6">
            <h3 className="font-display text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Sparkles size={16} className="text-foreground-400" />
              Broadcast Announcement to Class
            </h3>
            <form onSubmit={handleBroadcastAnnouncement} className="space-y-3 text-xs text-left">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-bold text-foreground-muted">Class Room</label>
                  <select
                    value={announcementClass}
                    onChange={(e) => setAnnouncementClass(e.target.value)}
                    className="w-full bg-background border border-foreground-light rounded px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="">Select Classroom</option>
                    {classesList.map((c: any) => (
                      <option key={c.class_name} value={c.class_name}>{c.class_name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-bold text-foreground-muted">Announcement Title</label>
                  <input
                    type="text"
                    value={announcementTitle}
                    onChange={(e) => setAnnouncementTitle(e.target.value)}
                    placeholder="e.g. Schedule for Final Exam"
                    className="w-full bg-background border border-foreground-light rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-[10px] uppercase font-bold text-foreground-muted">Broadcast message</label>
                <textarea
                  rows={2}
                  value={announcementMsg}
                  onChange={(e) => setAnnouncementMsg(e.target.value)}
                  placeholder="Type class broadcast message announcement..."
                  className="w-full bg-background border border-foreground-light rounded p-2 text-xs text-foreground-lighter focus:outline-none"
                />
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={broadcasting}
                  className="px-4 py-1.5 rounded-lg bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-md transition disabled:opacity-50"
                >
                  {broadcasting ? 'Broadcasting...' : 'Broadcast'}
                </button>
              </div>
            </form>
          </GlassCard>

          {/* 4. Upload Syllabus Materials */}
          <GlassCard className="p-6">
            <h3 className="font-display text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Upload size={16} className="text-indigo-400" />
              Upload Syllabus & Reference Materials
            </h3>
            <form onSubmit={handleUploadSyllabus} className="space-y-3 text-xs text-left">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-bold text-foreground-muted">Document Title</label>
                  <input
                    type="text"
                    value={syllabusTitle}
                    onChange={(e) => setSyllabusTitle(e.target.value)}
                    placeholder="e.g. Physics Cheat Sheet"
                    className="w-full bg-background border border-foreground-light rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-bold text-foreground-muted">Subject</label>
                  <input
                    type="text"
                    value={syllabusSubject}
                    onChange={(e) => setSyllabusSubject(e.target.value)}
                    placeholder="e.g. Physics"
                    className="w-full bg-background border border-foreground-light rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-[10px] uppercase font-bold text-foreground-muted">Select File (PDF, ZIP, images)</label>
                <input
                  type="file"
                  onChange={(e) => setSyllabusFile(e.target.files?.[0] || null)}
                  className="w-full bg-background border border-foreground-light rounded px-2.5 py-1 text-xs text-foreground-lighter"
                />
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={uploadingSyllabus}
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition disabled:opacity-50"
                >
                  {uploadingSyllabus ? 'Uploading...' : 'Upload Reference'}
                </button>
              </div>
            </form>
          </GlassCard>

        </div>
      </div>

      {/* RECENT EVALUATIONS TABLE */}
      <GlassCard delay={0.55} className="overflow-hidden">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-sm font-semibold text-sand-200">Recent Evaluations</h3>
            <p className="text-xs text-sand-500 mt-0.5">Overview of newly evaluated student answer sheets.</p>
          </div>
          <Link
            to="/teacher/results"
            className="text-xs text-foreground-400 hover:text-foreground-300 font-semibold flex items-center gap-1 group"
            data-cursor="hover"
          >
            View all results
            <ChevronRight size={14} className="group-hover:translate-x-0.5 transition" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-sand-300">
            <thead>
              <tr className="border-b border-white/[0.06] text-sand-500 font-semibold text-[10px] uppercase tracking-wider">
                <th className="pb-3 pl-2">Student Name</th>
                <th className="pb-3">Subject / Paper</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">AI Score</th>
                <th className="pb-3 text-right">Teacher Score</th>
                <th className="pb-3 text-right">Diff</th>
                <th className="pb-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentEvaluations.map((ev, index) => {
                // Calculate discrepancy
                const aiScore = ev.total_marks
                const teacherScore = ev.status === 'Completed' ? ev.total_marks : 0
                const diff = ev.status === 'Completed' ? parseFloat((teacherScore - aiScore).toFixed(1)) : 0
                
                return (
                  <tr
                    key={ev.id || index}
                    className="border-b border-white/[0.04] hover:bg-white/[0.01] transition-colors"
                  >
                    <td className="py-4 pl-2 font-medium text-white flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-white/[0.04] border border-white/[0.06] flex items-center justify-center font-bold text-[10px] text-foreground-300">
                        {ev.student_name.charAt(0)}
                      </div>
                      {ev.student_name}
                    </td>
                    <td className="py-4">
                      <p className="font-semibold text-sand-200">{ev.exam_name}</p>
                      <span className="text-[10px] text-sand-500 block mt-0.5">{ev.subject}</span>
                    </td>
                    <td className="py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        ev.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        ev.status === 'Processing' ? 'bg-primary-dark/10 text-foreground-400 border border-primary/20' :
                        ev.status === 'Pending' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                        'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}>
                        {ev.status === 'Completed' && <CheckCircle2 size={10} />}
                        {ev.status === 'Processing' && <Loader2 size={10} className="animate-spin" />}
                        {ev.status === 'Pending' && <Clock size={10} />}
                        {ev.status === 'Failed' && <XCircle size={10} />}
                        {ev.status}
                      </span>
                    </td>
                    <td className="py-4 text-right font-bold text-foreground-400">
                      {ev.status === 'Completed' ? `${aiScore.toFixed(1)}` : '—'}
                    </td>
                    <td className="py-4 text-right font-bold text-white">
                      {ev.status === 'Completed' ? `${teacherScore.toFixed(1)}` : '—'}
                    </td>
                    <td className="py-4 text-right font-medium">
                      {ev.status === 'Completed' ? (
                        diff === 0 ? (
                          <span className="text-sand-500">0.0</span>
                        ) : diff > 0 ? (
                          <span className="text-emerald-400">+{diff}</span>
                        ) : (
                          <span className="text-red-400">{diff}</span>
                        )
                      ) : '—'}
                    </td>
                    <td className="py-4 text-center">
                      <Link
                        to={ev.status === 'Completed' ? `/teacher/results?sheet=${ev.id}` : `/teacher/ai-evaluation`}
                        className="px-2.5 py-1 rounded bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.08] hover:text-white transition inline-block text-[10px] font-semibold"
                        data-cursor="hover"
                      >
                        {ev.status === 'Completed' ? 'Review Insights' : 'Inspect'}
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* PEER MODERATION & DYNAMIC BLUEPRINTS PANEL */}
      {(features.blueprint_generator || features.peer_evaluation) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Exam Blueprint Generator Card */}
          {features.blueprint_generator && (
            <>
              <GlassCard className="p-6 text-left space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <Sparkles className="text-indigo-400" size={16} /> AI Exam Blueprint Generator
                </h3>
                <p className="text-xs text-foreground-dim mt-1">Specify class, subject, and topics to auto-generate structured test blueprints.</p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-foreground-dim mb-1">Class Section</label>
                  <input
                    type="text"
                    placeholder="e.g. Class 10-A"
                    value={blueprintForm.class_id}
                    onChange={e => setBlueprintForm({ ...blueprintForm, class_id: e.target.value })}
                    className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-3 py-2 text-white outline-none focus:border-indigo-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-foreground-dim mb-1">Subject Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Biology"
                    value={blueprintForm.subject}
                    onChange={e => setBlueprintForm({ ...blueprintForm, subject: e.target.value })}
                    className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-3 py-2 text-white outline-none focus:border-indigo-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-foreground-dim mb-1">Syllabus Topics (comma-separated)</label>
                  <textarea
                    placeholder="e.g. Mitochondria, Cell Division, ATP energy pathways"
                    value={blueprintForm.topics}
                    onChange={e => setBlueprintForm({ ...blueprintForm, topics: e.target.value })}
                    rows={2}
                    className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-3 py-2 text-white outline-none focus:border-indigo-500 transition resize-none"
                  />
                </div>

                {blueprintResult && (
                  <div className="p-3 bg-emerald-500/5 border border-emerald-500/15 rounded-xl space-y-1">
                    <span className="text-[9px] uppercase font-bold text-emerald-400">Generated Exam:</span>
                    <span className="block font-semibold text-white">{blueprintResult.exam_name}</span>
                    <span className="block text-[9px] text-foreground-dim font-mono">Paper ID: {blueprintResult.paper_id}</span>
                  </div>
                )}

                <button
                  onClick={handleGenerateBlueprint}
                  disabled={generatingBlueprint}
                  className="btn-primary w-full py-2 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  {generatingBlueprint ? <Loader2 size={12} className="animate-spin" /> : 'Generate Blueprint Exam'}
                </button>
              </div>
            </GlassCard>

            <GlassCard className="p-6 text-left space-y-4 mt-6">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <Sparkles className="text-foreground-400" size={16} /> AI Rubrics Suggestion Wizard
                </h3>
                <p className="text-xs text-foreground-dim mt-1">Generate clear evaluation rubrics for any subject topic instantly.</p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-foreground-dim mb-1">Subject</label>
                    <input
                      type="text"
                      placeholder="e.g. Physics"
                      value={rubricForm.subject}
                      onChange={e => setRubricForm({ ...rubricForm, subject: e.target.value })}
                      className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-3 py-2 text-white outline-none focus:border-indigo-500 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-foreground-dim mb-1">Max Marks</label>
                    <input
                      type="number"
                      placeholder="e.g. 10"
                      value={rubricForm.max_marks}
                      onChange={e => setRubricForm({ ...rubricForm, max_marks: e.target.value })}
                      className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-3 py-2 text-white outline-none focus:border-indigo-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-foreground-dim mb-1">Topic Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Projectile Motion"
                    value={rubricForm.topic}
                    onChange={e => setRubricForm({ ...rubricForm, topic: e.target.value })}
                    className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-3 py-2 text-white outline-none focus:border-indigo-500 transition"
                  />
                </div>

                {suggestedRubrics && (
                  <div className="p-3 bg-indigo-500/5 border border-indigo-500/15 rounded-xl space-y-2">
                    <span className="text-[9px] uppercase font-bold text-indigo-400">AI Suggested Rubrics Criteria:</span>
                    <div className="space-y-1.5">
                      {suggestedRubrics.map((r, i) => (
                        <div key={i} className="text-[11px] leading-relaxed text-foreground-light border-b border-white/[0.03] pb-1.5 last:border-0 last:pb-0">
                          <div className="flex justify-between font-bold text-white">
                            <span>• {r.category}</span>
                            <span className="text-foreground-400">{r.max_marks} marks</span>
                          </div>
                          <p className="text-[10px] text-foreground-dim">{r.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-1.5">
                  <button
                    onClick={handleGenerateRubrics}
                    disabled={generatingRubric}
                    className="btn-secondary flex-1 py-2 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    {generatingRubric ? <Loader2 size={12} className="animate-spin" /> : 'Suggest AI Rubrics'}
                  </button>

                  <div className="flex-1 flex gap-1.5">
                    <select
                      value={boardName}
                      onChange={(e) => setBoardName(e.target.value)}
                      className="bg-[#111827] border border-white/[0.08] rounded-xl px-2.5 text-[10px] text-white outline-none"
                    >
                      <option value="CBSE">CBSE Board</option>
                      <option value="Cambridge">Cambridge</option>
                    </select>
                    <button
                      onClick={handleImportBoardRubrics}
                      disabled={importingBoard}
                      className="btn-primary flex-1 py-2 text-[10px] font-bold flex items-center justify-center"
                    >
                      {importingBoard ? 'Importing...' : 'Import Board'}
                    </button>
                  </div>
                </div>
              </div>
            </GlassCard>
          </>
        )}

          {/* Peer Evaluation Moderation Queue */}
          {features.peer_evaluation && (
            <GlassCard className="p-6 text-left space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <UserCheck className="text-teal-400" size={16} /> Double-Blind Peer Review Moderation
                </h3>
                <p className="text-xs text-foreground-dim mt-1">Review classmate grading reviews and override with final authorized marks.</p>
              </div>

              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {peerReviews.map((item, idx) => (
                  <div key={idx} className="p-3.5 bg-white/[0.01] border border-white/[0.05] rounded-xl space-y-2 text-xs">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[9px] font-bold text-foreground-dim block">SUBMISSION OBJECT ID</span>
                        <span className="font-mono text-white text-[10px]">{item.submission_id}</span>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="px-2 py-0.5 rounded text-[8px] font-bold bg-white/[0.04] text-foreground-muted">
                          Peer Score: {Object.values(item.marks).reduce((a: any, b: any) => a + b, 0)}
                        </span>
                      </div>
                    </div>

                    {item.is_outlier && (
                      <div className="p-2 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-lg font-bold flex items-center gap-1.5 text-[9px] uppercase tracking-wide">
                        <ShieldAlert size={12} className="animate-pulse" /> Outlier Flagged (Class Avg: {item.class_average})
                      </div>
                    )}

                    <div className="text-[10px] text-foreground-muted italic bg-black/20 p-2 rounded-lg">
                      "{item.comments}"
                    </div>

                    {moderatingSubId === item.submission_id ? (
                      <div className="pt-2 border-t border-white/[0.04] space-y-2.5">
                        <div className="flex gap-2">
                          <input
                            type="number"
                            placeholder="Moderated Marks"
                            value={moderatedMarks}
                            onChange={e => setModeratedMarks(e.target.value)}
                            className="w-32 bg-[#111827] border border-white/[0.08] rounded-lg px-2.5 py-1 text-xs text-white"
                          />
                          <input
                            type="text"
                            placeholder="Reason for Override"
                            value={moderationReason}
                            onChange={e => setModerationReason(e.target.value)}
                            className="flex-1 bg-[#111827] border border-white/[0.08] rounded-lg px-2.5 py-1 text-xs text-white"
                          />
                        </div>
                        <div className="flex justify-end gap-1.5">
                          <button onClick={() => setModeratingSubId(null)} className="px-2.5 py-1 border border-white/[0.08] rounded hover:bg-white/[0.02] text-[10px]">
                            Cancel
                          </button>
                          <button
                            onClick={() => handleModeratePeerReview(item.submission_id)}
                            disabled={submittingModeration}
                            className="px-3 py-1 rounded bg-teal-650 hover:bg-teal-600 text-white font-bold text-[10px]"
                          >
                            Confirm Override
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-between items-center pt-1">
                        <span className="text-[9px] text-foreground-dim">Student ID: {item.student_id}</span>
                        <button
                          onClick={() => {
                            setModeratingSubId(item.submission_id)
                            setModeratedMarks(String(Object.values(item.marks).reduce((a: any, b: any) => a + b, 0)))
                          }}
                          className="text-[10px] font-bold text-teal-400 hover:text-teal-300 transition underline decoration-dotted"
                        >
                          Override Grade
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {peerReviews.length === 0 && (
                  <div className="p-6 text-center bg-background/10 border border-foreground-light rounded-xl text-foreground-muted text-xs italic">
                    No peer reviews submitted for moderation review.
                  </div>
                )}
              </div>
            </GlassCard>
          )}

          {/* 1. Offline Mobile Scanner Emulator CARD */}
          <GlassCard className="p-6 text-left space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-display">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-405"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" x2="12" y1="18" y2="18"/></svg>
                Offline Mobile Scanner Emulator
              </h3>
              <p className="text-xs text-foreground-dim mt-1">Simulate local camera scans saved in offline storage when internet connection is cut off.</p>
            </div>

            <div className="space-y-3">
              {offlineQueue.length === 0 ? (
                <div className="p-4 bg-emerald-500/5 border border-emerald-500/15 rounded-xl text-center text-xs text-emerald-405 font-bold">
                  ✓ All offline scans synchronized with cloud storage.
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="text-[10px] uppercase font-bold text-foreground-dim">Offline Queued Items ({offlineQueue.length})</div>
                  <div className="space-y-2 max-h-[150px] overflow-y-auto pr-1">
                    {offlineQueue.map((item, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.04] flex justify-between items-center text-xs">
                        <div>
                          <span className="font-bold text-white block">{item.studentName}</span>
                          <span className="text-[10px] text-foreground-muted">{item.examName} • {item.file}</span>
                        </div>
                        <span className="text-[10px] text-foreground-dim font-mono">{item.size}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={handleSyncOfflineQueue}
                    disabled={syncingOffline}
                    className="btn-primary w-full py-1.5 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    {syncingOffline ? <Loader2 size={12} className="animate-spin" /> : 'Synchronize Scanner Queue'}
                  </button>
                </div>
              )}
            </div>
          </GlassCard>

          {/* 2. Student Mental Wellness Sentiment Checks CARD */}
          <GlassCard className="p-6 text-left space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-display">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-teal-400"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/></svg>
                Student Mental Wellness Auditor
              </h3>
              <p className="text-xs text-foreground-dim mt-1">Sentiment monitoring scans clarification text prompts to check mental health thresholds.</p>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="text-[10px] uppercase font-bold text-foreground-dim">Student Sentiment Logs</div>
              <div className="space-y-2">
                {wellnessList.length === 0 ? (
                  <div className="text-center py-6 text-foreground-dim text-xs italic">Loading wellness tracking data...</div>
                ) : (
                  wellnessList.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                      <div>
                        <span className="font-semibold text-white">{item.student_name}</span>
                        <span className="text-[10px] text-foreground-dim block">ID: {item.student_id}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-foreground-muted font-mono">Score: {item.chat_sentiment_score}</span>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase border ${
                          item.stress_flag === 'critical'
                            ? 'bg-rose-500/10 text-rose-450 border-rose-500/20'
                            : item.stress_flag === 'average'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            : 'bg-emerald-500/10 text-emerald-455 border-emerald-500/20'
                        }`}>
                          {item.stress_flag}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  )
}




