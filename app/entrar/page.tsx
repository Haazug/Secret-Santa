'use client'
import { useState, type FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function EntrarPage() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [message, setMessage] = useState('')

  async function send(event: FormEvent) {
    event.preventDefault()
    setStatus('sending')
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/` },
    })
    if (error) {
      setStatus('error')
      setMessage(error.message)
      return
    }
    setStatus('sent')
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#121212] px-6 text-white">
      <h1 className="font-display text-3xl font-semibold text-[#F09088]">Entrar como organizador</h1>
      {status === 'sent' ? (
        <p className="max-w-xs text-center text-base text-white/80">
          Enviámos um link para {email}. Abre o email e carrega no link.
        </p>
      ) : (
        <form onSubmit={send} className="flex w-full max-w-sm flex-col gap-3">
          <label htmlFor="email" className="text-sm text-white/80">Email</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-12 rounded-xl border border-white/15 bg-white/5 px-4 text-base text-white focus:border-[#F09088] focus:outline-none"
          />
          <button
            type="submit"
            disabled={status === 'sending'}
            className="min-h-12 rounded-full bg-white px-6 text-sm font-semibold text-[#181818] transition active:scale-[0.97] disabled:opacity-60"
          >
            {status === 'sending' ? 'A enviar…' : 'Enviar link'}
          </button>
          {status === 'error' && <p role="alert" className="text-sm text-[#E8483C]">{message}</p>}
        </form>
      )}
    </main>
  )
}
