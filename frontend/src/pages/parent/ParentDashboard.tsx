import { useState, useEffect } from 'react'
import { api } from '../../services/api'
import GlassCard from '../../components/ui/GlassCard'
import { 
  BookOpen, 
  Clock, 
  Award, 
  AlertCircle,
  Loader2
} from 'lucide-react'

export default function ParentDashboard() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [digestDay, setDigestDay] = useState('Sunday')
  const [warningThreshold, setWarningThreshold] = useState(50)
  const [savingPrefs, setSavingPrefs] = useState(false)

  // Parent student linkage & OTP verification states
  const [studentToLink, setStudentToLink] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [linkOtp, setLinkOtp] = useState('')
  const [linking, setLinking] = useState(false)

  const handleRequestOtp = async () => {
    if (!studentToLink.trim()) {
      alert('Please enter a valid Student ID first.')
      return
    }
    try {
      setLinking(true)
      const res = await api.post('/api/parent/request-link-otp', { student_id: studentToLink })
      setOtpSent(true)
      alert(res.data.message)
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to request linkage OTP.')
    } finally {
      setLinking(false)
    }
  }

  const handleVerifyOtp = async () => {
    if (!linkOtp.trim()) {
      alert('Please enter the OTP code received.')
      return
    }
    try {
      setLinking(true)
      await api.post('/api/parent/verify-link-otp', {
        student_id: studentToLink,
        otp: linkOtp
      })
      alert('Student successfully linked! Loading progress logs...')
      setError(null)
      loadProgress()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Invalid OTP code.')
    } finally {
      setLinking(false)
      setOtpSent(false)
      setStudentToLink('')
      setLinkOtp('')
    }
  }

  const [selectedChildId, setSelectedChildId] = useState<string | null>(null)

  useEffect(() => {
    loadProgress(selectedChildId)
  }, [selectedChildId])

  const loadProgress = async (studentId?: string | null) => {
    try {
      setLoading(true)
      const url = studentId ? `/api/parent/student-progress?student_id=${studentId}` : '/api/parent/student-progress'
      const res = await api.get(url)
      setData(res.data)
      if (!selectedChildId && res.data.student_id) {
        setSelectedChildId(res.data.student_id)
      }
      setDigestDay(res.data.digest_day_of_week || 'Sunday')
      setWarningThreshold(res.data.warning_threshold || 50)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load student progress data.')
    } finally {
      setLoading(false)
    }
  }

  const handleSavePrefs = async () => {
    try {
      setSavingPrefs(true)
      await api.put('/api/parent/settings', {
        digest_day_of_week: digestDay,
        warning_threshold: warningThreshold
      })
      alert('Oversight preferences updated successfully!')
    } catch {
      alert('Failed to update digest preferences.')
    } finally {
      setSavingPrefs(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="animate-spin text-indigo-400" size={32} />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="max-w-md mx-auto mt-16 p-6 bg-background/40 border border-white/[0.06] rounded-2xl text-center space-y-6 text-xs text-foreground animate-fade-in">
        <div className="space-y-2">
          <AlertCircle size={40} className="mx-auto text-indigo-400" />
          <h3 className="text-lg font-bold text-white font-display">Parent Linkage Verification</h3>
          <p className="text-xs text-foreground-muted">Configure child student profile tracking links using a secure validation OTP.</p>
        </div>

        {!otpSent ? (
          <div className="space-y-3.5 text-left">
            <div>
              <label className="block text-[10px] font-bold text-foreground-dim uppercase tracking-wider mb-1">Student Roll ID</label>
              <input
                type="text"
                placeholder="e.g. STU1"
                value={studentToLink}
                onChange={(e) => setStudentToLink(e.target.value)}
                className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-3 py-2 text-white outline-none focus:border-indigo-500 transition"
              />
            </div>
            <button
              onClick={handleRequestOtp}
              disabled={linking}
              className="btn-primary w-full py-2 font-bold text-xs"
            >
              {linking ? 'Requesting OTP...' : 'Send Linkage OTP Code'}
            </button>
          </div>
        ) : (
          <div className="space-y-3.5 text-left">
            <div>
              <label className="block text-[10px] font-bold text-foreground-dim uppercase tracking-wider mb-1">Link Verification OTP Code</label>
              <input
                type="text"
                placeholder="Enter 6-digit OTP code (e.g. 654321)..."
                value={linkOtp}
                onChange={(e) => setLinkOtp(e.target.value)}
                className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-3 py-2 text-white font-mono outline-none focus:border-indigo-500 transition text-center tracking-widest text-sm"
              />
              <span className="text-[10px] text-foreground-dim mt-1 block">Verification code is sent to the registered mobile number.</span>
            </div>
            <button
              onClick={handleVerifyOtp}
              disabled={linking}
              className="btn-primary w-full py-2 font-bold text-xs"
            >
              {linking ? 'Verifying OTP...' : 'Verify & Link Student Profile'}
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-white/[0.04]">
          <button onClick={() => loadProgress(selectedChildId)} className="text-[10px] text-foreground-muted hover:underline">Retry Connection check</button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 text-left max-w-5xl mx-auto p-4 md:p-6 text-foreground">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/[0.04] pb-5">
        <div>
          <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-indigo-400 to-teal-400 bg-clip-text text-transparent">
            Parent Oversight Portal
          </h1>
          <div className="flex items-center gap-3 mt-2">
            <span className="text-xs text-foreground-muted">
              Viewing profile for
            </span>
            {data.linked_children && data.linked_children.length > 1 ? (
              <select
                value={selectedChildId || ''}
                onChange={(e) => setSelectedChildId(e.target.value)}
                className="bg-[#111827] border border-indigo-500/30 rounded-lg px-2 py-1 text-sm text-indigo-300 font-bold outline-none"
              >
                {data.linked_children.map((child: any) => (
                  <option key={child.student_id} value={child.student_id}>
                    {child.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-indigo-400 font-bold text-sm">{data.student_name}</span>
            )}
          </div>
        </div>

        <div className="flex gap-4 text-xs bg-white/[0.02] border border-white/[0.04] p-3 rounded-2xl">
          <div>
            <span className="text-[9px] uppercase font-bold text-foreground-dim">Roll Number</span>
            <span className="block font-bold text-white">{data.roll_number}</span>
          </div>
          <div className="w-px bg-white/[0.08]" />
          <div>
            <span className="text-[9px] uppercase font-bold text-foreground-dim">Class Section</span>
            <span className="block font-bold text-white">{data.class_id}</span>
          </div>
        </div>
      </div>

      {/* Grid overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left 2 columns: Subject marks cards */}
        <div className="md:col-span-2 space-y-5">
          <h3 className="font-bold text-sm text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
            <BookOpen size={16} /> Course Progress & Term Results
          </h3>

          {data.results.length === 0 ? (
            <GlassCard className="p-8 text-center border border-white/[0.04]">
              <span className="text-xs text-foreground-dim">No term marks declared yet.</span>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {data.results.map((res: any, idx: number) => {
                const marksList = Object.entries(res.marks)
                return (
                  <GlassCard key={idx} className="p-5 border border-white/[0.05] bg-background/10 flex flex-col justify-between space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[8px] font-bold bg-white/[0.04] text-foreground-muted uppercase">{res.grading_scheme}</span>
                        <h4 className="font-bold text-white mt-1.5">{res.subject_id}</h4>
                      </div>
                      {res.final_percentage && (
                        <div className="text-right">
                          <span className="text-[9px] text-foreground-dim block">Term Score</span>
                          <span className="text-sm font-extrabold text-emerald-400">{res.final_percentage}%</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[9px] uppercase text-foreground-dim font-bold block mb-1">Assessment Marks</span>
                      {marksList.map(([exam, val]: any) => (
                        <div key={exam} className="flex justify-between text-xs font-medium py-1 border-b border-white/[0.02]">
                          <span className="text-foreground-muted capitalize">{exam.replace('_', ' ')}</span>
                          <span className="text-white font-bold">{val} <span className="text-[10px] text-foreground-dim">/ {res.max_marks[exam] || 100}</span></span>
                        </div>
                      ))}
                    </div>

                    {res.final_grade && (
                      <div className="flex justify-between items-center bg-[#0C0C10] p-2.5 rounded-lg text-xs border border-white/[0.02]">
                        <span className="text-foreground-muted font-semibold flex items-center gap-1"><Award size={14} className="text-indigo-400" /> Grade Awarded</span>
                        <span className="font-extrabold text-indigo-400">{res.final_grade}</span>
                      </div>
                    )}
                  </GlassCard>
                )
              })}
            </div>
          )}
        </div>

        {/* Right column: Assignments submissions timeline & preferences */}
        <div className="space-y-6">
          <GlassCard className="p-5 text-left border border-indigo-500/10 space-y-4 bg-indigo-950/5">
            <div>
              <span className="text-[9px] uppercase font-bold text-indigo-400">Weekly Progress Reports</span>
              <h4 className="font-bold text-white text-xs mt-0.5">Oversight Digest Preferences</h4>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] text-foreground-muted font-bold uppercase mb-1">Weekly Delivery Day</label>
                <select
                  value={digestDay}
                  onChange={(e) => setDigestDay(e.target.value)}
                  className="w-full bg-[#111827] border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs text-white outline-none"
                >
                  <option value="Sunday">Sunday Morning</option>
                  <option value="Monday">Monday Morning</option>
                  <option value="Friday">Friday Afternoon</option>
                  <option value="Saturday">Saturday Evening</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-foreground-muted font-bold uppercase mb-1">Score Alert Threshold ({warningThreshold}%)</label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="30"
                    max="90"
                    step="5"
                    value={warningThreshold}
                    onChange={(e) => setWarningThreshold(parseInt(e.target.value))}
                    className="w-full h-1 bg-background rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                  <span className="text-xs font-bold text-white w-8 text-right">{warningThreshold}%</span>
                </div>
              </div>

              <button
                onClick={handleSavePrefs}
                disabled={savingPrefs}
                className="btn-primary w-full py-1.5 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                {savingPrefs ? <Loader2 size={12} className="animate-spin" /> : 'Save Preferences'}
              </button>
            </div>
          </GlassCard>

          <div className="space-y-5">
            <h3 className="font-bold text-sm text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
              <Clock size={16} /> Coursework & Assignment Submissions
            </h3>

          <div className="space-y-4">
            {data.assignments.length === 0 ? (
              <GlassCard className="p-8 text-center border border-white/[0.04]">
                <span className="text-xs text-foreground-dim">No assignments submitted yet.</span>
              </GlassCard>
            ) : (
              data.assignments.map((item: any, idx: number) => (
                <GlassCard key={idx} className="p-4 border border-white/[0.04] bg-background/10 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[9px] font-bold text-teal-400 uppercase">{item.subject_id}</span>
                      <h5 className="font-bold text-xs text-white leading-tight mt-0.5">{item.title}</h5>
                    </div>
                    <div>
                      {item.status === 'graded' ? (
                        <span className="px-2 py-0.5 rounded text-[8px] font-extrabold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Graded</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[8px] font-extrabold bg-amber-500/10 text-amber-400 border border-amber-500/20">Pending Teacher Review</span>
                      )}
                    </div>
                  </div>

                  {item.marks_obtained !== undefined && (
                    <div className="flex justify-between items-end bg-white/[0.02] p-2 rounded-lg text-xs font-semibold">
                      <span className="text-foreground-muted">Score:</span>
                      <span className="text-white">{item.marks_obtained} <span className="text-[10px] text-foreground-dim">/ {item.max_marks}</span></span>
                    </div>
                  )}

                  {item.feedback && (
                    <div className="text-[10px] text-foreground-muted bg-black/20 p-2 rounded-lg border-l-2 border-indigo-500 italic">
                      "{item.feedback}"
                    </div>
                  )}

                  <span className="text-[9px] text-foreground-dim font-mono block">Submitted: {new Date(item.submitted_at).toLocaleDateString()}</span>
                </GlassCard>
              ))
            )}
          </div>
        </div>
        </div>
      </div>
    </div>
  )
}




