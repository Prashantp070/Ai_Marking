import { useState, useEffect } from 'react'
import { api } from '../../services/api'
import { enterpriseApi } from '../../services/enterpriseApi'
import { mockDb } from '../../services/mockData'
import GlassCard from '../../components/ui/GlassCard'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Cpu,
  Loader2,
  Play,
  CheckCircle,
  AlertCircle,
  Clock,
  Terminal,
  Activity,
  User,
  Search,
  Sparkles,
  RefreshCw
} from 'lucide-react'

export default function AIEvaluation() {
  const [papers, setPapers] = useState<any[]>([])
  const [selectedPaper, setSelectedPaper] = useState<string>('')
  const [pendingSheets, setPendingSheets] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  // Running evaluation states
  const [running, setRunning] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [currentStudent, setCurrentStudent] = useState('')
  const [logs, setLogs] = useState<string[]>([])
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    loadPapers()
  }, [])

  useEffect(() => {
    if (selectedPaper) {
      loadPendingSheets(selectedPaper)
    } else {
      setPendingSheets([])
    }
  }, [selectedPaper])

  const loadPapers = async () => {
    try {
      const res = await api.get('/api/teacher/question-papers')
      setPapers(res.data)
      if (res.data.length > 0) {
        setSelectedPaper(res.data[0].id)
      }
    } catch {
      setPapers([])
    } finally {
      setLoading(false)
    }
  }

  const loadPendingSheets = (paperId: string) => {
    const all = mockDb.evaluations.filter(e => e.paper_id === paperId)
    // Show pending/processing ones, or simulate some staged files
    const filter = all.filter(e => e.status !== 'Completed')
    
    if (filter.length === 0) {
      // Seed some mock pending sheets so the page looks awesome and usable!
      setPendingSheets([
        { id: 'p-sheet-1', student_name: 'Sarah Jenkins', status: 'Pending', size: '2.4 MB' },
        { id: 'p-sheet-2', student_name: 'Timmy O\'Connor', status: 'Pending', size: '1.8 MB' },
        { id: 'p-sheet-3', student_name: 'Marcus Vance', status: 'Pending', size: '3.1 MB' }
      ])
    } else {
      setPendingSheets(filter.map(f => ({
        id: f.id,
        student_name: f.student_name,
        status: f.status,
        size: '2.5 MB'
      })))
    }
  }

  const runEvaluation = async () => {
    if (running || pendingSheets.length === 0) return
    setRunning(true)
    setProgress(0)
    setCurrentStep(0)
    setLogs(['[System] AI Evaluation Engine Initialized...', `[System] Target blueprint ID: ${selectedPaper}`])

    const students = pendingSheets.map((sheet) => ({
      student_name: sheet.student_name,
      student_answer: `Sample answer for ${sheet.student_name}`,
      reference_answer: 'This is a sample reference answer.',
      max_marks: 10,
      grading_mode: 'medium',
    }))

    try {
      setLogs((prev) => [...prev, '[System] Sending batch payload to enterprise evaluation API...'])
      const response = await enterpriseApi.post('/enterprise/batch/process', { items: students })
      const processed = response.data?.processed ?? students.length
      setLogs((prev) => [
        ...prev,
        `[System] Batch API completed for ${processed} items.`,
        '[System] Updating database records...',
      ])
      setProgress(100)

      mockDb.evaluations.forEach((ev) => {
        if (ev.paper_id === selectedPaper) {
          ev.status = 'Completed'
        }
      })
      mockDb.activities.unshift({
        id: `act-eval-${Date.now()}`,
        title: `AI completed evaluation batch of ${processed} student sheets`,
        time: 'Just now',
        type: 'eval_end',
      })
      mockDb.saveToStorage()

      setTimeout(() => {
        setRunning(false)
        setPendingSheets([])
        setLogs((prev) => [...prev, '[System] Done. Redirecting database.'])
      }, 1000)
    } catch (error: any) {
      setLogs((prev) => [
        ...prev,
        `[System] Batch API error: ${error?.response?.data?.detail || error?.message || 'Unknown error'}`,
      ])
      setRunning(false)
      setProgress(0)
    }
  }

  return (
    <div className="space-y-8 text-left">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent">
            AI Evaluation Workspace
          </h1>
          <p className="text-sm text-sand-400 mt-1">
            Configure LLMs thresholds and trigger live parsing tasks.
          </p>
        </div>
        <button
          onClick={() => loadPendingSheets(selectedPaper)}
          disabled={running}
          className="btn-secondary flex items-center gap-1.5 text-xs font-semibold"
          data-cursor="hover"
        >
          <RefreshCw size={14} /> Refresh Queue
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* RUN CONTROLLER PANEL */}
        <div className="lg:col-span-2 space-y-6">
          <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-6 rounded-2xl space-y-5">
            <div>
              <h3 className="font-semibold text-sm text-sand-200">Execution Hub</h3>
              <p className="text-xs text-sand-500 mt-1">Select an exam blueprint to fetch its evaluation queue.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-2">Target Blueprint</label>
                <select
                  value={selectedPaper}
                  onChange={(e) => setSelectedPaper(e.target.value)}
                  className="input-field text-sm w-full max-w-md"
                  disabled={running}
                >
                  <option value="">-- Choose Blueprint --</option>
                  {papers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.exam_name} ({p.subject}){p.class_name ? ` - ${p.class_name}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-2">Model Pipeline</label>
                <select
                  className="input-field text-xs"
                  disabled={running}
                  defaultValue="gemini-1.5-pro"
                >
                  <option value="gemini-1.5-pro">Gemini 1.5 Pro (Semantic Reasoning)</option>
                  <option value="gemini-1.5-flash">Gemini 1.5 Flash (Fast OCR + Tagging)</option>
                  <option value="gpt-4o">GPT-4o (Strict Similarity)</option>
                </select>
              </div>
            </div>

            {/* Run Button & Progress */}
            <div className="pt-4 border-t border-white/[0.04] space-y-4">
              {running ? (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-foreground-300 animate-pulse flex items-center gap-1.5">
                      <Loader2 size={13} className="animate-spin" />
                      Evaluating: {currentStudent}
                    </span>
                    <span className="text-white">{progress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white/[0.04] overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-primary-500 to-blue-500 transition-all duration-300" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              ) : (
                <button
                  onClick={runEvaluation}
                  disabled={pendingSheets.length === 0}
                  className={`btn-primary w-full py-3.5 text-xs font-semibold flex items-center justify-center gap-2 ${
                    pendingSheets.length === 0 ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  data-cursor="hover"
                >
                  <Play size={14} fill="currentColor" />
                  Compile Batch AI Evaluation
                </button>
              )}
            </div>
          </GlassCard>

          {/* REALTIME SYSTEM TERMINAL LOGS */}
          <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-6 rounded-2xl flex flex-col justify-between">
            <div className="flex justify-between items-center border-b border-white/[0.06] pb-3 mb-4">
              <h3 className="font-semibold text-xs text-sand-200 uppercase tracking-wider flex items-center gap-2">
                <Terminal size={14} className="text-foreground-400" />
                Live Execution Logs
              </h3>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>

            <div className="bg-[#0B0F17]/90 rounded-xl p-4 font-mono text-[10px] text-emerald-400 space-y-1.5 h-48 overflow-y-auto border border-white/[0.04]">
              {logs.map((log, idx) => (
                <div key={idx} className="leading-relaxed">
                  <span className="text-sand-500 mr-2">[{new Date().toLocaleTimeString()}]</span>
                  {log}
                </div>
              ))}
              {logs.length === 0 && (
                <div className="text-sand-600 italic">Terminal waiting for engine trigger...</div>
              )}
            </div>
          </GlassCard>
        </div>

        {/* PENDING SHEETS LIST */}
        <div>
          <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-5 rounded-2xl h-full flex flex-col justify-between">
            <div>
              <h3 className="font-semibold text-sm text-sand-200">Evaluation Queue</h3>
              <p className="text-xs text-sand-500 mt-1">Pending uploads queued for grading.</p>
            </div>

            <div className="mt-4 space-y-2.5 max-h-[400px] overflow-y-auto pr-1 flex-1">
              {pendingSheets.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl border border-white/[0.04] bg-[#1B2430]/40 flex items-center justify-between"
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-white/[0.03] text-sand-400 border border-white/[0.04]">
                      <User size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{s.student_name}</p>
                      <span className="text-[9px] text-sand-500 block mt-0.5">{s.size}</span>
                    </div>
                  </div>

                  <span className="text-[9px] font-semibold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20 flex items-center gap-1">
                    <Clock size={10} /> Queued
                  </span>
                </div>
              ))}

              {pendingSheets.length === 0 && (
                <div className="py-16 text-center text-sand-500 text-xs">
                  <CheckCircle size={28} className="mx-auto mb-2 text-emerald-400 opacity-60 animate-bounce" />
                  <h4 className="font-semibold text-sand-300">All caught up!</h4>
                  <p className="text-[10px] text-sand-500 mt-1">No student files in the grading queue.</p>
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  )
}




