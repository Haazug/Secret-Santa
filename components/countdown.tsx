'use client'
import { useEffect, useState } from 'react'
import fx from './motion.module.css'
import { Odometer } from './odometer'

type Props = {
  target: string | number | Date
  lang: string
  title: string
  line: string
}

export function Countdown({ target, lang, title, line }: Props) {
  const end = new Date(target).getTime()
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  if (now === null) {
    return <div aria-hidden="true" className={`${fx.skeleton} h-40 w-full`} />
  }

  const diff = Math.max(0, end - now)
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor((diff % 86400000) / 3600000)
  const minutes = Math.floor((diff % 3600000) / 60000)
  const seconds = Math.floor((diff % 60000) / 1000)
  const when = new Date(end).toLocaleString(lang, { dateStyle: 'long', timeStyle: 'short' })
  const units: [string, number][] = [['Dias', days], ['Horas', hours], ['Min', minutes], ['Seg', seconds]]

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-4xl font-semibold leading-tight text-[#F09088]">{title}</h1>
      <div className="grid grid-cols-4 gap-2 text-center">
        {units.map(([label, value]) => (
          <div key={label} className="flex flex-col items-center gap-1">
            <Odometer value={value} className={`${fx.glowNum} font-display text-3xl font-semibold`} />
            <span className="text-xs text-white/60">{label}</span>
          </div>
        ))}
      </div>
      <p className="text-base text-white/70">{line.split('{when}').join(when)}</p>
    </div>
  )
}
