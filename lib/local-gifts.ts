type Args = { participantId: string; groupId: string; gender: string; page: number; excluded: string[] }

// categoria, título, preço aproximado, só para (f/m)
const LIST: [string, string, string, string?][] = [
  ['Casa', 'Caneca personalizada com nome ou foto', 'até 10 000 Kz'],
  ['Casa', 'Moldura com uma foto vossa', 'até 10 000 Kz'],
  ['Casa', 'Vela aromática', 'até 10 000 Kz'],
  ['Casa', 'Conjunto de copos', '10 000 – 20 000 Kz'],
  ['Casa', 'Toalha de banho', '10 000 – 20 000 Kz'],
  ['Cozinha', 'Garrafa térmica', '10 000 – 20 000 Kz'],
  ['Cozinha', 'Cesta com bolachas, chocolates e sumo', '10 000 – 20 000 Kz'],
  ['Cozinha', 'Café angolano', 'até 10 000 Kz'],
  ['Tecnologia', 'Auriculares', '10 000 – 20 000 Kz'],
  ['Tecnologia', 'Power bank', '10 000 – 20 000 Kz'],
  ['Tecnologia', 'Capa para o telemóvel', 'até 10 000 Kz'],
  ['Moda', 'Chinelos confortáveis', 'até 10 000 Kz'],
  ['Moda', 'Boné', 'até 10 000 Kz'],
  ['Moda', 'T-shirt', 'até 10 000 Kz'],
  ['Moda', 'Peça em pano africano', '10 000 – 20 000 Kz'],
  ['Moda', 'Brincos ou colar', 'até 10 000 Kz', 'f'],
  ['Moda', 'Carteira', '10 000 – 20 000 Kz', 'm'],
  ['Beleza', 'Creme corporal', 'até 10 000 Kz'],
  ['Beleza', 'Perfume', 'mais de 20 000 Kz'],
  ['Lazer', 'Jogo de cartas (UNO)', 'até 10 000 Kz'],
  ['Lazer', 'Livro', '10 000 – 20 000 Kz'],
  ['Lazer', 'Bola de futebol', '10 000 – 20 000 Kz'],
]

export function selectLocalGifts({ participantId, groupId, gender, page }: Args) {
  let seed = Array.from(participantId + groupId).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  const items = LIST.map(([category, title, price, only], i) => ({ id: `ao-${i}`, category, title, price, only, description: '' }))
    .filter((g) => !g.only || g.only === gender)
    .map((g) => ({ g, order: (seed = (seed * 1103515245 + 12345) >>> 0) }))
    .sort((a, b) => a.order - b.order)
    .map((x) => x.g)
  return items.slice(page * 6, page * 6 + 6)
}
