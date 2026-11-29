import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../../services/api'
import {
  ChevronLeft,
  Loader2,
  Edit,
  Trash2,
  Paperclip,
  Plus,
  X,
  Save,
  AlertCircle,
  BookOpen,
  Search,
  Check
} from 'lucide-react'
import GlassCard from '../../components/ui/GlassCard'
import { motion, AnimatePresence } from 'framer-motion'

interface ReferenceFile {
  filename: string
  file_path: string
  extracted_text?: string
}

interface Question {
  id: string
  text: string
  marks: number
  ref_answer: string | null
  reference_notes_text?: string
  reference_notes_files?: ReferenceFile[]
  acceptable_variations?: string[]
}

interface QuestionPaper {
  id: string
  subject: string
  class_name?: string
  exam_name: string
  total_marks: number
  questions: Question[]
}

export default function QuestionPaperDetail() {
  const { paperId: id } = useParams()
  const [paper, setPaper] = useState<QuestionPaper | null>(null)
  const [loading, setLoading] = useState(true)
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null)
  
  // Edit form state
  const [editForm, setEditForm] = useState({
    ref_answer: '',
    reference_notes_text: '',
    acceptable_variations: [] as string[]
  })
  const [newVariation, setNewVariation] = useState('')
  const [uploadingFile, setUploadingFile] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)

  // Question Bank Drawer states
  const [showImportDrawer, setShowImportDrawer] = useState(false)
  const [bankSearchQuery, setBankSearchQuery] = useState('')
  const [bankItems, setBankItems] = useState<any[]>([])
  const [importTargets, setImportTargets] = useState<{ [key: string]: string }>({})

  useEffect(() => {
    if (id) loadPaper(id)
  }, [id])

  useEffect(() => {
    if (showImportDrawer) {
      loadBankItems()
    }
  }, [showImportDrawer, bankSearchQuery])

  const loadPaper = async (paperId: string) => {
    try {
      const res = await api.get(`/api/teacher/question-papers/${paperId}`)
      setPaper(res.data)
    } catch {
      setPaper(null)
    } finally {
      setLoading(false)
    }
  }

  const loadBankItems = async () => {
    try {
      const res = await api.get('/api/teacher/question-bank', {
        params: { search: bankSearchQuery || undefined }
      })
      setBankItems(res.data)
    } catch {
      setBankItems([])
    }
  }

  const startEditing = (q: Question) => {
    setEditingQuestionId(q.id)
    setEditForm({
      ref_answer: q.ref_answer || '',
      reference_notes_text: q.reference_notes_text || '',
      acceptable_variations: q.acceptable_variations || []
    })
    setNewVariation('')
  }

  const cancelEditing = () => {
    setEditingQuestionId(null)
  }

  const handleSaveQuestion = async (qId: string) => {
    setSaveLoading(true)
    try {
      await api.put(`/api/teacher/questions/${qId}`, {
        reference_answer: editForm.ref_answer,
        reference_notes_text: editForm.reference_notes_text,
        acceptable_variations: editForm.acceptable_variations
      })
      setEditingQuestionId(null)
      if (id) loadPaper(id)
    } catch (err) {
      alert('Failed to save question enhancements')
    } finally {
      setSaveLoading(false)
    }
  }

  const addVariation = () => {
    if (newVariation.trim()) {
      setEditForm({
        ...editForm,
        acceptable_variations: [...editForm.acceptable_variations, newVariation.trim()]
      })
      setNewVariation('')
    }
  }

  const removeVariation = (index: number) => {
    setEditForm({
      ...editForm,
      acceptable_variations: editForm.acceptable_variations.filter((_, idx) => idx !== index)
    })
  }

  const handleFileUpload = async (qId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadingFile(true)
      const file = e.target.files[0]
      const formData = new FormData()
      formData.append('file', file)
      try {
        await api.post(`/api/teacher/questions/${qId}/files`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        if (id) loadPaper(id)
      } catch (err) {
        alert('Failed to upload reference file')
      } finally {
        setUploadingFile(false)
      }
    }
  }

  const handleDeleteFile = async (qId: string, filename: string) => {
    if (!window.confirm(`Are you sure you want to remove reference file: {filename}?`)) return
    try {
      await api.delete(`/api/teacher/questions/${qId}/files`, {
        params: { filename }
      })
      if (id) loadPaper(id)
    } catch (err) {
      alert('Failed to delete reference file')
    }
  }

  // Question Bank operations
  const handleAddToQuestionBank = async (q: Question) => {
    try {
      await api.post('/api/teacher/question-bank', {
        question_text: q.text,
        reference_answer: q.ref_answer || '',
        reference_notes_text: q.reference_notes_text || '',
        acceptable_variations: q.acceptable_variations || [],
        tags: [paper?.subject || 'general']
      })
      alert('Question successfully saved to Question Bank library!')
    } catch (err) {
      alert('Failed to save question to bank.')
    }
  }

  const handleImportQuestion = async (bankItem: any, targetQuestionId: string) => {
    if (!targetQuestionId) {
      alert('Please select a target question to import into.')
      return
    }
    if (!window.confirm('Are you sure you want to overwrite the reference answer and notes of the selected question with this bank item?')) return
    try {
      await api.put(`/api/teacher/questions/${targetQuestionId}`, {
        reference_answer: bankItem.reference_answer,
        reference_notes_text: bankItem.reference_notes_text || '',
        acceptable_variations: bankItem.acceptable_variations || []
      })
      alert('Question context successfully updated from Bank!')
      if (id) loadPaper(id)
    } catch (err) {
      alert('Failed to import question context.')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={40} className="animate-spin text-foreground-500" />
      </div>
    )
  }

  if (!paper) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-foreground-muted space-y-4">
        <AlertCircle size={48} className="text-red-400/80" />
        <p className="text-lg font-medium">Failed to load question paper.</p>
        <p className="text-sm">It may have been deleted, or there was a network error.</p>
        <Link to="/teacher/question-papers" className="btn-primary mt-4">Go Back</Link>
      </div>
    )
  }

  return (
    <div className="space-y-8 text-left animate-fade-in relative">
      {/* HEADER */}
      <div className="flex items-center gap-4">
        <Link to="/teacher/question-papers" className="text-foreground-muted hover:text-white">
          <ChevronLeft size={24} />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-3">
            {paper.exam_name}
            {paper.class_name && <span className="text-xs bg-primary/20 text-primary-300 px-2 py-1 rounded-full font-medium">{paper.class_name}</span>}
          </h1>
          <p className="text-foreground-muted text-sm font-medium">{paper.subject} • {paper.total_marks} marks</p>
        </div>
      </div>

      <div className="flex flex-wrap justify-between items-center gap-4">
        <h2 className="font-display text-lg font-semibold text-white">Extracted Questions & Reference context</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setShowImportDrawer(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-card hover:bg-card text-foreground-light text-xs font-semibold border border-foreground-light/50 transition duration-200"
          >
            <BookOpen size={14} />
            Import from Bank
          </button>
          <Link
            to={`/teacher/answer-sheets?paper=${paper.id}`}
            className="btn-primary flex items-center gap-2 text-xs font-bold"
          >
            Go to Answer Sheets
          </Link>
        </div>
      </div>

      <div className="space-y-6">
        {paper.questions?.map((q, idx) => {
          const isEditing = editingQuestionId === q.id

          return (
            <GlassCard key={q.id} className="p-6 relative overflow-visible border border-foreground-light/80">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-foreground-400 font-semibold font-display text-lg">Q{idx + 1}</span>
                      <span className="text-foreground-dim text-sm">({q.marks} marks)</span>
                    </div>
                    {!isEditing && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAddToQuestionBank(q)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-card/50 text-foreground-muted hover:bg-card hover:text-white transition duration-200"
                        >
                          <BookOpen size={12} />
                          Add to Bank
                        </button>
                        <button
                          onClick={() => startEditing(q)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-card text-foreground-lighter hover:bg-card hover:text-white transition duration-200"
                        >
                          <Edit size={12} />
                          Edit Reference
                        </button>
                      </div>
                    )}
                  </div>
                  
                  <p className="text-foreground-light text-lg font-medium">{q.text}</p>

                  {isEditing ? (
                    <div className="space-y-5 mt-4 p-4 rounded-xl bg-background/50 border border-foreground-light">
                      <div>
                        <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-2">
                          Reference Answer (AI Baseline)
                        </label>
                        <textarea
                          rows={3}
                          value={editForm.ref_answer}
                          onChange={(e) => setEditForm({ ...editForm, ref_answer: e.target.value })}
                          className="w-full bg-background border border-foreground-light rounded-lg p-3 text-foreground-lighter focus:outline-none focus:border-primary text-sm"
                          placeholder="Provide the core ideal answer..."
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-2">
                          Teacher Reference Notes / Textbook Excerpts
                        </label>
                        <textarea
                          rows={4}
                          value={editForm.reference_notes_text}
                          onChange={(e) => setEditForm({ ...editForm, reference_notes_text: e.target.value })}
                          className="w-full bg-background border border-foreground-light rounded-lg p-3 text-foreground-lighter focus:outline-none focus:border-primary text-sm"
                          placeholder="Provide textbook extracts, grading guidelines, formulas, or concepts..."
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-2">
                          Acceptable Variations (Keywords / Synonyms / Core Concepts)
                        </label>
                        <div className="flex gap-2 mb-2">
                          <input
                            type="text"
                            value={newVariation}
                            onChange={(e) => setNewVariation(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addVariation())}
                            className="flex-1 bg-background border border-foreground-light rounded-lg px-3 py-2 text-foreground-lighter text-sm focus:outline-none focus:border-primary"
                            placeholder="Add alternative correct answer phrasing..."
                          />
                          <button
                            type="button"
                            onClick={addVariation}
                            className="px-3 py-2 bg-card text-foreground-lighter rounded-lg hover:bg-card"
                          >
                            <Plus size={16} />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {editForm.acceptable_variations.map((v, i) => (
                            <span key={i} className="flex items-center gap-1 px-3 py-1 rounded-full text-xs bg-card text-foreground-lighter border border-foreground-light/50">
                              {v}
                              <button type="button" onClick={() => removeVariation(i)} className="text-foreground-dim hover:text-white">
                                <X size={12} />
                              </button>
                            </span>
                          ))}
                          {editForm.acceptable_variations.length === 0 && (
                            <span className="text-xs text-foreground-dim italic">No alternative variations added yet.</span>
                          )}
                        </div>
                      </div>

                      <div className="border-t border-foreground-light/80 pt-4">
                        <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-2">
                          Upload Textbook/Lecture Reference Materials (PDF/DOCX)
                        </label>
                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-2 px-4 py-2 bg-card hover:bg-card border border-foreground-light/55 rounded-lg text-foreground-lighter cursor-pointer text-sm transition">
                            <Paperclip size={16} />
                            <span>{uploadingFile ? 'Uploading...' : 'Choose File'}</span>
                            <input
                              type="file"
                              accept=".pdf,.docx"
                              onChange={(e) => handleFileUpload(q.id, e)}
                              className="hidden"
                              disabled={uploadingFile}
                            />
                          </label>
                          <span className="text-xs text-foreground-dim">Supports PDF/DOCX (max 50MB)</span>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-4 border-t border-foreground-light">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="px-4 py-2 rounded-lg bg-card hover:bg-card text-foreground-lighter text-xs font-semibold transition"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveQuestion(q.id)}
                          disabled={saveLoading}
                          className="btn-primary flex items-center gap-1.5 text-xs font-semibold px-4 py-2"
                        >
                          {saveLoading && <Loader2 size={13} className="animate-spin" />}
                          Save Changes
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {q.ref_answer && (
                        <div className="p-3.5 rounded-xl bg-background/40 border border-foreground-light/85">
                          <p className="text-xs font-semibold text-foreground-dim uppercase tracking-wider mb-1">Baseline Reference Answer</p>
                          <p className="text-foreground-lighter text-sm whitespace-pre-wrap">{q.ref_answer}</p>
                        </div>
                      )}

                      {q.reference_notes_text && (
                        <div className="p-3.5 rounded-xl bg-background/20 border border-foreground-light/50">
                          <p className="text-xs font-semibold text-foreground-dim uppercase tracking-wider mb-1">Reference Notes & Context Excerpts</p>
                          <p className="text-foreground-muted text-sm whitespace-pre-wrap">{q.reference_notes_text}</p>
                        </div>
                      )}

                      {q.acceptable_variations && q.acceptable_variations.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-foreground-dim uppercase tracking-wider mb-1.5">Acceptable Alternative Variations</p>
                          <div className="flex flex-wrap gap-1.5">
                            {q.acceptable_variations.map((v, i) => (
                              <span key={i} className="px-2.5 py-1 rounded-full text-xs bg-card/60 text-foreground-lighter border border-foreground-light/30">
                                {v}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {q.reference_notes_files && q.reference_notes_files.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-foreground-dim uppercase tracking-wider mb-1.5">Reference Materials Files</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {q.reference_notes_files.map((file, fIdx) => (
                              <div key={fIdx} className="flex items-center justify-between p-2 rounded-lg bg-background/50 border border-foreground-light/40 text-xs text-foreground-lighter">
                                <div className="flex items-center gap-2 truncate">
                                  <Paperclip size={14} className="text-foreground-400" />
                                  <span className="font-medium truncate">{file.filename}</span>
                                </div>
                                <button
                                  onClick={() => handleDeleteFile(q.id, file.filename)}
                                  className="text-foreground-dim hover:text-red-400 p-0.5"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </GlassCard>
          )
        })}

        {(!paper.questions || paper.questions.length === 0) && (
          <div className="card text-center py-12 text-foreground-muted">
            <AlertCircle className="mx-auto text-foreground-darker mb-3" size={32} />
            <p>Could not extract questions from this paper.</p>
          </div>
        )}
      </div>

      {/* IMPORT DRAWER */}
      <AnimatePresence>
        {showImportDrawer && (
          <div className="fixed inset-0 z-50 overflow-hidden flex justify-end bg-black/60 backdrop-blur-xs">
            <div className="absolute inset-0" onClick={() => setShowImportDrawer(false)} />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full max-w-lg bg-background border-l border-foreground-light h-full p-6 shadow-2xl relative z-10 flex flex-col"
            >
              <div className="flex justify-between items-center pb-4 border-b border-foreground-light">
                <div className="flex items-center gap-2">
                  <BookOpen className="text-foreground-400" size={18} />
                  <h3 className="font-display font-semibold text-white">Import from Question Bank</h3>
                </div>
                <button onClick={() => setShowImportDrawer(false)} className="text-foreground-muted hover:text-white">
                  <X size={20} />
                </button>
              </div>

              {/* SEARCH BAR */}
              <div className="mt-4 bg-background border border-foreground-light rounded-lg p-2 flex items-center gap-2">
                <Search size={16} className="text-foreground-dim" />
                <input
                  type="text"
                  value={bankSearchQuery}
                  onChange={(e) => setBankSearchQuery(e.target.value)}
                  placeholder="Search keywords or tags..."
                  className="bg-transparent border-none text-xs text-white placeholder-slate-500 outline-none w-full"
                />
              </div>

              {/* RESULTS LIST */}
              <div className="flex-1 overflow-y-auto mt-6 space-y-4 pr-1">
                {bankItems.map((item) => {
                  const targetQId = importTargets[item.id] || '';
                  return (
                    <div key={item.id} className="p-4 rounded-xl bg-background border border-foreground-light space-y-3 hover:border-foreground-light transition">
                      <span className="text-[9px] uppercase font-bold tracking-wider text-foreground-dim block">Question Template</span>
                      <p className="text-xs text-white font-medium">{item.question_text}</p>
                      
                      <div className="grid grid-cols-1 gap-2 text-[10px] text-foreground-muted bg-background/40 p-2.5 rounded">
                        <p><span className="font-semibold text-foreground-dim">Baseline Answer:</span> {item.reference_answer}</p>
                        {item.reference_notes_text && (
                          <p><span className="font-semibold text-foreground-dim">Notes:</span> {item.reference_notes_text}</p>
                        )}
                      </div>

                      {/* Select target question dropdown to import */}
                      <div className="flex items-center gap-2 pt-2 border-t border-foreground-light">
                        <select
                          value={targetQId}
                          onChange={(e) => setImportTargets({ ...importTargets, [item.id]: e.target.value })}
                          className="bg-background border border-foreground-light text-[10px] text-foreground-lighter rounded p-1.5 flex-1 focus:outline-none"
                        >
                          <option value="">-- Select Target Question --</option>
                          {paper.questions?.map((qpQ, qIdx) => (
                            <option key={qpQ.id} value={qpQ.id}>
                              Q{qIdx + 1}: {qpQ.text.substring(0, 40)}...
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleImportQuestion(item, targetQId)}
                          disabled={!targetQId}
                          className="px-3 py-1.5 bg-primary hover:bg-primary-dark disabled:bg-card text-white rounded text-[10px] font-bold flex items-center gap-1 transition"
                        >
                          <Check size={10} />
                          Apply
                        </button>
                      </div>
                    </div>
                  )
                })}

                {bankItems.length === 0 && (
                  <div className="text-center py-12 text-foreground-dim text-xs italic">
                    No library items found.
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}




