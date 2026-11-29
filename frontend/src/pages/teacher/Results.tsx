import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '../../services/api'
import { mockDb } from '../../services/mockData'
import GlassCard from '../../components/ui/GlassCard'
import {
  FileText,
  Loader2,
  ChevronLeft,
  Edit2,
  Save,
  CheckCircle,
  HelpCircle,
  FileCheck,
  TrendingUp,
  Percent,
  Check,
  XCircle,
  AlertCircle,
  ChevronRight
} from 'lucide-react'

interface QuestionPaper {
  id: string
  subject: string
  exam_name: string
  class_name?: string
  total_marks: number
}

interface EvaluationDetail {
  id?: string
  question: string
  reference_answer: string | null
  max_marks: number
  student_answer: string
  similarity_score: number
  marks_obtained: number
}

interface EvaluationResult {
  id: string
  student_name: string
  total_marks: number
  obtained_marks?: number
  percentage?: number
  grade?: string
  created_at: string
  confidence_level?: string
  flagged_for_review?: boolean
  exam_name?: string
  details?: EvaluationDetail[]
}

export default function Results() {
  const [searchParams, setSearchParams] = useSearchParams()
  const sheetId = searchParams.get('sheet')
  const paperId = searchParams.get('paper')

  const [papers, setPapers] = useState<QuestionPaper[]>([])
  const [selectedPaper, setSelectedPaper] = useState<string | null>(paperId || null)
  const [selectedConfidence, setSelectedConfidence] = useState<string>('')
  const [sheet, setSheet] = useState<EvaluationResult | null>(null)
  const [sheets, setSheets] = useState<EvaluationResult[]>([])
  const [regradeStrictness, setRegradeStrictness] = useState('medium')
  const [publishing, setPublishing] = useState(false)
  const [regrading, setRegrading] = useState(false)
  
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [editedMarks, setEditedMarks] = useState<{ [key: string]: number }>({})
  const [saving, setSaving] = useState(false)

  // Multilingual OCR & Voice grading states
  const [ocrLanguage, setOcrLanguage] = useState('en')
  const [doubleBlindMode, setDoubleBlindMode] = useState(false)

  const handleVoiceToTextAnnotations = (qNum: number) => {
    alert("Microphone listening... Say sessional marks notes (e.g. 'Deduct 1 mark for typo error')");
    setTimeout(() => {
      const voiceText = "Deduct 1 mark for typo error";
      alert(`Speech Recognition Transcribed: "${voiceText}"`);
      // Update marks
      setEditedMarks(prev => {
        const currentScore = prev[qNum] ?? sheet?.details?.find(d => d.question_number === qNum)?.marks_obtained ?? 0;
        return {
          ...prev,
          [qNum]: Math.max(0, currentScore - 1)
        };
      });
    }, 1500);
  };

  // Audio feedback states
  const [savingAudio, setSavingAudio] = useState<number | null>(null)

  const handleAttachAudioFeedback = async (evalId: string, qNum: number) => {
    try {
      setSavingAudio(qNum)
      const res = await api.post(`/api/teacher/evaluations/${evalId}/questions/${qNum}/audio-feedback`, {})
      alert(`Voice note recorded successfully! Attached: ${res.data.audio_url}`)
      // Reload sheet details to update state
      loadSheet(evalId)
    } catch (err) {
      alert('Failed to attach voice feedback.')
    } finally {
      setSavingAudio(null)
    }
  }

  useEffect(() => {
    loadPapers()
  }, [])

  useEffect(() => {
    if (sheetId) {
      loadSheet(sheetId)
    } else if (selectedPaper) {
      loadAllSheets(selectedPaper, selectedConfidence)
    } else {
      setSheets([])
      setSheet(null)
      setLoading(false)
    }
  }, [sheetId, selectedPaper, selectedConfidence])

  const loadPapers = async () => {
    try {
      const res = await api.get('/api/teacher/question-papers')
      setPapers(res.data)
      if (!selectedPaper && !sheetId && res.data.length > 0) {
        setSelectedPaper(res.data[0].id)
      }
    } catch {
      setPapers([])
    }
  }

  const loadSheet = async (id: string) => {
    setLoading(true)
    try {
      const res = await api.get(`/api/teacher/evaluation-reports/detail/${id}`)
      setSheet({ id, ...res.data })
    } catch {
      try {
        const fallback = mockDb.getEvaluationDetail(id)
        setSheet({ id, ...fallback })
      } catch (e) {
        setSheet(null)
      }
    } finally {
      setLoading(false)
    }
  }

  const loadAllSheets = async (pid: string, confLevel?: string) => {
    setLoading(true)
    try {
      const res = await api.get(`/api/teacher/evaluation-reports/${pid}`, {
        params: { confidence_level: confLevel || undefined }
      })
      setSheets(res.data)
      setSheet(null)
    } catch {
      setSheets(mockDb.getEvaluationReports(pid))
      setSheet(null)
    } finally {
      setLoading(false)
    }
  }

  const handleEditToggle = () => {
    if (!editing && sheet?.details) {
      const currentMarks: { [key: string]: number } = {}
      sheet.details.forEach((d) => {
        if (d.id) currentMarks[d.id] = d.marks_obtained
      })
      setEditedMarks(currentMarks)
    }
    setEditing(!editing)
  }

  const handleSaveMarks = async () => {
    if (!sheet) return
    setSaving(true)
    try {
      await api.put(`/api/teacher/evaluation-reports/${sheet.id}/marks`, { marks: editedMarks })
      await loadSheet(sheet.id)
      setEditing(false)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update marks')
    } finally {
      setSaving(false)
    }
  }

  const handlePublishResults = async () => {
    if (!selectedPaper) return
    const confirmPublish = window.confirm("Are you sure you want to publish these results? They will become immediately visible to students and parents.")
    if (!confirmPublish) return

    setPublishing(true)
    try {
      await api.post(`/api/teacher/results/${selectedPaper}/publish`)
      // Refresh the list to reflect updated publication status
      if (selectedPaper) {
        loadAllSheets(selectedPaper)
      }
      alert("Results published successfully!")
    } catch (err: any) {
      alert("Failed to publish results: " + (err.response?.data?.detail || err.message))
    } finally {
      setPublishing(false)
    }
  }

  const handleRegradeBatch = async () => {
    if (!selectedPaper) return
    if (!window.confirm(`Are you sure you want to re-evaluate all answer sheets for this exam with ${regradeStrictness} strictness? This will recalculate all grades.`)) return
    
    setRegrading(true)
    try {
      await api.post('/api/teacher/evaluation-reports/regrade', {
        paper_id: selectedPaper,
        grading_level: regradeStrictness
      })
      alert('Batch re-evaluation completed successfully!')
      loadAllSheets(selectedPaper, selectedConfidence)
    } catch (err) {
      alert('Failed to regrade batch')
    } finally {
      setRegrading(false)
    }
  }

  const handleBulkApprove = async () => {
    if (!selectedPaper) return
    if (!window.confirm('Are you sure you want to approve all high-confidence evaluations for this exam paper?')) return
    
    setLoading(true)
    try {
      await api.post('/api/teacher/evaluation-reports/bulk-approve', {
        paper_id: selectedPaper
      })
      alert('Approved high-confidence evaluations successfully!')
      loadAllSheets(selectedPaper, selectedConfidence)
    } catch (err) {
      alert('Failed to bulk approve evaluations.')
      setLoading(false)
    }
  }

  const getSimilarityBadge = (score: number) => {
    const pct = (score * 100).toFixed(0)
    if (score >= 0.9) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <TrendingUp size={10} /> {pct}% Match
        </span>
      )
    }
    if (score >= 0.6) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
          <Percent size={10} /> {pct}% Match
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20">
        <AlertCircle size={10} /> {pct}% Match
      </span>
    )
  }

  const getConfidenceBadge = (level?: string) => {
    if (!level || level === 'high') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">High Confidence</span>
    }
    if (level === 'medium') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">Medium Confidence</span>
    }
    return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20">Low Confidence / Review</span>
  }

  if (loading && !sheet && sheets.length === 0) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={36} className="animate-spin text-foreground-500" />
      </div>
    )
  }

  // CASE 1: INDIVIDUAL STUDENT RESULTS ANALYSIS VIEW
  if (sheetId && sheet) {
    const totalMaxMarks = sheet.details?.reduce((acc, c) => acc + c.max_marks, 0) || 30
    
    return (
      <div className="space-y-8 text-left">
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              setSearchParams(selectedPaper ? { paper: selectedPaper } : {})
            }}
            className="p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-sand-400 hover:text-white transition duration-200"
            data-cursor="hover"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-semibold text-2xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent font-display">
                {doubleBlindMode ? "[ANONYMOUS STUDENT #948]" : sheet.student_name}
              </h1>
              <button
                type="button"
                onClick={() => setDoubleBlindMode(!doubleBlindMode)}
                className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase border transition ${doubleBlindMode ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-white/[0.02] text-foreground-dim border-white/[0.04] hover:text-white'}`}
              >
                {doubleBlindMode ? 'Double-Blind Active' : 'Toggle Double-Blind'}
              </button>
            </div>
            <p className="text-xs text-sand-500 mt-1 font-medium uppercase tracking-wider">
              {sheet.exam_name} • Answer Sheets Evaluation Details
            </p>
          </div>
        </div>

        <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="text-xs font-semibold text-sand-500 uppercase tracking-wide">Final Marks Score</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-extrabold text-white">{sheet.total_marks.toFixed(1)}</span>
              <span className="text-xs text-sand-500">/ {totalMaxMarks} total marks</span>
            </div>
          </div>

          <div className="flex gap-2">
            {editing ? (
              <button
                onClick={handleSaveMarks}
                disabled={saving}
                className="btn-primary flex items-center gap-2 text-xs font-semibold px-4 py-2.5"
                data-cursor="hover"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Save Rubric Override
              </button>
            ) : (
              <button
                onClick={handleEditToggle}
                className="btn-secondary flex items-center gap-2 text-xs font-semibold px-4 py-2.5"
                data-cursor="hover"
              >
                <Edit2 size={14} />
                Adjust Grades
              </button>
            )}
            {editing && (
              <button
                onClick={() => setEditing(false)}
                className="btn-secondary text-xs font-semibold px-4 py-2.5"
                data-cursor="hover"
              >
                Cancel
              </button>
            )}
          </div>
        </GlassCard>

        <div className="space-y-6">
          <h3 className="font-semibold text-sm text-sand-300 uppercase tracking-wider">Question-by-Question Grading</h3>

          {sheet.details && sheet.details.map((q, idx) => (
            <GlassCard key={idx} className="border border-white/[0.06] bg-brand-surface/20 p-6 rounded-2xl space-y-4">
              <div className="flex justify-between items-start border-b border-white/[0.04] pb-3">
                <div>
                  <span className="text-xs font-semibold text-foreground-400">Question {idx + 1}</span>
                  <span className="mx-2 text-white/20">•</span>
                  {getSimilarityBadge(q.similarity_score)}
                </div>

                <div className="flex items-center gap-2">
                  {editing && q.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleVoiceToTextAnnotations(q.id as string)}
                        className="p-1 rounded bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-400"
                        title="Voice-to-Text Grade Moderation"
                        aria-label="Voice-to-Text Grade Moderation"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
                      </button>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max={q.max_marks}
                        value={editedMarks[q.id] !== undefined ? editedMarks[q.id] : q.marks_obtained}
                        onChange={(e) => setEditedMarks({
                          ...editedMarks,
                          [q.id as string]: parseFloat(e.target.value) || 0
                        })}
                        className="w-16 px-2.5 py-1 text-center bg-[#111827] border border-white/[0.1] rounded-lg text-xs text-white outline-none focus:ring-1 focus:ring-primary-500"
                      />
                      <span className="text-xs text-sand-500 font-semibold">/ {q.max_marks}</span>
                    </div>
                  ) : (
                    <span className="text-xs font-extrabold text-white">
                      {q.marks_obtained !== undefined ? q.marks_obtained : '-'} <span className="text-sand-500">/ {q.max_marks}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="text-sm font-semibold text-white leading-relaxed">
                {q.question}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className={`p-4 rounded-xl space-y-2 border transition relative overflow-hidden ${
                  q.similarity_score > 0.30 
                    ? 'bg-rose-500/[0.03] border-rose-500/20' 
                    : 'bg-white/[0.02] border-white/[0.04]'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider block">Student's Extracted Answer</span>
                    {q.similarity_score > 0.30 && (
                      <span className="text-[9px] font-extrabold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded">
                        ⚠️ Similarity Match: {Math.round(q.similarity_score * 100)}%
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-sand-200 leading-relaxed whitespace-pre-wrap">
                    {q.student_answer || <span className="italic text-sand-500">Student did not answer this question.</span>}
                  </p>

                  {/* Forensic security watermark */}
                  <div className="absolute inset-0 pointer-events-none opacity-[0.02] select-none flex flex-wrap gap-8 p-3 overflow-hidden font-mono text-[7px] uppercase font-bold text-white leading-none">
                    {Array(20).fill(`AUDIT:${sheet.id} • CONFIDENTIAL`).map((t, idx) => (
                      <span key={idx} className="-rotate-12 transform block shrink-0">{t}</span>
                    ))}
                  </div>

                  {/* OCR Transcriber Panel */}
                  {editing && (
                    <div className="pt-2 border-t border-white/[0.02] flex flex-wrap gap-2 items-center justify-between">
                      <div className="flex items-center gap-1">
                        <span className="text-[8px] text-foreground-dim mr-1">OCR Lang:</span>
                        <select
                          value={ocrLanguage}
                          onChange={(e) => setOcrLanguage(e.target.value)}
                          className="bg-[#111827] border border-white/[0.08] rounded text-[8px] px-1.5 py-0.5 text-white outline-none"
                        >
                          <option value="en">English</option>
                          <option value="hi">Hindi (हिंदी)</option>
                          <option value="es">Spanish (Español)</option>
                        </select>
                        <select
                          className="bg-[#111827] border border-white/[0.08] rounded text-[8px] px-1.5 py-0.5 text-white outline-none ml-1"
                        >
                          <option value="standard">Standard English</option>
                          <option value="devanagari">Regional Devanagari</option>
                        </select>
                      </div>
                      
                      <button
                        onClick={async () => {
                          try {
                            const res = await api.post('/api/teacher/ocr-transcribe', { 
                              canvas_data: "mock",
                              language: ocrLanguage
                            })
                            alert(`OCR completed!\nOriginal: ${res.data.transcribed_text}\nTranslated: ${res.data.translated_text}`)
                          } catch {
                            alert('OCR failed')
                          }
                        }}
                        className="text-[9px] font-bold text-indigo-400 hover:text-indigo-300 transition underline decoration-dotted"
                      >
                        Run OCR & Translate
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-primary-dark/[0.02] border border-primary/10 space-y-2">
                  <span className="text-[10px] font-semibold text-foreground-400 uppercase tracking-wider block">Standard Reference Blueprint</span>
                  <p className="text-xs text-sand-400 leading-relaxed">
                    {q.reference_answer || <span className="italic text-sand-500">No reference answer configured.</span>}
                  </p>
                </div>
              </div>

              {/* Audio feedback actions */}
              <div className="flex justify-between items-center border-t border-white/[0.04] pt-3 text-xs">
                <div>
                  {sheet.audio_feedbacks?.[`q${idx + 1}`] ? (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-indigo-405 font-extrabold uppercase tracking-wider block shrink-0">Recorded Voice note:</span>
                      <audio 
                        controls 
                        src={sheet.audio_feedbacks[`q${idx + 1}`]} 
                        className="h-6 max-w-xs outline-none bg-transparent"
                      />
                    </div>
                  ) : (
                    <span className="text-[10px] italic text-foreground-dim">No voice note feedback attached.</span>
                  )}
                </div>
                
                {editing && (
                  <button
                    onClick={() => handleAttachAudioFeedback(sheet.id, idx + 1)}
                    disabled={savingAudio === idx + 1}
                    className="px-3 py-1 rounded-xl bg-indigo-650/10 hover:bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 font-bold text-[10px] flex items-center gap-1 transition"
                  >
                    {savingAudio === idx + 1 ? 'Attaching...' : 'Record Voice Feedback'}
                  </button>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    )
  }

  // CASE 2: BROWSE ALL STUDENT EVALUATED RESULTS
  return (
    <div className="space-y-8 text-left animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent">
            Evaluation Results
          </h1>
          <p className="text-sm text-sand-400 mt-1">
            Review, modify, and export AI evaluations blueprints scorecards.
          </p>
        </div>
        {selectedPaper && sheets.length > 0 && (
          <button
            onClick={handleBulkApprove}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-950/20 transition duration-200"
          >
            <CheckCircle size={14} />
            Approve High Confidence
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-4 rounded-xl">
          <label className="block text-[10px] font-semibold text-sand-500 uppercase tracking-wider mb-2">Select Target Exam Blueprint</label>
          <select
            value={selectedPaper ?? ''}
            onChange={(e) => {
              const val = e.target.value ? e.target.value : null
              setSelectedPaper(val)
              if (!val) setSheets([])
            }}
            className="input-field text-sm w-full"
          >
            <option value="">-- Choose Blueprint --</option>
            {papers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.exam_name} ({p.subject}){p.class_name ? ` - ${p.class_name}` : ''}
              </option>
            ))}
          </select>
        </GlassCard>

        <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-4 rounded-xl">
          <label className="block text-[10px] font-semibold text-sand-500 uppercase tracking-wider mb-2">Filter by AI Confidence</label>
          <select
            value={selectedConfidence}
            onChange={(e) => setSelectedConfidence(e.target.value)}
            className="input-field text-sm w-full"
          >
            <option value="">All Confidence Levels</option>
            <option value="high">High Confidence</option>
            <option value="medium">Medium Confidence</option>
            <option value="low">Low Confidence (Needs Review)</option>
          </select>
        </GlassCard>

        {selectedPaper && (
          <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-4 rounded-xl flex flex-col justify-between">
            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-[10px] font-semibold text-sand-500 uppercase tracking-wider mb-2">Publish Results to Portal</label>
                <button
                  onClick={handlePublishResults}
                  disabled={publishing}
                  className="w-full px-4 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                >
                  {publishing ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                  Publish All Results
                </button>
              </div>
            </div>
          </GlassCard>
        )}
      </div>

      <div className="grid gap-3.5">
        <AnimatePresence mode="popLayout">
          {sheets.map((s, i) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
            >
              <Link
                to={`/teacher/evaluation-results/${s.id}`}
                className="card flex items-center justify-between hover:border-primary/40 bg-brand-surface/40 hover:bg-brand-surface/75 border border-white/[0.06] p-5 rounded-2xl group transition-all duration-300"
                data-cursor="hover"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary-dark/10 border border-primary/15 text-foreground-400 flex items-center justify-center font-bold text-sm">
                    {s.student_name.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-white group-hover:text-foreground-300 transition duration-300 text-sm">
                        {s.student_name}
                      </h3>
                      {getConfidenceBadge(s.confidence_level)}
                    </div>
                    <p className="text-[10px] text-sand-500 font-semibold mt-1.5 uppercase tracking-wider">
                      Graded on {new Date(s.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right mr-3">
                    <span className="text-xs text-sand-500 block">Total Marks</span>
                    <span className="text-sm font-bold text-white mt-0.5 block">{(s.obtained_marks ?? s.total_marks).toFixed(1)}m</span>
                  </div>
                  <ChevronRight size={16} className="text-sand-500 group-hover:text-foreground-300 transition duration-300" />
                </div>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>

        {selectedPaper && sheets.length === 0 && (
          <GlassCard className="text-center py-16 border border-dashed border-white/[0.08]">
            <FileCheck size={48} className="mx-auto mb-4 text-sand-500 opacity-40" />
            <h3 className="font-semibold text-sand-200">No evaluations found</h3>
            <p className="text-xs text-sand-500 mt-1 max-w-sm mx-auto leading-relaxed">
              No sheets matching the selected filters have been processed yet.
            </p>
          </GlassCard>
        )}

        {!selectedPaper && (
          <GlassCard className="text-center py-16 border border-dashed border-white/[0.08]">
            <FileText size={48} className="mx-auto mb-4 text-sand-500 opacity-40" />
            <h3 className="font-semibold text-sand-200">Select Exam Blueprint</h3>
            <p className="text-xs text-sand-500 mt-1 max-w-xs mx-auto leading-relaxed">
              Please choose a question blueprint from the selector above to browse student answer sheets.
            </p>
          </GlassCard>
        )}
      </div>
    </div>
  )
}




