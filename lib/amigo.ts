import ptPT from '@/locales/pt-PT.json'
import ptBR from '@/locales/pt-BR.json'
import es from '@/locales/es.json'
import fr from '@/locales/fr.json'
import en from '@/locales/en.json'
import de from '@/locales/de.json'
import it from '@/locales/it.json'
import ru from '@/locales/ru.json'
import zh from '@/locales/zh.json'
import ja from '@/locales/ja.json'
import hi from '@/locales/hi.json'
import ar from '@/locales/ar.json'

export type Member = { id: string; name: string; gender: string; drawn: boolean; claimed?: boolean; receiverId?: string }
export type Group = { id: string; name: string; kind: 'familia' | 'empresa' | 'amigos'; language: string; revealAt: string; autoHours: 4 | 5; state: 'por_sortear' | 'sorteado' | 'revelado'; locked: boolean; members: Member[]; organizer: boolean }

export const LANGUAGES = [
  ['pt-PT', 'Português (Portugal)', 'Amigo oculto'], ['pt-BR', 'Português (Brasil)', 'Amigo secreto'], ['es', 'Español', 'Amigo invisible'], ['fr', 'Français', 'Père Noël secret'], ['en', 'English', 'Secret Santa'], ['de', 'Deutsch', 'Wichteln'], ['it', 'Italiano', 'Babbo Natale segreto'], ['ru', 'Русский', 'Тайный Санта'], ['zh', '简体中文', '秘密圣诞老人'], ['ja', '日本語', 'シークレットサンタ'], ['hi', 'हिन्दी', 'सीक्रेट सांता'], ['ar', 'العربية', 'سانتا السري'],
] as const

