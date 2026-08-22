import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '../../services/api'
import GlassCard from '../../components/ui/GlassCard'
import { 
  Trophy, 
  HelpCircle, 
  CheckCircle, 
  AlertCircle, 
  ArrowRight, 
  Loader2,
  Sparkles
} from 'lucide-react'

interface Question {
  question: string
  options: string[]
}

interface QuizData {
  quiz_id: string
  subject_id: string
  weak_topic: string
  questions: Question[]
}

export default function AdaptiveQuizzes() {
  const [quiz, setQuiz] = useState<QuizData | null>(null)
  const [loading, setLoading] = useState(false)
  const [userAnswers, setUserAnswers] = useState<number[]>([])
  const [quizCompleted, setQuizCompleted] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [submitting, setSubmitting] = useState(false)
  const [xp, setXp] = useState(120) // Simulated baseline XP

  // Proctored browser emulator states
  const [proctorWarnings, setProctorWarnings] = useState(0)

  useEffect(() => {
    if (!quiz || quizCompleted) return

    const handleBlur = () => {
      setProctorWarnings(prev => {
        const next = prev + 1
        alert(`🚨 Lock-down Browser Warning: Tab switch detected! (Violation ${next}/3). Window switching is forbidden.`)
        return next
      })
    }

    window.addEventListener('blur', handleBlur)
    return () => window.removeEventListener('blur', handleBlur)
  }, [quiz, quizCompleted])

  const generateQuiz = async () => {
    try {
      setLoading(true)
      setQuizCompleted(false)
      setResult(null)
      setUserAnswers([])
      const res = await api.get('/api/student/adaptive-quizzes')
      setQuiz(res.data)
    } catch (err) {
      console.error('Failed to generate adaptive quiz', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!quiz) return
    try {
      setSubmitting(true)
      const res = await api.post(`/api/student/adaptive-quizzes/${quiz.quiz_id}/submit`, {
        answers: userAnswers
      })
      setResult(res.data)
      setQuizCompleted(true)
      setXp(prev => prev + res.data.xp_earned)
    } catch (err) {
      alert('Failed to submit quiz.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    const nextAnswers = [...userAnswers]
    nextAnswers[qIdx] = optIdx
    setUserAnswers(nextAnswers)
  }

  return (
    <div className="space-y-8 text-left max-w-4xl mx-auto p-4 md:p-6 text-foreground">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/[0.04] pb-5">
        <div>
          <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent flex items-center gap-2">
            <Sparkles className="text-violet-400" /> Gamified Adaptive Quizzes
          </h1>
          <p className="text-xs text-foreground-muted mt-1">
            Test and strengthen concepts where you scored low in sessional exams.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-indigo-500/10 border border-indigo-500/20 p-3 rounded-2xl">
          <Trophy className="text-amber-400" size={24} />
          <div>
            <span className="text-[9px] uppercase font-bold text-foreground-muted">Total Revision XP</span>
            <span className="block font-black text-white text-lg">{xp} XP</span>
          </div>
        </div>
      </div>

      {!quiz && !loading && (
        <div className="text-center py-16 bg-white/[0.01] border border-dashed border-white/[0.06] rounded-3xl space-y-4">
          <HelpCircle size={48} className="mx-auto text-foreground-darker animate-pulse" />
          <h3 className="font-bold text-white text-lg">Strengthen Your Foundations</h3>
          <p className="text-xs text-foreground-muted max-w-md mx-auto">
            Our AI analysis engine scans your cumulative performance and builds 5 customized revision questions matching your weakest topic areas.
          </p>
          <button 
            onClick={generateQuiz}
            className="btn-primary py-2.5 px-6 font-bold text-xs"
          >
            Generate Adaptive Quiz
          </button>
        </div>
      )}

      {loading && (
        <div className="flex flex-col justify-center items-center py-20 space-y-3">
          <Loader2 className="animate-spin text-indigo-400" size={32} />
          <span className="text-xs text-foreground-muted">AI is analyzing performance and constructing question sheets...</span>
        </div>
      )}

      {quiz && !loading && (
        <div className="space-y-6">
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex items-center justify-between text-xs mb-4">
            <span className="font-bold flex items-center gap-1.5 animate-pulse uppercase tracking-wider">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              LOCK-DOWN PROCTORED ACTIVE
            </span>
            <span className="font-mono font-bold">Warnings: {proctorWarnings} / 3</span>
          </div>

          <div className="flex justify-between items-center bg-white/[0.02] border border-white/[0.04] p-4 rounded-2xl text-xs">
            <div>
              <span className="text-[10px] text-foreground-light font-bold uppercase tracking-wider block">Target Subject</span>
              <span className="font-bold text-white text-sm">{quiz.subject_id}</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-foreground-light font-bold uppercase tracking-wider block">Weakness Focus Area</span>
              <span className="font-bold text-indigo-400 text-sm">{quiz.weak_topic}</span>
            </div>
          </div>

          <div className="space-y-6">
            {quiz.questions.map((q, qIdx) => (
              <GlassCard key={qIdx} className="p-6 border border-white/[0.04] space-y-4">
                <h4 className="font-bold text-sm text-white">Q{qIdx + 1}. {q.question}</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {q.options.map((opt, optIdx) => {
                    const selected = userAnswers[qIdx] === optIdx
                    return (
                      <button
                        key={optIdx}
                        onClick={() => !quizCompleted && handleSelectOption(qIdx, optIdx)}
                        disabled={quizCompleted}
                        className={`p-3 rounded-xl border text-xs font-semibold text-left transition duration-200 ${
                          selected
                            ? 'bg-indigo-600/20 border-indigo-500 text-white'
                            : 'bg-white/[0.01] border-white/[0.06] text-foreground-muted hover:bg-white/[0.03] hover:text-white'
                        }`}
                      >
                        {opt}
                      </button>
                    )
                  })}
                </div>
              </GlassCard>
            ))}
          </div>

          {!quizCompleted ? (
            <div className="flex justify-end gap-3 pt-4">
              <button onClick={generateQuiz} className="px-4 py-2 border border-white/[0.08] hover:bg-white/[0.02] text-xs font-semibold rounded-xl text-foreground-lighter">
                Cancel
              </button>
              <button 
                onClick={handleSubmit}
                disabled={submitting || userAnswers.length < quiz.questions.length}
                className="btn-primary px-6 py-2.5 text-xs font-bold flex items-center gap-1.5"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : 'Submit & Check Answers'}
              </button>
            </div>
          ) : result && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-3xl flex flex-col sm:flex-row justify-between items-center gap-4 text-center sm:text-left">
              <div className="space-y-1">
                <h4 className="font-bold text-white flex items-center gap-1.5 justify-center sm:justify-start">
                  <CheckCircle className="text-emerald-400" size={18} /> Revision Session Complete!
                </h4>
                <p className="text-xs text-foreground-muted">
                  You scored <span className="text-white font-bold">{result.score_obtained} / {result.total_questions}</span> correct and earned <span className="text-emerald-400 font-bold">+{result.xp_earned} XP</span>.
                </p>
              </div>
              <button onClick={generateQuiz} className="btn-primary py-2 px-5 text-xs font-bold">
                Start New Session
              </button>
            </motion.div>
          )}
        </div>
      )}
    </div>
  )
}




