import React, { useState, useEffect, useRef } from 'react';
import { Camera, Eye, UserCheck, AlertTriangle } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';

export default function OnlineExamProctoring() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isWarning, setIsWarning] = useState(false);

  useEffect(() => {
    // Mock warning trigger
    const interval = setInterval(() => {
      setIsWarning(prev => !prev);
    }, 10000); // toggle warning every 10 seconds for demo

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: true })
        .then((stream) => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch(err => {
          console.error("Error accessing camera: ", err);
        });
    }

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
          Online Exam Proctoring
        </h1>
        <div className="flex gap-4">
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 text-green-400 border border-green-500/20">
            <Eye className="w-4 h-4" />
            <span className="text-sm font-medium">Eye Tracking: Active</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <UserCheck className="w-4 h-4" />
            <span className="text-sm font-medium">Faces Detected: 1</span>
          </div>
        </div>
      </div>

      {isWarning && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 animate-pulse">
          <AlertTriangle className="w-6 h-6" />
          <p className="font-semibold">Warning: Please keep your eyes on the screen!</p>
        </div>
      )}

      <GlassCard className="p-1">
        <div className="relative aspect-video bg-gray-900 rounded-xl overflow-hidden flex items-center justify-center border border-white/5">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          {!videoRef.current?.srcObject && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white/50">
              <Camera className="w-16 h-16 mb-4 opacity-50" />
              <p>Camera feed not available. Mocking webcam...</p>
            </div>
          )}
        </div>
      </GlassCard>

      <GlassCard className="p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Exam Questions</h2>
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <p className="text-white/80">1. What is the powerhouse of the cell?</p>
            <div className="mt-4 space-y-2">
              {['Nucleus', 'Mitochondria', 'Ribosome', 'Endoplasmic Reticulum'].map((opt, i) => (
                <label key={i} className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 cursor-pointer transition-colors border border-transparent hover:border-white/10">
                  <input type="radio" name="q1" className="bg-transparent border-white/20 text-blue-500 focus:ring-blue-500" />
                  <span className="text-white/70">{opt}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}




