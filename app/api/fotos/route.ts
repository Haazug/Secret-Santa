import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const runtime = 'nodejs'

const BUCKET = 'family-photos'
const MAX_BYTES = 5_000_000
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } })
const admin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
const tokenOf = (req: Request) => req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''

// Lista as fotos do grupo com links temporários (1 hora)
export async function GET(req: Request) {
  const { data, error } = await db().rpc('list_family_photos', { p_token: tokenOf(req) })
  if (error) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const paths = ((data ?? []) as { path: string }[]).map((p) => p.path)
  if (!paths.length) return NextResponse.json({ urls: [] })
  const { data: signed } = await admin().storage.from(BUCKET).createSignedUrls(paths, 3600)
  return NextResponse.json({ urls: (signed ?? []).filter((s) => s.signedUrl).map((s) => s.signedUrl) })
}

// Envia uma foto para o grupo (só depois de revelado)
export async function POST(req: Request) {
  const token = tokenOf(req)
  const form = await req.formData()
  const file = form.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'no_file' }, { status: 400 })

  const ext = TYPES[file.type]
  if (!ext) return NextResponse.json({ error: 'bad_type' }, { status: 415 })
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'file_too_big' }, { status: 413 })

  const { data: me, error: meError } = await db().rpc('my_profile', { p_token: token })
  if (meError || !me) return NextResponse.json({ error: 'invalid_token' }, { status: 401 })

  const path = `${(me as { group_id: string }).group_id}/${crypto.randomUUID()}.${ext}`
  const storage = admin()
  const upload = await storage.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false })
  if (upload.error) return NextResponse.json({ error: 'upload_failed' }, { status: 500 })

  const added = await db().rpc('add_family_photo', { p_token: token, p_path: path })
  if (added.error) {
    await storage.storage.from(BUCKET).remove([path])
    const key = added.error.message.includes('photo_limit') ? 'photo_limit'
      : added.error.message.includes('not_revealed') ? 'not_revealed' : 'save_failed'
    return NextResponse.json({ error: key }, { status: 403 })
  }
  return NextResponse.json({ ok: true })
}
