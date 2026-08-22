import { useState, useEffect } from 'react'
import { api } from '../../services/api'
import GlassCard from '../../components/ui/GlassCard'
import {
  Plus,
  FileText,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  Users,
  Send,
  Loader2,
  X
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface Assignment {
  id: string
  title: string
  description: string
  class_id: string
  subject_id: string
  due_date: string
  max_marks: number
  created_at: string
}

interface Submission {
  id: string
  student_id: string
  student_name: string
  submission_text: string | null
  file_name: string | null
  submitted_at: string
  status: string
  marks: number | null
  feedback: string | null
  reviewed_at: string | null
}

export default function TeacherAssignments() {
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [classes, setClasses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  // Selected state
  const [selectedAss, setSelectedAss] = useState<Assignment | null>(null)
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [subsLoading, setSubsLoading] = useState(false)
  const [selectedSub, setSelectedSub] = useState<Submission | null>(null)

  // Creation form states
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newAss, setNewAss] = useState({
    title: '',
    description: '',
    class_id: '',
    subject_id: '',
    due_date: '',
    max_marks: 100
  })
  const [creating, setCreating] = useState(false)
  const [createMsg, setCreateMsg] = useState('')

  // Grading form states
  const [gradeMarks, setGradeMarks] = useState<number>(0)
  const [gradeFeedback, setGradeFeedback] = useState('')
  const [grading, setGrading] = useState(false)
  const [gradeMsg, setGradeMsg] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [assRes, classRes] = await Promise.all([
        api.get('/api/teacher/assignments'),
        api.get('/api/teacher/classes')
      ])
      setAssignments(assRes.data)
      setClasses(classRes.data.classes || [])
    } catch (err) {
      console.error('Failed to load assignments data', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSelectAss = async (ass: Assignment) => {
    setSelectedAss(ass)
    setSelectedSub(null)
    try {
      setSubsLoading(true)
      const res = await api.get(`/api/teacher/assignments/${ass.id}/submissions`)
      setSubmissions(res.data)
    } catch (err) {
      console.error('Failed to load submissions', err)
    } finally {
      setSubsLoading(false)
    }
  }

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setCreating(true)
      setCreateMsg('')
      await api.post('/api/teacher/assignments', {
        ...newAss,
        due_date: new Date(newAss.due_date).toISOString(),
        max_marks: Number(newAss.max_marks)
      })
      setCreateMsg('Assignment created successfully!')
      loadData()
      setTimeout(() => {
        setShowCreateModal(false)
        setNewAss({
          title: '',
          description: '',
          class_id: '',
          subject_id: '',
          due_date: '',
          max_marks: 100
        })
        setCreateMsg('')
      }, 1000)
    } catch (err: any) {
      setCreateMsg(err.response?.data?.detail || 'Failed to create assignment')
    } finally {
      setCreating(false)
    }
  }

  const handleOpenGrade = (sub: Submission) => {
    setSelectedSub(sub)
    setGradeMarks(sub.marks || 0)
    setGradeFeedback(sub.feedback || '')
    setGradeMsg('')
  }

  const handleSubmitGrade = async (status: 'approved' | 'rejected') => {
    if (!selectedSub || !selectedAss) return
    try {
      setGrading(true)
      setGradeMsg('')
      await api.post(`/api/teacher/submissions/${selectedSub.id}/review`, {
        status,
        marks: status === 'approved' ? Number(gradeMarks) : undefined,
        feedback: gradeFeedback
      })
      setGradeMsg(`Submission successfully ${status}!`)
      // Refresh submissions
      const res = await api.get(`/api/teacher/assignments/${selectedAss.id}/submissions`)
      setSubmissions(res.data)
      setTimeout(() => {
        setSelectedSub(null)
      }, 1000)
    } catch (err: any) {
      setGradeMsg(err.response?.data?.detail || 'Failed to grade submission')
    } finally {
      setGrading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6 text-foreground">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">Coursework & Assignments</h2>
          <p className="text-foreground-muted text-xs mt-1">Publish new tasks, review submissions, and manage grading sheets.</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary px-4 py-2 text-xs font-bold flex items-center gap-1.5"
        >
          <Plus size={14} />
          Create Assignment
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-indigo-400" size={32} />
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Assignments list */}
          <div className="lg:col-span-1 space-y-4">
            <h3 className="font-bold text-sm text-foreground-muted uppercase tracking-wider mb-2">Assignments List</h3>
            {assignments.length === 0 ? (
              <GlassCard className="p-8 text-center text-foreground-dim">
                <FileText className="mx-auto mb-2 text-foreground-darker" size={32} />
                <p className="text-xs">No assignments created yet.</p>
              </GlassCard>
            ) : (
              assignments.map((ass) => (
                <div
                  key={ass.id}
                  onClick={() => handleSelectAss(ass)}
                  className={`p-4 rounded-2xl cursor-pointer border text-left space-y-3 transition bg-[#0D0D11] ${
                    selectedAss?.id === ass.id
                      ? 'border-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.15)]'
                      : 'border-white/[0.08] hover:border-white/[0.15]'
                  }`}
                >
                  <div>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-400 px-2 py-0.5 bg-indigo-500/10 rounded">
                      {ass.class_id}
                    </span>
                    <h4 className="font-bold text-sm text-white mt-1.5">{ass.title}</h4>
                    <p className="text-[10px] text-foreground-dim">{ass.subject_id}</p>
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-foreground-dim pt-2 border-t border-white/[0.03]">
                    <span className="flex items-center gap-1"><Calendar size={11} />Due: {new Date(ass.due_date).toLocaleDateString()}</span>
                    <span>Max: <span className="text-white">{ass.max_marks}</span></span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Submissions list */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-bold text-sm text-foreground-muted uppercase tracking-wider mb-2">
              {selectedAss ? `Submissions for: ${selectedAss.title}` : 'Select an Assignment'}
            </h3>

            {!selectedAss ? (
              <GlassCard className="flex flex-col justify-center items-center p-12 text-center text-foreground-dim border border-white/[0.04]">
                <Users size={32} className="mb-2 text-foreground-darker" />
                <p className="text-xs">Choose an assignment from the left panel to review student solutions.</p>
              </GlassCard>
            ) : subsLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="animate-spin text-indigo-400" size={24} />
              </div>
            ) : submissions.length === 0 ? (
              <GlassCard className="p-8 text-center text-foreground-dim">
                <p className="text-xs">No submissions received for this assignment yet.</p>
              </GlassCard>
            ) : (
              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Submissions queue */}
                  <div className="space-y-3">
                    {submissions.map((sub) => (
                      <div
                        key={sub.id}
                        onClick={() => handleOpenGrade(sub)}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition flex justify-between items-center bg-[#0E0E13] ${
                          selectedSub?.id === sub.id
                            ? 'border-indigo-500 bg-indigo-500/[0.02]'
                            : 'border-white/[0.05] hover:border-white/[0.12]'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-xs text-white">{sub.student_name}</div>
                          <div className="text-[10px] text-foreground-dim">ID: {sub.student_id} • {new Date(sub.submitted_at).toLocaleDateString()}</div>
                        </div>
                        <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded border uppercase ${
                          sub.status === 'approved'
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                            : sub.status === 'rejected'
                            ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                            : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                        }`}>
                          {sub.status}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Grading Panel */}
                  <AnimatePresence mode="wait">
                    {selectedSub ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                      >
                        <GlassCard className="p-5 border border-white/[0.06] text-left space-y-4 bg-[#0A0A0C]">
                          <div className="flex justify-between items-center border-b border-white/[0.05] pb-2">
                            <div>
                              <h4 className="font-bold text-sm text-white">{selectedSub.student_name}</h4>
                              <p className="text-[10px] text-foreground-dim">Submission Review</p>
                            </div>
                            <button onClick={() => setSelectedSub(null)} className="text-foreground-dim hover:text-white transition">
                              <X size={16} />
                            </button>
                          </div>

                          {selectedSub.submission_text && (
                            <div className="space-y-1">
                              <span className="text-[9px] font-bold text-foreground-dim uppercase">Answer Text:</span>
                              <p className="p-3 rounded-lg border border-white/[0.03] bg-black/30 font-mono text-xs text-foreground-lighter whitespace-pre-wrap max-h-40 overflow-y-auto">
                                {selectedSub.submission_text}
                              </p>
                            </div>
                          )}

                          {selectedSub.file_name && (
                            <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-semibold bg-indigo-500/5 p-2 rounded">
                              <FileText size={13} />
                              <span>Attachment: {selectedSub.file_name}</span>
                            </div>
                          )}

                          {/* Marks Entry */}
                          <div className="space-y-3 pt-2 border-t border-white/[0.05]">
                            <div className="flex justify-between items-center">
                              <label className="text-[10px] font-semibold text-foreground-muted uppercase">Obtained Marks</label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  max={selectedAss.max_marks}
                                  value={gradeMarks}
                                  onChange={(e) => setGradeMarks(Number(e.target.value))}
                                  className="input-field text-center font-bold text-xs w-16 px-1 py-1"
                                />
                                <span className="text-xs text-foreground-dim">/ {selectedAss.max_marks}</span>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-semibold text-foreground-muted uppercase">Evaluation Feedback</label>
                              <textarea
                                placeholder="Write grading comments or suggestions..."
                                value={gradeFeedback}
                                onChange={(e) => setGradeFeedback(e.target.value)}
                                className="input-field w-full text-xs h-20"
                              />
                            </div>

                            {gradeMsg && (
                              <div className={`p-2 rounded text-xs font-bold ${
                                gradeMsg.includes('successfully') ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              }`}>
                                {gradeMsg}
                              </div>
                            )}

                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <button
                                onClick={() => handleSubmitGrade('rejected')}
                                disabled={grading}
                                className="py-2 rounded-xl text-xs font-bold border border-rose-500/20 hover:bg-rose-500/5 text-rose-400 transition"
                              >
                                Reject Work
                              </button>
                              <button
                                onClick={() => handleSubmitGrade('approved')}
                                disabled={grading}
                                className="btn-primary py-2 text-xs font-bold"
                              >
                                {grading ? <Loader2 size={12} className="animate-spin" /> : 'Approve & Grade'}
                              </button>
                            </div>
                          </div>
                        </GlassCard>
                      </motion.div>
                    ) : (
                      <GlassCard className="flex flex-col justify-center items-center p-8 text-center text-foreground-dim border border-white/[0.04]">
                        <Clock size={32} className="mb-2 text-foreground-darker" />
                        <p className="text-[10px]">Select a student's submission from the list to grade it, leave feedback, or reject the work.</p>
                      </GlassCard>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREATE ASSIGNMENT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-panel max-w-md w-full p-6 text-left border border-white/[0.1] bg-[#0A0A0C] space-y-4"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-lg text-white">Create New Assignment</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-foreground-dim hover:text-white transition">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="space-y-3.5 text-foreground-lighter">
              <div>
                <label className="block text-xs font-semibold text-foreground-muted mb-1">Title</label>
                <input
                  type="text"
                  placeholder="e.g. Midterm Physics Lab Report"
                  value={newAss.title}
                  onChange={(e) => setNewAss({ ...newAss, title: e.target.value })}
                  className="input-field w-full text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground-muted mb-1">Description</label>
                <textarea
                  placeholder="Write assignment rules, tasks, or grading guidelines..."
                  value={newAss.description}
                  onChange={(e) => setNewAss({ ...newAss, description: e.target.value })}
                  className="input-field w-full text-xs h-24"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-foreground-muted mb-1">Target Class</label>
                  <select
                    value={newAss.class_id}
                    onChange={(e) => setNewAss({ ...newAss, class_id: e.target.value })}
                    className="input-field w-full text-xs"
                    required
                  >
                    <option value="">Select Class</option>
                    {classes.map((cls, idx) => (
                      <option key={idx} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground-muted mb-1">Subject</label>
                  <input
                    type="text"
                    placeholder="e.g. Physics"
                    value={newAss.subject_id}
                    onChange={(e) => setNewAss({ ...newAss, subject_id: e.target.value })}
                    className="input-field w-full text-xs"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-foreground-muted mb-1">Due Date</label>
                  <input
                    type="datetime-local"
                    value={newAss.due_date}
                    onChange={(e) => setNewAss({ ...newAss, due_date: e.target.value })}
                    className="input-field w-full text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground-muted mb-1">Max Marks</label>
                  <input
                    type="number"
                    value={newAss.max_marks}
                    onChange={(e) => setNewAss({ ...newAss, max_marks: Number(e.target.value) })}
                    className="input-field w-full text-xs"
                    required
                  />
                </div>
              </div>

              {createMsg && (
                <div className={`p-2 rounded text-xs font-bold ${
                  createMsg.includes('successfully') ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                }`}>
                  {createMsg}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-foreground-muted hover:text-white hover:bg-white/[0.03] transition text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn-primary px-4 py-2 text-xs font-bold flex items-center gap-1"
                >
                  {creating ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                  Create Task
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}




