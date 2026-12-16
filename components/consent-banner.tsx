'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'

export const CONSENT_KEY = 'amigo:consent'

// [texto, só essenciais, aceitar tudo]
const TEXT: Record<string, [string, string, string]> = {
  pt: ['Usamos o essencial para o grupo funcionar e, se aceitares, medimos visitas de forma anónima.', 'Só essenciais', 'Aceitar tudo'],
  'pt-br': ['Usamos o essencial para o grupo funcionar e, se você aceitar, medimos visitas de forma anônima.', 'Só essenciais', 'Aceitar tudo'],
  en: ['We use what is essential for the group to work and, if you agree, anonymous visit measurement.', 'Essential only', 'Accept all'],
  es: ['Usamos lo esencial para que el grupo funcione y, si aceptas, medimos visitas de forma anónima.', 'Solo esenciales', 'Aceptar todo'],
  fr: ['Nous utilisons l’essentiel au fonctionnement du groupe et, avec ton accord, une mesure anonyme des visites.', 'Essentiels', 'Tout accepter'],
  de: ['Wir nutzen das Nötige, damit die Gruppe funktioniert, und mit deiner Zustimmung anonyme Besuchsmessung.', 'Nur notwendige', 'Alle akzeptieren'],
  it: ['Usiamo l’essenziale per far funzionare il gruppo e, se accetti, misuriamo le visite in modo anonimo.', 'Solo essenziali', 'Accetta tutto'],
  ru: ['Мы используем необходимое для работы группы и, с вашего согласия, анонимную статистику посещений.', 'Только необходимые', 'Принять все'],
  zh: ['我们使用小组运行所必需的存储；经你同意后，还会匿名统计访问量。', '仅必要项', '全部接受'],
  ja: ['グループの動作に必要な保存を行い、同意があれば匿名でアクセスを計測します。', '必須のみ', 'すべて許可'],
  hi: ['समूह चलाने के लिए ज़रूरी डेटा रखा जाता है और आपकी सहमति से गुमनाम विज़िट मापी जाती हैं।', 'केवल ज़रूरी', 'सब स्वीकारें'],
  ar: ['نستخدم ما يلزم لعمل المجموعة، وبموافقتك نقيس الزيارات دون تحديد هويتك.', 'الضروري فقط', 'قبول الكل'],
}

export function ConsentBanner() {
  const [open, setOpen] = useState(false)
  const [lang, setLang] = useState('pt')

  useEffect(() => {
    if (!localStorage.getItem(CONSENT_KEY)) setOpen(true)
    const read = () => {
      const l = document.documentElement.lang.toLowerCase()
      setLang(TEXT[l] ? l : TEXT[l.split('-')[0]] ? l.split('-')[0] : 'en')
    }
    read()
    const watch = new MutationObserver(read)
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
    return () => watch.disconnect()
  }, [])

  if (!open) return null
  const [text, essential, all] = TEXT[lang]
  const choose = (value: string) => {
    localStorage.setItem(CONSENT_KEY, value)
    window.dispatchEvent(new Event('amigo:consent-change'))
    setOpen(false)
  }

  return (
    <div role="dialog" aria-label="Cookies" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-2xl border border-white/10 bg-[#1c1c1c] p-4 text-sm text-white/85 md:left-auto md:right-6 md:bottom-6 md:mx-0">
      <p>{text} <Link href="/cookies" className="underline">Cookies</Link></p>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={() => choose('essential')} className="min-h-11 flex-1 rounded-full border border-white/15 px-4">{essential}</button>
        <button type="button" onClick={() => choose('all')} className="min-h-11 flex-1 rounded-full bg-white px-4 font-semibold text-[#181818]">{all}</button>
      </div>
    </div>
  )
}
