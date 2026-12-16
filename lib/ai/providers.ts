export type ChatMsg = { role: 'user' | 'assistant'; content: string }
type Provider = (system: string, messages: ChatMsg[]) => Promise<string>

async function post(url: string, init: RequestInit) {
  const res = await fetch(url, init)
  if (!res.ok) throw new Error(`http_${res.status}`)
  return res.json()
}

const anthropic: Provider = async (system, messages) => {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) throw new Error('no_key')
  const data = await post('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL ?? 'claude-haiku-5-5', max_tokens: 500, system, messages }),
  })
  return (data.content as { type: string; text?: string }[])
    .filter((b) => b.type === 'text').map((b) => b.text ?? '').join('').trim()
}

const openai: Provider = async (system, messages) => {
  const key = process.env.OPENAI_API_KEY
  if (!key) throw new Error('no_key')
  const data = await post('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
      max_tokens: 500,
      messages: [{ role: 'system', content: system }, ...messages],
    }),
  })
  return String(data.choices?.[0]?.message?.content ?? '').trim()
}

const gemini: Provider = async (system, messages) => {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error('no_key')
  const model = process.env.GEMINI_MODEL ?? 'gemini-2.0-flash'
  const data = await post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: 500 },
    }),
  })
  return ((data.candidates?.[0]?.content?.parts ?? []) as { text?: string }[])
    .map((p) => p.text ?? '').join('').trim()
}

const PROVIDERS: Record<string, Provider> = { anthropic, openai, gemini }

// Tenta cada fornecedor pela ordem de AI_PROVIDERS; se um falhar, passa ao seguinte
export async function chat(system: string, messages: ChatMsg[]) {
  const order = (process.env.AI_PROVIDERS ?? 'anthropic,openai,gemini')
    .split(',').map((s) => s.trim()).filter((name) => PROVIDERS[name])
  let lastError: unknown = new Error('no_provider')
  for (const name of order) {
    try {
      const text = await PROVIDERS[name](system, messages)
      if (text) return { text, provider: name }
    } catch (error) {
      lastError = error
      console.error(`[ai] ${name} falhou`, error)
    }
  }
  throw lastError
}
