import { createClient } from '@/lib/supabase/client'

export type Gender = 'f' | 'm' | 'o' | 'nd'
export type Kind = 'familia' | 'empresa' | 'amigos'

export type Member = { id: string; name: string; receiverId?: string | null }

export type JoinResult = {
  id: string
  code: string
  name: string
  kind: Kind
  language: string
  reveal_at: string
  auto_reveal_hours: 4 | 5
  revealed: boolean
  locked: boolean
  members: { id: string; name: string; claimed: boolean }[]
}

export type Overview = {
  id: string
  code: string
  name: string
  kind: Kind
  language: string
  reveal_at: string
  auto_reveal_hours: 4 | 5
  revealed: boolean
  locked: boolean
  drawn_count: number
  people: { id: string; name: string; gender: Gender | null; claimed: boolean; drew: boolean }[]
}

// ---------- Token do participante (fica neste dispositivo) ----------

const tokenKey = (code: string) => `amigo:token:${code.toUpperCase()}`

export function saveToken(code: string, token: string) {
  localStorage.setItem(tokenKey(code), token)
}

export function readToken(code: string): string | null {
  return localStorage.getItem(tokenKey(code))
}

// ---------- Chamadas base ----------

async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await createClient().rpc(fn, args)
  if (error) throw new Error(error.message)
  return data as T
}

// Códigos de erro que vêm da base de dados (ex.: 'duplicate_name', 'name_taken')
export function errorKey(e: unknown): string {
  return e instanceof Error ? e.message : 'unknown'
}

// ---------- Organizador (requer login) ----------

export async function createGroup(input: {
  name: string
  kind: Kind
  language: string
  revealAt: Date
  autoHours: 4 | 5
}): Promise<{ id: string; code: string }> {
  return call('create_group', {
    p_name: input.name,
    p_kind: input.kind,
    p_language: input.language,
    p_reveal_at: input.revealAt.toISOString(),
    p_auto_hours: input.autoHours,
  })
}

export async function organizerOverview(groupId: string): Promise<Overview> {
  return call('organizer_overview', { p_group: groupId })
}

export async function addParticipant(groupId: string, name: string, gender: Gender | null): Promise<string> {
  return call('add_participant', { p_group: groupId, p_name: name, p_gender: gender })
}

export async function removeParticipant(participantId: string): Promise<void> {
  await call('remove_participant', { p_participant: participantId })
}

export async function markRevealed(groupId: string): Promise<void> {
  await call('mark_revealed', { p_group: groupId })
}

// ---------- Participantes (sem login) ----------

export async function joinGroup(code: string): Promise<JoinResult> {
  return call('join_group', { p_code: code })
}

// Reclama o nome e devolve o token, guardado neste dispositivo
export async function claimParticipant(code: string, participantId: string): Promise<string> {
  const token = await call<string>('claim_participant', {
    p_group_code: code,
    p_participant: participantId,
  })
  saveToken(code, token)
  return token
}

export async function draw(token: string): Promise<{ receiver_id: string; receiver_name: string }> {
  return call('draw', { p_token: token })
}

export async function myMatch(token: string): Promise<
  | { drawn: false; revealed: boolean; group_name: string }
  | { drawn: true; receiver_id: string; receiver_name: string; revealed: boolean; group_name: string }
> {
  return call('my_match', { p_token: token })
}

export async function revealPairs(token: string): Promise<
  { giver_id: string; giver_name: string; receiver_id: string; receiver_name: string }[]
> {
  return call('reveal_pairs', { p_token: token })
}

// ---------- Fotos de família ----------

export async function listFamilyPhotos(token: string): Promise<
  { id: string; path: string; uploaded_by: string | null }[]
> {
  return call('list_family_photos', { p_token: token })
}

export async function addFamilyPhoto(token: string, path: string): Promise<void> {
  await call('add_family_photo', { p_token: token, p_path: path })
}

// ---------- Assistente ----------

export async function assistantTurnsLeft(token: string): Promise<number> {
  return call('assistant_turns_left', { p_token: token })
}

export async function saveAssistantMessage(
  token: string,
  role: 'user' | 'assistant',
  content: string
): Promise<void> {
  await call('save_assistant_message', { p_token: token, p_role: role, p_content: content })
}

// ---------- Sessão do organizador ----------

export async function currentUserId(): Promise<string | null> {
  const { data } = await createClient().auth.getUser()
  return data.user?.id ?? null
}

export async function signOut(): Promise<void> {
  await createClient().auth.signOut()
}

export type Profile = {
  id: string
  name: string
  gender: Gender | null
  group_id: string
  group_code: string
  group_name: string
  kind: Kind
  language: string
  reveal_at: string
  auto_reveal_hours: 4 | 5
  revealed: boolean
  locked: boolean
  drawn: boolean
  receiver_id: string | null
  receiver_name: string | null
  receiver_gender: Gender | null
}

export async function myProfile(token: string): Promise<Profile> {
  return call('my_profile', { p_token: token })
}

export async function deleteGroup(groupId: string): Promise<void> {
  await call('delete_group', { p_group: groupId })
}

const bearer = (token: string) => ({ authorization: `Bearer ${token}` })

export async function assistantGet(token: string): Promise<{
  history: { role: 'user' | 'assistant'; content: string }[]
  turnsLeft: number
}> {
  const res = await fetch('/api/assistente', { headers: bearer(token) })
  if (!res.ok) throw new Error(`assistant_${res.status}`)
  return res.json()
}

export async function assistantSend(token: string, message: string): Promise<{ reply: string; turnsLeft: number }> {
  const res = await fetch('/api/assistente', {
    method: 'POST',
    headers: { ...bearer(token), 'content-type': 'application/json' },
    body: JSON.stringify({ message }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(res.status === 429 ? 'limit' : (data.error ?? 'ai_unavailable'))
  return data
}

export async function listPhotoUrls(token: string): Promise<string[]> {
  const res = await fetch('/api/fotos', { headers: bearer(token) })
  if (!res.ok) return []
  return (await res.json()).urls ?? []
}

export async function uploadPhoto(token: string, file: File): Promise<void> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch('/api/fotos', { method: 'POST', headers: bearer(token), body: form })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? `photo_${res.status}`)
  }
}

// ---------- Login opcional do participante ----------

export async function linkParticipant(token: string): Promise<void> {
  await call('link_participant', { p_token: token })
}

export async function recoverParticipant(code: string): Promise<string | null> {
  try {
    return await call<string>('recover_participant', { p_code: code })
  } catch {
    return null
  }
}
