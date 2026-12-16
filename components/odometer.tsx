'use client'

type Props = { value: number; className?: string }

const DIGITS = '0123456789'.split('')

export function Odometer({ value, className }: Props) {
  const chars = String(Math.max(0, Math.floor(value))).split('')
  return (
    <span className={className} aria-label={String(value)} style={{ display: 'inline-flex', fontVariantNumeric: 'tabular-nums' }}>
      {chars.map((digit, index) => (
        <span key={index} aria-hidden="true" style={{ display: 'inline-block', height: '1em', overflow: 'hidden', position: 'relative' }}>
          <span
            style={{
              display: 'flex',
              flexDirection: 'column',
              transform: `translateY(-${Number(digit) * 10}%)`,
              transition: 'transform 900ms cubic-bezier(0.2, 0.7, 0.2, 1)',
            }}
          >
            {DIGITS.map((d) => (
              <span key={d} style={{ height: '1em', lineHeight: '1em' }}>{d}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
}
