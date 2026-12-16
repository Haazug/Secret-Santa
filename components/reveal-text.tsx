'use client'
import fx from './motion.module.css'

type Props = { text: string; className?: string; stagger?: number; as?: 'h1' | 'p' | 'span' }

// Cada letra entra com fade e deslocamento, uma a uma.
// Com "reduzir movimento" ativo, o CSS troca para um fade simples de 150 ms, sem atraso entre letras.
export function RevealText({ text, className, stagger = 25, as = 'h1' }: Props) {
  const Tag = as
  const letters = Array.from(text)

  return (
    <Tag aria-label={text} className={className}>
      <span aria-hidden="true" style={{ display: 'inline-block' }}>
        {letters.map((char, i) =>
          char === ' ' ? (
            <span key={i}>&nbsp;</span>
          ) : (
            <span key={i} className={fx.letter} style={{ animationDelay: `${i * stagger}ms` }}>
              {char}
            </span>
          )
        )}
      </span>
    </Tag>
  )
}
