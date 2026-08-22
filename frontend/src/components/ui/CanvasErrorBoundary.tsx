import { Component, ErrorInfo, ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
}

export default class CanvasErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('3D canvas failed to render, using static fallback:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="absolute inset-0 bg-[#0A0A0C]">
            <div className="absolute top-[20%] left-[15%] w-[300px] h-[300px] rounded-full bg-[#D4633A]/10 blur-[100px] animate-pulse-soft" />
            <div className="absolute bottom-[20%] right-[10%] w-[250px] h-[250px] rounded-full bg-purple-500/5 blur-[80px] animate-float" />
          </div>
        )
      )
    }

    return this.props.children
  }
}




