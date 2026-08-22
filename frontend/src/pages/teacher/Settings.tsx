import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { mockDb } from '../../services/mockData'
import GlassCard from '../../components/ui/GlassCard'
import {
  Settings as SettingsIcon,
  Cpu,
  Sliders,
  Bell,
  Save,
  CheckCircle,
  Shield,
  Loader2
} from 'lucide-react'

export default function Settings() {
  const [config, setConfig] = useState({
    minSimilarity: 0.6,
    defaultModel: 'gemini-1.5-pro',
    autoApproveThreshold: 0.85,
    gradingRubric: 'detailed',
    notificationsEnabled: true
  })
  
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    // Load config from mockDb
    setConfig(mockDb.settings)
  }, [])

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    
    setTimeout(() => {
      mockDb.settings = config
      // save
      localStorage.setItem('mock_settings', JSON.stringify(config))
      setSaving(false)
      setSaved(true)
      
      // Clear saved notice
      setTimeout(() => setSaved(false), 2000)
    }, 800)
  }

  return (
    <div className="space-y-8 text-left max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="font-semibold text-2xl md:text-3xl bg-gradient-to-r from-white to-sand-400 bg-clip-text text-transparent">
          System Settings
        </h1>
        <p className="text-sm text-sand-400 mt-1">
          Adjust LLM threshold values, models selection pipelines, and grading constraints.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* SECTION 1: AI MODEL PREFERENCES */}
        <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-6 rounded-2xl space-y-5">
          <h3 className="font-semibold text-sm text-sand-200 flex items-center gap-2">
            <Cpu size={16} className="text-foreground-400" />
            Model & Provider Pipelines
          </h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-sand-400 uppercase tracking-wider">Active Evaluator Model</label>
              <select
                value={config.defaultModel}
                onChange={(e) => setConfig({ ...config, defaultModel: e.target.value })}
                className="input-field text-sm"
              >
                <option value="gemini-1.5-pro">Gemini 1.5 Pro (Recommended)</option>
                <option value="gemini-1.5-flash">Gemini 1.5 Flash (OCR Optimized)</option>
                <option value="gpt-4o">GPT-4o (Strict Matcher)</option>
                <option value="claude-3-sonnet">Claude 3.5 Sonnet (Comprehensive Detail)</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-sand-400 uppercase tracking-wider">Grading Rubric Complexity</label>
              <select
                value={config.gradingRubric}
                onChange={(e) => setConfig({ ...config, gradingRubric: e.target.value })}
                className="input-field text-sm"
              >
                <option value="simple">Keyword Frequency match (Fastest)</option>
                <option value="detailed">Detailed Rubric outline match (Standard)</option>
                <option value="strict">Strict logical implication checks (Deep Reasoning)</option>
              </select>
            </div>
          </div>
        </GlassCard>

        {/* SECTION 2: EVALUATION SLIDERS */}
        <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-6 rounded-2xl space-y-5">
          <h3 className="font-semibold text-sm text-sand-200 flex items-center gap-2">
            <Sliders size={16} className="text-foreground-400" />
            Similarity & Automation Margins
          </h3>
          
          <div className="space-y-6">
            {/* Slider 1 */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <label className="font-semibold text-sand-400 uppercase tracking-wider">Minimum Similarity Criteria</label>
                <span className="font-bold text-white">{(config.minSimilarity * 100).toFixed(0)}% Match</span>
              </div>
              <input
                type="range"
                min="0.3"
                max="0.9"
                step="0.05"
                value={config.minSimilarity}
                onChange={(e) => setConfig({ ...config, minSimilarity: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-white/[0.04] rounded-lg appearance-none cursor-pointer accent-primary-500"
              />
              <p className="text-[10px] text-sand-500 leading-normal">
                Answers scoring below this cosine similarity threshold will be flagged for teacher review.
              </p>
            </div>

            {/* Slider 2 */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <label className="font-semibold text-sand-400 uppercase tracking-wider">Auto-Approval Threshold</label>
                <span className="font-bold text-emerald-400">{(config.autoApproveThreshold * 100).toFixed(0)}% Match</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="0.95"
                step="0.05"
                value={config.autoApproveThreshold}
                onChange={(e) => setConfig({ ...config, autoApproveThreshold: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-white/[0.04] rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
              <p className="text-[10px] text-sand-500 leading-normal">
                Student solutions matching above this value are automatically saved without requiring overrides checks.
              </p>
            </div>
          </div>
        </GlassCard>

        {/* SECTION 3: SYSTEM NOTIFICATIONS */}
        <GlassCard className="border border-white/[0.06] bg-brand-surface/40 p-6 rounded-2xl space-y-5">
          <h3 className="font-semibold text-sm text-sand-200 flex items-center gap-2">
            <Bell size={16} className="text-foreground-400" />
            Alerts & Audits
          </h3>
          
          <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <div>
              <span className="text-xs font-semibold text-white block">Email notification reports</span>
              <span className="text-[10px] text-sand-500 block mt-0.5">Send distribution PDF outcomes to department head.</span>
            </div>
            
            {/* Toggle Switch */}
            <button
              type="button"
              onClick={() => setConfig({ ...config, notificationsEnabled: !config.notificationsEnabled })}
              className={`w-10 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-300 ${
                config.notificationsEnabled ? 'bg-primary-dark' : 'bg-white/10'
              }`}
              data-cursor="hover"
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${
                  config.notificationsEnabled ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </GlassCard>

        {/* Action Button */}
        <div className="flex justify-end gap-3">
          <AnimatePresence>
            {saved && (
              <motion.span
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="text-xs text-emerald-400 font-semibold flex items-center gap-1 self-center"
              >
                <CheckCircle size={14} /> Changes saved successfully
              </motion.span>
            )}
          </AnimatePresence>
          
          <button
            type="submit"
            disabled={saving}
            className="btn-primary py-2.5 px-6 text-xs font-semibold flex items-center gap-1.5"
            data-cursor="hover"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Save Configuration
          </button>
        </div>
      </form>
    </div>
  )
}




