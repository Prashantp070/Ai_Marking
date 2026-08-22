import React, { useState } from 'react';
import { Rotate3D, ScanLine, Maximize2, Layers } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';

export default function ARExamViewer() {
  const [activeLayer, setActiveLayer] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
            AR/VR Exam Viewer
          </h1>
          <p className="text-white/60 mt-1">Interactive 3D model examination</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 transition-colors border border-white/10">
            <Maximize2 className="w-4 h-4" />
            <span>Fullscreen AR</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <GlassCard className="lg:col-span-3 p-1">
          <div className="relative aspect-video rounded-xl overflow-hidden bg-black flex items-center justify-center border border-white/5 group">
            {/* Mock 3D Viewport Background */}
            <div className="absolute inset-0 opacity-20" style={{
              backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
              transform: 'perspective(500px) rotateX(60deg)',
              transformOrigin: 'bottom'
            }}></div>
            
            {/* Mock 3D Model placeholder */}
            <div className="relative z-10 w-64 h-64 bg-gradient-to-br from-red-500/20 to-blue-500/20 rounded-full blur-xl animate-pulse"></div>
            <div className="absolute z-20 text-center flex flex-col items-center">
              <Rotate3D className="w-16 h-16 text-white/50 mb-4 drop-shadow-lg" />
              <h2 className="text-2xl font-bold text-white tracking-widest uppercase">3D Human Heart</h2>
              <p className="text-white/60 mt-2">Interactive Model Loading...</p>
            </div>

            {activeLayer && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-6 py-2 rounded-full bg-blue-500/20 border border-blue-500/40 text-blue-300 font-medium backdrop-blur-md">
                Highlighting: {activeLayer}
              </div>
            )}
          </div>
        </GlassCard>

        <div className="space-y-6">
          <GlassCard className="p-5">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-400" />
              Tasks & Controls
            </h3>
            <div className="space-y-3">
              <button 
                onClick={() => setActiveLayer('Left Atrium')}
                className="w-full text-left px-4 py-3 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 transition-colors border border-white/10 flex items-center justify-between"
              >
                <span>Identify Left Atrium</span>
                <ScanLine className="w-4 h-4 text-white/40" />
              </button>
              <button 
                onClick={() => setActiveLayer('Aorta')}
                className="w-full text-left px-4 py-3 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 transition-colors border border-white/10 flex items-center justify-between"
              >
                <span>Identify Aorta</span>
                <ScanLine className="w-4 h-4 text-white/40" />
              </button>
              <div className="h-px w-full bg-white/10 my-4"></div>
              <div className="grid grid-cols-2 gap-2">
                <button className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 transition-colors border border-white/10 text-center text-sm">
                  Rotate X
                </button>
                <button className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 transition-colors border border-white/10 text-center text-sm">
                  Rotate Y
                </button>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}




