import fx from './motion.module.css'

type Props = { text: string; className?: string; stagger?: number; as?: 'h1' | 'p' | 'span' }

export function RevealText({ text, className, stagger = 25, as: Tag = 'h1' }: Props) {
  let n = 0
  return (
    <Tag aria-label={text} className={className}>
      {text.split(' ').map((word, w) => (
        <span key={w} aria-hidden="true">
          {w > 0 && ' '}
          <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
            {Array.from(word).map((c, i) => (
              <span key={i} className={fx.letter} style={{ animationDelay: `${n++ * stagger}ms` }}>{c}</span>
            ))}
          </span>
        </span>
      ))}
    </Tag>
  )
}
