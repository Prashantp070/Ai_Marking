import { useState, useEffect, useRef } from 'react'
import { api } from '../services/api'
import {
  Send,
  Loader2,
  X,
  MessageSquare
} from 'lucide-react'

interface Message {
  role: 'student' | 'ai'
  message_text: string
  timestamp: string
}

interface EvaluationClarificationChatProps {
  evaluationId: string
  questionNumber: number
  onClose: () => void
}

export default function EvaluationClarificationChat({
  evaluationId,
  questionNumber,
  onClose
}: EvaluationClarificationChatProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [sending, setSending] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  // Sketchpad states
  const [showCanvas, setShowCanvas] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [isDrawing, setIsDrawing] = useState(false)

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.strokeStyle = '#818cf8' // Indigo-400
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    const rect = canvas.getBoundingClientRect()
    ctx.beginPath()
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top)
    setIsDrawing(true)
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top)
    ctx.stroke()
  }

  const stopDrawing = () => {
    setIsDrawing(false)
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  useEffect(() => {
    loadChat()
  }, [evaluationId, questionNumber])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages])

  const loadChat = async () => {
    try {
      setLoading(true)
      const res = await api.get(
        `/api/student/evaluations/${evaluationId}/questions/${questionNumber}/clarify`
      )
      setMessages(res.data)
    } catch (err) {
      console.error('Failed to load chat history', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim() && !showCanvas) return
    if (sending) return
    try {
      setSending(true)
      let userText = query.trim()
      if (showCanvas && canvasRef.current) {
        userText += "\n[Attached handwritten formula/proof sketch]"
      }
      
      setQuery('')
      clearCanvas()
      setShowCanvas(false)
      
      // Optimistically add student message
      setMessages(prev => [
        ...prev,
        { role: 'student', message_text: userText, timestamp: new Date().toISOString() }
      ])

      const res = await api.post(
        `/api/student/evaluations/${evaluationId}/questions/${questionNumber}/clarify`,
        { message: userText }
      )
      
      // Add AI reply
      setMessages(prev => [
        ...prev,
        { role: 'ai', message_text: res.data.reply, timestamp: new Date().toISOString() }
      ])
    } catch (err) {
      console.error('Failed to send clarification request', err)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex flex-col h-[400px] border border-white/[0.08] bg-[#0E0E12]/95 backdrop-blur rounded-2xl overflow-hidden text-foreground shadow-2xl">
      {/* Header */}
      <div className="flex justify-between items-center p-3.5 border-b border-white/[0.06] bg-white/[0.01]">
        <div className="flex items-center gap-2">
          <MessageSquare className="text-indigo-400" size={15} />
          <h4 className="font-bold text-xs">AI Clarification Chat — Q{questionNumber}</h4>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-[10px] text-foreground-muted cursor-pointer">
            <input type="checkbox" className="accent-indigo-500" onChange={(e) => console.log('Auto-translate:', e.target.checked)} />
            Auto-Translate
          </label>
          <button onClick={onClose} className="text-foreground-dim hover:text-white transition">
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Messages list */}
      <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="animate-spin text-indigo-400" size={20} />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col justify-center items-center h-full text-foreground-dim text-center p-4">
            <MessageSquare className="mb-2 text-foreground-darker" size={24} />
            <p className="text-[10px]">Ask the AI questions about how your answer was graded or why marks were deducted.</p>
          </div>
        ) : (
          messages.map((m, idx) => {
            const isStudent = m.role === 'student'
            return (
              <div
                key={idx}
                className={`flex ${isStudent ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                    isStudent
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : 'bg-white/[0.04] border border-white/[0.06] text-foreground-light rounded-tl-none'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.message_text}</p>
                  <span className="text-[8px] text-foreground-dim block mt-1 text-right">
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Canvas board */}
      {showCanvas && (
        <div className="p-2 border-t border-white/[0.04] bg-background/50 space-y-2">
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-foreground-muted font-bold">Draw Formula Scratchpad</span>
            <button type="button" onClick={clearCanvas} className="text-rose-450 hover:underline">Clear Canvas</button>
          </div>
          <canvas
            ref={canvasRef}
            width={360}
            height={100}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            className="w-full bg-[#111317] border border-white/[0.06] rounded-xl cursor-crosshair h-[100px]"
          />
        </div>
      )}

      {/* Input box */}
      <form onSubmit={handleSend} className="p-2 border-t border-white/[0.05] bg-black/10 flex gap-2 items-center">
        <button
          type="button"
          onClick={() => setShowCanvas(!showCanvas)}
          className={`p-2 rounded-xl border transition ${showCanvas ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-white/[0.02] border-white/[0.06] text-foreground-muted hover:text-white'}`}
          title="Toggle Drawing Canvas"
          aria-label="Toggle Drawing Canvas"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        </button>

        <input
          type="text"
          placeholder={sending ? 'AI is thinking...' : 'Ask for clarification...'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={sending}
          className="input-field flex-1 text-xs py-1.5 px-3"
        />
        <button
          type="submit"
          disabled={sending || (!query.trim() && !showCanvas)}
          className="btn-primary p-2 flex justify-center items-center rounded-xl"
        >
          {sending ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <Send size={13} />
          )}
        </button>
      </form>
    </div>
  )
}




