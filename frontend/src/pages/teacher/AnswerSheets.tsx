import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '../../services/api'
import { mockDb } from '../../services/mockData'
import GlassCard from '../../components/ui/GlassCard'
import {
  Upload,
  Loader2,
  X,
  FileText,
  Archive,
  CheckCircle,
  HelpCircle,
  FileCheck,
  ChevronRight,
  TrendingUp,
  AlertCircle
} from 'lucide-react'

interface QuestionPaper {
  id: string
  subject: string
  exam_name: string
  class_name?: string
  total_marks: number
}

interface EvaluationResult {
  id: string
  student_name: string
  total_marks: number
  created_at: string
  status?: string
}

export default function AnswerSheets() {
  const [searchParams] = useSearchParams()
  const paperId = searchParams.get('paper')
  
  const [papers, setPapers] = useState<QuestionPaper[]>([])
  const [sheets, setSheets] = useState<EvaluationResult[]>([])
  const [selectedClass, setSelectedClass] = useState<string>('')
  const [selectedSubject, setSelectedSubject] = useState<string>('')
  const [selectedPaper, setSelectedPaper] = useState<string | null>(paperId || null)
  
  const [mappings, setMappings] = useState<Record<string, string>>({})
  
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadStep, setUploadStep] = useState('')

  useEffect(() => {
    loadPapers()
  }, [])

  useEffect(() => {
    if (selectedPaper) {
      loadSheets(selectedPaper)
    } else {
      setSheets([])
    }
  }, [selectedPaper])

  useEffect(() => {
    if (paperId) setSelectedPaper(paperId)
  }, [paperId])

  const loadPapers = async () => {
    setLoading(true)
    try {
      const res = await api.get('/api/teacher/question-papers')
      setPapers(res.data)
      if (!selectedPaper && res.data.length) {
        setSelectedPaper(res.data[0].id)
      }
    } catch {
      setPapers([])
    } finally {
      setLoading(false)
    }
  }

  const loadSheets = async (id: string) => {
    setLoading(true)
    try {
      const res = await api.get(`/api/teacher/evaluation-reports/${id}`)
      setSheets(res.data)
    } catch {
      // Fallback
      setSheets(mockDb.getEvaluationReports(id))
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async () => {
    if (!selectedPaper || files.length === 0) return
    
    setUploading(true)
    setUploadProgress(10)
    setUploadStep('Connecting to AI parser and staging buffer...')

    try {
      // Simulate progress steps
      const interval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(interval)
            return 90
          }
          if (prev >= 50) {
            setUploadStep('AI scanning characters and OCR extraction...')
            return prev + 15
          }
          return prev + 10
        })
      }, 500)

      const fd = new FormData()
      fd.append('question_paper_id', selectedPaper)
      fd.append('mappings', JSON.stringify(mappings))
      files.forEach((f) => fd.append('files', f))
      
      await api.post('/api/teacher/upload-answer-sheets', fd)
      
      clearInterval(interval)
      setUploadProgress(100)
      setUploadStep('AI grading completed successfully!')

      setTimeout(() => {
        setFiles([])
        setUploading(false)
        loadSheets(selectedPaper)
      }, 600)

    } catch (err: any) {
      alert(err.response?.data?.detail || 'Answer sheets evaluation failed')
      setUploading(false)
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files) {
      const f = Array.from(e.dataTransfer.files).filter((file) =>
        /\.(pdf|jpg|jpeg|png|zip)$/i.test(file.name)
      )
      if (f.length > 0) {
        setFiles(prev => [...prev, ...f])
        
        // Auto-guess student ID from filename for newly added files
        const newMappings = { ...mappings }
        f.forEach(file => {
          const match = file.name.match(/(STU\d+)/i)
          if (match) newMappings[file.name] = match[1].toUpperCase()
        })
        setMappings(newMappings)
      } else {
        alert('Please drop valid PDF, JPG, PNG, or ZIP files.')
      }
    }
  }

  const removeFile = (i: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== i))
  }

  return (
    <div className="space-y-8 text-left">
      {/* HEADER SECTION */}
      <div>
        <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent">
          Answer Sheets
        </h1>
        <p className="text-sm text-sand-400 mt-1">
          Perform automated optical character recognition & grading checks on student sheets.
        </p>
      </div>

      {/* PAPER SELECTOR DROPDOWNS */}
      <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-sand-400 uppercase tracking-wider mb-2">Class / Grade</label>
          <select
            value={selectedClass}
            onChange={(e) => {
              setSelectedClass(e.target.value)
              setSelectedPaper(null)
            }}
            className="input-field text-sm w-full"
          >
            <option value="">-- Any Class --</option>
            {Array.from(new Set(papers.map(p => p.class_name).filter(Boolean))).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-sand-400 uppercase tracking-wider mb-2">Subject</label>
          <select
            value={selectedSubject}
            onChange={(e) => {
              setSelectedSubject(e.target.value)
              setSelectedPaper(null)
            }}
            className="input-field text-sm w-full"
          >
            <option value="">-- Any Subject --</option>
            {Array.from(new Set(papers.filter(p => !selectedClass || p.class_name === selectedClass).map(p => p.subject))).map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-sand-400 uppercase tracking-wider mb-2">Target Exam Blueprint</label>
          <select
            value={selectedPaper ?? ''}
            onChange={(e) => setSelectedPaper(e.target.value ? e.target.value : null)}
            className="input-field text-sm w-full"
          >
            <option value="">-- Choose Blueprint --</option>
            {papers
              .filter(p => (!selectedClass || p.class_name === selectedClass) && (!selectedSubject || p.subject === selectedSubject))
              .map((p) => (
              <option key={p.id} value={p.id}>
                {p.exam_name}
              </option>
            ))}
          </select>
        </div>
      </GlassCard>

      {selectedPaper && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* UPLOAD CONTROLLER */}
          <div className="lg:col-span-2 space-y-6">
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`card border-2 border-dashed transition relative overflow-hidden flex flex-col items-center justify-center p-8 rounded-2xl min-h-[220px] ${
                dragActive ? 'border-primary bg-primary-dark/10' : 'border-white/[0.08] bg-[#111827]/40 hover:bg-[#111827]/60'
              }`}
            >
              {dragActive && (
                <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-primary-400 to-transparent animate-scan pointer-events-none" />
              )}
              
              <Upload size={32} className="text-foreground-400 mb-3" />
              <h3 className="font-semibold text-sm text-sand-200">Upload Answer Sheets</h3>
              <p className="text-[11px] text-sand-500 mt-1 text-center max-w-xs leading-relaxed">
                Drag & drop files here, or browse. Supports PDFs, Images (JPG, PNG) or folders compressed in <b>ZIP archives</b>.
              </p>
              
              <input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.zip"
                onChange={(e) => setFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
                className="hidden"
                id="answer-sheets-upload"
                disabled={uploading}
              />
              <label
                htmlFor="answer-sheets-upload"
                className="btn-secondary cursor-pointer inline-block mt-5 text-xs font-semibold px-4 py-2"
                data-cursor="hover"
              >
                Browse Files
              </label>
            </div>

            {/* QUEUED FILES PANEL */}
            <AnimatePresence>
              {files.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 15 }}
                  className="card border border-white/[0.08] bg-[#1B2430]/90 p-5 rounded-2xl space-y-4"
                >
                  <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
                    <h3 className="font-semibold text-xs text-sand-200 uppercase tracking-wider">
                      Staged Files Queue ({files.length})
                    </h3>
                    <button
                      onClick={() => setFiles([])}
                      disabled={uploading}
                      className="text-xs text-red-400 hover:underline"
                    >
                      Clear All
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {files.map((f, i) => {
                      const isZip = f.name.endsWith('.zip')
                      return (
                        <div
                          key={i}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-[#111827]/40 border border-white/[0.04]"
                        >
                          <div className="flex items-center gap-3 w-1/2 min-w-0">
                            {isZip ? (
                              <Archive size={16} className="text-amber-400 flex-shrink-0" />
                            ) : (
                              <FileText size={16} className="text-blue-400 flex-shrink-0" />
                            )}
                            <span className="text-xs text-sand-300 truncate font-mono">{f.name}</span>
                          </div>
                          
                          <div className="flex items-center gap-2 flex-grow mx-2">
                            <span className="text-[10px] text-sand-500 uppercase font-semibold">Map ID:</span>
                            <input
                              type="text"
                              value={mappings[f.name] || ''}
                              onChange={(e) => setMappings({ ...mappings, [f.name]: e.target.value })}
                              placeholder="e.g. STU001"
                              className="input-field text-xs py-1 px-2 h-7 w-full max-w-[120px]"
                              disabled={uploading}
                            />
                            {mappings[f.name] ? <CheckCircle size={14} className="text-emerald-400 flex-shrink-0" /> : <AlertCircle size={14} className="text-red-400 flex-shrink-0" />}
                          </div>

                          <button
                            onClick={() => removeFile(i)}
                            disabled={uploading}
                            className="p-1 rounded text-sand-500 hover:text-red-400 hover:bg-white/[0.05] flex-shrink-0"
                            data-cursor="hover"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      )
                    })}
                  </div>

                  {uploading && (
                    <div className="space-y-2 py-1">
                      <div className="flex justify-between text-[10px] font-semibold">
                        <span className="text-foreground-300 animate-pulse">{uploadStep}</span>
                        <span className="text-white">{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-1 bg-white/[0.04] overflow-hidden rounded-full">
                        <motion.div
                          className="h-full bg-gradient-to-r from-primary-500 to-blue-500"
                          initial={{ width: '0%' }}
                          animate={{ width: `${uploadProgress}%` }}
                          transition={{ duration: 0.3 }}
                        />
                      </div>
                    </div>
                  )}

                  <button
                    onClick={handleUpload}
                    disabled={uploading}
                    className="btn-primary w-full py-3 text-xs font-semibold flex items-center justify-center gap-2"
                    data-cursor="hover"
                  >
                    {uploading ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        AI Evaluating Answer Sheets...
                      </>
                    ) : (
                      <>
                        <CheckCircle size={15} />
                        Run AI Evaluation Engine
                      </>
                    )}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* UPLOADED SHEETS LIST */}
          <div className="space-y-6">
            <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-5 rounded-2xl h-full flex flex-col justify-between">
              <div>
                <h3 className="font-semibold text-sm text-sand-200">Evaluations Database</h3>
                <p className="text-xs text-sand-500 mt-1">Status of submissions under this blueprint.</p>
              </div>

              {loading ? (
                <div className="py-12 flex justify-center">
                  <Loader2 size={24} className="animate-spin text-foreground-500" />
                </div>
              ) : (
                <div className="mt-4 space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {sheets.map((s) => (
                    <Link
                      key={s.id}
                      to={`/teacher/evaluation-results/${s.id}`}
                      className="p-3 rounded-xl border border-white/[0.04] bg-[#1B2430]/40 hover:bg-[#1B2430]/90 hover:border-primary/20 transition-all duration-300 flex items-center justify-between group"
                      data-cursor="hover"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate group-hover:text-foreground-300 transition duration-300">
                          {s.student_name}
                        </p>
                        <span className="text-[10px] text-sand-500 block mt-0.5">
                          {new Date(s.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-foreground-400">
                          {s.total_marks.toFixed(1)}m
                        </span>
                        <ChevronRight size={14} className="text-sand-500 group-hover:text-foreground-300 transition duration-300" />
                      </div>
                    </Link>
                  ))}

                  {sheets.length === 0 && (
                    <div className="py-12 text-center text-sand-500 text-xs">
                      <FileCheck size={28} className="mx-auto mb-2 opacity-30" />
                      <p>No graded answer sheets yet.</p>
                    </div>
                  )}
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  )
}




