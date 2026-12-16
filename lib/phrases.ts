const PT = [
  'Respira. Agora faz cara de quem não sabe de nada.',
  'Guarda bem este nome. As paredes têm ouvidos.',
  'Missão aceite: descobrir o que esta pessoa quer sem perguntar.',
  'A partir de agora, toda conversa é uma pista.',
  'Nem uma palavra. Nem à tua pessoa de confiança.',
  'Se te perguntarem, finge que ainda não tiraste.',
]
const EN = [
  'Breathe. Now look like you know nothing.',
  'Keep this name safe. Walls have ears.',
  'Your mission: find out what they want without asking.',
  'From now on, every chat is a clue.',
]

export function phrase(lang: string, seed: string) {
  const list = lang.startsWith('pt') ? PT : EN
  const n = Array.from(seed).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  return list[n % list.length]
}

export function suspense(lang: string) {
  return lang.startsWith('pt')
    ? { title0: 'Há um nome à tua espera.', text0: 'Confirma que ninguém está a espreitar.', title1: 'É agora…', text1: 'Guarda o ecrã só para ti.' }
    : { title0: 'A name is waiting for you.', text0: 'Make sure nobody is peeking.', title1: 'Here it comes…', text1: 'Keep your screen to yourself.' }
}