const copy: Record<string, Record<string, string>> = {
  'pt-PT': { home: 'Amigo oculto', lead: 'Um presente pensado com carinho. Uma surpresa guardada só para ti.', create: 'Criar grupo', join: 'Entrar num grupo', newModes: 'Novos modos a caminho', createTitle: 'Vamos preparar a surpresa', groupName: 'Nome do grupo', kind: 'Este grupo é de', family: 'Família', work: 'Empresa', friends: 'Amigos', language: 'Idioma do grupo', date: 'Data e hora da revelação', auto: 'Revelar automaticamente', createNow: 'Criar grupo', back: 'Voltar', share: 'Partilhar convite', addMember: 'Adicionar pessoa', memberName: 'Nome da pessoa', add: 'Adicionar', start: 'Entrar no grupo', search: 'Qual é o teu nome?', find: 'Continuar', guess: 'És', yes: 'Sim, sou eu', no: 'Não', notFound: 'Pergunta ao organizador!', reveal: 'Tirar o meu', soon: 'Está quase…', suspense: 'Não vais acreditar em quem te calhou…', go: 'Vamos lá', skip: 'Pular', yours: 'O teu amigo oculto é', personality: 'Esperavas que fosse…?', gifts: 'Ideias de presentes', assistant: 'Assistente de presentes', revealAll: 'Ver a revelação', organizer: 'Painel do organizador', count: 'já tiraram o nome', locked: 'A lista de pessoas está fechada', members: 'Pessoas', revealNow: 'Já realizado', pairs: 'Quem calhou com quem', home404: 'Voltar ao início', notFoundPage: 'Esta página não existe.', giftsPrompt: 'O que gostarias de oferecer?', send: 'Enviar', export: 'Exportar conversa', shareText: 'Vê quem é o teu amigo oculto no link', countdown: 'A revelação acontece em', categories: 'Casa · Tecnologia · Experiências · Cozinha · Desporto · Beleza · Livros', end: 'Até para o ano…' },
  'pt-BR': { home: 'Amigo secreto', lead: 'Um presente pensado com carinho. Uma surpresa guardada só para você.', create: 'Criar grupo', join: 'Entrar em um grupo', newModes: 'Novos modos a caminho', createTitle: 'Vamos preparar a surpresa', groupName: 'Nome do grupo', kind: 'Este grupo é de', family: 'Família', work: 'Empresa', friends: 'Amigos', language: 'Idioma do grupo', date: 'Data e hora da revelação', auto: 'Revelar automaticamente', createNow: 'Criar grupo', back: 'Voltar', share: 'Compartilhar convite', addMember: 'Adicionar pessoa', memberName: 'Nome da pessoa', add: 'Adicionar', start: 'Entrar no grupo', search: 'Qual é o seu nome?', find: 'Continuar', guess: 'Você é', yes: 'Sim, sou eu', no: 'Não', notFound: 'Pergunte ao organizador!', reveal: 'Tirar o meu', soon: 'Está quase…', suspense: 'Você não vai acreditar em quem tirou…', go: 'Vamos lá', skip: 'Pular', yours: 'O seu amigo secreto é', personality: 'Esperava que fosse…?', gifts: 'Ideias de presentes', assistant: 'Assistente de presentes', revealAll: 'Ver a revelação', organizer: 'Painel do organizador', count: 'já tiraram o nome', locked: 'A lista de pessoas está fechada', members: 'Pessoas', revealNow: 'Já realizado', pairs: 'Quem tirou quem', home404: 'Voltar ao início', notFoundPage: 'Esta página não existe.', giftsPrompt: 'O que gostaria de dar de presente?', send: 'Enviar', export: 'Exportar conversa', shareText: 'Veja quem é o seu amigo secreto pelo link', countdown: 'A revelação acontece em', categories: 'Casa · Tecnologia · Experiências · Cozinha · Esporte · Beleza · Livros', end: 'Até o ano que vem…' },
  es: { home: 'Amigo invisible', lead: 'Un regalo pensado con cariño. Una sorpresa guardada solo para ti.', create: 'Crear grupo', join: 'Unirse a un grupo', newModes: 'Nuevos modos próximamente', createTitle: 'Preparemos la sorpresa', groupName: 'Nombre del grupo', kind: 'Este grupo es de', family: 'Familia', work: 'Empresa', friends: 'Amigos', language: 'Idioma del grupo', date: 'Fecha y hora de la revelación', auto: 'Revelar automáticamente', createNow: 'Crear grupo', back: 'Volver', share: 'Compartir invitación', addMember: 'Añadir persona', memberName: 'Nombre de la persona', add: 'Añadir', start: 'Entrar al grupo', search: '¿Cómo te llamas?', find: 'Continuar', guess: '¿Eres', yes: 'Sí, soy yo', no: 'No', notFound: '¡Pregunta al organizador!', reveal: 'Descubrir el mío', soon: 'Ya casi…', suspense: 'No vas a creer quién te tocó…', go: 'Vamos', skip: 'Saltar', yours: 'Tu amigo invisible es', personality: '¿Esperabas que fuera…?', gifts: 'Ideas de regalos', assistant: 'Asistente de regalos', revealAll: 'Ver la revelación', organizer: 'Panel del organizador', count: 'ya descubrieron su nombre', locked: 'La lista está cerrada', members: 'Personas', revealNow: 'Ya se ha celebrado', pairs: 'Quién tiene a quién', home404: 'Volver al inicio', notFoundPage: 'Esta página no existe.', giftsPrompt: '¿Qué te gustaría regalar?', send: 'Enviar', export: 'Exportar conversación', shareText: 'Descubre quién es tu amigo invisible en el enlace', countdown: 'La revelación será en', categories: 'Casa · Tecnología · Experiencias · Cocina · Deporte · Belleza · Libros', end: 'Hasta el próximo año…' },
  en: { home: 'Secret Santa', lead: 'A thoughtful gift. A little surprise, just for you.', create: 'Create a group', join: 'Join a group', newModes: 'New ways to celebrate are coming', createTitle: 'Let’s set up a surprise', groupName: 'Group name', kind: 'This group is for', family: 'Family', work: 'Work', friends: 'Friends', language: 'Group language', date: 'Reveal date and time', auto: 'Reveal automatically', createNow: 'Create group', back: 'Back', share: 'Share invite', addMember: 'Add a person', memberName: 'Person’s name', add: 'Add', start: 'Enter group', search: 'What’s your name?', find: 'Continue', guess: 'Are you', yes: 'Yes, that’s me', no: 'No', notFound: 'Ask the organizer!', reveal: 'Draw my name', soon: 'Almost there…', suspense: 'You won’t believe who you got…', go: 'Let’s go', skip: 'Skip', yours: 'Your Secret Santa match is', personality: 'Were you expecting…?', gifts: 'Gift ideas', assistant: 'Gift assistant', revealAll: 'See the reveal', organizer: 'Organizer panel', count: 'have drawn their name', locked: 'The member list is locked', members: 'People', revealNow: 'We’ve celebrated', pairs: 'Who got whom', home404: 'Back to home', notFoundPage: 'This page doesn’t exist.', giftsPrompt: 'What would you like to give?', send: 'Send', export: 'Export conversation', shareText: 'See who your Secret Santa is at this link', countdown: 'The reveal is in', categories: 'Home · Technology · Experiences · Kitchen · Sports · Beauty · Books', end: 'Until next year…' },
}

