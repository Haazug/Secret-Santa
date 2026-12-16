'use client'
import { useEffect, useState } from 'react'

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

type Props = { text: string; duration?: number; className?: string }

export function DecodeText({ text, duration = 900, className }: Props) {
  const [out, setOut] = useState(text)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOut(text)
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration)
      const resolved = Math.floor(p * text.length)
      if (p >= 1) {
        setOut(text)
        return
      }
      setOut(
        text
          .split('')
          .map((c, i) => (c === ' ' || i < resolved ? c : CHARS[Math.floor(Math.random() * CHARS.length)]))
          .join('')
      )
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [text, duration])

  return (
    <span className={className} aria-label={text}>
      <span aria-hidden="true">{out}</span>
    </span>
  )
}
