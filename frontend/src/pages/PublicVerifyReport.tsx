import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../services/api'
import GlassCard from '../components/ui/GlassCard'
import {
  CheckCircle,
  AlertCircle,
  Loader2,
  Award,
  FileText,
  ShieldCheck
} from 'lucide-react'
import { motion } from 'framer-motion'

interface VerificationData {
  student_name_masked: string
  verified: boolean
  overall_percentage: number
  overall_result: string
}

export default function PublicVerifyReport() {
  const { hash } = useParams<{ hash: string }>()
  const [data, setData] = useState<VerificationData | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (hash) {
      verifyReport()
    }
  }, [hash])

  const verifyReport = async () => {
    try {
      setLoading(true)
      setErrorMsg('')
      const res = await api.get(`/api/student/public/verify-report/${hash}`)
      setData(res.data)
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to verify report card hash')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#060608] text-foreground flex flex-col justify-center items-center p-4">
      {loading ? (
        <div className="space-y-3 text-center">
          <Loader2 className="animate-spin text-indigo-400 mx-auto" size={36} />
          <p className="text-xs text-foreground-muted">Verifying transcript signature hash...</p>
        </div>
      ) : errorMsg ? (
        <GlassCard className="p-8 max-w-md w-full text-center border border-rose-500/20 bg-rose-950/5 space-y-4">
          <AlertCircle className="text-rose-400 mx-auto" size={40} />
          <div>
            <h3 className="font-bold text-lg text-white">Verification Failed</h3>
            <p className="text-xs text-foreground-muted mt-1">{errorMsg}</p>
          </div>
          <p className="text-[10px] text-foreground-dim">The scanned hash signature could not be verified by the academic portal.</p>
        </GlassCard>
      ) : data ? (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full"
        >
          <GlassCard className="p-6 border border-emerald-500/20 bg-emerald-950/5 text-left space-y-5">
            <div className="flex items-center gap-3 border-b border-white/[0.05] pb-4">
              <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
                <ShieldCheck size={24} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Record Validated</h2>
                <p className="text-[9px] text-emerald-400 font-semibold uppercase tracking-wider mt-0.5">Authenticity Confirmed</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-white/[0.02]">
                <span className="text-foreground-light font-semibold">Student Name (Masked):</span>
                <span className="text-white font-bold">{data.student_name_masked}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/[0.02]">
                <span className="text-foreground-light font-semibold">Verification Status:</span>
                <span className="text-emerald-450 font-extrabold flex items-center gap-1"><CheckCircle size={12} /> Authentic</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/[0.02]">
                <span className="text-foreground-light font-semibold">Overall Percentage:</span>
                <span className="text-white font-bold">{data.overall_percentage}%</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/[0.02]">
                <span className="text-foreground-light font-semibold">Result Status:</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-black border ${
                  data.overall_result === 'Pass' 
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                    : 'bg-rose-500/10 border-rose-500/20 text-rose-450'
                }`}>{data.overall_result}</span>
              </div>
            </div>

            <div className="p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl text-[10px] text-foreground-muted leading-relaxed italic">
              * Complete mark breakdown and individual question paper copies are confidential for privacy. Please log in using authenticated student or parent portal credentials to view the full marksheet details.
            </div>

            <div className="text-[8px] text-foreground-dim text-center font-mono break-all pt-2 border-t border-white/[0.04]">
              Signature Hash: {hash}
            </div>
          </GlassCard>
        </motion.div>
      ) : null}
    </div>
  )
}




