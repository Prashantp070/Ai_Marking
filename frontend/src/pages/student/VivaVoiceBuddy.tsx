import React, { useState } from 'react';
import { Mic, Loader2, Send } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import { motion, AnimatePresence } from 'framer-motion';

export default function VivaVoiceBuddy() {
  const [status, setStatus] = useState<'idle' | 'listening' | 'processing'>('idle');
  const [messages, setMessages] = useState<{ role: 'ai' | 'user'; text: string; grade?: string }[]>([
    { role: 'ai', text: 'Hello! I am your AI Viva Buddy. Please explain the theory of relativity.' }
  ]);

  const handleMicClick = () => {
    if (status !== 'idle') return;
    setStatus('listening');
    
    // Simulate speaking and processing
    setTimeout(() => {
      setStatus('processing');
      setTimeout(() => {
        setMessages(prev => [
          ...prev, 
          { role: 'user', text: "The theory of relativity, developed by Albert Einstein, encompasses two interrelated theories: special relativity and general relativity. Special relativity applies to all physical phenomena in the absence of gravity." },
          { role: 'ai', text: "Good explanation! You correctly identified the two parts and the basic premise of special relativity.", grade: "9.5/10" }
        ]);
        setStatus('idle');
      }, 2000);
    }, 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-emerald-400">
          Viva Voice Buddy
        </h1>
        <p className="text-white/60 mt-2">Interactive AI-powered oral examinations.</p>
      </div>

      <GlassCard className="p-6 h-[500px] flex flex-col">
        <div className="flex-1 overflow-y-auto space-y-4 mb-6 pr-2">
          <AnimatePresence>
            {messages.map((msg, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div className={`max-w-[80%] p-4 rounded-2xl ${msg.role === 'user' ? 'bg-blue-500/20 border border-blue-500/30 text-blue-100 rounded-tr-none' : 'bg-white/5 border border-white/10 text-white/90 rounded-tl-none'}`}>
                  <p>{msg.text}</p>
                </div>
                {msg.grade && (
                  <span className="mt-1 text-xs font-semibold text-green-400 bg-green-400/10 px-2 py-1 rounded-md border border-green-400/20">
                    Grade: {msg.grade}
                  </span>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className="flex flex-col items-center justify-center pt-4 border-t border-white/10">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleMicClick}
            disabled={status !== 'idle'}
            className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${status === 'idle' ? 'bg-blue-500 hover:bg-blue-600 shadow-[0_0_30px_rgba(59,130,246,0.3)]' : status === 'listening' ? 'bg-red-500 animate-pulse shadow-[0_0_30px_rgba(239,68,68,0.5)]' : 'bg-amber-500'}`}
          >
            {status === 'processing' ? (
              <Loader2 className="w-8 h-8 text-white animate-spin" />
            ) : (
              <Mic className={`w-8 h-8 text-white ${status === 'listening' ? 'animate-bounce' : ''}`} />
            )}
          </motion.button>
          <p className="text-white/50 mt-4 font-medium uppercase tracking-wider text-sm">
            {status === 'idle' ? 'Tap to Answer' : status === 'listening' ? 'Listening...' : 'Processing...'}
          </p>
        </div>
      </GlassCard>
    </div>
  );
}




