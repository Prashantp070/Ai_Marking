import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '../services/api'
import GlassCard from '../components/ui/GlassCard'
import {
  Upload,
  Loader2,
  X,
  FileText,
  CheckCircle,
  AlertCircle,
  Play,
  ArrowRight,
  TrendingUp,
  ShieldAlert,
  Cpu
} from 'lucide-react'

interface QuestionPaper {
  id: string
  subject: string
  exam_name: string
}

interface BatchProgress {
  batch_id: string
  status: string
  current_step: string
  total_count: number
  processed_count: number
  failed_count: number
  progress_percentage: number
  error_message: string | null
}

export default function BatchUploadPage() {
  const navigate = useNavigate()
  const [papers, setPapers] = useState<QuestionPaper[]>([])
  const [selectedPaper, setSelectedPaper] = useState<string>('')
  const [gradingLevel, setGradingLevel] = useState<string>('medium')
  
  const [files, setFiles] = useState<File[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  
  // Progress states
  const [batchId, setBatchId] = useState<string | null>(null)
  const [progress, setProgress] = useState<BatchProgress | null>(null)
  const [polling, setPolling] = useState(false)

  useEffect(() => {
    loadPapers()
  }, [])

  // Poll progress if batchId is set
  useEffect(() => {
    let intervalId: any
    if (batchId && polling) {
      intervalId = setInterval(async () => {
        try {
          const res = await api.get(`/api/evaluations/batch/${batchId}/progress`)
          const data = res.data as BatchProgress
          setProgress(data)
          
          if (data.status === 'completed' || data.status === 'failed') {
            setPolling(false)
            setUploading(false)
            clearInterval(intervalId)
          }
        } catch (err) {
          console.error("Progress poll failed", err)
        }
      }, 2000)
    }
    return () => clearInterval(intervalId)
  }, [batchId, polling])

  const loadPapers = async () => {
    try {
      const res = await api.get('/api/teacher/question-papers')
      setPapers(res.data)
      if (res.data.length > 0) {
        setSelectedPaper(res.data[0].id)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.jpg', '.jpeg', '.png', '.webp'],
      'application/zip': ['.zip']
    },
    onDrop: (acceptedFiles) => {
      const oversized = acceptedFiles.find(f => f.size > 50 * 1024 * 1024)
      if (oversized) {
        setErrorMessage(`File "${oversized.name}" is too large. Maximum permitted size is 50MB.`)
        return
      }
      setErrorMessage(null)
      setFiles(prev => [...prev, ...acceptedFiles])
    }
  })

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleStartEvaluation = async () => {
    if (!selectedPaper || files.length === 0) return
    setUploading(true)
    setErrorMessage(null)
    
    const formData = new FormData()
    formData.append('exam_id', selectedPaper)
    formData.append('grading_level', gradingLevel)
    files.forEach(file => {
      formData.append('files', file)
    })

    try {
      const res = await api.post('/api/evaluations/upload-batch', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setBatchId(res.data.batch_id)
      setPolling(true)
    } catch (err: any) {
      setErrorMessage(err.response?.data?.detail || 'Failed to start evaluation job.')
      setUploading(false)
    }
  }

  const getStepColor = (step: string, targetStep: string) => {
    const stepsOrder = ['queued', 'ocr', 'evaluation', 'plagiarism', 'completed']
    const currentIndex = stepsOrder.indexOf(step)
    const targetIndex = stepsOrder.indexOf(targetStep)

    if (currentIndex > targetIndex) return 'text-emerald-400 border-emerald-400 bg-emerald-500/10'
    if (currentIndex === targetIndex) return 'text-foreground-400 border-primary-400 bg-primary-dark/10 animate-pulse'
    return 'text-sand-500 border-white/[0.08] bg-white/[0.02]'
  }

  if (loading) {
    return (
      <div className="space-y-8 text-left max-w-5xl mx-auto">
        <div className="space-y-2 w-1/3">
          <div className="animate-pulse bg-white/[0.04] h-8 rounded w-3/4" />
          <div className="animate-pulse bg-white/[0.04] h-4 rounded w-1/2" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="animate-pulse bg-white/[0.04] h-[350px] rounded-2xl" />
          </div>
          <div className="animate-pulse bg-white/[0.04] h-[350px] rounded-2xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 text-left max-w-5xl mx-auto">
      <div>
        <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent">
          AI Answer Sheet Evaluation Engine
        </h1>
        <p className="text-sm text-sand-400 mt-1">
          Upload physical or scanned student answer sheets in bulk, configure the AI grading mode, and monitor extraction and evaluation in real-time.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* UPLOAD PANEL */}
          {!polling ? (
            <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-6 rounded-2xl space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-2">Target Exam Blueprint</label>
                  <select
                    value={selectedPaper}
                    onChange={(e) => setSelectedPaper(e.target.value)}
                    className="input-field text-xs"
                    disabled={uploading}
                  >
                    {papers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.exam_name} ({p.subject})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-2">Grading Rigidity</label>
                  <select
                    value={gradingLevel}
                    onChange={(e) => setGradingLevel(e.target.value)}
                    className="input-field text-xs"
                    disabled={uploading}
                  >
                    <option value="strict">STRICT (90% threshold, Harsh Feedback)</option>
                    <option value="medium">MEDIUM (75% threshold, Partial Credit)</option>
                    <option value="lenient">LENIENT (60% threshold, Supportive Feedback)</option>
                  </select>
                </div>
              </div>

              {/* Drag Drop Dropzone */}
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition ${
                  isDragActive ? 'border-primary bg-primary-dark/10' : 'border-white/[0.08] hover:border-white/[0.15] bg-[#111827]/40'
                }`}
              >
                <input {...getInputProps()} />
                <Upload className="text-foreground-400 mb-3" size={32} />
                <h3 className="font-semibold text-xs text-sand-200">Drag & drop answer sheets here</h3>
                <p className="text-[10px] text-sand-500 mt-1 leading-relaxed text-center">
                  Supports PDF files, ZIP archives, or raw images (JPEG, PNG, WebP) up to 50MB.
                </p>
              </div>

              {/* Error messages */}
              {errorMessage && (
                <div className="p-3.5 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle size={15} />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Files Staged Queue */}
              {files.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-[11px] font-semibold text-sand-400 uppercase tracking-wider">Staged Files ({files.length})</h4>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {files.map((file, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-[#111827]/40 border border-white/[0.04]"
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <FileText size={15} className="text-blue-400 flex-shrink-0" />
                          <span className="text-xs text-sand-300 truncate font-mono">{file.name}</span>
                        </div>
                        <button
                          onClick={() => removeFile(idx)}
                          className="p-1 rounded text-sand-500 hover:text-red-400 hover:bg-white/[0.05]"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={handleStartEvaluation}
                    disabled={uploading || files.length === 0}
                    className="btn-primary w-full py-3.5 text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="animate-spin" size={14} />
                        Spawning Async Worker...
                      </>
                    ) : (
                      <>
                        <Play fill="currentColor" size={13} />
                        Compile Batch AI Evaluation
                      </>
                    )}
                  </button>
                </div>
              )}
            </GlassCard>
          ) : (
            /* PROGRESS PANEL */
            <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-6 rounded-2xl space-y-6">
              <div>
                <h3 className="font-semibold text-sm text-sand-200">Async Batch Queue</h3>
                <p className="text-[11px] text-sand-500 mt-1">Celery daemon is executing evaluations asynchronously.</p>
              </div>

              {/* Progress bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-foreground-300">
                    Progress: {progress?.processed_count ?? 0} / {progress?.total_count ?? 0} files completed
                  </span>
                  <span className="text-white">{progress?.progress_percentage ?? 0}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/[0.04] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary-500 to-blue-500 transition-all duration-300"
                    style={{ width: `${progress?.progress_percentage ?? 0}%` }}
                  />
                </div>
              </div>

              {/* Step indicator */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 border-t border-white/[0.04]">
                {[
                  { label: 'Staged', key: 'queued' },
                  { label: 'OCR Extraction', key: 'ocr' },
                  { label: 'AI Evaluation', key: 'evaluation' },
                  { label: 'Plagiarism Audit', key: 'plagiarism' }
                ].map((step, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border text-center text-xs flex flex-col items-center gap-2 ${getStepColor(
                      progress?.current_step || 'queued',
                      step.key
                    )}`}
                  >
                    <span className="font-semibold">{step.label}</span>
                  </div>
                ))}
              </div>

              {progress?.status === 'completed' && (
                <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle size={16} />
                    <span>Batch grading job completed with {progress.failed_count} failures.</span>
                  </div>
                  <button
                    onClick={() => navigate(`/teacher/results?paper=${selectedPaper}`)}
                    className="flex items-center gap-1 hover:underline font-bold"
                  >
                    View Results
                    <ArrowRight size={14} />
                  </button>
                </div>
              )}

              {progress?.status === 'failed' && (
                <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle size={16} />
                  <span>Job Failed: {progress.error_message || 'Unknown processing error.'}</span>
                </div>
              )}
            </GlassCard>
          )}
        </div>

        {/* SIDE BAR METRICS BLUEPRINT CARD */}
        <div>
          <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-5 rounded-2xl space-y-4">
            <div>
              <h3 className="font-semibold text-sm text-sand-200">Engine Overview</h3>
              <p className="text-xs text-sand-500 mt-1">Status details for grading nodes.</p>
            </div>

            <div className="space-y-3 pt-3 border-t border-white/[0.04]">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                <Cpu size={16} className="text-foreground-400" />
                <div>
                  <h4 className="text-[11px] font-semibold text-sand-300">Google Gemini 2.5 Flash</h4>
                  <p className="text-[9px] text-sand-500">Enabled for semantic transcription and detailed explanations.</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                <TrendingUp size={16} className="text-blue-400" />
                <div>
                  <h4 className="text-[11px] font-semibold text-sand-300">Hybrid Scorer Enabled</h4>
                  <p className="text-[9px] text-sand-500">Combines keyword overlap (40%) and SentenceTransformer embedding match (60%).</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                <ShieldAlert size={16} className="text-amber-400" />
                <div>
                  <h4 className="text-[11px] font-semibold text-sand-300">Peer Plagiarism Check</h4>
                  <p className="text-[9px] text-sand-500">Cross-checks student sheets with a strict 0.85 copy detection threshold.</p>
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  )
}




