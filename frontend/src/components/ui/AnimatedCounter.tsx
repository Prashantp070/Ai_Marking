import { useEffect, useState } from 'react'

interface AnimatedCounterProps {
  value: number
  decimals?: number
  suffix?: string
  className?: string
}

export default function AnimatedCounter({ value, decimals = 0, suffix = '', className = '' }: AnimatedCounterProps) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const start = count
    const end = value
    if (start === end) return

    const duration = 1000 // 1 second duration
    const startTime = performance.now()

    let animationFrameId: number

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / duration, 1)
      
      // Ease out quad formula
      const easeOut = progress * (2 - progress)
      
      const current = start + (end - start) * easeOut
      setCount(current)

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate)
      }
    }

    animationFrameId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [value])

  const formatted = count.toFixed(decimals)

  return (
    <span className={className}>
      {formatted}{suffix}
    </span>
  )
}