const locales: Record<string, Record<string, unknown>> = { 'pt-PT': ptPT, 'pt-BR': ptBR, es, fr, en, de, it, ru, zh, ja, hi, ar }

export function t(lang: string, key: string, values: Record<string, string> = {}) {
  const entry = locales[lang]?.[key] ?? locales.en[key]
  if (typeof entry !== 'string') return key
  return Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, value), entry)
}

export function localizedGiftIdeas(lang: string) {
  const ideas = locales[lang]?.giftIdeas ?? locales.en.giftIdeas
  return (ideas as [string, string][]).map(([category, name], index) => ({ category, name, audience: 'all', price: ['€€', '€', '€€€', '€€', '€€', '€€', '€'][index] }))
}
export function normalizeName(value: string) { return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim().replace(/\s+/g, ' ') }
export function levenshtein(a: string, b: string) {
  const previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) { let diagonal = previous[0]; previous[0] = i; for (let j = 1; j <= b.length; j++) { const old = previous[j]; previous[j] = Math.min(previous[j] + 1, previous[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1)); diagonal = old } }
  return previous[b.length]
}
export function createCycle(members: Member[], previousPairs: string[] = []) {
  if (members.length < 3) throw new Error('minimum-three')
  const ids = members.map((member) => member.id)
  for (let attempt = 0; attempt < 500; attempt++) {
    const receivers = [...ids].sort(() => Math.random() - 0.5)
    if (ids.some((giver, i) => giver === receivers[i])) continue
    const pairs = ids.map((giver, i) => `${giver}:${receivers[i]}`)
    if (pairs.some((pair) => previousPairs.includes(pair))) continue
    return Object.fromEntries(ids.map((giver, i) => [giver, receivers[i]]))
  }
  const receivers = [...ids.slice(1), ids[0]]
  return Object.fromEntries(ids.map((giver, i) => [giver, receivers[i]]))
}
export const giftIdeas = [
  { category: 'Casa', name: 'Uma manta macia para dias lentos', audience: 'all', price: '€€' }, { category: 'Tecnologia', name: 'Suporte dobrável para telemóvel', audience: 'all', price: '€' }, { category: 'Experiências', name: 'Uma tarde de cerâmica a dois', audience: 'all', price: '€€€' }, { category: 'Cozinha', name: 'Azeite especial de produtor local', audience: 'all', price: '€€' }, { category: 'Desporto', name: 'Garrafa térmica para levar consigo', audience: 'all', price: '€€' }, { category: 'Beleza', name: 'Kit de cuidados com ingredientes suaves', audience: 'f', price: '€€' }, { category: 'Livros', name: 'Um livro escolhido a pensar nele', audience: 'all', price: '€' }, { category: 'Casa', name: 'Uma vela com aroma de pinho', audience: 'all', price: '€' }, { category: 'Experiências', name: 'Bilhetes para um espetáculo', audience: 'all', price: '€€€' }, { category: 'Tecnologia', name: 'Coluna compacta para música', audience: 'm', price: '€€€' }, { category: 'Cozinha', name: 'Caderno de receitas para guardar', audience: 'all', price: '€' }, { category: 'Desporto', name: 'Aula experimental de escalada', audience: 'all', price: '€€' }, { category: 'Livros', name: 'Uma edição ilustrada de um clássico', audience: 'all', price: '€€' }, { category: 'Beleza', name: 'Creme de mãos para o inverno', audience: 'all', price: '€' }, { category: 'Casa', name: 'Jogo de chá para partilhar', audience: 'all', price: '€€' },
]
