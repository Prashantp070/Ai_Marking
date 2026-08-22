import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import GlassCard from './GlassCard'
import { Sparkles, HelpCircle, X, ChevronRight, ChevronLeft, Check } from 'lucide-react'

interface TourStep {
  title: string
  content: string
}

interface OnboardingTourProps {
  role: 'admin' | 'teacher' | 'student' | 'parent'
  onClose: () => void
}

export default function OnboardingTour({ role, onClose }: OnboardingTourProps) {
  const [stepIdx, setStepIdx] = useState(0)

  const adminSteps: TourStep[] = [
    {
      title: 'Welcome to the Administrator Command Center 🎓',
      content: 'Onboard and manage teacher profiles, subject catalogs, class rosters, and department configurations in one unified panel.'
    },
    {
      title: "Dean's Grading Overrides Audit 🕵️",
      content: 'Identify manual score overrides set by teachers that deviate significantly from AI evaluation metrics to maintain academic rigor.'
    },
    {
      title: 'Module Toggle Center ⚙️',
      content: 'Configure advanced modules (such as Peer Grading, Adaptive Quizzes, and Parent Access) dynamically to fit your institution\'s size.'
    }
  ]

  const teacherSteps: TourStep[] = [
    {
      title: 'Welcome to the Teacher Dashboard 📝',
      content: 'Manage sessional exams, create answer sheets, and review final marks rosters in real-time.'
    },
    {
      title: 'AI Evaluation Engine 🤖',
      content: 'Upload ZIP batches of PDF or image student sheets. The system extracts texts, flags similarity metrics, and scores rubrics using Gemini or Groq.'
    },
    {
      title: 'AI Exam Blueprint Generator 🎯',
      content: 'Specify syllabus topics and difficulty targets (Easy/Medium/Hard) to automatically compile balanced test blueprints.'
    },
    {
      title: 'Double-Blind Peer Grading moderation 👥',
      content: 'Track anonymous peer evaluations completed by students and override marks with final teacher authority scores.'
    }
  ]

  const studentSteps: TourStep[] = [
    {
      title: 'Welcome to your Student Space ⚡',
      content: 'Track your assignments, download verifiable term grade sheets, and request AI grading clarifications.'
    },
    {
      title: 'AI study Counselor Maps 🗺️',
      content: 'Whenever you score below 60% on a subject, click "View AI Remedial Plan" on your report card to get a weekly personalized study planner.'
    },
    {
      title: 'Adaptive Revision Quizzes 🎮',
      content: 'Generate practice multiple-choice questions targeting your weakest subjects to review concepts and earn XP points.'
    },
    {
      title: 'Peer Evaluation Assignments 👥',
      content: 'Grade classmate submissions anonymously under double-blind safeguards to improve academic peer feedback.'
    }
  ]

  const parentSteps: TourStep[] = [
    {
      title: 'Welcome to the Parent Oversight Portal 👪',
      content: 'Review verified report cards, grading metrics, and homework completion status for your student.'
    },
    {
      title: 'Verified Transcript Records 🔒',
      content: 'Download officially signed transcript documents, verified cryptographically by the portal registry.'
    }
  ]

  const steps = 
    role === 'admin' ? adminSteps :
    role === 'teacher' ? teacherSteps :
    role === 'student' ? studentSteps :
    parentSteps

  // Keyboard navigation listener (Arrow keys & Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        handleNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        handlePrev()
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [stepIdx, steps])

  const handleNext = () => {
    if (stepIdx < steps.length - 1) {
      setStepIdx(prev => prev + 1)
    } else {
      onClose()
    }
  }

  const handlePrev = () => {
    if (stepIdx > 0) {
      setStepIdx(prev => prev - 1)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-label="Onboarding Tour">
      <AnimatePresence mode="wait">
        <motion.div
          key={stepIdx}
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -15 }}
          transition={{ duration: 0.25 }}
          className="max-w-md w-full focus-visible:outline-none"
          tabIndex={0}
        >
          <GlassCard className="p-6 border border-primary/25 bg-background/80 text-left space-y-6 relative shadow-2xl">
            {/* Close trigger button */}
            <button 
              onClick={onClose} 
              className="absolute top-4 right-4 p-1.5 rounded-lg text-foreground-dim hover:text-foreground-light hover:bg-white/[0.04] transition"
              aria-label="Skip Tour"
            >
              <X size={15} />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary-dark/10 border border-primary/20 text-foreground-400 rounded-xl">
                <Sparkles size={20} className="animate-pulse" />
              </div>
              <div>
                <span className="text-[9px] font-bold text-foreground-dim uppercase tracking-widest block">Guide Tour {stepIdx + 1} of {steps.length}</span>
                <h3 className="font-bold text-white text-sm mt-0.5">{steps[stepIdx].title}</h3>
              </div>
            </div>

            <p className="text-xs text-foreground-muted leading-relaxed font-medium">
              {steps[stepIdx].content}
            </p>

            <div className="text-[10px] text-foreground-dim font-medium flex items-center gap-1">
              <HelpCircle size={10} /> Keyboard tip: Use <kbd className="bg-background px-1 py-0.5 rounded border border-foreground-light text-foreground-muted">←</kbd> <kbd className="bg-background px-1 py-0.5 rounded border border-foreground-light text-foreground-muted">→</kbd> arrows to navigate, <kbd className="bg-background px-1 py-0.5 rounded border border-foreground-light text-foreground-muted">Esc</kbd> to skip.
            </div>

            {/* Stepper details */}
            <div className="flex justify-between items-center pt-4 border-t border-white/[0.04]">
              {/* Dots */}
              <div className="flex gap-1.5">
                {steps.map((_, i) => (
                  <div 
                    key={i} 
                    className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${i === stepIdx ? 'bg-primary-400 w-3' : 'bg-card'}`} 
                  />
                ))}
              </div>

              {/* Controls */}
              <div className="flex gap-2 text-xs font-bold">
                <button 
                  onClick={handlePrev} 
                  disabled={stepIdx === 0}
                  className={`px-3 py-1.5 rounded-xl border border-foreground-light flex items-center gap-1 hover:bg-background transition ${
                    stepIdx === 0 ? 'opacity-40 cursor-not-allowed' : 'text-foreground-light'
                  }`}
                  aria-label="Previous Step"
                >
                  <ChevronLeft size={13} /> Back
                </button>
                <button 
                  onClick={handleNext}
                  className="px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-dark text-white flex items-center gap-1 transition shadow-lg shadow-primary-600/10 focus-visible:ring-2 focus-visible:ring-primary-400"
                  aria-label={stepIdx === steps.length - 1 ? 'Finish Tour' : 'Next Step'}
                >
                  {stepIdx === steps.length - 1 ? (
                    <>Finish <Check size={13} /></>
                  ) : (
                    <>Next <ChevronRight size={13} /></>
                  )}
                </button>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}




