import giftData from '@/locales/gifts-pt-PT.json'

export type GiftCategory = keyof typeof giftData.categories
export type GiftIdea = { id: string; category: GiftCategory; title: string; description: string; price: '€' | '€€' | '€€€'; gender: 'f' | 'm' | 'n' }

const catalog = giftData.categories as Record<GiftCategory, string[]>
const refinements = giftData.refinements
const copyDescriptions = giftData.descriptions
const categories = Object.keys(catalog) as GiftCategory[]

export const giftCatalog: GiftIdea[] = categories.flatMap((category, categoryIndex) => catalog[category].flatMap((base, index) => refinements.map((refinement, variant) => ({
  id: `${categoryIndex + 1}-${index + 1}-${variant + 1}`,
  category,
  title: `${base} ${refinement}`,
  description: copyDescriptions[(index + variant + categoryIndex) % copyDescriptions.length],
  price: (['€', '€€', '€€€', '€€'][((index * 2 + variant + categoryIndex) % 4)] as GiftIdea['price']),
  gender: (['n', 'f', 'm', 'n'][((index + categoryIndex + variant) % 4)] as GiftIdea['gender']),
}))))

function hashSeed(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index++) hash = Math.imul(hash ^ value.charCodeAt(index), 16777619)
  return hash >>> 0
}

function randomFrom(seed: number) {
  let state = seed || 1
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function selectGiftIdeas({ participantId, groupId, gender, page = 0, excluded = [] }: { participantId: string; groupId: string; gender: string; page?: number; excluded?: string[] }) {
  const eligible = giftCatalog.filter((idea) => gender === 'f' ? idea.gender === 'f' || idea.gender === 'n' : gender === 'm' ? idea.gender === 'm' || idea.gender === 'n' : idea.gender === 'n')
  const random = randomFrom(hashSeed(`${participantId}:${groupId}:${page}`))
  const pool = eligible.filter((idea) => !excluded.includes(idea.id))
  for (let index = pool.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]]
  }
  const selected: GiftIdea[] = []
  const countByCategory = new Map<GiftCategory, number>()
  for (const idea of pool) {
    if ((countByCategory.get(idea.category) ?? 0) >= 2) continue
    selected.push(idea)
    countByCategory.set(idea.category, (countByCategory.get(idea.category) ?? 0) + 1)
    if (selected.length === 6) break
  }
  return selected
}
