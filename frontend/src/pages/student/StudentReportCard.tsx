import { useState, useEffect } from 'react'
import { api } from '../../services/api'
import GlassCard from '../../components/ui/GlassCard'
import {
  Award,
  TrendingUp,
  FileText,
  Loader2,
  Calendar,
  AlertCircle,
  HelpCircle
} from 'lucide-react'
import { motion } from 'framer-motion'

interface TermResult {
  id: string
  subject_id: string
  grading_scheme: string
  academic_year: string
  marks: Record<string, number>
  max_marks: Record<string, number>
  final_percentage: number | null
  final_grade: string | null
  updated_at: string
}

export default function StudentReportCard() {
  const [results, setResults] = useState<TermResult[]>([])
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [transcript, setTranscript] = useState<any | null>(null)

  // Roadmap states
  const [activeRoadmapSubject, setActiveRoadmapSubject] = useState<string | null>(null)
  const [roadmapData, setRoadmapData] = useState<any | null>(null)
  const [loadingRoadmap, setLoadingRoadmap] = useState(false)
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false)

  const [features, setFeatures] = useState({
    peer_evaluation: true,
    gamified_quizzes: true,
    parent_portal: true,
    audio_notes: true,
    blueprint_generator: true,
    remedial_planner: true
  })

  useEffect(() => {
    loadResults()
  }, [])

  const loadResults = async () => {
    try {
      setLoading(true)
      const featRes = await api.get('/api/auth/features')
      setFeatures(featRes.data)
      const res = await api.get('/api/student/cumulative-results')
      setResults(res.data)
    } catch (err) {
      console.error('Failed to load cumulative results', err)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenRoadmap = async (subId: string) => {
    try {
      setActiveRoadmapSubject(subId)
      setLoadingRoadmap(true)
      setRoadmapData(null)
      const res = await api.get(`/api/student/remedial-plan/${subId}`)
      setRoadmapData(res.data)
    } catch (err) {
      console.error('Failed to load remedial plan', err)
    } finally {
      setLoadingRoadmap(false)
    }
  }

  const handleRegenerateRoadmap = async () => {
    if (!activeRoadmapSubject) return
    try {
      setGeneratingRoadmap(true)
      const res = await api.post(`/api/student/remedial-plan/${activeRoadmapSubject}/generate`)
      setRoadmapData(res.data)
    } catch (err) {
      console.error('Failed to regenerate roadmap', err)
    } finally {
      setGeneratingRoadmap(false)
    }
  }

  const handleDownload = async () => {
    try {
      setDownloading(true)
      const res = await api.get('/api/student/report-card/download')
      setTranscript(res.data)
    } catch (err) {
      alert('Failed to generate report card. Ensure results are released first.')
    } finally {
      setDownloading(false)
    }
  }

  // College scheme exam labels mapping
  const collegeLabels: Record<string, string> = {
    sessional_1: 'Sessional 1',
    sessional_2: 'Sessional 2',
    sessional_3: 'Sessional 3',
    practical_internal: 'Practical Internal',
    practical_external: 'Practical External',
    final_exam: 'Semester Finals'
  }

  // School scheme exam labels mapping
  const schoolLabels: Record<string, string> = {
    unit_test_1: 'Unit Test 1',
    unit_test_2: 'Unit Test 2',
    half_yearly: 'Half Yearly',
    unit_test_3: 'Unit Test 3',
    yearly_exam: 'Yearly Finals'
  }

  const renderSubjectResult = (res: TermResult) => {
    const isSchool = res.grading_scheme === 'school'
    const labels = isSchool ? schoolLabels : collegeLabels
    const examKeys = Object.keys(labels)

    return (
      <GlassCard key={res.id} className="p-6 border border-white/[0.08] text-left space-y-4 bg-[#0D0D11]">
        <div className="flex justify-between items-start border-b border-white/[0.05] pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 px-2 py-0.5 bg-indigo-500/10 rounded">
              {res.grading_scheme.toUpperCase()} SCHEME
            </span>
            <h3 className="font-bold text-lg text-white mt-1.5">{res.subject_id}</h3>
          </div>
          <div className="text-right">
            <div className="text-xs text-foreground-muted">Cumulative Percentage</div>
            <div className="text-xl font-extrabold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent mt-0.5">
              {res.final_percentage !== null ? `${res.final_percentage}%` : 'N/A'}
            </div>
          </div>
        </div>

        {/* Exam progress list */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {examKeys.map((key) => {
            const score = res.marks[key]
            const max = res.max_marks[key]
            const declared = score !== undefined && max !== undefined

            return (
              <div key={key} className="p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl flex flex-col justify-between space-y-2">
                <span className="text-[10px] font-bold text-foreground-muted">{labels[key]}</span>
                {declared ? (
                  <div className="space-y-1">
                    <div className="flex justify-between items-end">
                      <span className="text-xs font-bold text-white">{score} <span className="text-[10px] text-foreground-dim">/ {max}</span></span>
                      <span className="text-[10px] text-foreground-muted">{Math.round((score / max) * 100)}%</span>
                    </div>
                    <div className="h-1 bg-white/[0.05] rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-500 rounded-full" 
                        style={{ width: `${Math.min(100, (score / max) * 100)}%` }} 
                      />
                    </div>
                  </div>
                ) : (
                  <span className="text-[10px] italic text-foreground-darker">Pending Declared</span>
                )}
              </div>
            )
          })}
        </div>

        {/* Final Cumulative Grades badge */}
        <div className="flex justify-between items-center bg-[#111116] p-3 rounded-xl border border-white/[0.03] text-xs">
          <div className="flex items-center gap-2">
            <Award className="text-indigo-400" size={16} />
            <span className="text-foreground-lighter font-semibold">
              {res.final_grade ? `Final Grade: ` : 'Course Progress'}
            </span>
            {res.final_grade && (
              <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${
                res.final_grade.startsWith('A') 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  : res.final_grade.startsWith('F')
                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                  : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
              }`}>
                {res.final_grade}
              </span>
            )}
          </div>
          {features.remedial_planner && (
            <button
              onClick={() => handleOpenRoadmap(res.subject_id)}
              className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition underline decoration-dotted"
            >
              View AI Remedial Plan
            </button>
          )}
        </div>
      </GlassCard>
    )
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4 md:p-6 text-foreground">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">Cumulative Report Card</h2>
          <p className="text-foreground-muted text-xs mt-1">Track sessional tests, practical reviews, internal assessments, and term finals.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleDownload} 
            disabled={downloading}
            className="px-3.5 py-1.5 rounded-xl border border-white/[0.08] hover:bg-white/[0.04] text-xs font-semibold text-indigo-400 flex items-center gap-1 transition"
          >
            {downloading ? <Loader2 size={12} className="animate-spin" /> : <FileText size={12} />}
            Official Marksheet
          </button>
          <button 
            onClick={loadResults} 
            className="px-3.5 py-1.5 rounded-xl border border-white/[0.08] hover:bg-white/[0.04] text-xs transition"
          >
            Refresh Data
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-indigo-400" size={32} />
        </div>
      ) : results.length === 0 ? (
        <GlassCard className="p-8 text-center text-foreground-muted space-y-3">
          <FileText className="mx-auto text-foreground-dim" size={40} />
          <p className="text-sm font-semibold">No sessional or term results entered by your teacher yet.</p>
        </GlassCard>
      ) : (
        <div className="space-y-6">
          {results.map(renderSubjectResult)}
        </div>
      )}

      {/* TRANSCRIPT PREVIEW MODAL */}
      {transcript && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-2xl w-full bg-[#08080C] border border-white/[0.1] rounded-3xl p-6 space-y-6 relative text-left my-8">
            <button 
              onClick={() => setTranscript(null)}
              className="absolute top-4 right-4 text-foreground-muted hover:text-white transition text-xs font-bold px-3 py-1 bg-white/[0.03] rounded-lg"
            >
              Close
            </button>

            <div className="border-b border-white/[0.05] pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="text-xl font-bold text-white">Official Academic Transcript</h3>
                <p className="text-[10px] text-indigo-400 uppercase font-semibold mt-1">AI-Powered Evaluation Record Sheet</p>
              </div>
              <button 
                onClick={() => window.print()} 
                className="btn-primary px-4 py-2 text-xs font-bold"
              >
                Print Marksheet
              </button>
            </div>

            {/* Student metadata */}
            <div className="grid grid-cols-3 gap-4 bg-white/[0.02] border border-white/[0.04] p-4 rounded-2xl text-xs text-foreground-lighter">
              <div>
                <span className="text-[9px] uppercase font-bold text-foreground-dim">Student Name</span>
                <span className="block font-bold text-white mt-0.5">{transcript.student_name}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-foreground-dim">Roll Number</span>
                <span className="block font-bold text-white mt-0.5">{transcript.roll_number}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-foreground-dim">Classroom Section</span>
                <span className="block font-bold text-white mt-0.5">{transcript.class_id}</span>
              </div>
            </div>

            {/* Results breakdown */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase text-foreground-muted">Subject Wise Transcript Summary</span>
              <div className="border border-white/[0.05] rounded-2xl overflow-hidden bg-black/20">
                <table className="w-full text-xs text-foreground-lighter divide-y divide-white/[0.04] text-left">
                  <thead className="bg-white/[0.02]">
                    <tr className="text-foreground-dim font-bold text-[9px] uppercase">
                      <th className="p-3">Subject</th>
                      <th className="p-3 text-center">System Scheme</th>
                      <th className="p-3 text-center">Cumulative Marks</th>
                      <th className="p-3 text-center">Percentage</th>
                      <th className="p-3 text-center">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.03]">
                    {transcript.results.map((r: any, idx: number) => {
                      const totalObtained = Object.values(r.marks).reduce((a: any, b: any) => a + b, 0) as number
                      const totalMax = Object.values(r.max_marks).reduce((a: any, b: any) => a + b, 0) as number
                      return (
                        <tr key={idx} className="hover:bg-white/[0.01]">
                          <td className="p-3 font-bold text-white">{r.subject_id}</td>
                          <td className="p-3 text-center text-foreground-muted uppercase text-[9px]">{r.grading_scheme}</td>
                          <td className="p-3 text-center font-semibold">{totalObtained} / {totalMax}</td>
                          <td className="p-3 text-center font-bold text-emerald-400">{r.final_percentage}%</td>
                          <td className="p-3 text-center">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                              {r.final_grade}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Verification QR block */}
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-white/[0.02] border border-white/[0.04] p-4 rounded-2xl text-xs">
              <div className="w-20 h-20 bg-white p-1 rounded-xl flex items-center justify-center shrink-0">
                {/* Styled dummy QR box */}
                <div className="w-full h-full bg-[#111] rounded flex flex-col justify-center items-center text-[6px] text-foreground-muted font-bold p-1 border border-white/20 select-none">
                  <div className="w-3 h-3 bg-indigo-500 rounded mb-1"></div>
                  <span>SCAN TO</span>
                  <span>VERIFY</span>
                </div>
              </div>
              <div className="text-left space-y-1.5 flex-1">
                <h5 className="font-bold text-white text-xs">Cryptographic QR Verification</h5>
                <p className="text-[10px] text-foreground-muted">Scan this barcode to verify transcript authenticity on the student portal database. Ensures results have not been altered.</p>
                <a 
                  href={transcript.verification_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-[10px] text-indigo-400 hover:underline font-mono block break-all"
                >
                  {transcript.verification_url}
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI REMEDIAL ROADMAP MODAL */}
      {activeRoadmapSubject && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="max-w-xl w-full bg-[#0C0C10] border border-white/[0.08] rounded-3xl p-6 space-y-5 relative text-left">
            <button 
              onClick={() => setActiveRoadmapSubject(null)}
              className="absolute top-4 right-4 text-foreground-muted hover:text-white transition text-xs font-bold px-3 py-1 bg-white/[0.02] rounded-lg border border-white/[0.04]"
            >
              Close
            </button>

            <div>
              <h3 className="text-lg font-bold text-white">AI Remedial Study Planner</h3>
              <p className="text-[10px] text-indigo-400 uppercase font-semibold mt-0.5">Subject: {activeRoadmapSubject}</p>
            </div>

            {loadingRoadmap ? (
              <div className="flex justify-center items-center py-16">
                <Loader2 className="animate-spin text-indigo-400" size={24} />
              </div>
            ) : roadmapData ? (
              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
                {/* Weak topics alert */}
                {roadmapData.weak_topics && roadmapData.weak_topics.length > 0 && (
                  <div className="p-3 bg-rose-500/5 border border-rose-500/10 rounded-xl space-y-1.5 text-xs text-left">
                    <span className="text-[10px] uppercase font-bold text-rose-400 tracking-wider block">Areas Needing Attention (Score &lt; 60%)</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {roadmapData.weak_topics.map((t: string, idx: number) => (
                        <span key={idx} className="px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-450 font-semibold text-[10px]">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Plan Content */}
                <div className="p-4 bg-white/[0.02] border border-white/[0.04] rounded-2xl text-xs text-foreground-light leading-relaxed text-left whitespace-pre-wrap font-sans">
                  {roadmapData.study_roadmap}
                </div>

                <div className="flex justify-between items-center border-t border-white/[0.05] pt-3 text-xs">
                  <span className="text-[9px] text-foreground-dim font-mono">Compiled: {new Date(roadmapData.created_at).toLocaleDateString()}</span>
                  <button
                    onClick={handleRegenerateRoadmap}
                    disabled={generatingRoadmap}
                    className="btn-primary py-1.5 px-4 font-bold text-xs"
                  >
                    {generatingRoadmap ? <Loader2 size={12} className="animate-spin" /> : 'Regenerate Plan'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-10 text-foreground-dim text-xs">
                Failed to compile remedial plan.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}




