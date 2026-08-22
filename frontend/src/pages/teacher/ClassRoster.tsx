import { useState, useEffect } from 'react'
import { api } from '../../services/api'
import GlassCard from '../../components/ui/GlassCard'
import {
  GraduationCap,
  Plus,
  Loader2,
  Upload,
  UserPlus,
  Trash2,
  Edit2,
  Key,
  Database,
  FileSpreadsheet,
  AlertCircle,
  Check,
  X,
  RefreshCw,
  Download,
  Unlock
} from 'lucide-react'
import { motion } from 'framer-motion'

interface Student {
  id: string
  user_id: string
  student_id: string
  name: string
  roll_number: string
  email: string
  status: string
}

interface Classroom {
  id: string
  class_name: string
  subject_ids: string[]
}

export default function ClassRoster() {
  const [classes, setClasses] = useState<Classroom[]>([])
  const [selectedClass, setSelectedClass] = useState<string | null>(null)
  const [roster, setRoster] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [rosterLoading, setRosterLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Modals / forms states
  const [showClassModal, setShowClassModal] = useState(false)
  const [newClassName, setNewClassName] = useState('')
  const [creatingClass, setCreatingClass] = useState(false)

  const [showStudentModal, setShowStudentModal] = useState(false)
  const [studentForm, setStudentForm] = useState({ name: '', roll_number: '', email: '' })
  const [addingStudent, setAddingStudent] = useState(false)
  const [createdStudentCredentials, setCreatedStudentCredentials] = useState<{
    student_id: string
    name: string
    roll_number: string
    default_password: string
  } | null>(null)

  // Edit student state
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null)
  const [editStudentForm, setEditStudentForm] = useState({ name: '', roll_number: '' })
  const [updatingStudent, setUpdatingStudent] = useState(false)

  // CSV upload states
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [bulkFile, setBulkFile] = useState<File | null>(null)
  const [bulkUploading, setBulkUploading] = useState(false)
  const [bulkResult, setBulkResult] = useState<{
    success_count: number
    failed_count: number
    students: any[]
    errors: string[]
  } | null>(null)

  // Reset password states
  const [resetCredentials, setResetCredentials] = useState<{
    student_id: string
    default_password: string
  } | null>(null)

  // Classroom rollover states
  const [showRolloverModal, setShowRolloverModal] = useState(false)
  const [rolloverAction, setRolloverAction] = useState<'archive' | 'promote'>('promote')
  const [targetClassName, setTargetClassName] = useState('')
  const [rollingOver, setRollingOver] = useState(false)

  useEffect(() => {
    loadClasses()
  }, [])

  useEffect(() => {
    if (selectedClass) {
      loadRoster(selectedClass)
    } else {
      setRoster([])
    }
  }, [selectedClass])

  const loadClasses = async () => {
    setLoading(true)
    try {
      const res = await api.get('/api/teacher/classes')
      setClasses(res.data)
      if (res.data.length > 0 && !selectedClass) {
        setSelectedClass(res.data[0].class_name)
      }
    } catch (err) {
      console.error('Failed to load classes')
    } finally {
      setLoading(false)
    }
  }

  const loadRoster = async (className: string) => {
    setRosterLoading(true)
    try {
      const res = await api.get(`/api/teacher/classes/${className}/roster`)
      setRoster(res.data)
    } catch (err) {
      console.error('Failed to load class roster')
    } finally {
      setRosterLoading(false)
    }
  }

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newClassName.trim()) return
    setCreatingClass(true)
    try {
      await api.post('/api/teacher/classes', { class_name: newClassName.trim() })
      setShowClassModal(false)
      setNewClassName('')
      await loadClasses()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create class')
    } finally {
      setCreatingClass(false)
    }
  }

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedClass || !studentForm.name.trim() || !studentForm.roll_number.trim()) return
    setAddingStudent(true)
    setCreatedStudentCredentials(null)
    try {
      const res = await api.post(`/api/teacher/classes/${selectedClass}/students`, {
        name: studentForm.name.trim(),
        roll_number: studentForm.roll_number.trim(),
        email: studentForm.email.trim() || undefined
      })
      setCreatedStudentCredentials(res.data)
      setStudentForm({ name: '', roll_number: '', email: '' })
      loadRoster(selectedClass)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to add student')
    } finally {
      setAddingStudent(false)
    }
  }

  const handleBulkUpload = async () => {
    if (!selectedClass || !bulkFile) return
    setBulkUploading(true)
    setBulkResult(null)
    const formData = new FormData()
    formData.append('file', bulkFile)
    try {
      const res = await api.post(`/api/teacher/classes/${selectedClass}/students/bulk`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setBulkResult(res.data)
      loadRoster(selectedClass)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to bulk import students')
    } finally {
      setBulkUploading(false)
    }
  }

  const handleEditStudent = (s: Student) => {
    setEditingStudentId(s.id)
    setEditStudentForm({ name: s.name, roll_number: s.roll_number })
  }

  const handleUpdateStudent = async (studentId: string) => {
    if (!selectedClass) return
    setUpdatingStudent(true)
    try {
      await api.put(`/api/teacher/students/${studentId}`, editStudentForm)
      setEditingStudentId(null)
      loadRoster(selectedClass)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update student')
    } finally {
      setUpdatingStudent(false)
    }
  }

  const handleDeactivateStudent = async (studentId: string) => {
    if (!window.confirm('Are you sure you want to deactivate this student account? Historical evaluation records will be preserved.')) return
    if (!selectedClass) return
    try {
      await api.delete(`/api/teacher/students/${studentId}`)
      loadRoster(selectedClass)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to deactivate student')
    }
  }

  const handleResetPassword = async (studentId: string) => {
    if (!window.confirm('Reset this student\'s password to a new default? This forces change on next login.')) return
    setResetCredentials(null)
    try {
      const res = await api.post(`/api/teacher/students/${studentId}/reset-password`)
      setResetCredentials(res.data)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to reset password')
    }
  }

  const handleUnlockStudent = async (studentId: string) => {
    if (!selectedClass) return
    try {
      await api.post(`/api/teacher/students/${studentId}/unlock`)
      alert('Student account unlocked successfully!')
      loadRoster(selectedClass)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to unlock student')
    }
  }

  const handleExportRoster = async () => {
    if (!selectedClass) return
    try {
      const res = await api.post(`/api/teacher/classes/${selectedClass}/export-roster-pdf`, {}, {
        responseType: 'blob'
      })
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const link = document.createElement('a')
      link.href = window.URL.createObjectURL(blob)
      link.download = `roster_${selectedClass}.pdf`
      link.click()
    } catch (err) {
      alert('Failed to export roster PDF. Make sure you have students added.')
    }
  }

  const handleRolloverClass = async () => {
    if (!selectedClass) return
    if (rolloverAction === 'promote' && !targetClassName.trim()) {
      alert('Please enter a target classroom name.')
      return
    }
    const target = rolloverAction === 'promote' ? targetClassName.trim() : undefined
    if (!window.confirm(`Are you sure you want to perform this rollover? This will archive the current classroom "${selectedClass}" and cannot be undone.`)) {
      return
    }
    setRollingOver(true)
    try {
      const res = await api.post(`/api/teacher/classes/${selectedClass}/rollover`, {
        action: rolloverAction,
        target_class_name: target
      })
      alert(res.data.message || 'Rollover executed successfully!')
      setShowRolloverModal(false)
      setTargetClassName('')
      setSelectedClass(null)
      await loadClasses()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to execute rollover')
    } finally {
      setRollingOver(false)
    }
  }

  const filteredRoster = roster.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.roll_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.student_id.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={36} className="animate-spin text-foreground-500" />
      </div>
    )
  }

  return (
    <div className="space-y-8 text-left animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent flex items-center gap-2">
            <GraduationCap className="text-foreground-400" />
            Class Roster Management
          </h1>
          <p className="text-sm text-sand-400 mt-1">
            Create sections and directly manage student credentials, roll numbers, and login info.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowClassModal(true)}
            className="btn-secondary flex items-center gap-1.5 text-xs font-semibold px-3 py-2"
          >
            <Plus size={14} /> Add Class Section
          </button>
          {selectedClass && roster.length > 0 && (
            <button
              onClick={handleExportRoster}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-card hover:bg-card text-foreground-light text-xs font-semibold border border-foreground-light/50 transition"
            >
              <Download size={14} /> Export Printable Roster
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* LEFT COLUMN: CLASSES LIST */}
        <div className="lg:col-span-1 space-y-4">
          <GlassCard className="p-4 border border-white/[0.06] bg-brand-surface/40">
            <h3 className="text-xs font-bold text-sand-400 uppercase tracking-wider mb-3">Your Sections</h3>
            {classes.length === 0 ? (
              <div className="text-center py-6 text-xs text-sand-500">No classes created yet.</div>
            ) : (
              <div className="space-y-1">
                {classes.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedClass(c.class_name)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition duration-200 ${
                      selectedClass === c.class_name
                        ? 'bg-primary text-white shadow-lg shadow-primary-950/20'
                        : 'bg-card/20 text-foreground-muted hover:bg-card/40 hover:text-white'
                    }`}
                  >
                    {c.class_name}
                  </button>
                ))}
              </div>
            )}
          </GlassCard>
        </div>

        {/* RIGHT COLUMN: STUDENTS LIST */}
        <div className="lg:col-span-3 space-y-6">
          {selectedClass ? (
            <GlassCard className="p-6 border border-white/[0.06] bg-brand-surface/40 space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-4 border-b border-white/[0.04] pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">{selectedClass} Roster</h2>
                  <p className="text-xs text-sand-500 mt-1">{roster.length} active/pending students</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setTargetClassName('')
                      setRolloverAction('promote')
                      setShowRolloverModal(true)
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-900/60 hover:bg-indigo-850 text-white text-xs font-semibold border border-indigo-700/30 transition"
                  >
                    <RefreshCw size={14} /> Rollover Section
                  </button>
                  <button
                    onClick={() => {
                      setBulkResult(null)
                      setShowBulkModal(true)
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-card hover:bg-card text-foreground-light text-xs font-semibold border border-foreground-light/50 transition"
                  >
                    <Upload size={14} /> Bulk CSV Import
                  </button>
                  <button
                    onClick={() => {
                      setCreatedStudentCredentials(null)
                      setShowStudentModal(true)
                    }}
                    className="btn-primary flex items-center gap-1.5 text-xs font-semibold px-3 py-2"
                  >
                    <UserPlus size={14} /> Add Student
                  </button>
                </div>
              </div>

              {/* Search bar for recovery aid / student lookup */}
              <div className="w-full">
                <input
                  type="text"
                  placeholder="Search student by name, roll number, or login ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs bg-background/60 border border-white/[0.08] rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-primary transition"
                />
              </div>

              {/* Password Resets / Created Student Credentials Display */}
              {createdStudentCredentials && (
                <div className="p-4 rounded-xl bg-primary-dark/10 border border-primary/25 space-y-2">
                  <h4 className="text-xs font-bold text-foreground-300">Student Account Created Successfully!</h4>
                  <p className="text-xs text-sand-300">Please hand over these temporary credentials to the student:</p>
                  <div className="bg-black/20 p-3 rounded-lg text-xs font-mono space-y-1 text-sand-200 border border-white/[0.05]">
                    <div>Login Username/ID: <span className="text-white font-bold">{createdStudentCredentials.student_id}</span></div>
                    <div>Default Password: <span className="text-foreground-300 font-bold">{createdStudentCredentials.default_password}</span></div>
                  </div>
                  <button
                    onClick={() => setCreatedStudentCredentials(null)}
                    className="text-[10px] text-sand-400 hover:text-white transition font-semibold"
                  >
                    [Dismiss Credential Box]
                  </button>
                </div>
              )}

              {resetCredentials && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-2">
                  <h4 className="text-xs font-bold text-amber-300">Password Reset Completed</h4>
                  <p className="text-xs text-sand-300 font-medium">New temporary credential has been generated:</p>
                  <div className="bg-black/20 p-3 rounded-lg text-xs font-mono space-y-1 text-sand-200 border border-white/[0.05]">
                    <div>Login Username/ID: <span className="text-white font-bold">{resetCredentials.student_id}</span></div>
                    <div>New Default Password: <span className="text-amber-300 font-bold">{resetCredentials.default_password}</span></div>
                  </div>
                  <button
                    onClick={() => setResetCredentials(null)}
                    className="text-[10px] text-sand-400 hover:text-white transition font-semibold"
                  >
                    [Dismiss Credential Box]
                  </button>
                </div>
              )}

              {rosterLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="animate-spin text-foreground-500" />
                </div>
              ) : roster.length === 0 ? (
                <div className="text-center py-12 text-sand-500 text-xs">
                  This class has no students registered yet. Click "Add Student" or use "Bulk CSV Import" to onboard.
                </div>
              ) : filteredRoster.length === 0 ? (
                <div className="text-center py-12 text-sand-500 text-xs">
                  No students match your search query "{searchQuery}".
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.05] text-sand-500">
                        <th className="py-2.5 font-bold uppercase tracking-wider">Roll Number</th>
                        <th className="py-2.5 font-bold uppercase tracking-wider">Name</th>
                        <th className="py-2.5 font-bold uppercase tracking-wider">Login Username / ID</th>
                        <th className="py-2.5 font-bold uppercase tracking-wider">Status</th>
                        <th className="py-2.5 font-bold uppercase tracking-wider text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.03]">
                      {filteredRoster.map((s) => (
                        <tr key={s.id} className="hover:bg-white/[0.01]">
                          <td className="py-3 font-semibold text-white">
                            {editingStudentId === s.id ? (
                              <input
                                type="text"
                                value={editStudentForm.roll_number}
                                onChange={(e) => setEditStudentForm({ ...editStudentForm, roll_number: e.target.value })}
                                className="bg-[#111827] border border-white/[0.1] rounded px-2 py-1 w-24 text-xs text-white"
                              />
                            ) : (
                              s.roll_number
                            )}
                          </td>
                          <td className="py-3 text-sand-200">
                            {editingStudentId === s.id ? (
                              <input
                                type="text"
                                value={editStudentForm.name}
                                onChange={(e) => setEditStudentForm({ ...editStudentForm, name: e.target.value })}
                                className="bg-[#111827] border border-white/[0.1] rounded px-2 py-1 w-44 text-xs text-white"
                              />
                            ) : (
                              s.name
                            )}
                          </td>
                          <td className="py-3 font-mono text-sand-400 select-all">{s.student_id}</td>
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
                            {editingStudentId === s.id ? (
                              <div className="flex justify-end gap-1.5">
                                <button
                                  onClick={() => handleUpdateStudent(s.id)}
                                  disabled={updatingStudent}
                                  className="p-1 rounded bg-primary hover:bg-primary-dark text-white"
                                >
                                  {updatingStudent ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                                </button>
                                <button
                                  onClick={() => setEditingStudentId(null)}
                                  className="p-1 rounded bg-card hover:bg-background text-foreground-light"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            ) : (
                              <div className="flex justify-end items-center gap-2">
                                {s.status === 'locked' && (
                                  <button
                                    onClick={() => handleUnlockStudent(s.id)}
                                    className="text-emerald-400 hover:text-emerald-300 transition p-1"
                                    title="Unlock account"
                                  >
                                    <Unlock size={12} />
                                  </button>
                                )}
                                <button
                                  onClick={() => handleEditStudent(s)}
                                  className="text-foreground-muted hover:text-white transition p-1"
                                  title="Edit student"
                                >
                                  <Edit2 size={12} />
                                </button>
                                <button
                                  onClick={() => handleResetPassword(s.id)}
                                  className="text-amber-400 hover:text-amber-300 transition p-1"
                                  title="Reset password"
                                >
                                  <Key size={12} />
                                </button>
                                {s.status !== 'inactive' && (
                                  <button
                                    onClick={() => handleDeactivateStudent(s.id)}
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
            </GlassCard>
          ) : (
            <GlassCard className="text-center py-20 border border-dashed border-white/[0.08]">
              <GraduationCap size={48} className="mx-auto mb-4 text-sand-500 opacity-40 animate-pulse" />
              <h3 className="font-semibold text-sand-200">No Section Selected</h3>
              <p className="text-xs text-sand-500 mt-1 max-w-sm mx-auto leading-relaxed">
                Please select one of your class sections from the left-side panel to manage student accounts and rosters.
              </p>
            </GlassCard>
          )}
        </div>
      </div>

      {/* CREATE CLASS MODAL */}
      {showClassModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass-panel max-w-md w-full p-6 text-left border border-white/[0.1] bg-[#0A0A0C]">
            <h3 className="font-semibold text-lg text-white mb-4">Add Class Section</h3>
            <form onSubmit={handleCreateClass} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-sand-400 mb-1">Class/Section Name</label>
                <input
                  type="text"
                  placeholder="e.g. Class 10-A, BSCS-Final"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  className="input-field w-full text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClassModal(false)}
                  className="px-4 py-2 rounded-xl text-foreground-muted hover:text-white hover:bg-white/[0.03] transition text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingClass}
                  className="btn-primary px-4 py-2 text-xs font-bold"
                >
                  {creatingClass ? <Loader2 size={14} className="animate-spin" /> : 'Create'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* ADD STUDENT MODAL */}
      {showStudentModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass-panel max-w-md w-full p-6 text-left border border-white/[0.1] bg-[#0A0A0C]">
            <h3 className="font-semibold text-lg text-white mb-4">Add Student to {selectedClass}</h3>
            <form onSubmit={handleAddStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-sand-400 mb-1">Student Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Elena Rostova"
                  value={studentForm.name}
                  onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                  className="input-field w-full text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-sand-400 mb-1">Roll Number</label>
                <input
                  type="text"
                  placeholder="e.g. 101, R-204"
                  value={studentForm.roll_number}
                  onChange={(e) => setStudentForm({ ...studentForm, roll_number: e.target.value })}
                  className="input-field w-full text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-sand-400 mb-1">Email Address (Optional)</label>
                <input
                  type="email"
                  placeholder="e.g. elena@student.edu"
                  value={studentForm.email}
                  onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                  className="input-field w-full text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowStudentModal(false)}
                  className="px-4 py-2 rounded-xl text-foreground-muted hover:text-white hover:bg-white/[0.03] transition text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingStudent}
                  className="btn-primary px-4 py-2 text-xs font-bold"
                >
                  {addingStudent ? <Loader2 size={14} className="animate-spin" /> : 'Register Student'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* BULK CSV IMPORT MODAL */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass-panel max-w-lg w-full p-6 text-left border border-white/[0.1] bg-[#0A0A0C]">
            <h3 className="font-semibold text-lg text-white mb-4">Bulk Import CSV to {selectedClass}</h3>
            <div className="space-y-4">
              <div className="p-3 bg-white/[0.02] border border-white/[0.05] rounded-lg">
                <span className="text-[10px] text-sand-500 font-bold block mb-1">CSV FORMAT REQUIRED:</span>
                <code className="text-xs text-foreground-300 font-mono block">name, roll_number, email</code>
                <span className="text-[10px] text-sand-500 block mt-1">(*email is optional)</span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-sand-400 mb-1.5">Select CSV File</label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => setBulkFile(e.target.files ? e.target.files[0] : null)}
                  className="input-field w-full text-xs"
                />
              </div>

              {/* Bulk upload results display */}
              {bulkResult && (
                <div className="space-y-3 pt-2">
                  <div className="flex gap-2">
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Success: {bulkResult.success_count}</span>
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20">Failed: {bulkResult.failed_count}</span>
                  </div>
                  {bulkResult.errors.length > 0 && (
                    <div className="max-h-32 overflow-y-auto border border-red-500/20 bg-red-500/5 rounded-lg p-2 text-xs text-red-400 space-y-1 font-mono">
                      {bulkResult.errors.map((err, idx) => (
                        <div key={idx} className="flex gap-1.5 items-start">
                          <AlertCircle size={12} className="mt-0.5 shrink-0" />
                          <span>{err}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {bulkResult.students.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-sand-400">CREDENTIALS SHEET (Please copy now):</span>
                      <div className="max-h-48 overflow-y-auto border border-white/[0.05] bg-black/20 rounded-lg p-2.5 text-[11px] font-mono text-sand-200 divide-y divide-white/[0.04]">
                        {bulkResult.students.map((st, idx) => (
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

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBulkModal(false)}
                  className="px-4 py-2 rounded-xl text-foreground-muted hover:text-white hover:bg-white/[0.03] transition text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkUpload}
                  disabled={bulkUploading || !bulkFile}
                  className="btn-primary px-4 py-2 text-xs font-bold"
                >
                  {bulkUploading ? <Loader2 size={14} className="animate-spin" /> : 'Upload & Process'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
      {/* CLASS ROLLOVER MODAL */}
      {showRolloverModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass-panel max-w-md w-full p-6 text-left border border-white/[0.1] bg-[#0A0A0C] space-y-4">
            <h3 className="font-semibold text-lg text-white">Year-End Section Rollover: {selectedClass}</h3>
            <p className="text-xs text-sand-400">
              Archiving sections and promoting student rosters ensures seamless year-over-year transitions without losing historical grading reports or audit histories.
            </p>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-sand-400 mb-1.5">Select Rollover Action</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRolloverAction('promote')}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition ${
                      rolloverAction === 'promote'
                        ? 'bg-primary border-primary text-white'
                        : 'bg-background/40 border-foreground-light text-foreground-muted'
                    }`}
                  >
                    Promote & Archive
                  </button>
                  <button
                    type="button"
                    onClick={() => setRolloverAction('archive')}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition ${
                      rolloverAction === 'archive'
                        ? 'bg-primary border-primary text-white'
                        : 'bg-background/40 border-foreground-light text-foreground-muted'
                    }`}
                  >
                    Archive Only
                  </button>
                </div>
              </div>

              {rolloverAction === 'promote' && (
                <div>
                  <label className="block text-xs font-semibold text-sand-400 mb-1.5">Target Classroom Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Physics - Grade 11 (2026-27)"
                    value={targetClassName}
                    onChange={(e) => setTargetClassName(e.target.value)}
                    className="input-field w-full text-xs"
                  />
                  <span className="text-[10px] text-sand-500 block mt-1">
                    This will create a new class section if it doesn't already exist, and promote all students from {selectedClass} into it.
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRolloverModal(false)}
                className="px-4 py-2 rounded-xl text-foreground-muted hover:text-white hover:bg-white/[0.03] transition text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleRolloverClass}
                disabled={rollingOver}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition"
              >
                {rollingOver ? <Loader2 size={14} className="animate-spin" /> : 'Execute Rollover'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}




