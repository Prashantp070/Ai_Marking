import { useState, useEffect } from 'react'
import { api } from '../../services/api'
import GlassCard from '../../components/ui/GlassCard'
import {
  FileText,
  Calendar,
  CheckCircle,
  AlertCircle,
  Clock,
  Send,
  Loader2,
  ChevronRight,
  ArrowRight,
  BookOpen
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface Submission {
  id: string | null
  status: string
  marks: number | null
  feedback: string | null
  submitted_at: string | null
  submission_text: string | null
  file_name: string | null
}

interface Assignment {
  id: string
  title: string
  description: string
  due_date: string
  max_marks: number
  subject_id: string
  submission: Submission | null
}

export default function StudentAssignments() {
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedAss, setSelectedAss] = useState<Assignment | null>(null)
  
  // Submission form states
  const [submitText, setSubmitText] = useState('')
  const [fileName, setFileName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    loadAssignments()
  }, [])

  const loadAssignments = async () => {
    try {
      setLoading(true)
      const res = await api.get('/api/student/assignments')
      setAssignments(res.data)
    } catch (err) {
      console.error('Failed to load assignments', err)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenSubmit = (ass: Assignment) => {
    setSelectedAss(ass)
    setSubmitText(ass.submission?.submission_text || '')
    setFileName(ass.submission?.file_name || '')
    setMsg('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAss) return
    try {
      setSubmitting(true)
      setMsg('')
      const res = await api.post(`/api/student/assignments/${selectedAss.id}/submit`, {
        submission_text: submitText,
        file_name: fileName || undefined
      })
      setMsg(res.data.message || 'Submitted successfully!')
      loadAssignments()
      // Keep modal open briefly then close
      setTimeout(() => {
        setSelectedAss(null)
      }, 1500)
    } catch (err: any) {
      setMsg(err.response?.data?.detail || 'Submission failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-4 md:p-6 text-foreground">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">My Class Assignments</h2>
          <p className="text-foreground-muted text-xs mt-1">Submit coursework, check evaluation status, and view teacher feedback.</p>
        </div>
        <button 
          onClick={loadAssignments} 
          className="px-3.5 py-1.5 rounded-xl border border-white/[0.08] hover:bg-white/[0.04] text-xs transition"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-indigo-400" size={32} />
        </div>
      ) : assignments.length === 0 ? (
        <GlassCard className="p-8 text-center text-foreground-muted space-y-3">
          <BookOpen className="mx-auto text-foreground-dim" size={40} />
          <p className="text-sm font-semibold">No assignments posted for your class yet.</p>
        </GlassCard>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-4">
            {assignments.map((ass) => {
              const subStatus = ass.submission?.status || 'Not Submitted'
              return (
                <motion.div 
                  key={ass.id} 
                  whileHover={{ y: -2 }}
                  onClick={() => handleOpenSubmit(ass)}
                  className={`p-4 rounded-2xl cursor-pointer border transition text-left space-y-3 bg-[#0E0E12] ${
                    selectedAss?.id === ass.id 
                      ? 'border-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.2)]' 
                      : 'border-white/[0.08] hover:border-white/[0.15]'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 px-2 py-0.5 bg-indigo-500/10 rounded">
                        {ass.subject_id}
                      </span>
                      <h4 className="font-bold text-sm text-white mt-2">{ass.title}</h4>
                    </div>
                    <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded border ${
                      subStatus === 'approved' 
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                        : subStatus === 'rejected'
                        ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                        : subStatus === 'pending'
                        ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                        : 'bg-card/10 border-foreground-light/20 text-foreground-muted'
                    }`}>
                      {subStatus.toUpperCase()}
                    </span>
                  </div>

                  <p className="text-xs text-foreground-muted line-clamp-2">{ass.description}</p>

                  <div className="flex justify-between items-center text-[10px] text-foreground-dim pt-2 border-t border-white/[0.04]">
                    <div className="flex items-center gap-1">
                      <Calendar size={11} />
                      <span>Due: {new Date(ass.due_date).toLocaleDateString()}</span>
                    </div>
                    <div>Max Marks: <span className="text-white font-bold">{ass.max_marks}</span></div>
                  </div>
                </motion.div>
              )
            })}
          </div>

          <AnimatePresence mode="wait">
            {selectedAss ? (
              <motion.div 
                initial={{ opacity: 0, x: 20 }} 
                animate={{ opacity: 1, x: 0 }} 
                exit={{ opacity: 0, x: 20 }} 
                className="space-y-4"
              >
                <GlassCard className="p-6 border border-white/[0.08] text-left space-y-5 bg-[#0B0B0E]">
                  <div>
                    <h3 className="font-bold text-lg text-white">{selectedAss.title}</h3>
                    <div className="flex gap-2 items-center text-[11px] text-foreground-muted mt-1">
                      <span>Subject: {selectedAss.subject_id}</span>
                      <span>•</span>
                      <span>Due Date: {new Date(selectedAss.due_date).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl text-xs text-foreground-lighter">
                    <div className="font-bold text-[10px] uppercase text-foreground-dim mb-1">Description</div>
                    {selectedAss.description}
                  </div>

                  {selectedAss.submission && (
                    <div className="p-4 rounded-xl border border-white/[0.05] bg-black/20 space-y-3 text-xs">
                      <div className="flex justify-between items-center border-b border-white/[0.04] pb-2">
                        <span className="font-bold text-[10px] uppercase text-foreground-dim">Submission Details</span>
                        <span className="text-foreground-muted">
                          Submitted: {new Date(selectedAss.submission.submitted_at!).toLocaleDateString()}
                        </span>
                      </div>
                      
                      {selectedAss.submission.marks !== null && (
                        <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold">
                          <span>Grade Awarded:</span>
                          <span>{selectedAss.submission.marks} / {selectedAss.max_marks} Marks</span>
                        </div>
                      )}

                      {selectedAss.submission.feedback && (
                        <div className="space-y-1 bg-white/[0.02] p-2.5 rounded-lg">
                          <span className="font-bold text-[9px] uppercase text-indigo-400">Teacher's Feedback</span>
                          <p className="text-foreground-lighter italic">"{selectedAss.submission.feedback}"</p>
                        </div>
                      )}

                      {selectedAss.submission.submission_text && (
                        <div>
                          <span className="font-bold text-[9px] uppercase text-foreground-dim block mb-1">Your Submission Text</span>
                          <p className="text-foreground-muted font-mono text-[11px] p-2 bg-black/30 rounded border border-white/[0.03] whitespace-pre-wrap">
                            {selectedAss.submission.submission_text}
                          </p>
                        </div>
                      )}

                      {selectedAss.submission.file_name && (
                        <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold bg-indigo-500/5 p-2 rounded">
                          <FileText size={14} />
                          <span>Uploaded: {selectedAss.submission.file_name}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* SUBMIT / EDIT SUBMISSION FORM */}
                  {(!selectedAss.submission || selectedAss.submission.status === 'rejected' || selectedAss.submission.status === 'pending') && (
                    <form onSubmit={handleSubmit} className="space-y-4 pt-2 border-t border-white/[0.05]">
                      <h4 className="font-bold text-xs text-white">
                        {selectedAss.submission ? 'Modify Submission' : 'Submit Coursework'}
                      </h4>
                      <div>
                        <label className="block text-[10px] font-semibold text-foreground-muted mb-1">Submission Text / Notes</label>
                        <textarea
                          placeholder="Type your answers or notes here..."
                          value={submitText}
                          onChange={(e) => setSubmitText(e.target.value)}
                          className="input-field w-full text-xs h-28"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-foreground-muted mb-1">Attach File Name (Simulated)</label>
                        <input
                          type="text"
                          placeholder="e.g. assignment_solved.pdf"
                          value={fileName}
                          onChange={(e) => setFileName(e.target.value)}
                          className="input-field w-full text-xs"
                        />
                      </div>
                      
                      {msg && (
                        <div className={`p-2.5 rounded-lg text-xs font-bold ${
                          msg.includes('successfully') 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}>
                          {msg}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn-primary w-full py-2.5 text-xs font-bold flex justify-center items-center gap-2"
                      >
                        {submitting ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <>
                            <Send size={14} />
                            <span>{selectedAss.submission ? 'Resubmit Work' : 'Submit to Teacher'}</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </GlassCard>
              </motion.div>
            ) : (
              <GlassCard className="hidden md:flex flex-col justify-center items-center p-8 text-center text-foreground-dim border border-white/[0.04]">
                <Clock size={40} className="mb-3 text-foreground-darker" />
                <p className="text-xs">Select an assignment from the roster list to view description, grading rubric, or submit coursework.</p>
              </GlassCard>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}




