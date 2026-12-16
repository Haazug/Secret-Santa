import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { chat, type ChatMsg } from '@/lib/ai/providers'

export const runtime = 'nodejs'

type Profile = {
  name: string
  gender: string | null
  receiver_name: string | null
  receiver_gender: string | null
  drawn: boolean
  language: string
}

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } })
const tokenOf = (req: Request) => req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''

const LANG: Record<string, string> = {
  'pt-PT': 'português de Portugal', 'pt-BR': 'português do Brasil', es: 'espanhol', fr: 'francês', en: 'inglês',
}
const GENDER: Record<string, string> = { f: 'mulher', m: 'homem', o: 'outro', nd: 'não indicado' }

function systemPrompt(p: Profile, turnsLeft: number) {
  const closing = turnsLeft <= 5
    ? `Faltam ${turnsLeft} mensagens nesta conversa. Diz isto com simpatia: pode ser melhor continuar noutra IA, e a pessoa pode exportar a conversa no botão "Exportar conversa" para levar o contexto.`
    : ''
  return [
    `És o assistente de presentes da app Amigo oculto. Respondes em ${LANG[p.language] ?? 'inglês'}.`,
    `Quem fala contigo: ${p.name}. Vai oferecer um presente a: ${p.receiver_name}${p.receiver_gender ? ` (género: ${GENDER[p.receiver_gender] ?? 'não indicado'})` : ''}.`,
    'Só falas de presentes e desta pessoa. Nunca digas nem sugiras quem oferece a quem no grupo, nem menciones outros participantes. Se pedirem isso, recusa com simpatia.',
    'Sugere ideias baratas, práticas e fáceis de encontrar em Angola e Portugal. Sem marcas e sem preços exatos (usa "baixo" ou "médio").',
    'Adapta o tom ao da pessoa: se for animada, responde com energia; se for direta, responde de forma direta. Nunca sejas grosseiro nem mal-educado.',
    'Respostas curtas, até 120 palavras.',
    closing,
  ].filter(Boolean).join('\n')
}

async function loadProfile(token: string): Promise<Profile | null> {
  if (!token) return null
  const { data, error } = await db().rpc('my_profile', { p_token: token })
  return error || !data ? null : (data as Profile)
}

export async function GET(req: Request) {
  const token = tokenOf(req)
  const profile = await loadProfile(token)
  if (!profile?.drawn) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const sb = db()
  const [history, left] = await Promise.all([
    sb.rpc('assistant_history', { p_token: token, p_limit: 30 }),
    sb.rpc('assistant_turns_left', { p_token: token }),
  ])
  return NextResponse.json({ history: history.data ?? [], turnsLeft: typeof left.data === 'number' ? left.data : 30 })
}

export async function POST(req: Request) {
  const token = tokenOf(req)
  const body = (await req.json().catch(() => null)) as { message?: string } | null
  const message = (body?.message ?? '').trim()
  if (!message || message.length > 1000) return NextResponse.json({ error: 'bad_message' }, { status: 400 })

  const profile = await loadProfile(token)
  if (!profile) return NextResponse.json({ error: 'invalid_token' }, { status: 401 })
  if (!profile.drawn) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const sb = db()
  const saved = await sb.rpc('save_assistant_message', { p_token: token, p_role: 'user', p_content: message })
  if (saved.error) {
    const limit = saved.error.message.includes('assistant_limit')
    return NextResponse.json({ error: limit ? 'limit' : 'save_failed' }, { status: limit ? 429 : 500 })
  }

  const { data: hist } = await sb.rpc('assistant_history', { p_token: token, p_limit: 20 })
  const rows = (hist ?? []) as { role: 'user' | 'assistant'; content: string }[]
  const first = Math.max(0, rows.findIndex((r) => r.role === 'user'))
  const messages: ChatMsg[] = rows.slice(first).map((r) => ({ role: r.role, content: r.content }))

  const { data: left } = await sb.rpc('assistant_turns_left', { p_token: token })
  const turnsLeft = typeof left === 'number' ? left : 30

  try {
    const { text, provider } = await chat(systemPrompt(profile, turnsLeft), messages)
    await sb.rpc('save_assistant_message', { p_token: token, p_role: 'assistant', p_content: text.slice(0, 2000) })
    return NextResponse.json({ reply: text, turnsLeft, provider })
  } catch {
    return NextResponse.json({ error: 'ai_unavailable' }, { status: 503 })
  }
}
