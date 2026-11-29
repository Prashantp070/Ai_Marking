import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '../../services/api'
import GlassCard from '../../components/ui/GlassCard'
import {
  FileText,
  Plus,
  Loader2,
  ChevronRight,
  Trash2,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  X,
  Copy
} from 'lucide-react'

interface QuestionPaper {
  id: string
  subject: string
  exam_name: string
  class_name: string
  created_at: string
}

export default function QuestionPapers() {
  const [papers, setPapers] = useState<QuestionPaper[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  
  const [form, setForm] = useState({
    subject: '',
    exam_name: '',
    class_name: '',
  })
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadStep, setUploadStep] = useState('')
  const [dragActive, setDragActive] = useState(false)

  useEffect(() => {
    loadPapers()
  }, [])

  const loadPapers = async () => {
    setLoading(true)
    try {
      const res = await api.get('/api/teacher/question-papers')
      setPapers(res.data)
    } catch {
      setPapers([])
    } finally {
      setLoading(false)
    }
  }

  const deletePaper = async (e: React.MouseEvent, id: string) => {
    e.preventDefault()
    if (!window.confirm('Are you sure you want to delete this question paper? This will also remove associated student results.')) return
    try {
      await api.delete(`/api/teacher/question-papers/${id}`)
      loadPapers()
    } catch (err: any) {
      alert('Failed to delete paper')
    }
  }

  const clonePaper = async (id: string) => {
    if (!window.confirm('Are you sure you want to duplicate/clone this exam blueprint? All questions, references, notes, and variations will be copied.')) return
    try {
      await api.post(`/api/teacher/question-papers/${id}/clone`)
      alert('Exam blueprint duplicated successfully!')
      loadPapers()
    } catch (err: any) {
      alert('Failed to clone paper blueprint')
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
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0]
      if (droppedFile.type === 'application/pdf' || droppedFile.name.endsWith('.pdf')) {
        setFile(droppedFile)
      } else {
        alert('Please drop a valid PDF document.')
      }
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
    }
  }

  const createPaper = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return
    
    setUploading(true)
    setUploadProgress(10)
    setUploadStep('Uploading document payload to secure storage...')

    try {
      // Simulate progress ticks
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          if (prev >= 60) {
            setUploadStep('AI Engine extracting question blocks & rubrics...')
            return prev + 5
          }
          if (prev >= 30) {
            setUploadStep('Parsing text structure and layouts...')
            return prev + 10
          }
          return prev + 10
        })
      }, 400)

      const fd = new FormData()
      fd.append('subject', form.subject)
      fd.append('exam_name', form.exam_name)
      fd.append('class_name', form.class_name)
      fd.append('file', file)
      
      await api.post('/api/teacher/upload-question-paper', fd)
      
      clearInterval(progressInterval)
      setUploadProgress(100)
      setUploadStep('Rubrics extracted successfully! Storing records...')
      
      setTimeout(() => {
        setShowModal(false)
        setForm({ subject: '', exam_name: '', class_name: '' })
        setFile(null)
        setUploading(false)
        loadPapers()
      }, 500)
      
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to upload question paper')
      setUploading(false)
    }
  }

  return (
    <div className="space-y-8 text-left">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent">
            Question Papers
          </h1>
          <p className="text-sm text-sand-400 mt-1">
            Configure exam blueprints and reference solutions.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary flex items-center gap-2 text-xs font-semibold px-4 py-2.5"
          data-cursor="hover"
        >
          <Plus size={16} />
          New Blueprint
        </button>
      </div>

      {/* Blueprints Grid */}
      {loading ? (
        <div className="flex justify-center items-center py-24">
          <Loader2 size={36} className="animate-spin text-foreground-500" />
        </div>
      ) : (
        <div className="grid gap-4">
          <AnimatePresence mode="popLayout">
            {papers.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
              >
                <Link
                  to={`/teacher/question-papers/${p.id}`}
                  className="card flex items-center justify-between hover:border-primary/40 bg-brand-surface/40 hover:bg-brand-surface/75 border border-white/[0.06] p-5 rounded-2xl group transition-all duration-300"
                  data-cursor="hover"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/15 group-hover:scale-110 transition duration-300">
                      <FileText size={22} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white group-hover:text-foreground-300 transition duration-300 text-sm md:text-base flex items-center gap-2">
                        {p.exam_name}
                        {p.class_name && <span className="text-[10px] bg-primary/20 text-primary-300 px-2 py-0.5 rounded-full">{p.class_name}</span>}
                      </h3>
                      <p className="text-sand-400 text-xs mt-1 font-medium">
                        {p.subject} • Created {new Date(p.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        clonePaper(p.id)
                      }}
                      className="p-2 text-sand-500 hover:text-foreground-400 hover:bg-primary-dark/10 rounded-lg transition duration-200"
                      title="Duplicate Exam Blueprint"
                      data-cursor="hover"
                    >
                      <Copy size={16} />
                    </button>
                    <button
                      onClick={(e) => deletePaper(e, p.id)}
                      className="p-2 text-sand-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition duration-200"
                      title="Delete Question Paper"
                      data-cursor="hover"
                    >
                      <Trash2 size={16} />
                    </button>
                    <ChevronRight size={18} className="text-sand-500 group-hover:text-foreground-300 transition duration-300" />
                  </div>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>

          {papers.length === 0 && (
            <GlassCard className="text-center py-16 border border-dashed border-white/[0.08]">
              <FileText size={48} className="mx-auto mb-4 text-sand-500 opacity-40" />
              <h3 className="font-semibold text-sand-200">No blueprints configured</h3>
              <p className="text-xs text-sand-500 mt-1 max-w-sm mx-auto leading-relaxed">
                Before evaluating student answer sheets, you must upload a question paper PDF to extract grading schema.
              </p>
              <button
                onClick={() => setShowModal(true)}
                className="btn-secondary mt-6 text-xs font-semibold px-4 py-2"
                data-cursor="hover"
              >
                Configure First Paper
              </button>
            </GlassCard>
          )}
        </div>
      )}

      {/* CREATE BLUEPRINT MODAL */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showModal && (
              <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md overflow-y-auto flex items-center justify-center p-4 pt-10 pb-8">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 15 }}
                  className="card w-full max-w-lg bg-[#1B2430] border border-white/[0.1] shadow-2xl relative p-6 my-auto max-h-[90vh] overflow-y-auto"
                >
                  <button
                    onClick={() => !uploading && setShowModal(false)}
                    className="absolute top-4 right-4 p-1.5 rounded-lg text-sand-500 hover:text-white hover:bg-white/[0.05] transition"
                    data-cursor="hover"
                  >
                    <X size={18} />
                  </button>

                  <h3 className="font-semibold text-lg text-white mb-1">Create Question Blueprint</h3>
                  <p className="text-xs text-sand-400 mb-4">AI will extract questions and generate standard reference keys.</p>
                  
                  <form onSubmit={createPaper} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-sand-400 uppercase tracking-wider mb-2">Subject Name</label>
                  <input
                    className="input-field text-sm"
                    value={form.subject}
                    onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                    placeholder="e.g. Theoretical Computer Science"
                    required
                    disabled={uploading}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-sand-400 uppercase tracking-wider mb-2">Class / Grade</label>
                  <input
                    className="input-field text-sm"
                    value={form.class_name}
                    onChange={(e) => setForm((f) => ({ ...f, class_name: e.target.value }))}
                    placeholder="e.g. Class 10 A"
                    required
                    disabled={uploading}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-sand-400 uppercase tracking-wider mb-2">Exam Code / Description</label>
                  <input
                    className="input-field text-sm"
                    value={form.exam_name}
                    onChange={(e) => setForm((f) => ({ ...f, exam_name: e.target.value }))}
                    placeholder="e.g. CSE-302 Mid-Term 2024"
                    required
                    disabled={uploading}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-sand-400 uppercase tracking-wider mb-2">
                    Upload Exam Paper PDF
                  </label>
                  <div
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    className={`flex flex-col items-center justify-center w-full h-32 border border-dashed rounded-xl cursor-pointer transition-all duration-300 relative ${
                      dragActive ? 'border-primary bg-primary-dark/10' : 'border-white/[0.1] bg-[#111827]/40 hover:bg-[#111827]/80'
                    }`}
                  >
                    <input
                      type="file"
                      className="hidden"
                      id="paper-file-upload"
                      accept=".pdf"
                      onChange={handleFileChange}
                      disabled={uploading}
                    />
                    <label
                      htmlFor="paper-file-upload"
                      className="flex flex-col items-center justify-center pt-5 pb-6 w-full h-full cursor-pointer"
                      data-cursor="hover"
                    >
                      <UploadCloud className="w-8 h-8 mb-2.5 text-foreground-400" />
                      <p className="mb-1 text-xs text-sand-300 font-semibold">
                        Click to upload or drag & drop
                      </p>
                      <p className="text-[10px] text-sand-500">
                        PDF Exam Blueprint up to 10MB
                      </p>
                    </label>

                    {file && (
                      <div className="absolute inset-0 bg-[#1B2430]/95 flex items-center justify-between px-6 py-4 rounded-xl border border-primary/20">
                        <div className="flex items-center gap-3">
                          <FileText className="text-foreground-400 w-8 h-8" />
                          <div className="text-left">
                            <p className="text-xs font-semibold text-white truncate max-w-[200px]">{file.name}</p>
                            <p className="text-[10px] text-sand-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFile(null)}
                          className="p-1 rounded-lg text-sand-500 hover:text-white hover:bg-white/10"
                          data-cursor="hover"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {uploading && (
                  <div className="space-y-2 py-2">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="text-foreground-300 animate-pulse">{uploadStep}</span>
                      <span className="text-white">{uploadProgress}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/[0.04] overflow-hidden">
                      <motion.div
                        className="h-full bg-gradient-to-r from-primary-600 to-primary-400"
                        initial={{ width: '0%' }}
                        animate={{ width: `${uploadProgress}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-3">
                  <button
                    type="submit"
                    disabled={uploading || !file}
                    className={`btn-primary flex-1 py-3 text-xs font-semibold ${
                      uploading || !file ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                    data-cursor="hover"
                  >
                    {uploading ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 size={16} className="animate-spin" />
                        AI Extraction in Progress...
                      </span>
                    ) : (
                      'Run AI Extraction'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    disabled={uploading}
                    className="btn-secondary flex-1 py-3 text-xs font-semibold"
                    data-cursor="hover"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
          document.body
        )}
    </div>
  )
}




