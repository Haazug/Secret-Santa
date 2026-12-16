'use client'
import { useEffect, useState } from 'react'
import fx from './motion.module.css'

// Linha branca que se desenha da esquerda para a direita, seguida do nome da app.
export function BootLine({ label, onDone }: { label: string; onDone?: () => void }) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const id = setTimeout(() => {
      setVisible(false)
      onDone?.()
    }, 1500)
    return () => clearTimeout(id)
  }, [onDone])

  if (!visible) return null

  return (
    <div aria-hidden="true" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[#181818]">
      <span className={`${fx.bootLine} h-px w-40 bg-white`} />
      <span className={`${fx.enter} font-display text-sm tracking-[0.3em] text-white/80`}>{label}</span>
    </div>
  )
}
