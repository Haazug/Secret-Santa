'use client'
import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { linkParticipant, readToken, recoverParticipant, saveToken } from '@/lib/amigo-api'

// Com sessão: liga o lugar à conta; num dispositivo sem token, recupera o lugar.
export function PlaceRecovery({ code }: { code: string }) {
  useEffect(() => {
    let alive = true
    ;(async () => {
      const { data } = await createClient().auth.getUser()
      if (!data.user || !alive) return
      const local = readToken(code)
      if (local) {
        try { await linkParticipant(local) } catch { /* já ligado ou token antigo */ }
        return
      }
      const token = await recoverParticipant(code)
      if (token && alive) {
        saveToken(code, token)
        window.location.reload()
      }
    })()
    return () => { alive = false }
  }, [code])
  return null
}
