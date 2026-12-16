'use client'
import { ArrowRight, Share2 } from 'lucide-react'
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import fx from './motion.module.css'
import { RevealText } from './reveal-text'

type Member = { id: string; name: string; receiverId?: string | null }

type Props = {
  group: { name: string; kind: string; members: Member[] }
  selfId?: string
  step: number
  setStep: (n: number) => void
  familyPhotos: string[]
  onPhoto: (file: File) => void
  onNotice: (message: string) => void
  onShare: () => void
  onExit: () => void
  onPlay: () => void
  onCanvasClick?: (event: MouseEvent<HTMLElement>) => void
  dateLabel: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: (key: any) => string
}

const LAST = 5
const primary =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#181818] transition active:scale-[0.97]'
const ghost =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-white/15 px-6 text-sm font-medium text-white transition hover:border-[#F09088]/60 active:scale-[0.97]'

export function RevealFlow({
  group, selfId, step, setStep, familyPhotos, onPhoto, onNotice,
  onShare, onExit, onPlay, onCanvasClick, dateLabel, t,
}: Props) {
  const [active, setActive] = useState<string | null>(null)
  const [drawn, setDrawn] = useState(false)

  const members = group.members
  const nameOf = (id?: string | null) => members.find((m) => m.id === id)?.name ?? '—'
  const indexOf = (id?: string | null) => members.findIndex((m) => m.id === id)
  const activeMember = members.find((m) => m.id === active)
  const n = Math.max(members.length, 1)
  const pos = (i: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n
    return { x: 50 + 36 * Math.cos(a), y: 50 + 36 * Math.sin(a) }
  }
  const kindLabel =
    group.kind === 'familia' ? t('revealFamily') : group.kind === 'empresa' ? t('revealWork') : t('revealFriends')

  useEffect(() => {
    if (step !== 2) {
      setDrawn(false)
      return
    }
    const id = requestAnimationFrame(() => setDrawn(true))
    return () => cancelAnimationFrame(id)
  }, [step])

  const handleCanvas = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('button, input, label, select, a')) return
    onCanvasClick?.(event)
  }

  let body: ReactNode = null

  if (step === 0) {
    body = (
      <>
        <span aria-hidden="true" className={fx.burst} />
        <p className="text-base text-white/70">{kindLabel}</p>
        <h1 className="font-display text-4xl font-semibold leading-tight text-[#F09088]">{group.name}</h1>
        <p className="text-base text-white/70">{dateLabel}</p>
      </>
    )
  }

  if (step === 1) {
    body = (
      <>
        <p className="text-base text-white/70">{t('gamePitch')}</p>
        <h1 className="font-display text-3xl font-semibold leading-tight text-[#F09088]">{t('gameTitle')}</h1>
        <button type="button" className={ghost} onClick={onPlay}>
          {t('gamePlay')}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </>
    )
  }

  if (step === 2) {
    body = (
      <>
        <p className="text-base text-white/70">{t('chainLead')}</p>
        <h1 className="font-display text-3xl font-semibold text-[#F09088]">{t('chainTitle')}</h1>
        <div className="relative mx-auto aspect-square w-full max-w-[340px]">
          <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full">
            {members.map((m, i) => {
              const j = indexOf(m.receiverId)
              if (j < 0) return null
              const a = pos(i)
              const b = pos(j)
              const mine = m.id === selfId
              return (
                <path
                  key={m.id}
                  d={`M${a.x} ${a.y} L${b.x} ${b.y}`}
                  pathLength={1}
                  fill="none"
                  stroke={mine ? '#F09088' : 'rgba(255,255,255,0.35)'}
                  strokeWidth={mine ? 0.9 : 0.6}
                  strokeDasharray={1}
                  strokeDashoffset={drawn ? 0 : 1}
                  style={{ transition: `stroke-dashoffset 600ms ease ${i * 300}ms` }}
                />
              )
            })}
          </svg>
          {members.map((m, i) => {
            const p = pos(i)
            const mine = m.id === selfId
            const isActive = m.id === active
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActive(m.id)}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                className={`absolute max-w-[96px] -translate-x-1/2 -translate-y-1/2 truncate rounded-full border px-3 py-1.5 text-xs transition ${
                  mine ? 'border-[#F09088] bg-[#F09088] text-[#181818]' : 'border-white/20 bg-[#181818] text-white'
                } ${isActive ? 'ring-2 ring-[#F09088]/60' : ''}`}
              >
                {m.name}
              </button>
            )
          })}
        </div>
        <p aria-live="polite" className="min-h-6 text-center text-sm text-white/80">
          {activeMember ? `${activeMember.name} → ${nameOf(activeMember.receiverId)}` : t('pairHint')}
        </p>
      </>
    )
  }

  if (step === 3) {
    body = (
      <>
        <h1 className="font-display text-3xl font-semibold text-[#F09088]">{t('pairs')}</h1>
        <div className="flex flex-col gap-2">
          {members.map((m, i) => {
            const mine = m.id === selfId
            return (
              <div
                key={m.id}
                style={{ animationDelay: `${i * 60}ms` }}
                className={`${fx.enter} flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                  mine ? 'border-[#F09088]/60 bg-[#F09088]/10' : 'border-white/10 bg-[#202020]'
                }`}
              >
                <span>{m.name}</span>
                <ArrowRight size={15} className="shrink-0 text-[#F09088]" aria-hidden="true" />
                <span>{nameOf(m.receiverId)}</span>
              </div>
            )
          })}
        </div>
      </>
    )
  }

  if (step === 4) {
    body = (
      <>
        <h1 className="font-display text-3xl font-semibold text-[#F09088]">{t('photoTitle')}</h1>
        <div className="grid grid-cols-2 gap-3">
          {familyPhotos.map((src, i) => (
            <figure key={src} className={`${fx.enter} rounded-md bg-[#F4EFEA] p-2`}>
              <img src={src} alt={`${group.name} ${i + 1}`} className="aspect-square w-full rounded-sm object-cover" />
            </figure>
          ))}
          {familyPhotos.length < 10 && (
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-white/25 px-3 text-center text-xs text-white/70 transition hover:border-[#F09088]/60">
              <span className="font-display text-2xl text-white" aria-hidden="true">+</span>
              {t('photoPick')}
              <input
                className="sr-only"
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (!file) return
                  if (file.size > 5_000_000) {
                    onNotice(t('photoTooBig'))
                    return
                  }
                  onPhoto(file)
                  event.target.value = ''
                }}
              />
            </label>
          )}
        </div>
        <p className="text-center text-xs text-white/50">{familyPhotos.length}/10</p>
      </>
    )
  }

  if (step === LAST) {
    body = (
      <>
        <span aria-hidden="true" className={fx.burst} />
        <p className="text-base text-white/70">{group.name}</p>
        <RevealText text={t('end')} className="font-display text-5xl font-semibold leading-tight text-[#F09088]" />
        <p className="text-base text-white/70">{dateLabel}</p>
      </>
    )
  }

  return (
    <section onClick={handleCanvas} className="story-page relative flex flex-1 flex-col gap-6">
      <div key={step} className={`${fx.enter} flex flex-1 flex-col justify-center gap-6`}>
        {body}
      </div>
      <div className="mt-auto flex flex-col gap-3 pt-6">
        {step === LAST && (
          <button type="button" className={ghost} onClick={onShare}>
            <Share2 size={18} aria-hidden="true" />
            {t('share')}
          </button>
        )}
        <button type="button" className={primary} onClick={() => (step < LAST ? setStep(step + 1) : onExit())}>
          {step < LAST ? t('go') : t('end')}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
