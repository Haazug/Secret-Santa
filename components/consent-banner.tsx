'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { t } from '@/lib/amigo'

export const CONSENT_KEY = 'amigo:consent'

export function ConsentBanner() {
  const [open, setOpen] = useState(false)
  const [lang, setLang] = useState('pt-PT')

  useEffect(() => {
    setLang(document.documentElement.lang || 'pt-PT')
    if (!window.localStorage.getItem(CONSENT_KEY)) setOpen(true)
  }, [])

  if (!open) return null

  const choose = (value: 'all' | 'essential') => {
    window.localStorage.setItem(CONSENT_KEY, value)
    window.dispatchEvent(new Event('amigo:consent-change'))
    setOpen(false)
  }

  return (
    <div role="dialog" aria-label={t(lang, 'cookieText')} className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-2xl border border-white/10 bg-[#1c1c1c] p-4 text-sm text-white/85">
      <p className="leading-relaxed">
        {t(lang, 'cookieText')}{' '}
        <Link href="/cookies" className="underline underline-offset-4">{t(lang, 'cookies')}</Link>
      </p>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={() => choose('essential')} className="min-h-11 flex-1 rounded-full border border-white/15 px-4 text-sm">{t(lang, 'cookieEssential')}</button>
        <button type="button" onClick={() => choose('all')} className="min-h-11 flex-1 rounded-full bg-white px-4 text-sm font-semibold text-[#181818]">{t(lang, 'cookieAll')}</button>
      </div>
    </div>
  )
}
