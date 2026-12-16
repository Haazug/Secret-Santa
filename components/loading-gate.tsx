'use client'
import { useEffect, useState, type ReactNode } from 'react'
import fx from './motion.module.css'

type Props = { children: ReactNode; delay?: number; rows?: number }

export function LoadingGate({ children, delay = 450, rows = 4 }: Props) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const id = setTimeout(() => setReady(true), delay)
    return () => clearTimeout(id)
  }, [delay])

  if (!ready) {
    return (
      <div aria-busy="true" aria-live="polite" className="flex flex-1 flex-col gap-4 pt-2">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className={`${fx.skeleton} h-16 w-full`} />
        ))}
      </div>
    )
  }

  return <div className={`${fx.enter} flex flex-1 flex-col`}>{children}</div>
}
