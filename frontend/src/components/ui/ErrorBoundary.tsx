import React, { Component, ErrorInfo, ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in boundary:', error, errorInfo)
  }

  private handleReset = () => {
    localStorage.clear()
    window.location.href = '/'
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0F17] text-sand-100 flex items-center justify-center p-6 text-left">
          <div className="max-w-md w-full p-6 rounded-2xl bg-[#1B2430] border border-white/[0.08] shadow-2xl space-y-6">
            <div>
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20 uppercase tracking-wider">
                System Diagnostics Alert
              </span>
              <h1 className="text-xl font-bold text-white mt-3">SaaS Interface Runtime Crash</h1>
              <p className="text-xs text-sand-400 mt-1 leading-relaxed">
                A JavaScript rendering crash was captured. This is usually caused by legacy browser local storage schemas or library API shifts.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-black/60 border border-white/[0.04] font-mono text-[10px] text-red-400 overflow-x-auto max-h-32">
              <p className="font-semibold">{this.state.error?.name}: {this.state.error?.message}</p>
              <pre className="mt-2 text-sand-600 leading-normal">{this.state.error?.stack}</pre>
            </div>

            <div className="space-y-3">
              <button
                onClick={this.handleReset}
                className="w-full btn-primary py-3 text-xs font-semibold"
              >
                Clear Legacies & Self-Heal Database
              </button>
              <button
                onClick={() => window.location.reload()}
                className="w-full btn-secondary py-3 text-xs font-semibold"
              >
                Reload Interface
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}




