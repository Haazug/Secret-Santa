'use client'
import { Analytics } from '@vercel/analytics/react'
import { useEffect, useState } from 'react'
import { CONSENT_KEY } from './consent-banner'

// Só carrega a medição de visitas se a pessoa tiver aceitado
export function AnalyticsGate() {
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    const check = () => setAllowed(window.localStorage.getItem(CONSENT_KEY) === 'all')
    check()
    window.addEventListener('amigo:consent-change', check)
    return () => window.removeEventListener('amigo:consent-change', check)
  }, [])

  return allowed ? <Analytics /> : null
}
