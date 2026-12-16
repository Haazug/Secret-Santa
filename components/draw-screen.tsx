'use client'
import { useEffect, useRef, useState } from 'react'
import fx from './motion.module.css'

const R = 64
const C = 2 * Math.PI * R

type Props = {
  name: string
  onComplete: () => void
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: (key: any) => string
  durationMs?: number
}

export function DrawScreen({ name, onComplete, t, durationMs = 1500 }: Props) {
  const [progress, setProgress] = useState(0)
  const [hint, setHint] = useState<string | null>(null)
  const frame = useRef<number | null>(null)
  const startedAt = useRef(0)
  const holding = useRef(false)
  const done = useRef(false)
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const callback = useRef(onComplete)
  callback.current = onComplete

  useEffect(() => () => {
    if (frame.current) cancelAnimationFrame(frame.current)
    if (hintTimer.current) clearTimeout(hintTimer.current)
  }, [])

  const tick = (now: number) => {
    const p = Math.min(1, (now - startedAt.current) / durationMs)
    setProgress(p)
    if (p >= 1) {
      done.current = true
      holding.current = false
      navigator.vibrate?.(30)
      callback.current()
      return
    }
    frame.current = requestAnimationFrame(tick)
  }

  const start = () => {
    if (done.current || holding.current) return
    holding.current = true
    setHint(null)
    startedAt.current = performance.now()
    frame.current = requestAnimationFrame(tick)
  }

  const release = () => {
    if (!holding.current || done.current) return
    holding.current = false
    if (frame.current) cancelAnimationFrame(frame.current)
    setProgress(0)
    setHint(t('drawNotYet'))
    if (hintTimer.current) clearTimeout(hintTimer.current)
    hintTimer.current = setTimeout(() => setHint(null), 1200)
  }

  return (
    <section className="story-page flex flex-1 flex-col items-center justify-center gap-8 text-center">
      <h1 className="font-display text-4xl font-semibold leading-tight text-[#F09088]">
        {t('drawTitle').split('{name}').join(name)}
      </h1>
      <p className="text-base text-white/70">{t('drawHint')}</p>
      <div className="relative flex size-48 items-center justify-center">
        <svg viewBox="0 0 160 160" aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
          <circle cx="80" cy="80" r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
          <circle
            cx="80"
            cy="80"
            r={R}
            fill="none"
            stroke="#F09088"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - progress)}
          />
        </svg>
        <button
          type="button"
          aria-label={t('drawButton')}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture?.(event.pointerId)
            start()
          }}
          onPointerUp={release}
          onPointerLeave={release}
          onPointerCancel={release}
          onContextMenu={(event) => event.preventDefault()}
          className={`${fx.breathe} flex size-36 touch-none select-none items-center justify-center rounded-full bg-[#F09088] px-5 text-center font-display text-sm font-semibold leading-snug text-[#181818]`}
        >
          {t('drawButton')}
        </button>
      </div>
      <p aria-live="polite" className="min-h-6 text-sm text-white/70">{hint ?? t('drawOnlyYou')}</p>
    </section>
  )
}
