import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../services/api'
import GlassCard from '../components/ui/GlassCard'
import {
  ArrowLeft,
  Download,
  Loader2,
  FileCheck,
  Edit2,
  Save,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  FileText,
  TrendingUp,
  Percent,
  Cpu,
  Bookmark,
  Scale,
  Check,
  X,
  MessageSquare,
  Plus,
  Trash,
  Keyboard,
  Flag
} from 'lucide-react'

interface QuestionDetail {
  id: string
  question: string
  reference_answer: string
  max_marks: number
  student_answer: string
  similarity_score: number
  marks_obtained: number
  feedback: string
}

interface EvaluationResult {
  id: string
  student_name: string
  student_roll: string | null
  exam_name: string
  obtained_marks: number
  total_marks: number
  percentage: number
  grade: string
  plagiarism_score: number
  flagged_for_review: boolean
  confidence_level?: string
  private_notes?: string | null
  created_at: string
  details: QuestionDetail[]
}

interface Dispute {
  id: string
  evaluation_id: string
  question_number: number
  raised_by: string
  reason: string
  status: string
  resolution_notes?: string
  resolved_at?: string
}

export default function EvaluationResultsPage() {
  const { id } = useParams<{ id: string }>()
  
  const [evalResult, setEvalResult] = useState<EvaluationResult | null>(null)
  const [disputes, setDisputes] = useState<Dispute[]>([])
  const [loading, setLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [editedMarks, setEditedMarks] = useState<{ [key: string]: number }>({})
  const [editedFeedbacks, setEditedFeedbacks] = useState<{ [key: string]: string }>({})
  const [saving, setSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Private notes
  const [privateNotes, setPrivateNotes] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)

  // Raise dispute modal/form
  const [showDisputeForm, setShowDisputeForm] = useState<number | null>(null) // question number
  const [disputeReason, setDisputeReason] = useState('')
  const [raisingDispute, setRaisingDispute] = useState(false)

  // Resolve dispute form
  const [resolvingDisputeId, setResolvingDisputeId] = useState<string | null>(null)
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [overrideMarks, setOverrideMarks] = useState<string>('')
  const [resolvingDispute, setResolvingDispute] = useState(false)

  // Annotations
  const [annotations, setAnnotations] = useState<{ [qId: string]: any[] }>({})
  const [showAnnotationInput, setShowAnnotationInput] = useState<{ qId: string, x: number, y: number } | null>(null)
  const [newAnnotationText, setNewAnnotationText] = useState('')
  const [savingAnnotations, setSavingAnnotations] = useState(false)

  // Follow-up Flag
  const [flagFollowUp, setFlagFollowUp] = useState(false)
  const [followUpReason, setFollowUpReason] = useState('')
  const [showFollowUpModal, setShowFollowUpModal] = useState(false)
  const [savingFollowUp, setSavingFollowUp] = useState(false)

  // Second Opinion Requests
  const [showSecondOpinionModal, setShowSecondOpinionModal] = useState<{ qId: string, qNum: number } | null>(null)
  const [peerEmail, setPeerEmail] = useState('')
  const [secondOpinionMessage, setSecondOpinionMessage] = useState('')
  const [submittingSecondOpinion, setSubmittingSecondOpinion] = useState(false)
  const [questionOpinions, setQuestionOpinions] = useState<{ [qNum: number]: any[] }>({})

  // Keyboard Shortcuts & Navigation
  const [activeQuestionIndex, setActiveQuestionIndex] = useState<number | null>(null)
  const [showShortcutOverlay, setShowShortcutOverlay] = useState(false)

  // Batch Review Session Summary
  const [startTime] = useState(Date.now())
  const [showSummaryModal, setShowSummaryModal] = useState(false)
  const [sessionSummary, setSessionSummary] = useState<{
    totalReviewed: number
    agreedCount: number
    overriddenCount: number
    timeSpent: string
  } | null>(null)

  // Regrade Batch strictness
  const [regrading, setRegrading] = useState(false)
  const [selectedStrictness, setSelectedStrictness] = useState('medium')

  // Feedback Templates
  const [feedbackTemplates, setFeedbackTemplates] = useState<string[]>([])
  const [newTemplateText, setNewTemplateText] = useState('')
  const [savingTemplate, setSavingTemplate] = useState(false)

  useEffect(() => {
    if (id) {
      fetchEvaluation(id)
      fetchDisputes()
      fetchFeedbackTemplates()
    }
  }, [id])

  const fetchEvaluation = async (evalId: string) => {
    setLoading(true)
    try {
      const res = await api.get(`/api/evaluations/${evalId}`)
      setEvalResult(res.data)
      setPrivateNotes(res.data.private_notes || '')
      setFlagFollowUp(res.data.flag_follow_up || false)
      setFollowUpReason(res.data.follow_up_reason || '')
      
      const initialMarks: { [key: string]: number } = {}
      const initialFeedbacks: { [key: string]: string } = {}
      const initialAnns: { [key: string]: any[] } = {}
      res.data.details.forEach((det: any) => {
        initialMarks[det.id] = det.marks_obtained
        initialFeedbacks[det.id] = det.feedback || ''
        initialAnns[det.id] = det.annotations || []
      })
      setEditedMarks(initialMarks)
      setEditedFeedbacks(initialFeedbacks)
      setAnnotations(initialAnns)

      const opinionsMap: { [key: number]: any[] } = {}
      for (let idx = 0; idx < res.data.details.length; idx++) {
        const qNum = idx + 1
        try {
          const opRes = await api.get(`/api/teacher/second-opinion/evaluation/${evalId}/question/${qNum}`)
          opinionsMap[qNum] = opRes.data
        } catch (e) {
          console.error(e)
        }
      }
      setQuestionOpinions(opinionsMap)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchDisputes = async () => {
    try {
      const res = await api.get('/api/evaluations/disputes/list')
      setDisputes(res.data.filter((d: any) => d.evaluation_id === id))
    } catch (err) {
      console.error(err)
    }
  }

  const handleMarkChange = (qId: string, val: string, maxMarks: number) => {
    const numeric = parseFloat(val) || 0
    const clamped = Math.max(0, Math.min(maxMarks, numeric))
    setEditedMarks(prev => ({
      ...prev,
      [qId]: clamped
    }))
  }

  const handleSaveMarks = async () => {
    if (!id || !evalResult) return
    setSaving(true)
    setErrorMessage(null)
    setSaveSuccess(false)
    
    try {
      await api.put(`/api/evaluations/${id}/adjust-grade`, {
        new_marks: editedMarks,
        new_feedbacks: editedFeedbacks
      })
      setSaveSuccess(true)
      setIsEditing(false)
      await fetchEvaluation(id)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err: any) {
      setErrorMessage(err.response?.data?.detail || 'Failed to update grades.')
    } finally {
      setSaving(false)
    }
  }

  const handleSavePrivateNotes = async () => {
    if (!id) return
    setSavingNotes(true)
    try {
      await api.put(`/api/teacher/evaluation-reports/${id}/private-notes`, {
        private_notes: privateNotes
      })
      alert('Private notes saved successfully!')
    } catch (err) {
      alert('Failed to save private notes.')
    } finally {
      setSavingNotes(false)
    }
  }

  const handleRaiseDispute = async (qNum: number) => {
    if (!id || !disputeReason.trim()) return
    setRaisingDispute(true)
    try {
      await api.post('/api/evaluations/dispute', {
        evaluation_id: id,
        question_number: qNum,
        reason: disputeReason,
        raised_by: 'teacher'
      })
      alert('Dispute raised successfully!')
      setDisputeReason('')
      setShowDisputeForm(null)
      fetchDisputes()
    } catch (err) {
      alert('Failed to raise dispute.')
    } finally {
      setRaisingDispute(false)
    }
  }

  const handleResolveDispute = async (disputeId: string) => {
    if (!resolutionNotes.trim()) return
    setResolvingDispute(true)
    try {
      await api.put(`/api/evaluations/disputes/${disputeId}/resolve`, {
        resolution_notes: resolutionNotes,
        override_marks: overrideMarks ? parseFloat(overrideMarks) : undefined
      })
      alert('Dispute resolved successfully!')
      setResolutionNotes('')
      setOverrideMarks('')
      setResolvingDisputeId(null)
      fetchDisputes()
      if (id) fetchEvaluation(id)
    } catch (err) {
      alert('Failed to resolve dispute.')
    } finally {
      setResolvingDispute(false)
    }
  }

  const handleDownloadPDF = async () => {
    if (!id || !evalResult) return
    try {
      const response = await api.get(`/api/teacher/export/pdf/${id}`, {
        responseType: 'blob'
      })
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const link = document.createElement('a')
      link.href = window.URL.createObjectURL(blob)
      link.download = `report_card_${evalResult.student_name.replace(/\s+/g, '_')}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (err) {
      console.error("PDF download failed", err)
      alert("Failed to download PDF report card.")
    }
  }

  // Save annotations
  const handleSaveAnnotations = async (qId: string) => {
    setSavingAnnotations(true)
    try {
      await api.put(`/api/teacher/evaluation-reports/${id}/annotations`, {
        annotations: {
          ...annotations,
          [qId]: annotations[qId] || []
        }
      })
    } catch (err) {
      alert('Failed to save annotations.')
    } finally {
      setSavingAnnotations(false)
    }
  }

  // Delete an annotation
  const handleDeleteAnnotation = async (qId: string, idx: number) => {
    const qAnns = [...(annotations[qId] || [])]
    qAnns.splice(idx, 1)
    const updated = { ...annotations, [qId]: qAnns }
    setAnnotations(updated)
    
    try {
      await api.put(`/api/teacher/evaluation-reports/${id}/annotations`, {
        annotations: updated
      })
    } catch (err) {
      alert('Failed to delete annotation on database.')
    }
  }

  // Request peer second opinion review
  const handleRequestSecondOpinion = async () => {
    if (!showSecondOpinionModal || !peerEmail.trim()) return
    setSubmittingSecondOpinion(true)
    try {
      await api.post('/api/teacher/second-opinion/request', {
        evaluation_id: id,
        question_number: showSecondOpinionModal.qNum,
        question_id: showSecondOpinionModal.qId,
        requested_to_email: peerEmail,
        message: secondOpinionMessage
      })
      alert('Second opinion peer review requested successfully!')
      setPeerEmail('')
      setNewAnnotationText('') // reset pin text just in case
      setSecondOpinionMessage('')
      setShowSecondOpinionModal(null)
      if (id) fetchEvaluation(id)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to request second opinion.')
    } finally {
      setSubmittingSecondOpinion(false)
    }
  }

  // Flag evaluation for follow-up toggle
  const handleToggleFollowUp = async () => {
    setSavingFollowUp(true)
    try {
      const targetState = !flagFollowUp
      await api.put(`/api/teacher/evaluation-reports/${id}/follow-up`, {
        flag_follow_up: targetState,
        follow_up_reason: targetState ? followUpReason : null
      })
      setFlagFollowUp(targetState)
      setShowFollowUpModal(false)
      alert(targetState ? 'Student evaluation flagged for follow-up.' : 'Follow-up flag removed.')
    } catch (err) {
      alert('Failed to update follow-up flag.')
    } finally {
      setSavingFollowUp(false)
    }
  }

  // Quick Regrade Batch
  const handleQuickRegrade = async () => {
    if (!evalResult) return
    if (!confirm(`Are you sure you want to re-evaluate ALL student answer sheets in this batch with ${selectedStrictness} strictness? This will override current AI grades.`)) {
      return
    }
    setRegrading(true)
    try {
      const res = await api.post('/api/teacher/evaluation-reports/regrade', {
        paper_id: (evalResult as any).paper_id || evalResult.exam_id || id,
        grading_level: selectedStrictness
      })
      alert(res.data.message)
      await fetchEvaluation(id!)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Regrading failed.')
    } finally {
      setRegrading(false)
    }
  }

  // Session complete summary builder
  const handleCompleteSession = () => {
    if (!evalResult) return
    const elapsedMs = Date.now() - startTime
    const minutes = Math.floor(elapsedMs / 60000)
    const seconds = Math.floor((elapsedMs % 60000) / 1000)
    const timeSpent = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`
    
    let agreed = 0
    let overridden = 0
    evalResult.details.forEach(q => {
      const finalMark = editedMarks[q.id]
      if (finalMark === q.marks_obtained) {
        agreed++
      } else {
        overridden++
      }
    })
    
    setSessionSummary({
      totalReviewed: evalResult.details.length,
      agreedCount: agreed,
      overriddenCount: overridden,
      timeSpent
    })
    setShowSummaryModal(true)
  }

  const fetchFeedbackTemplates = async () => {
    try {
      const res = await api.get('/api/teacher/feedback-templates')
      setFeedbackTemplates(res.data.templates || [])
    } catch (e) {
      console.error(e)
    }
  }

  const handleAddTemplate = async () => {
    if (!newTemplateText.trim()) return
    setSavingTemplate(true)
    try {
      await api.post('/api/teacher/feedback-templates', {
        template_text: newTemplateText.trim()
      })
      setNewTemplateText('')
      await fetchFeedbackTemplates()
    } catch (e) {
      console.error(e)
    } finally {
      setSavingTemplate(false)
    }
  }

  // Keyboard Event Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        return
      }

      if (e.key === '?') {
        setShowShortcutOverlay(prev => !prev)
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault()
        setActiveQuestionIndex(prev => {
          if (prev === null) return 0
          return Math.min((evalResult?.details.length ?? 1) - 1, prev + 1)
        })
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault()
        setActiveQuestionIndex(prev => {
          if (prev === null || prev === 0) return 0
          return prev - 1
        })
      } else if (e.key.toLowerCase() === 'a') {
        if (activeQuestionIndex !== null && evalResult) {
          const activeQ = evalResult.details[activeQuestionIndex]
          setEditedMarks(prev => ({
            ...prev,
            [activeQ.id]: activeQ.marks_obtained
          }))
          alert(`Question ${activeQuestionIndex + 1}: Marks reset to AI default recommendation (${activeQ.marks_obtained})`)
        }
      } else if (e.key.toLowerCase() === 'o') {
        if (activeQuestionIndex !== null && evalResult) {
          const activeQ = evalResult.details[activeQuestionIndex]
          const inputEl = document.getElementById(`mark-input-${activeQ.id}`)
          if (inputEl) {
            inputEl.focus()
          }
        }
      } else if (e.key.toLowerCase() === 'f') {
        if (evalResult) {
          const start = activeQuestionIndex !== null ? activeQuestionIndex + 1 : 0
          for (let i = 0; i < evalResult.details.length; i++) {
            const idx = (start + i) % evalResult.details.length
            const q = evalResult.details[idx]
            if (q.similarity_score < 0.6) {
              setActiveQuestionIndex(idx)
              break
            }
          }
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [evalResult, activeQuestionIndex, editedMarks])

  if (loading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <Loader2 className="animate-spin text-foreground-500" size={32} />
      </div>
    )
  }

  if (!evalResult) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center text-sand-500 gap-2">
        <AlertCircle size={32} className="text-red-400" />
        <p>Evaluation result not found.</p>
        <Link to="/teacher/results" className="text-foreground-400 hover:underline text-xs">Back to Results</Link>
      </div>
    )
  }

  const confidence = evalResult.confidence_level || 'high'

  return (
    <div className="space-y-8 text-left max-w-5xl mx-auto animate-fade-in">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <Link
          to="/teacher/results"
          className="flex items-center gap-1.5 text-xs text-sand-400 hover:text-white transition"
        >
          <ArrowLeft size={14} />
          Back to Results
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {/* Shortcuts Help */}
          <button
            onClick={() => setShowShortcutOverlay(prev => !prev)}
            className="px-3 py-1.5 rounded-xl border border-foreground-light text-foreground-lighter hover:text-white bg-background/50 text-xs font-semibold flex items-center gap-1.5 transition"
            title="Show Keyboard Shortcuts Help (?)"
          >
            <Keyboard size={14} />
            Shortcuts
          </button>

          {/* Follow-up button */}
          <button
            onClick={() => setShowFollowUpModal(true)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
              flagFollowUp
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                : 'bg-background/50 border-foreground-light text-foreground-lighter hover:text-white'
            }`}
          >
            <Flag size={14} className={flagFollowUp ? 'fill-amber-400 text-amber-400' : ''} />
            {flagFollowUp ? 'Flagged' : 'Flag Follow-up'}
          </button>

          {/* PDF Report Card */}
          <button
            onClick={handleDownloadPDF}
            className="px-3 py-1.5 rounded-xl border border-foreground-light text-foreground-lighter hover:text-white bg-background/50 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Download size={14} />
            Download PDF
          </button>

          {/* Quick Regrade Strictness Selector */}
          <div className="flex items-center bg-background/50 border border-foreground-light rounded-xl px-2 py-1 gap-1">
            <select
              value={selectedStrictness}
              onChange={(e) => setSelectedStrictness(e.target.value)}
              className="bg-transparent text-xs font-semibold text-foreground-lighter focus:outline-none border-none outline-none pr-1 cursor-pointer"
            >
              <option value="lenient" className="bg-background text-foreground-lighter">Lenient</option>
              <option value="medium" className="bg-background text-foreground-lighter">Medium</option>
              <option value="strict" className="bg-background text-foreground-lighter">Strict</option>
            </select>
            <button
              onClick={handleQuickRegrade}
              disabled={regrading}
              className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[10px] uppercase shadow-md transition disabled:opacity-50"
            >
              {regrading ? 'Regrading...' : 'Regrade Batch'}
            </button>
          </div>

          {/* Complete Review Session */}
          <button
            onClick={handleCompleteSession}
            className="px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-md transition"
          >
            Complete Review
          </button>
        </div>
      </div>

      {/* CONFIDENCE & STATUS BANNER */}
      {confidence === 'low' ? (
        <div className="p-4 rounded-2xl border border-red-500/20 bg-red-950/20 text-red-300 flex items-center gap-3">
          <AlertCircle className="text-red-400 flex-shrink-0" size={24} />
          <div>
            <h4 className="font-semibold text-sm">Review Needed (Low Confidence)</h4>
            <p className="text-xs text-red-400/80 mt-0.5">
              The AI calculated a low similarity match score for one or more answers. Please manually audit the grades below.
            </p>
          </div>
        </div>
      ) : confidence === 'medium' ? (
        <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-950/20 text-amber-300 flex items-center gap-3">
          <AlertCircle className="text-amber-400 flex-shrink-0" size={24} />
          <div>
            <h4 className="font-semibold text-sm">Marginal Confidence</h4>
            <p className="text-xs text-amber-400/80 mt-0.5">
              Some answers matched alternative methods or synonyms. Spot check is recommended.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-950/20 text-emerald-300 flex items-center gap-3">
          <CheckCircle className="text-emerald-400 flex-shrink-0" size={24} />
          <div>
            <h4 className="font-semibold text-sm">High Evaluation Confidence</h4>
            <p className="text-xs text-emerald-400/80 mt-0.5">
              AI successfully graded responses with clear semantic overlap against configured references.
            </p>
          </div>
        </div>
      )}

      {/* STUDENT PROFILE CARD */}
      <GlassCard className="p-6 border border-white/[0.06] bg-brand-surface/40 rounded-2xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-6 border-b border-white/[0.04]">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-white">
              {evalResult.student_name}
            </h1>
            <p className="text-xs text-sand-500 mt-1">
              Roll Number: {evalResult.student_roll || 'N/A'} | Exam Paper: {evalResult.exam_name}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold border ${
              evalResult.flagged_for_review
                ? 'bg-red-500/10 text-red-400 border-red-500/20'
                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
            }`}>
              {evalResult.flagged_for_review ? 'Flagged for Review' : 'Verified Integrity'}
            </span>
          </div>
        </div>

        {/* METRICS ROW */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-6 text-left">
          <div>
            <p className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider">Obtained Marks</p>
            <h3 className="text-xl font-bold text-white mt-1">
              {round(evalResult.obtained_marks, 2)} <span className="text-xs text-sand-400">/ {evalResult.total_marks}</span>
            </h3>
          </div>

          <div>
            <p className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider">Percentage</p>
            <h3 className="text-xl font-bold text-white mt-1 flex items-center gap-1">
              <Percent size={14} className="text-blue-400" />
              {round(evalResult.percentage, 2)}%
            </h3>
          </div>

          <div>
            <p className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider">Grade Assigned</p>
            <h3 className="text-xl font-bold text-foreground-400 mt-1">{evalResult.grade}</h3>
          </div>

          <div>
            <p className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider">Plagiarism Index</p>
            <h3 className="text-xl font-bold text-white mt-1">
              {round(evalResult.plagiarism_score * 100, 1)}%
            </h3>
          </div>
        </div>
      </GlassCard>

      {/* PRIVATE NOTES SECTION */}
      <GlassCard className="p-5 border border-white/[0.06] bg-brand-surface/40 rounded-2xl space-y-3">
        <div className="flex items-center gap-2 text-foreground-lighter">
          <Bookmark size={16} className="text-foreground-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider">Teacher's Private Evaluation Notes</h4>
        </div>
        <textarea
          rows={2}
          value={privateNotes}
          onChange={(e) => setPrivateNotes(e.target.value)}
          className="w-full bg-background border border-foreground-light rounded-lg p-3 text-sm text-foreground-lighter focus:outline-none focus:border-primary"
          placeholder="Write internal private feedback notes for this student (invisible on report card)..."
        />
        <div className="flex justify-end">
          <button
            onClick={handleSavePrivateNotes}
            disabled={savingNotes}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card text-foreground-light hover:bg-card text-xs font-semibold"
          >
            {savingNotes ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            Save Notes
          </button>
        </div>
      </GlassCard>

      {/* EDIT ACTIONS ROW */}
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-sm text-sand-200">Question Wise Grading Details</h3>
        
        {isEditing ? (
          <div className="flex items-center gap-2">
            <button
              onClick={handleSaveMarks}
              disabled={saving}
              className="btn-primary flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700"
            >
              {saving ? <Loader2 className="animate-spin" size={13} /> : <Save size={13} />}
              Save Adjustments
            </button>
            <button
              onClick={() => setIsEditing(false)}
              disabled={saving}
              className="btn-secondary text-xs px-3 py-1.5"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setIsEditing(true)}
            className="btn-secondary flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 border border-primary/30 text-foreground-300"
          >
            <Edit2 size={13} />
            Adjust Marks
          </button>
        )}
      </div>

      {saveSuccess && (
        <div className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle size={15} />
          <span>Grades adjusted and totals recalculated successfully!</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-xs flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* QUESTIONS BREAKDOWN SECTION */}
      <div className="space-y-6">
        {evalResult.details.map((q, idx) => {
          const qNum = idx + 1
          const questionDisputes = disputes.filter(d => d.question_number === qNum)
          
          const isActive = idx === activeQuestionIndex
          return (
            <GlassCard
              key={q.id}
              id={`question-card-${idx}`}
              className={`p-5 border bg-brand-surface/40 rounded-2xl space-y-4 text-left transition-all duration-200 ${
                isActive
                  ? 'border-primary ring-2 ring-primary-500/50 scale-[1.01] shadow-2xl'
                  : 'border-white/[0.06]'
              }`}
            >
              <div className="flex justify-between items-start md:items-center border-b border-white/[0.04] pb-3 gap-4">
                <div>
                  <h4 className="font-semibold text-xs text-foreground-300 uppercase tracking-wider">Question {qNum}</h4>
                  <p className="text-xs text-white mt-1">{q.question}</p>
                </div>
                <div className="flex items-center gap-4 flex-shrink-0">
                  <div className="text-right">
                    <p className="text-[10px] text-sand-500 uppercase tracking-wider">Marks</p>
                    
                    {isEditing ? (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max={q.max_marks}
                          value={editedMarks[q.id] ?? ''}
                          onChange={(e) => handleMarkChange(q.id, e.target.value, q.max_marks)}
                          className="w-16 px-1.5 py-0.5 bg-brand-surface/80 border border-white/[0.08] text-white rounded text-center text-xs"
                        />
                        <span className="text-xs text-sand-400">/ {q.max_marks}</span>
                      </div>
                    ) : (
                      <h4 className="text-sm font-bold text-white mt-0.5">
                        {q.marks_obtained} <span className="text-xs text-sand-400">/ {q.max_marks}</span>
                      </h4>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-sand-500 uppercase tracking-wider">Similarity</p>
                    <h4 className="text-sm font-bold text-blue-400 mt-0.5">{round(q.similarity_score * 100, 1)}%</h4>
                  </div>
                </div>
              </div>

              {/* Side-by-Side Panels */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1">
                <div className="space-y-1.5 p-3 rounded-xl bg-white/[0.01] border border-white/[0.03]">
                  <span className="font-semibold text-sand-400 uppercase text-[9px] tracking-wider block">Reference Blueprint Answer</span>
                  <p className="text-sand-300 leading-relaxed italic">{q.reference_answer}</p>
                </div>

                <div className="space-y-1.5 p-3 rounded-xl bg-white/[0.01] border border-white/[0.03]">
                  <span className="font-semibold text-sand-400 uppercase text-[9px] tracking-wider block">Student's Transcribed Answer</span>
                  <p className="text-white leading-relaxed">{q.student_answer || <span className="text-red-400 italic">No Answer Provided</span>}</p>
                </div>
              </div>

              {/* Simulated Scanned Sheet Page Annotations */}
              <div className="space-y-2">
                <span className="font-semibold text-sand-400 uppercase text-[9px] tracking-wider block">Handwritten Answer Sheet Page (Annotations - Click to Pin Comment)</span>
                <div
                  className="relative w-full h-[200px] border border-white/[0.08] rounded-xl overflow-hidden cursor-crosshair select-none"
                  style={{
                    backgroundImage: 'linear-gradient(#f8fafc 1px, transparent 1px)',
                    backgroundSize: '100% 24px',
                    backgroundColor: '#0a0f1d'
                  }}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect()
                    const x = ((e.clientX - rect.left) / rect.width) * 100
                    const y = ((e.clientY - rect.top) / rect.height) * 100
                    setShowAnnotationInput({ qId: q.id, x, y })
                  }}
                >
                  <div className="absolute inset-0 p-6 pt-8 font-serif text-xs text-indigo-200/20 select-none leading-[24px]">
                    {q.student_answer || 'No text transcribed.'}
                  </div>

                  {/* Circular overlay pins */}
                  {(annotations[q.id] || []).map((ann, annIdx) => (
                    <div
                      key={annIdx}
                      className="absolute w-5 h-5 bg-indigo-600 hover:bg-indigo-500 rounded-full text-white font-extrabold text-[10px] flex items-center justify-center shadow-lg transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-10"
                      style={{ left: `${ann.x}%`, top: `${ann.y}%` }}
                      title={ann.text}
                      onClick={(evt) => {
                        evt.stopPropagation()
                        if (confirm(`Delete pin: "${ann.text}"?`)) {
                          handleDeleteAnnotation(q.id, annIdx)
                        }
                      }}
                    >
                      {annIdx + 1}
                      <span className="absolute hidden group-hover:block bottom-6 left-1/2 transform -translate-x-1/2 bg-background border border-foreground-light text-[10px] text-white px-2 py-1 rounded whitespace-nowrap shadow-xl z-20">
                        {ann.text} (Click to delete)
                      </span>
                    </div>
                  ))}

                  {/* Input form overlay at click position */}
                  {showAnnotationInput && showAnnotationInput.qId === q.id && (
                    <div
                      className="absolute p-2 bg-background border border-foreground-light rounded-xl flex items-center gap-2 shadow-2xl z-20"
                      style={{
                        left: `${Math.min(70, showAnnotationInput.x)}%`,
                        top: `${Math.min(70, showAnnotationInput.y)}%`
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={newAnnotationText}
                        onChange={(evt) => setNewAnnotationText(evt.target.value)}
                        placeholder="Add pinned comment..."
                        className="bg-background border border-foreground-light text-[10px] px-2 py-1 rounded text-white focus:outline-none"
                        autoFocus
                      />
                      <button
                        onClick={async () => {
                          if (newAnnotationText.trim()) {
                            const newPin = {
                              x: showAnnotationInput.x,
                              y: showAnnotationInput.y,
                              text: newAnnotationText.trim()
                            }
                            const updatedAnns = [...(annotations[q.id] || []), newPin]
                            setAnnotations(prev => ({
                              ...prev,
                              [q.id]: updatedAnns
                            }))
                            await api.put(`/api/teacher/evaluation-reports/${id}/annotations`, {
                              annotations: {
                                ...annotations,
                                [q.id]: updatedAnns
                              }
                            })
                          }
                          setNewAnnotationText('')
                          setShowAnnotationInput(null)
                        }}
                        className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 rounded text-[10px] text-white font-semibold"
                      >
                        Add
                      </button>
                      <button
                        onClick={() => setShowAnnotationInput(null)}
                        className="text-foreground-muted hover:text-white text-xs px-1"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* AI Feedback */}
              <div className="p-3.5 rounded-xl border border-primary/10 bg-primary-dark/5 flex items-start gap-3 text-xs leading-relaxed text-left">
                <Cpu className="text-foreground-400 flex-shrink-0 mt-0.5" size={16} />
                <div className="w-full">
                  <span className="font-semibold text-foreground-300 uppercase text-[9px] tracking-wider block mb-1">AI Assessor Notes</span>
                  {isEditing ? (
                    <div className="mt-2 space-y-2 w-full">
                      <textarea
                        rows={2}
                        value={editedFeedbacks[q.id] ?? ''}
                        onChange={(e) => setEditedFeedbacks(prev => ({ ...prev, [q.id]: e.target.value }))}
                        className="w-full bg-background border border-foreground-light rounded-lg p-2.5 text-xs text-foreground-lighter focus:outline-none focus:border-primary"
                        placeholder="Customize teacher feedback comments..."
                      />
                      {/* DYNAMIC HELPER CHIPS */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {feedbackTemplates.map(chip => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => {
                              const currentVal = editedFeedbacks[q.id] || ''
                              const newVal = currentVal ? `${currentVal}. ${chip}` : chip
                              setEditedFeedbacks(prev => ({ ...prev, [q.id]: newVal }))
                            }}
                            className="px-2.5 py-0.5 rounded-full text-[10px] bg-indigo-950/40 text-indigo-300 border border-indigo-900/30 hover:bg-indigo-900/40 transition"
                          >
                            + {chip}
                          </button>
                        ))}
                      </div>

                      {/* Save Custom Template inline form */}
                      <div className="flex items-center gap-2 pt-2 border-t border-white/[0.04] mt-2">
                        <input
                          type="text"
                          value={newTemplateText}
                          onChange={(e) => setNewTemplateText(e.target.value)}
                          placeholder="Save feedback phrase as template..."
                          className="bg-background border border-foreground-light rounded px-2 py-1 text-[10px] text-white w-48 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddTemplate}
                          disabled={savingTemplate}
                          className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[9px] uppercase transition disabled:opacity-50"
                        >
                          Save Chip
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sand-200">{q.feedback}</p>
                  )}
                </div>
              </div>

              {/* DISPUTES SECTION FOR THIS QUESTION */}
              <div className="border-t border-white/[0.04] pt-3">
                {questionDisputes.map(d => (
                  <div key={d.id} className={`p-3 rounded-xl border mb-2 text-xs ${
                    d.status === 'resolved' 
                      ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-300'
                      : 'bg-red-950/20 border-red-500/20 text-red-300'
                  }`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold flex items-center gap-1">
                        <Scale size={13} /> Grade Dispute Raised ({d.raised_by})
                      </span>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-black/40">
                        {d.status}
                      </span>
                    </div>
                    <p className="text-sand-300 mt-1">Reason: {d.reason}</p>
                    
                    {d.status === 'resolved' && (
                      <div className="mt-2 pl-3 border-l-2 border-emerald-500 text-[11px] text-emerald-400">
                        <p className="font-medium">Resolution Notes:</p>
                        <p>{d.resolution_notes || 'No resolution notes provided.'}</p>
                      </div>
                    )}

                    {d.status === 'open' && (
                      <div className="mt-3 p-3 rounded-lg bg-black/40 border border-white/[0.04] space-y-3">
                        <span className="font-semibold text-[10px] uppercase tracking-wider block">Resolve Dispute Override</span>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] text-foreground-muted mb-1">Resolution Explanation</label>
                            <input
                              type="text"
                              value={resolvingDisputeId === d.id ? resolutionNotes : ''}
                              onChange={(e) => {
                                setResolvingDisputeId(d.id)
                                setResolutionNotes(e.target.value)
                              }}
                              className="w-full bg-background border border-foreground-light rounded px-2 py-1 text-xs text-white"
                              placeholder="Describe dispute outcome..."
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-foreground-muted mb-1">Override Score (Optional)</label>
                            <input
                              type="number"
                              step="0.5"
                              max={q.max_marks}
                              value={resolvingDisputeId === d.id ? overrideMarks : ''}
                              onChange={(e) => {
                                setResolvingDisputeId(d.id)
                                setOverrideMarks(e.target.value)
                              }}
                              className="w-full bg-background border border-foreground-light rounded px-2 py-1 text-xs text-white"
                              placeholder={`Max ${q.max_marks}`}
                            />
                          </div>
                        </div>
                        
                        <div className="flex justify-end gap-1.5 pt-1">
                          <button
                            onClick={() => handleResolveDispute(d.id)}
                            disabled={resolvingDispute}
                            className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[10px]"
                          >
                            Resolve Dispute
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                <div className="flex flex-wrap items-center gap-4 mt-2 pt-2 border-t border-white/[0.02]">
                  {questionDisputes.filter(d => d.status === 'open').length === 0 && showDisputeForm !== qNum && (
                    <button
                      onClick={() => setShowDisputeForm(qNum)}
                      className="flex items-center gap-1 text-[10px] font-semibold text-foreground-dim hover:text-white transition"
                    >
                      <Scale size={11} /> Raise Grade Dispute
                    </button>
                  )}

                  <button
                    onClick={() => setShowSecondOpinionModal({ qId: q.id, qNum })}
                    className="flex items-center gap-1 text-[10px] font-semibold text-indigo-400 hover:text-indigo-300 transition"
                  >
                    <MessageSquare size={11} /> Request Peer Review
                  </button>

                  {/* List of existing second opinions */}
                  {(questionOpinions[qNum] || []).length > 0 && (
                    <div className="w-full mt-2 space-y-2">
                      <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block">Peer Second Opinions</span>
                      {(questionOpinions[qNum] || []).map((op: any) => (
                        <div key={op.id} className="p-2.5 rounded-lg bg-indigo-950/20 border border-indigo-900/30 text-xs">
                          <div className="flex justify-between items-center text-[10px] text-foreground-muted font-bold mb-1">
                            <span>Teacher: {op.peer_name}</span>
                            <span className={op.opinion ? 'text-emerald-400' : 'text-amber-400 animate-pulse'}>
                              {op.opinion ? 'Response Received' : 'Pending Review'}
                            </span>
                          </div>
                          <p className="text-foreground-lighter italic">"{op.message}"</p>
                          {op.opinion && (
                            <div className="mt-1.5 pl-2 border-l border-emerald-500 text-[11px] text-emerald-400 font-medium">
                              Opinion Response: "{op.opinion}"
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {showDisputeForm === qNum && (
                  <div className="p-3.5 mt-2 rounded-xl border border-white/[0.06] bg-background/30 space-y-3">
                    <span className="font-semibold text-[10px] uppercase tracking-wider text-foreground-muted block">Raise Grade Dispute</span>
                    <textarea
                      rows={2}
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      className="w-full bg-background border border-foreground-light rounded p-2 text-xs text-foreground-lighter focus:outline-none"
                      placeholder="State the reason why grading needs adjustment..."
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => setShowDisputeForm(null)}
                        className="px-2.5 py-1 bg-card hover:bg-card text-foreground-muted rounded text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleRaiseDispute(qNum)}
                        disabled={raisingDispute}
                        className="px-3 py-1 bg-primary hover:bg-primary-dark text-white rounded text-xs font-semibold"
                      >
                        Raise Dispute
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </GlassCard>
          )
        })}
      </div>

      {/* Shortcuts overlay help dialog */}
      {showShortcutOverlay && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-background border border-foreground-light p-6 rounded-2xl w-full max-w-md shadow-2xl relative text-left space-y-4">
            <button
              onClick={() => setShowShortcutOverlay(false)}
              className="absolute top-4 right-4 text-foreground-muted hover:text-white"
            >
              <X size={18} />
            </button>
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Keyboard className="text-foreground-400" size={20} />
              Keyboard Shortcuts Help
            </h3>
            <div className="space-y-3 text-xs text-foreground-lighter">
              <div className="flex justify-between items-center py-1 border-b border-white/[0.04]">
                <span>Navigate Next Card</span>
                <span className="bg-card border border-foreground-light px-2 py-0.5 rounded font-mono text-[10px] text-white">ArrowDown / ArrowRight</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-white/[0.04]">
                <span>Navigate Prev Card</span>
                <span className="bg-card border border-foreground-light px-2 py-0.5 rounded font-mono text-[10px] text-white">ArrowUp / ArrowLeft</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-white/[0.04]">
                <span>Agree with AI Mark</span>
                <span className="bg-card border border-foreground-light px-2 py-0.5 rounded font-mono text-[10px] text-white">A</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-white/[0.04]">
                <span>Focus Manual Mark input</span>
                <span className="bg-card border border-foreground-light px-2 py-0.5 rounded font-mono text-[10px] text-white">O</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-white/[0.04]">
                <span>Jump to next review concern</span>
                <span className="bg-card border border-foreground-light px-2 py-0.5 rounded font-mono text-[10px] text-white">F</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-white/[0.04]">
                <span>Toggle Shortcuts Help</span>
                <span className="bg-card border border-foreground-light px-2 py-0.5 rounded font-mono text-[10px] text-white">?</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Follow-up reason modal */}
      {showFollowUpModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-background border border-foreground-light p-6 rounded-2xl w-full max-w-md shadow-2xl relative text-left space-y-4">
            <button
              onClick={() => setShowFollowUpModal(false)}
              className="absolute top-4 right-4 text-foreground-muted hover:text-white"
            >
              <X size={18} />
            </button>
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Flag className="text-amber-500" size={20} />
              {flagFollowUp ? 'Remove Follow-up Flag' : 'Flag Evaluation for Follow-up'}
            </h3>
            <p className="text-xs text-foreground-muted leading-relaxed">
              Flagged evaluations will show up on your dashboard home queue for easy reminders and follow-up checks with students.
            </p>
            {!flagFollowUp && (
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase font-bold text-foreground-muted">Flag Reason</label>
                <textarea
                  rows={3}
                  value={followUpReason}
                  onChange={(e) => setFollowUpReason(e.target.value)}
                  placeholder="Explain why this student needs a follow-up check..."
                  className="w-full bg-background border border-foreground-light rounded-lg p-2.5 text-xs text-foreground-lighter focus:outline-none focus:border-primary"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowFollowUpModal(false)}
                className="px-3 py-1.5 rounded-lg bg-card hover:bg-card text-xs font-semibold text-foreground-lighter"
              >
                Cancel
              </button>
              <button
                onClick={handleToggleFollowUp}
                disabled={savingFollowUp}
                className="px-4 py-1.5 rounded-lg bg-primary hover:bg-primary-dark text-white text-xs font-bold shadow-md transition disabled:opacity-50"
              >
                {savingFollowUp ? 'Updating...' : flagFollowUp ? 'Remove Flag' : 'Flag for Follow-up'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Second opinion modal */}
      {showSecondOpinionModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-background border border-foreground-light p-6 rounded-2xl w-full max-w-md shadow-2xl relative text-left space-y-4">
            <button
              onClick={() => setShowSecondOpinionModal(null)}
              className="absolute top-4 right-4 text-foreground-muted hover:text-white"
            >
              <X size={18} />
            </button>
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <MessageSquare className="text-indigo-400" size={20} />
              Request Peer Second Opinion
            </h3>
            <p className="text-xs text-foreground-muted leading-relaxed">
              Send an advisory review request to a peer teacher teaching co-subjects. They will be notified and can view and provide feedback.
            </p>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block text-[10px] uppercase font-bold text-foreground-muted">Peer Teacher Email</label>
                <input
                  type="email"
                  value={peerEmail}
                  onChange={(e) => setPeerEmail(e.target.value)}
                  placeholder="peer.teacher@institution.edu"
                  className="w-full bg-background border border-foreground-light rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[10px] uppercase font-bold text-foreground-muted">Request Message</label>
                <textarea
                  rows={2}
                  value={secondOpinionMessage}
                  onChange={(e) => setSecondOpinionMessage(e.target.value)}
                  placeholder="I am unsure if this synonym is worth full points, could you double-check..."
                  className="w-full bg-background border border-foreground-light rounded-lg p-2.5 text-xs text-foreground-lighter focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowSecondOpinionModal(null)}
                className="px-3 py-1.5 rounded-lg bg-card hover:bg-card text-xs font-semibold text-foreground-lighter"
              >
                Cancel
              </button>
              <button
                onClick={handleRequestSecondOpinion}
                disabled={submittingSecondOpinion}
                className="px-4 py-1.5 rounded-lg bg-primary hover:bg-primary-dark text-white text-xs font-bold shadow-md transition disabled:opacity-50"
              >
                {submittingSecondOpinion ? 'Sending...' : 'Send Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Review Summary modal */}
      {showSummaryModal && sessionSummary && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-background border border-foreground-light p-6 rounded-2xl w-full max-w-md shadow-2xl relative text-left space-y-4">
            <button
              onClick={() => setShowSummaryModal(false)}
              className="absolute top-4 right-4 text-foreground-muted hover:text-white"
            >
              <X size={18} />
            </button>
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <FileCheck className="text-emerald-500" size={20} />
              Review Session Complete!
            </h3>
            <p className="text-xs text-foreground-muted leading-relaxed">
              Here is a summary of your grading decisions during this session:
            </p>
            <div className="p-4 rounded-xl bg-background border border-foreground-light space-y-2 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-white/[0.04]">
                <span className="text-foreground-muted">Total Answers Reviewed</span>
                <span className="font-bold text-white">{sessionSummary.totalReviewed}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-white/[0.04]">
                <span className="text-foreground-muted">Agreed with AI Assessor</span>
                <span className="font-bold text-emerald-400">{sessionSummary.agreedCount}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-white/[0.04]">
                <span className="text-foreground-muted">Manual Override adjustments</span>
                <span className="font-bold text-indigo-400">{sessionSummary.overriddenCount}</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-foreground-muted">Time Spent in Session</span>
                <span className="font-bold text-white">{sessionSummary.timeSpent}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowSummaryModal(false)}
                className="px-4 py-1.5 rounded-lg bg-primary hover:bg-primary-dark text-white text-xs font-bold shadow-md transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function round(val: number, decimals: number): number {
  return Number(val.toFixed(decimals))
}




