import React, { useState } from 'react';
import { FileUp, FileText, Settings, Loader2, Download, Save, CheckCircle2 } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';

export default function QuestionGenerator() {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [bilingual, setBilingual] = useState(false);
  const [generatedQuestions, setGeneratedQuestions] = useState<any[]>([]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleGenerate = () => {
    if (!file) return;
    setIsGenerating(true);
    console.log("Mock API Payload:", { file: file.name, bilingual: bilingual });
    // Simulate generation delay
    setTimeout(() => {
      setIsGenerating(false);
      setGeneratedQuestions([
        { id: 1, type: 'MCQ', text: 'Explain the primary function of the circulatory system.', options: ['Digestion', 'Blood transport', 'Respiration', 'Thinking'], answer: 'Blood transport' },
        { id: 2, type: 'Short Answer', text: 'Define photosynthesis in your own words.', answer: 'The process by which green plants and some other organisms use sunlight to synthesize foods from carbon dioxide and water.' },
        { id: 3, type: 'MCQ', text: 'Which planet is known as the Red Planet?', options: ['Earth', 'Mars', 'Jupiter', 'Venus'], answer: 'Mars' },
      ]);
    }, 3000);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-orange-400 to-rose-400">
            AI Question Generator
          </h1>
          <p className="text-white/60 mt-1">Upload syllabus to generate a 50-question test bank instantly.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard className="md:col-span-1 p-6 space-y-6 h-fit">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-orange-400" />
            Configuration
          </h3>
          
          <div 
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${isDragging ? 'border-orange-500 bg-orange-500/10' : 'border-white/20 hover:border-white/40 bg-white/5'}`}
          >
            <input type="file" id="syllabus-upload" className="hidden" onChange={(e) => e.target.files && setFile(e.target.files[0])} accept=".pdf,.doc,.docx" />
            <label htmlFor="syllabus-upload" className="cursor-pointer flex flex-col items-center">
              {file ? (
                <FileText className="w-10 h-10 text-orange-400 mb-3" />
              ) : (
                <FileUp className="w-10 h-10 text-white/40 mb-3" />
              )}
              <span className="text-white/80 font-medium">{file ? file.name : 'Drop Syllabus PDF here'}</span>
              <span className="text-white/40 text-sm mt-1">{file ? 'Click to replace' : 'or click to browse'}</span>
            </label>
          </div>

          <div className="flex items-center gap-2 mb-4">
            <input 
              type="checkbox" 
              id="bilingual-mode" 
              checked={bilingual}
              onChange={(e) => setBilingual(e.target.checked)}
              className="w-4 h-4 accent-orange-500 cursor-pointer"
            />
            <label htmlFor="bilingual-mode" className="text-sm text-white/80 cursor-pointer">Bilingual (English + Hindi)</label>
          </div>

          <button
            onClick={handleGenerate}
            disabled={!file || isGenerating}
            className="w-full py-3 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium flex items-center justify-center gap-2 transition-colors"
          >
            {isGenerating ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Settings className="w-5 h-5" />
            )}
            {isGenerating ? 'Generating Test Bank...' : 'Generate Questions'}
          </button>
        </GlassCard>

        <GlassCard className="md:col-span-2 p-6">
          <div className="flex flex-col h-full min-h-[400px]">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-400" />
                Generated Test Bank
              </h3>
              {generatedQuestions.length > 0 && (
                <div className="flex gap-2">
                  <button className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Export PDF
                  </button>
                  <button className="px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 text-sm font-medium transition-colors flex items-center gap-2 border border-blue-500/30">
                    <Save className="w-4 h-4" />
                    Save Blueprint
                  </button>
                </div>
              )}
            </div>

            {generatedQuestions.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-white/40">
                <FileText className="w-16 h-16 mb-4 opacity-20" />
                <p>Upload a syllabus and generate to see questions here.</p>
              </div>
            ) : (
              <div className="space-y-4 overflow-y-auto pr-2">
                {generatedQuestions.map((q, i) => (
                  <div key={q.id} className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-xs font-semibold px-2 py-1 rounded bg-white/10 text-white/60">
                        {q.type}
                      </span>
                      <CheckCircle2 className="w-4 h-4 text-green-400" />
                    </div>
                    <p className="text-white/90 font-medium mb-3">{i + 1}. {q.text}</p>
                    
                    {q.options && (
                      <div className="grid grid-cols-2 gap-2 mb-3">
                        {q.options.map((opt: string, j: number) => (
                          <div key={j} className={`px-3 py-2 rounded-lg text-sm ${opt === q.answer ? 'bg-green-500/20 border-green-500/30 text-green-300' : 'bg-black/20 border-white/5 text-white/60'} border`}>
                            {String.fromCharCode(65 + j)}. {opt}
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {q.type === 'Short Answer' && (
                      <div className="p-3 rounded-lg bg-black/20 border border-white/5 text-sm text-white/60 italic">
                        Sample Answer: {q.answer}
                      </div>
                    )}
                  </div>
                ))}
                <div className="text-center pt-4">
                  <p className="text-white/40 text-sm">+ 47 more questions generated...</p>
                </div>
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}




