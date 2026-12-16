'use client'

type Props = {
  name: string
  lang: string
  busy?: boolean
  onComplete: () => void
  t: (key: string, values?: Record<string, string>) => string
}

export function DrawScreen({ name, lang, busy, onComplete, t }: Props) {
  const pt = lang.startsWith('pt')
  return (
    <section className="story-page flex flex-1 flex-col items-center justify-center gap-8 text-center">
      <h1 className="font-display text-4xl font-semibold leading-tight text-[#F09088]">{t('drawTitle', { name })}</h1>
      <button type="button" disabled={busy} onClick={onComplete} className="min-h-14 w-full max-w-xs rounded-full bg-[#F09088] px-8 text-lg font-semibold text-[#181818] active:scale-[0.97] disabled:opacity-60">
        {pt ? 'Vamos lá!' : 'Let’s go!'}
      </button>
      <p className="text-sm text-white/60">{t('drawOnlyYou')}</p>
    </section>
  )
}
