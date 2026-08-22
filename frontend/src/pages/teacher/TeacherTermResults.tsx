import { useState, useEffect } from 'react'
import { api } from '../../services/api'
import GlassCard from '../../components/ui/GlassCard'
import {
  FileText,
  Save,
  Loader2,
  Users,
  Search,
  BookOpen,
  Award,
  ChevronRight
} from 'lucide-react'
import { motion } from 'framer-motion'

interface StudentResult {
  id: string
  student_id: string
  student_name: string
  roll_number: string
  grading_scheme: string
  marks: Record<string, number>
  max_marks: Record<string, number>
  final_percentage: number | null
  final_grade: string | null
}

export default function TeacherTermResults() {
  const [classes, setClasses] = useState<string[]>([])
  const [selectedClass, setSelectedClass] = useState('')
  const [subjectId, setSubjectId] = useState('')
  
  // Scheme selection
  const [scheme, setScheme] = useState<'school' | 'college'>('school')
  const [examType, setExamType] = useState('')
  const [maxMarks, setMaxMarks] = useState<number>(50)
  
  // Data grid
  const [results, setResults] = useState<StudentResult[]>([])
  const [studentMarks, setStudentMarks] = useState<Record<string, string>>({})
  
  // States
  const [loadingClasses, setLoadingClasses] = useState(true)
  const [loadingResults, setLoadingResults] = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  // Grace policy & moderation states
  const [showPolicyModal, setShowPolicyModal] = useState(false)
  const [passingThreshold, setPassingThreshold] = useState<number>(40)
  const [maxGraceMarks, setMaxGraceMarks] = useState<number>(5)
  const [moderating, setModerating] = useState(false)

  const loadGracePolicy = async () => {
    if (!selectedClass || !subjectId.trim()) return
    try {
      const res = await api.get(`/api/teacher/classes/${selectedClass}/subjects/${subjectId.trim()}/grace-policy`)
      setPassingThreshold(res.data.passing_threshold)
      setMaxGraceMarks(res.data.max_grace_marks)
    } catch (err) {
      console.error(err)
    }
  }

  const handleSaveGracePolicy = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedClass || !subjectId.trim()) return
    try {
      await api.post(`/api/teacher/classes/${selectedClass}/subjects/${subjectId.trim()}/grace-policy`, {
        passing_threshold: Number(passingThreshold),
        max_grace_marks: Number(maxGraceMarks)
      })
      alert('Grace policy saved successfully!')
      setShowPolicyModal(false)
    } catch (err) {
      alert('Failed to save grace policy.')
    }
  }

  const handleApplyModeration = async () => {
    if (!selectedClass || !subjectId.trim()) return
    if (!window.confirm('Are you sure you want to run grade moderation? This will apply grace marks to border-pass fail records.')) {
      return
    }
    try {
      setModerating(true)
      const res = await api.post(`/api/teacher/classes/${selectedClass}/subjects/${subjectId.trim()}/apply-moderation`)
      alert(res.data.message || 'Moderation completed successfully!')
      loadRosterResults()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Moderation failed')
    } finally {
      setModerating(false)
    }
  }

  useEffect(() => {
    loadClasses()
  }, [])

  const loadClasses = async () => {
    try {
      setLoadingClasses(true)
      const res = await api.get('/api/teacher/classes')
      const classList = res.data.classes || []
      setClasses(classList)
      if (classList.length > 0) {
        setSelectedClass(classList[0])
        detectScheme(classList[0])
      }
    } catch (err) {
      console.error('Failed to load classes', err)
    } finally {
      setLoadingClasses(false)
    }
  }

  const detectScheme = (className: string) => {
    const isSchool = anyWordInName(className, ['class', 'grade', 'school']) || anyDigitInName(className)
    const newScheme = isSchool ? 'school' : 'college'
    setScheme(newScheme)
    setExamType(newScheme === 'school' ? 'unit_test_1' : 'sessional_1')
  }

  const anyWordInName = (name: string, words: string[]) => {
    return words.some(w => name.toLowerCase().includes(w))
  }

  const anyDigitInName = (name: string) => {
    return /[0-9]/.test(name)
  }

  const handleClassChange = (className: string) => {
    setSelectedClass(className)
    detectScheme(className)
    setResults([])
    setStudentMarks({})
    setMsg('')
  }

  const handleSchemeChange = (newScheme: 'school' | 'college') => {
    setScheme(newScheme)
    setExamType(newScheme === 'school' ? 'unit_test_1' : 'sessional_1')
    setResults([])
    setStudentMarks({})
    setMsg('')
  }

  const loadRosterResults = async () => {
    if (!selectedClass || !subjectId.trim()) {
      alert('Please select a class and enter a subject ID.')
      return
    }
    try {
      setLoadingResults(true)
      setMsg('')
      const res = await api.get(
        `/api/teacher/classes/${selectedClass}/subjects/${subjectId.trim()}/term-results`
      )
      const data = res.data as StudentResult[]
      setResults(data)
      await loadGracePolicy()
      
      // Load current exam type scores into text inputs
      const marksMap: Record<string, string> = {}
      data.forEach(r => {
        const score = r.marks[examType]
        marksMap[r.student_id] = score !== undefined ? String(score) : ''
      })
      setStudentMarks(marksMap)
    } catch (err) {
      console.error('Failed to load roster results', err)
    } finally {
      setLoadingResults(false)
    }
  }

  const handleMarkChange = (studentId: string, value: string) => {
    setStudentMarks({
      ...studentMarks,
      [studentId]: value
    })
  }

  const handleSaveMarks = async () => {
    if (results.length === 0) return
    try {
      setSaving(true)
      setMsg('')
      
      const payloadMarks: Record<string, number> = {}
      Object.entries(studentMarks).forEach(([sid, scoreStr]) => {
        if (scoreStr.trim() !== '') {
          payloadMarks[sid] = Number(scoreStr)
        }
      })

      await api.post(
        `/api/teacher/classes/${selectedClass}/subjects/${subjectId.trim()}/term-results`,
        {
          exam_type: examType,
          max_marks: Number(maxMarks),
          student_marks: payloadMarks
        }
      )
      
      setMsg('Marks saved and cumulative reports compiled successfully!')
      // Reload to show computed averages and percentages
      loadRosterResults()
    } catch (err: any) {
      setMsg(err.response?.data?.detail || 'Failed to save marks')
    } finally {
      setSaving(false)
    }
  }

  // Exam list configuration
  const schoolExams = [
    { value: 'unit_test_1', label: 'Unit Test 1' },
    { value: 'unit_test_2', label: 'Unit Test 2' },
    { value: 'half_yearly', label: 'Half Yearly' },
    { value: 'unit_test_3', label: 'Unit Test 3' },
    { value: 'yearly_exam', label: 'Yearly Finals' }
  ]

  const collegeExams = [
    { value: 'sessional_1', label: 'Sessional 1' },
    { value: 'sessional_2', label: 'Sessional 2' },
    { value: 'sessional_3', label: 'Sessional 3' },
    { value: 'practical_internal', label: 'Practical Internal' },
    { value: 'practical_external', label: 'Practical External' },
    { value: 'final_exam', label: 'Semester Finals' }
  ]

  const currentExams = scheme === 'school' ? schoolExams : collegeExams

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6 text-foreground">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">Academic Marks Gradebook</h2>
          <p className="text-foreground-muted text-xs mt-1">Record term-wise sessional tests and compute cumulative marks reports.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Configuration Panel */}
        <div className="lg:col-span-1">
          <GlassCard className="p-5 border border-white/[0.08] text-left space-y-4 bg-[#0D0D11]">
            <h3 className="font-bold text-sm text-foreground-lighter border-b border-white/[0.05] pb-2">Parameters</h3>
            
            {loadingClasses ? (
              <div className="flex justify-center py-4">
                <Loader2 className="animate-spin text-indigo-400" size={20} />
              </div>
            ) : (
              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-foreground-muted mb-1">Select Class</label>
                  <select
                    value={selectedClass}
                    onChange={(e) => handleClassChange(e.target.value)}
                    className="input-field w-full"
                  >
                    {classes.map((cls, idx) => (
                      <option key={idx} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-foreground-muted mb-1">Subject ID/Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Physics"
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="input-field w-full"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-foreground-muted mb-1">Grading System</label>
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      onClick={() => handleSchemeChange('school')}
                      className={`py-1.5 rounded-lg border font-bold transition text-[10px] ${
                        scheme === 'school'
                          ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                          : 'border-white/[0.05] hover:bg-white/[0.02] text-foreground-muted'
                      }`}
                    >
                      School (Unit/Yearly)
                    </button>
                    <button
                      onClick={() => handleSchemeChange('college')}
                      className={`py-1.5 rounded-lg border font-bold transition text-[10px] ${
                        scheme === 'college'
                          ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                          : 'border-white/[0.05] hover:bg-white/[0.02] text-foreground-muted'
                      }`}
                    >
                      College (Sessional)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-foreground-muted mb-1">Exam / Term Block</label>
                  <select
                    value={examType}
                    onChange={(e) => setExamType(e.target.value)}
                    className="input-field w-full"
                  >
                    {currentExams.map((ex) => (
                      <option key={ex.value} value={ex.value}>{ex.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-foreground-muted mb-1">Maximum Exam Marks</label>
                  <input
                    type="number"
                    value={maxMarks}
                    onChange={(e) => setMaxMarks(Number(e.target.value))}
                    className="input-field w-full font-bold"
                  />
                </div>

                <button
                  onClick={loadRosterResults}
                  className="btn-primary w-full py-2 flex justify-center items-center gap-1.5 font-bold"
                >
                  <Search size={13} />
                  Load Gradebook
                </button>
              </div>
            )}
          </GlassCard>
        </div>

        {/* Gradebook Grid */}
        <div className="lg:col-span-3 space-y-4">
          {results.length === 0 ? (
            <GlassCard className="flex flex-col justify-center items-center p-12 text-center text-foreground-dim border border-white/[0.04]">
              <Users size={36} className="mb-3 text-foreground-darker" />
              <p className="text-sm font-semibold mb-1">Gradebook is empty</p>
              <p className="text-xs">Configure the parameters on the left and click 'Load Gradebook' to start entering marks.</p>
            </GlassCard>
          ) : (
            <GlassCard className="p-6 border border-white/[0.08] text-left space-y-4 bg-[#0A0A0E]">
              <div className="flex justify-between items-center border-b border-white/[0.05] pb-3">
                <div>
                  <h3 className="font-bold text-sm text-white">Roster Marks Entry — {selectedClass}</h3>
                  <p className="text-[10px] text-indigo-400 font-semibold uppercase mt-0.5">
                    Subject: {subjectId} • Exam: {currentExams.find(e => e.value === examType)?.label} (Max: {maxMarks})
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowPolicyModal(true)}
                    className="px-3.5 py-2 rounded-xl border border-white/[0.08] hover:bg-white/[0.04] text-xs font-bold text-foreground-light transition"
                  >
                    Grace Policy
                  </button>
                  <button
                    onClick={handleApplyModeration}
                    disabled={moderating}
                    className="px-3.5 py-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-xs font-bold transition flex items-center gap-1.5"
                  >
                    {moderating ? <Loader2 size={12} className="animate-spin" /> : <Award size={12} />}
                    Apply Grace Marks
                  </button>
                  <button
                    onClick={handleSaveMarks}
                    disabled={saving}
                    className="btn-primary px-4 py-2 text-xs font-bold flex items-center gap-1.5"
                  >
                    {saving ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <>
                        <Save size={13} />
                        Save Marks & Report
                      </>
                    )}
                  </button>
                </div>
              </div>

              {msg && (
                <div className={`p-2.5 rounded-lg text-xs font-bold ${
                  msg.includes('successfully') ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                }`}>
                  {msg}
                </div>
              )}

              {loadingResults ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="animate-spin text-indigo-400" size={24} />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-foreground-lighter divide-y divide-white/[0.04] text-left">
                    <thead>
                      <tr className="text-foreground-dim text-[10px] font-bold uppercase tracking-wider">
                        <th className="py-2.5">Roll No</th>
                        <th className="py-2.5">Student Name</th>
                        <th className="py-2.5">Login ID</th>
                        <th className="py-2.5 text-center">Marks Obtained</th>
                        <th className="py-2.5 text-center">Cumulative %</th>
                        <th className="py-2.5 text-center">Cumulative Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.03]">
                      {results.map((r) => (
                        <tr key={r.id} className="hover:bg-white/[0.01] transition">
                          <td className="py-3 font-semibold text-foreground-muted">{r.roll_number}</td>
                          <td className="py-3 font-bold text-white">{r.student_name}</td>
                          <td className="py-3 text-foreground-muted font-mono">{r.student_id}</td>
                          <td className="py-3 text-center">
                            <input
                              type="number"
                              placeholder="--"
                              max={maxMarks}
                              value={studentMarks[r.student_id] || ''}
                              onChange={(e) => handleMarkChange(r.student_id, e.target.value)}
                              className="input-field text-center font-bold text-xs w-16 px-1.5 py-1"
                            />
                          </td>
                          <td className="py-3 text-center font-bold text-emerald-400">
                            {r.final_percentage !== null ? `${r.final_percentage}%` : '--'}
                          </td>
                          <td className="py-3 text-center">
                            {r.final_grade ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                {r.final_grade}
                              </span>
                            ) : (
                              <span className="text-foreground-darker">--</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </GlassCard>
          )}
        </div>
      </div>

      {/* GRACE POLICY CONFIGURATION MODAL */}
      {showPolicyModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-panel max-w-sm w-full p-6 text-left border border-white/[0.1] bg-[#0A0A0C] space-y-4 text-foreground-light"
          >
            <h3 className="font-semibold text-base text-white">Grace Marks & Moderation Policy</h3>
            <p className="text-[10px] text-foreground-muted">Configure institutional passing thresholds and max grace allowances for this section & subject.</p>

            <form onSubmit={handleSaveGracePolicy} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-foreground-muted mb-1">Passing Threshold (%)</label>
                <input
                  type="number"
                  value={passingThreshold}
                  onChange={(e) => setPassingThreshold(Number(e.target.value))}
                  className="input-field w-full font-bold text-xs"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-foreground-muted mb-1">Max Grace Marks Allowed</label>
                <input
                  type="number"
                  value={maxGraceMarks}
                  onChange={(e) => setMaxGraceMarks(Number(e.target.value))}
                  className="input-field w-full font-bold text-xs"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setShowPolicyModal(false)}
                  className="px-4 py-2 rounded-xl text-foreground-muted hover:text-white hover:bg-white/[0.03] transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary px-4 py-2"
                >
                  Save Policy
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}




