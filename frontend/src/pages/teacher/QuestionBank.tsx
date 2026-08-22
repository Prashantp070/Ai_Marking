import { useState, useEffect } from 'react'
import { api } from '../../services/api'
import GlassCard from '../../components/ui/GlassCard'
import { BookOpen, Plus, Loader2, Trash2, Edit2, Search, Tag, Bookmark, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion'

interface QuestionBankItem {
  id: string
  subject_id: string | null
  question_text: string
  reference_answer: string
  reference_notes_text: string | null
  acceptable_variations: string[]
  tags: string[]
  created_at: string
}

export default function QuestionBank() {
  const [items, setItems] = useState<QuestionBankItem[]>([])
  const [subjects, setSubjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  // Search / filter states
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('')
  
  // Modal / form states
  const [showModal, setShowModal] = useState(false)
  const [editingItem, setEditingItem] = useState<QuestionBankItem | null>(null)
  const [form, setForm] = useState({
    subject_id: '',
    question_text: '',
    reference_answer: '',
    reference_notes_text: '',
    acceptable_variations: [] as string[],
    tags: [] as string[]
  })
  
  // Input fields helpers
  const [newVariation, setNewVariation] = useState('')
  const [newTag, setNewTag] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadSubjects()
    loadBankItems()
  }, [selectedSubject, searchQuery])

  const loadSubjects = async () => {
    try {
      const res = await api.get('/api/admin/subjects')
      setSubjects(res.data)
    } catch {
      setSubjects([])
    }
  }

  const loadBankItems = async () => {
    setLoading(true)
    try {
      const res = await api.get('/api/teacher/question-bank', {
        params: {
          subject_id: selectedSubject || undefined,
          search: searchQuery || undefined
        }
      })
      setItems(res.data)
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  const openAddModal = () => {
    setEditingItem(null)
    setForm({
      subject_id: subjects.length > 0 ? subjects[0].id : '',
      question_text: '',
      reference_answer: '',
      reference_notes_text: '',
      acceptable_variations: [],
      tags: []
    })
    setNewVariation('')
    setNewTag('')
    setShowModal(true)
  }

  const openEditModal = (item: QuestionBankItem) => {
    setEditingItem(item)
    setForm({
      subject_id: item.subject_id || (subjects.length > 0 ? subjects[0].id : ''),
      question_text: item.question_text,
      reference_answer: item.reference_answer,
      reference_notes_text: item.reference_notes_text || '',
      acceptable_variations: item.acceptable_variations || [],
      tags: item.tags || []
    })
    setNewVariation('')
    setNewTag('')
    setShowModal(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.question_text || !form.reference_answer) {
      alert('Please fill out all required fields.')
      return
    }
    
    setSaving(true)
    try {
      if (editingItem) {
        // Edit mode
        await api.put(`/api/teacher/question-bank/${editingItem.id}`, form)
        alert('Question updated successfully!')
      } else {
        // Add mode
        await api.post('/api/teacher/question-bank', form)
        alert('Question added to Bank!')
      }
      setShowModal(false)
      loadBankItems()
    } catch (err) {
      alert('Failed to save question')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (itemId: string) => {
    if (!window.confirm('Are you sure you want to delete this question from the bank?')) return
    try {
      await api.delete(`/api/teacher/question-bank/${itemId}`)
      loadBankItems()
    } catch (err) {
      alert('Failed to delete question')
    }
  }

  // Variations list helpers
  const addVariation = () => {
    if (newVariation.trim()) {
      setForm({ ...form, acceptable_variations: [...form.acceptable_variations, newVariation.trim()] })
      setNewVariation('')
    }
  }
  const removeVariation = (idx: number) => {
    setForm({ ...form, acceptable_variations: form.acceptable_variations.filter((_, i) => i !== idx) })
  }

  // Tags list helpers
  const addTag = () => {
    if (newTag.trim()) {
      setForm({ ...form, tags: [...form.tags, newTag.trim()] })
      setNewTag('')
    }
  }
  const removeTag = (idx: number) => {
    setForm({ ...form, tags: form.tags.filter((_, i) => i !== idx) })
  }

  return (
    <div className="space-y-8 text-left animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent">
            Question Bank Reference Library
          </h1>
          <p className="text-sm text-sand-400 mt-1">
            Store and manage reusable exam questions, textbook notes, and variations.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="btn-primary flex items-center gap-1.5 text-xs font-semibold px-4 py-2.5 shadow-lg transition"
        >
          <Plus size={15} />
          Create Question
        </button>
      </div>

      {/* FILTER & SEARCH */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-3 rounded-xl flex items-center gap-2">
          <Search size={16} className="text-sand-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search keywords or tags..."
            className="bg-transparent border-none text-xs text-white placeholder-slate-500 outline-none w-full"
          />
        </GlassCard>

        <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-3 rounded-xl">
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="bg-transparent border-none text-xs text-foreground-lighter w-full outline-none"
          >
            <option value="">All Subject Categories</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id} className="bg-background text-foreground-lighter">
                {sub.name}
              </option>
            ))}
          </select>
        </GlassCard>
      </div>

      {/* QUESTION BANK LIST */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={36} className="animate-spin text-foreground-500" />
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <GlassCard key={item.id} className="p-5 border border-white/[0.06] bg-brand-surface/30 rounded-xl space-y-4 hover:border-primary/20 transition">
              <div className="flex justify-between items-start gap-4">
                <div className="space-y-2">
                  <h3 className="font-semibold text-white text-base">{item.question_text}</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.map((tag, tIdx) => (
                      <span key={tIdx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-card text-foreground-lighter border border-foreground-light/50">
                        <Tag size={9} /> {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex gap-1.5">
                  <button
                    onClick={() => openEditModal(item)}
                    className="p-1.5 rounded hover:bg-card text-foreground-muted hover:text-white"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded hover:bg-card text-foreground-muted hover:text-red-400"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1 border-t border-white/[0.03]">
                <div className="space-y-1 p-2.5 rounded bg-black/25">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-foreground-dim block">Baseline answer</span>
                  <p className="text-foreground-lighter italic">{item.reference_answer}</p>
                </div>
                {item.reference_notes_text && (
                  <div className="space-y-1 p-2.5 rounded bg-black/25">
                    <span className="text-[9px] uppercase tracking-wider font-bold text-foreground-dim block">Teacher Notes</span>
                    <p className="text-foreground-muted">{item.reference_notes_text}</p>
                  </div>
                )}
              </div>
            </GlassCard>
          ))}

          {items.length === 0 && (
            <GlassCard className="text-center py-16 border border-dashed border-white/[0.08]">
              <Bookmark size={48} className="mx-auto mb-4 text-sand-500 opacity-40" />
              <h3 className="font-semibold text-sand-200">Question Bank is empty</h3>
              <p className="text-xs text-sand-500 mt-1 max-w-sm mx-auto">
                Create new reusable items or add them from your existing exam blueprint details.
              </p>
            </GlassCard>
          )}
        </div>
      )}

      {/* ADD/EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-2xl bg-background border border-foreground-light rounded-2xl p-6 space-y-6 text-left max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center border-b border-foreground-light pb-3">
              <h3 className="font-display font-semibold text-white text-lg">
                {editingItem ? 'Edit Question Bank Item' : 'Create New Bank Item'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-foreground-muted hover:text-white">
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-1.5">Question Text *</label>
                <textarea
                  rows={2}
                  required
                  value={form.question_text}
                  onChange={(e) => setForm({ ...form, question_text: e.target.value })}
                  placeholder="Enter the exam question prompt..."
                  className="w-full bg-background border border-foreground-light rounded-lg p-2.5 text-sm text-foreground-lighter focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-1.5">Reference answer blueprint *</label>
                <textarea
                  rows={3}
                  required
                  value={form.reference_answer}
                  onChange={(e) => setForm({ ...form, reference_answer: e.target.value })}
                  placeholder="Enter baseline expected answer..."
                  className="w-full bg-background border border-foreground-light rounded-lg p-2.5 text-sm text-foreground-lighter focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-1.5">Additional Notes / Excerpts</label>
                <textarea
                  rows={2}
                  value={form.reference_notes_text}
                  onChange={(e) => setForm({ ...form, reference_notes_text: e.target.value })}
                  placeholder="Grading outlines, conceptual keywords, textbook summaries..."
                  className="w-full bg-background border border-foreground-light rounded-lg p-2.5 text-sm text-foreground-lighter focus:outline-none focus:border-primary"
                />
              </div>

              {/* Variations */}
              <div>
                <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-1.5">Acceptable variations</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newVariation}
                    onChange={(e) => setNewVariation(e.target.value)}
                    className="flex-1 bg-background border border-foreground-light rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
                    placeholder="Add synonym or alt solution..."
                  />
                  <button type="button" onClick={addVariation} className="px-3 bg-card text-foreground-lighter rounded-lg hover:bg-card text-xs">
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.acceptable_variations.map((v, i) => (
                    <span key={i} className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] bg-card text-foreground-lighter border border-foreground-light/55">
                      {v}
                      <button type="button" onClick={() => removeVariation(i)} className="text-foreground-dim hover:text-white">
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-1.5">Tags</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    className="flex-1 bg-background border border-foreground-light rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
                    placeholder="e.g. midterm, chapter1, difficulty:hard..."
                  />
                  <button type="button" onClick={addTag} className="px-3 bg-card text-foreground-lighter rounded-lg hover:bg-card text-xs">
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.tags.map((t, i) => (
                    <span key={i} className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] bg-card text-foreground-lighter border border-foreground-light/55">
                      {t}
                      <button type="button" onClick={() => removeTag(i)} className="text-foreground-dim hover:text-white">
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-foreground-light pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-card hover:bg-card text-foreground-lighter rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary flex items-center gap-1.5 text-xs font-semibold px-4 py-2"
                >
                  {saving && <Loader2 size={13} className="animate-spin" />}
                  Save to Library
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}




