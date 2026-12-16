'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { LANGUAGES, t } from '@/lib/amigo'

export default function NotFound() {
  const [lang, setLang] = useState('pt-PT')
  useEffect(() => { const found = LANGUAGES.find(([code]) => navigator.language.toLowerCase().startsWith(code.toLowerCase())); if (found) { setLang(found[0]); document.documentElement.lang = found[0] } }, [])
  return <main lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} className="flex min-h-screen items-center justify-center bg-[#181818] px-5 text-center text-white"><div className="flex max-w-sm flex-col items-center gap-5"><span className="text-4xl text-[#F09088]/60" aria-hidden="true">✳</span><h1 className="font-display text-3xl font-semibold text-[#F09088]">{t(lang, 'notFoundPage')}</h1><Link className="flex min-h-12 items-center rounded-xl bg-white px-5 font-semibold text-[#181818]" href="/">{t(lang, 'home404')}</Link></div></main>
}
