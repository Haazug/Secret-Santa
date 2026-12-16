type Member = { id: string; name: string; receiverId?: string | null }

export type Quiz = { target: Member; correctId: string; options: string[] }

export function buildQuizzes(groupId: string | number, members: Member[], count = 2): Quiz[] {
  const seed = Array.from(String(groupId)).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7)
  const drawn = members.filter((m) => m.receiverId)
  if (drawn.length < 3) return []

  const quizzes: Quiz[] = []
  const used = new Set<string>()
  const wanted = Math.min(count, drawn.length)

  for (let k = 0; quizzes.length < wanted && k < drawn.length * 3; k++) {
    const target = drawn[(seed + k * 5) % drawn.length]
    if (used.has(target.id)) continue
    used.add(target.id)

    const correctId = target.receiverId as string
    const decoys = members
      .filter((m) => m.id !== target.id && m.id !== correctId)
      .map((m) => m.id)
      .slice(0, 3)

    const pool = [correctId, ...decoys]
    const shift = (seed + k) % pool.length
    const options = [...pool.slice(shift), ...pool.slice(0, shift)]
    quizzes.push({ target, correctId, options })
  }
  return quizzes
}
