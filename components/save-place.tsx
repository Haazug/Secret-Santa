'use client'
import { useEffect, useState, type FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'
import { linkParticipant } from '@/lib/amigo-api'

type Props = { code: string; token: string; t: (key: string) => string }

export function SavePlace({ code, token, t }: Props) {
  const [state, setState] = useState<'loading' | 'idle' | 'sending' | 'sent' | 'saved' | 'error'>('loading')
  const [email, setEmail] = useState('')

  // Se já houver sessão, liga o lugar à conta sem pedir nada
  useEffect(() => {
    let alive = true
    ;(async () => {
      const { data } = await createClient().auth.getUser()
      if (!alive) return
      if (!data.user) return setState('idle')
      try {
        await linkParticipant(token)
        if (alive) setState('saved')
      } catch {
        if (alive) setState('error')
      }
    })()
    return () => { alive = false }
  }, [token])

  const send = async (event: FormEvent) => {
    event.preventDefault()
    setState('sending')
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/grupo/${code}` },
    })
    setState(error ? 'error' : 'sent')
  }

  if (state === 'loading') return null

  // <article> para o toque aqui dentro não avançar o ecrã (a app ignora cliques em article)
  return (
    <article className="rounded-2xl border border-white/10 bg-white/[.035] p-4 text-left">
      <p className="text-sm font-medium text-white">{t('saveTitle')}</p>
      {state === 'saved' ? (
        <p className="mt-2 text-sm leading-relaxed text-white/70">{t('saveDone')}</p>
      ) : state === 'sent' ? (
        <p className="mt-2 text-sm leading-relaxed text-white/70" role="status">{t('saveSent')}</p>
      ) : (
        <form onSubmit={send} className="mt-2 flex flex-col gap-3">
          <p className="text-sm leading-relaxed text-white/60">{t('saveText')}</p>
          <div className="flex gap-2">
            <input
              type="email"
              required
              autoComplete="email"
              aria-label={t('saveEmail')}
              placeholder={t('saveEmail')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-3 text-base text-white focus:border-[#F09088] focus:outline-none"
            />
            <button
              type="submit"
              disabled={state === 'sending'}
              className="min-h-11 shrink-0 rounded-xl bg-white px-4 text-sm font-semibold text-[#181818] disabled:opacity-60"
            >
              {t('saveSend')}
            </button>
          </div>
          {state === 'error' && <p role="alert" className="text-sm text-[#F09088]">{t('saveError')}</p>}
        </form>
      )}
    </article>
  )
}
