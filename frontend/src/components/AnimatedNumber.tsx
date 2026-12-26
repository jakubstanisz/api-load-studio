import { useLayoutEffect, useRef } from 'react'
import { prefersReducedMotion } from '../utils/motion'

interface AnimatedNumberProps {
  value: number
  format: (value: number) => string
}

const DURATION_MS = 700

export function AnimatedNumber({ value, format }: AnimatedNumberProps) {
  const element = useRef<HTMLSpanElement>(null)
  const shown = useRef(value)

  useLayoutEffect(() => {
    const from = shown.current
    if (from === value || prefersReducedMotion()) {
      shown.current = value
      return
    }
    const startedAt = performance.now()
    let frame = 0
    const step = (now: number) => {
      const progress = Math.min(Math.max((now - startedAt) / DURATION_MS, 0), 1)
      shown.current = progress === 1 ? value : from + (value - from) * (1 - (1 - progress) ** 3)
      element.current!.textContent = format(shown.current)
      if (progress < 1) {
        frame = requestAnimationFrame(step)
      }
    }
    step(startedAt)
    return () => cancelAnimationFrame(frame)
  }, [value, format])

  return <span ref={element}>{format(value)}</span>
}
