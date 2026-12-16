'use client'
import { useEffect, useState } from 'react'
import fx from './motion.module.css'

type Props = { text: string; className?: string; stagger?: number; as?: 'h1' | 'p' | 'span' }

// Cada letra entra com fade e deslocamento, uma a uma. Sem efeito com reduced-motion.
export function RevealText({ text, className, stagger = 25, as = 'h1' }: Props) {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [])

  const Tag = as
  const letters = Array.from(text)

  return (
    <Tag aria-label={text} className={className}>
      <span aria-hidden="true" style={{ display: 'inline-block' }}>
        {letters.map((char, i) =>
          char === ' ' ? (
            <span key={i}>&nbsp;</span>
          ) : (
            <span
              key={i}
              className={reduced ? undefined : fx.letter}
              style={reduced ? undefined : { animationDelay: `${i * stagger}ms` }}
            >
              {char}
            </span>
          )
        )}
      </span>
    </Tag>
  )
}
