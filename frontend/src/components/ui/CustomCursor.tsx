import { useEffect, useState } from 'react'
import { motion, useMotionValue, useSpring } from 'framer-motion'

export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false)
  const [visible, setVisible] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [clicking, setClicking] = useState(false)
  const cursorX = useMotionValue(-100)
  const cursorY = useMotionValue(-100)
  const springConfig = { damping: 25, stiffness: 350, mass: 0.5 }
  const dotX = useSpring(cursorX, springConfig)
  const dotY = useSpring(cursorY, springConfig)
  const ringX = useSpring(cursorX, { ...springConfig, stiffness: 150 })
  const ringY = useSpring(cursorY, { ...springConfig, stiffness: 150 })

  useEffect(() => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches
    if (isTouch) return
    setEnabled(true)

    const move = (e: MouseEvent) => {
      cursorX.set(e.clientX)
      cursorY.set(e.clientY)
      if (!visible) setVisible(true)
    }
    const down = () => setClicking(true)
    const up = () => setClicking(false)
    const enter = () => setVisible(true)
    const leave = () => setVisible(false)

    const checkHover = () => {
      const el = document.elementFromPoint(cursorX.get(), cursorY.get())
      const interactive = el?.closest('a, button, input, select, textarea, [data-cursor="hover"]')
      setHovering(!!interactive)
    }

    window.addEventListener('mousemove', move)
    window.addEventListener('mousemove', checkHover)
    window.addEventListener('mousedown', down)
    window.addEventListener('mouseup', up)
    document.body.addEventListener('mouseenter', enter)
    document.body.addEventListener('mouseleave', leave)

    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mousemove', checkHover)
      window.removeEventListener('mousedown', down)
      window.removeEventListener('mouseup', up)
      document.body.removeEventListener('mouseenter', enter)
      document.body.removeEventListener('mouseleave', leave)
    }
  }, [cursorX, cursorY, visible])

  if (!enabled) return null

  return (
    <>
      <motion.div
        className="fixed top-0 left-0 pointer-events-none z-[9999] mix-blend-normal"
        style={{ x: ringX, y: ringY, translateX: '-50%', translateY: '-50%' }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: clicking ? 0.8 : hovering ? 1.8 : 1,
        }}
        transition={{ duration: 0.2 }}
      >
        <div
          className="w-8 h-8 rounded-full border-2 transition-colors duration-300"
          style={{
            borderColor: hovering ? 'rgba(139, 92, 246, 0.7)' : 'rgba(255, 255, 255, 0.15)',
          }}
        />
      </motion.div>

      <motion.div
        className="fixed top-0 left-0 pointer-events-none z-[9999]"
        style={{ x: dotX, y: dotY, translateX: '-50%', translateY: '-50%' }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: clicking ? 0.6 : 1,
        }}
      >
        <div
          className="w-2 h-2 rounded-full"
          style={{
            background: hovering
              ? 'radial-gradient(circle, #c084fc, #8b5cf6)'
              : 'radial-gradient(circle, #3b82f6, #8b5cf6)',
            boxShadow: '0 0 12px rgba(139, 92, 246, 0.6)',
          }}
        />
      </motion.div>
    </>
  )
}




