'use client'

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown, Gift, MessageCircle, Plus, Share2, Trash2, Users } from 'lucide-react'
import { SavePlace } from './save-place'
import { DrawScreen } from './draw-screen'
import fx from './motion.module.css'
import { phrase, suspense } from '@/lib/phrases'
import { selectLocalGifts } from '@/lib/local-gifts'
import { DecodeText } from './decode-text'
import { QuizGame } from './quiz-game'
import { RevealFlow } from './reveal-flow'
import { BootLine } from './boot-line'
import { RevealText } from './reveal-text'
import { LoadingGate } from './loading-gate'
import { StoryBackground } from './story-background'
import { Countdown } from './countdown'
import { LANGUAGES, levenshtein, normalizeName, t, type Group, type Member } from '@/lib/amigo'
import { selectGiftIdeas } from '@/lib/gift-catalog'
import {
  addParticipant, assistantGet, assistantSend, claimParticipant, createGroup as apiCreateGroup, currentUserId, deleteGroup,
  draw, errorKey, joinGroup, listPhotoUrls, markRevealed, myProfile, organizerOverview, readToken, removeParticipant,
  revealPairs, uploadPhoto, type Gender, type JoinResult, type Overview, type Profile,
} from '@/lib/amigo-api'

const ASSISTANT_ON: boolean = false
type Screen = 'home' | 'create' | 'group' | 'lookup' | 'confirm' | 'pre-draw' | 'suspense' | 'match' | 'ideas' | 'end' | 'assistant' | 'reveal' | 'quiz'

const select = 'w-full rounded-xl border border-white/10 bg-[#181818] px-4 py-3.5 text-base text-white outline-none transition focus:border-[#F09088]'
const button = 'flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-base font-semibold text-[#181818] transition hover:bg-[#f5d2ce] disabled:cursor-not-allowed disabled:opacity-45'
const secondary = 'flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-medium text-white transition hover:border-[#F09088]/70 hover:bg-white/5 disabled:opacity-40'

// Aceita o código sozinho ou um link completo (/grupo/CODIGO)
function parseCode(raw: string) {
  const last = raw.trim().replace(/\/+$/, '').split('/').pop() ?? ''
  return last.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

function membersFromPairs(pairs: { giver_id: string; giver_name: string; receiver_id: string }[]): Member[] {
  return pairs.map((p) => ({ id: p.giver_id, name: p.giver_name, gender: 'nd', drawn: true, receiverId: p.receiver_id }))
}

function fromJoin(d: JoinResult): Group {
  return {
    id: d.id, name: d.name, kind: d.kind, language: d.language, revealAt: d.reveal_at,
    autoHours: d.auto_reveal_hours, state: d.revealed ? 'revelado' : 'por_sortear', locked: d.locked, organizer: false,
    members: d.members.map((m) => ({ id: m.id, name: m.name, gender: 'nd', drawn: false, claimed: m.claimed })),
  }
}

function fromOverview(o: Overview): Group {
  return {
    id: o.id, name: o.name, kind: o.kind, language: o.language, revealAt: o.reveal_at,
    autoHours: o.auto_reveal_hours,
    state: o.revealed ? 'revelado' : o.drawn_count > 0 ? 'sorteado' : 'por_sortear',
    locked: o.locked, organizer: true,
    members: o.people.map((p) => ({ id: p.id, name: p.name, gender: p.gender ?? 'nd', drawn: p.drew, claimed: p.claimed })),
  }
}

function fromProfile(p: Profile, members: Member[]): Group {
  return {
    id: p.group_id, name: p.group_name, kind: p.kind, language: p.language, revealAt: p.reveal_at,
    autoHours: p.auto_reveal_hours, state: p.revealed ? 'revelado' : p.drawn ? 'sorteado' : 'por_sortear',
    locked: p.locked, organizer: false, members,
  }
}

export default function AmigoApp({ initialCode }: { initialCode?: string } = {}) {
  const [screen, setScreen] = useState<Screen>('home')
  const [lang, setLang] = useState('pt-PT')
  const [group, setGroup] = useState<Group | null>(null)
  const [code, setCode] = useState('')
  const [orgId, setOrgId] = useState<string | null>(null)
  const [lastOrgGroup, setLastOrgGroup] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [groupName, setGroupName] = useState('')
  const [kind, setKind] = useState<Group['kind']>('amigos')
  const [revealAt, setRevealAt] = useState('2026-12-24T23:00')
  const [autoHours, setAutoHours] = useState<4 | 5>(4)
  const [invite, setInvite] = useState('')
  const [newName, setNewName] = useState('')
  const [gender, setGender] = useState('nd')
  const [query, setQuery] = useState('')
  const [candidate, setCandidate] = useState<Member | null>(null)
  const [self, setSelf] = useState<Member | null>(null)
  const [match, setMatch] = useState<Member | null>(null)
  const [step, setStep] = useState(0)
  const [chat, setChat] = useState<{ role: 'assistant' | 'user'; text: string }[]>([])
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [storyCountdown, setStoryCountdown] = useState(3)
  const [proofCount, setProofCount] = useState(0)
  const [revealStep, setRevealStep] = useState(0)
  const [familyPhotos, setFamilyPhotos] = useState<string[]>([])
  const [giftPage, setGiftPage] = useState(0)
  const [shownGiftIds, setShownGiftIds] = useState<string[]>([])
  const [clock, setClock] = useState(Date.now())
  const [holding, setHolding] = useState(false)
  const holdTimer = useRef<number | null>(null)
  const [chatBusy, setChatBusy] = useState(false)
  const [turnsLeft, setTurnsLeft] = useState<number | null>(null)

  const isOrganizer = !!orgId && group?.id === orgId

  useEffect(() => {
    const browserLanguage = navigator.language.toLowerCase()
    const found = LANGUAGES.find(([code]) => browserLanguage.startsWith(code.toLowerCase()))
    if (found) setLang(found[0])
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = t(lang, 'home')
  }, [lang])
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => () => {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current)
  }, [])
  useEffect(() => () => { familyPhotos.forEach((url) => URL.revokeObjectURL(url)) }, [])
  useEffect(() => {
    if (screen !== 'suspense' || step !== 1) return
    if (storyCountdown <= 0) { setScreen('match'); return }
    const timer = window.setTimeout(() => setStoryCountdown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [screen, step, storyCountdown])
  useEffect(() => {
    const target = group?.members.length ?? 0
    if (screen !== 'suspense' || step !== 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setProofCount(target); return }
    setProofCount(0)
    const started = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const progress = Math.min((now - started) / 800, 1)
      setProofCount(Math.round(target * progress))
      if (progress < 1) frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [screen, step, group?.members.length])

  const copyText = (key: string, values: Record<string, string> = {}) => t(lang, key, values)

  const errorMessage = (e: unknown) => {
    const map: Record<string, string> = {
      duplicate_name: copyText('duplicate'),
      membership_locked: copyText('locked'),
      already_revealed: copyText('revealUnavailable'),
      min_three: copyText('minMembers'),
      giver_already_drew: copyText('locked'),
      name_taken: copyText('nameTaken'),
      not_organizer: copyText('notFound'),
      group_not_found: copyText('notFound'),
    }
    return map[errorKey(e)] ?? `${copyText('drawFailed')} [${errorKey(e)}]`
  }

  // ---------- Carregar dados ----------

  // Limpa tudo o que pertence ao grupo anterior (pessoa, sorteado, chat, fotos e ecrã de sorteio)
  const resetSession = () => {
    setSelf(null); setMatch(null); setToken(null); setCandidate(null); setQuery('')
    setStep(0); setRevealStep(0); setStoryCountdown(3); setGiftPage(0); setShownGiftIds([])
    setChat([]); setMessage(''); setTurnsLeft(null); setFamilyPhotos([])
  }


  const loadOrganizer = async (id: string) => {
    const overview = await organizerOverview(id)
    setOrgId(id)
    setCode(overview.code)
    setGroup(fromOverview(overview))
  }

  const applyProfile = async (p: Profile, tok: string) => {
    const members = p.revealed ? membersFromPairs(await revealPairs(tok)) : []
    setToken(tok)
    setCode(p.group_code)
    setGroup((prev) => {
      const base = prev && prev.id === p.group_id ? prev : fromProfile(p, members)
      return {
        ...base,
        state: p.revealed ? 'revelado' : p.drawn ? 'sorteado' : base.state,
        locked: p.locked,
        members: p.revealed ? members : base.members,
      }
    })
    setSelf({ id: p.id, name: p.name, gender: p.gender ?? 'nd', drawn: p.drawn, receiverId: p.receiver_id ?? undefined })
    setMatch(p.drawn && p.receiver_id ? { id: p.receiver_id, name: p.receiver_name ?? '—', gender: p.receiver_gender ?? 'nd', drawn: true } : null)
  }

  const enterByCode = async (raw: string) => {
    const c = parseCode(raw)
    if (c.length !== 6) return setNotice(copyText('notFound'))
    setBusy(true)
    try {
      const data = await joinGroup(c)
      resetSession()
      setCode(data.code)
      setGroup(fromJoin(data))
      setScreen('group')
      const tok = readToken(data.code)
      if (tok) {
        try { await applyProfile(await myProfile(tok), tok) } catch { /* token antigo: entra como visitante */ }
      }
    } catch {
      setNotice(copyText('notFound'))
    } finally {
      setBusy(false)
    }
  }

  // Link pessoal (/?jogo=TOKEN): abre diretamente o jogo ou o estado da pessoa
  const enterByToken = async (tok: string) => {
    setBusy(true)
    try {
      resetSession()
      const p = await myProfile(tok)
      await applyProfile(p, tok)
      setScreen(p.revealed ? 'quiz' : 'group')
    } catch {
      setNotice(copyText('notFound'))
    } finally {
      setBusy(false)
    }
  }

  // ---------- Organizador ----------

  const openCreate = async () => {
    setNotice('')
    if (!(await currentUserId())) { window.location.href = '/entrar'; return }
    setScreen('create')
  }

  const createNow = async () => {
    if (!groupName.trim()) return setNotice(copyText('nameRequired'))
    setBusy(true)
    try {
      resetSession()
      const created = await apiCreateGroup({ name: groupName.trim(), kind, language: lang, revealAt: new Date(revealAt), autoHours })
      window.localStorage.setItem('amigo:orgGroup', created.id)
      setLastOrgGroup(created.id)
      await loadOrganizer(created.id)
      setGroupName(''); setNotice(''); setScreen('group')
    } catch (e) {
      setNotice(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const continueLast = async () => {
    if (!lastOrgGroup) return
    setBusy(true)
    try {
      resetSession()
      await loadOrganizer(lastOrgGroup)
      setScreen('group')
    } catch {
      window.localStorage.removeItem('amigo:orgGroup')
      setLastOrgGroup(null)
      setNotice(copyText('notFound'))
    } finally {
      setBusy(false)
    }
  }

  const addMember = async () => {
    if (!orgId || !group || !newName.trim()) return
    const normalized = normalizeName(newName)
    if (group.members.some((m) => normalizeName(m.name) === normalized)) return setNotice(copyText('duplicate'))
    const near = group.members.find((m) => levenshtein(normalizeName(m.name), normalized) <= 2)
    if (near && !window.confirm(copyText('duplicateWarning', { name: near.name }))) return
    try {
      await addParticipant(orgId, newName.trim().replace(/\s+/g, ' '), gender as Gender)
      setNewName(''); setNotice('')
      await loadOrganizer(orgId)
    } catch (e) {
      setNotice(errorMessage(e))
    }
  }

  const removeMember = async (participantId: string) => {
    if (!orgId || !window.confirm(copyText('removeMemberConfirm'))) return
    try {
      await removeParticipant(participantId)
      await loadOrganizer(orgId)
    } catch (e) {
      setNotice(errorMessage(e))
    }
  }

  const markRevealedNow = async () => {
    if (!orgId || !window.confirm(copyText('confirmReveal'))) return
    try {
      await markRevealed(orgId)
      await loadOrganizer(orgId)
      setNotice('')
    } catch (e) {
      setNotice(errorMessage(e))
    }
  }

  // ---------- Participante ----------

  const confirmClaim = async () => {
    if (!candidate || !code) return
    setBusy(true)
    try {
      const tok = await claimParticipant(code, candidate.id)
      await applyProfile(await myProfile(tok), tok)
      setGroup((prev) => prev ? { ...prev, members: prev.members.map((m) => m.id === candidate.id ? { ...m, claimed: true } : m) } : prev)
      setCandidate(null); setNotice(''); setScreen('group')
    } catch (e) {
      setNotice(errorKey(e) === 'name_taken' ? copyText('nameTaken') : copyText('notFound'))
      setScreen('lookup')
    } finally {
      setBusy(false)
    }
  }

  const drawName = async () => {
    if (!self || !token) return setNotice(copyText('drawFailed'))
    setBusy(true)
    try {
      await draw(token)
      const p = await myProfile(token)
      await applyProfile(p, token)
      setStep(0); setStoryCountdown(3); setGiftPage(0); setShownGiftIds([])
      setChat([{ role: 'assistant', text: copyText('hello', { name: p.name, match: p.receiver_name ?? '' }) }])
      setNotice('')
      setScreen('suspense')
    } catch (e) {
      setNotice(errorKey(e) === 'min_three' ? copyText('minMembers') : copyText('drawFailed'))
    } finally {
      setBusy(false)
    }
  }

  const beginLongPress = () => {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current)
    setHolding(true)
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null
      setHolding(false)
      if ('vibrate' in navigator) navigator.vibrate(35)
      void drawName()
    }, 1500)
  }

  const cancelLongPress = () => {
    if (holdTimer.current === null) return
    window.clearTimeout(holdTimer.current)
    holdTimer.current = null
    setHolding(false)
    setNotice(copyText('holdRelease'))
  }

  const openReveal = async () => {
    if (!token) return setNotice(copyText('revealUnavailable'))
    setBusy(true)
    try {
      const members = membersFromPairs(await revealPairs(token))
      setGroup((prev) => (prev ? { ...prev, state: 'revelado', members } : prev))
      setRevealStep(0)
      setScreen('reveal')
    } catch {
      setNotice(copyText('revealUnavailable'))
    } finally {
      setBusy(false)
    }
  }

  const openQuiz = async () => {
    if (!token) return setNotice(copyText('revealUnavailable'))
    try {
      if (!group?.members.some((m) => m.receiverId)) {
        const members = membersFromPairs(await revealPairs(token))
        setGroup((prev) => (prev ? { ...prev, members } : prev))
      }
      setScreen('quiz')
    } catch {
      setNotice(copyText('revealUnavailable'))
    }
  }

  const uploadFamilyPhoto = async (file: File) => {
    if (!token) return
    if (familyPhotos.length >= 10) return setNotice(copyText('photoLimit'))
    setBusy(true)
    try {
      await uploadPhoto(token, file)
      setFamilyPhotos(await listPhotoUrls(token))
      setNotice('')
    } catch (e) {
      const key = e instanceof Error ? e.message : ''
      setNotice(key === 'photo_limit' ? copyText('photoLimit') : key === 'not_revealed' ? copyText('revealUnavailable') : copyText('photoTooBig'))
    } finally {
      setBusy(false)
    }
  }

  const loadFamilyPhotos = async () => {
    if (!token) return
    try { setFamilyPhotos(await listPhotoUrls(token)) } catch { /* sem fotos por agora */ }
  }

  const sendMessage = async () => {
    const text = message.trim()
    if (!text || !token || chatBusy) return
    setChatBusy(true)
    setChat((items) => [...items, { role: 'user', text }])
    setMessage('')
    try {
      const result = await assistantSend(token, text)
      setChat((items) => [...items, { role: 'assistant', text: result.reply }])
      setTurnsLeft(result.turnsLeft)
    } catch (e) {
      const key = e instanceof Error ? e.message : ''
      setChat((items) => [...items, { role: 'assistant', text: copyText(key === 'limit' ? 'chatLimitHit' : 'chatUnavailable') }])
      if (key === 'limit') setTurnsLeft(0)
    } finally {
      setChatBusy(false)
    }
  }

  const deleteGroupNow = async () => {
    if (!orgId || !window.confirm(copyText('deleteGroupConfirm'))) return
    setBusy(true)
    try {
      await deleteGroup(orgId)
      window.localStorage.removeItem('amigo:orgGroup')
      setLastOrgGroup(null); setOrgId(null); setGroup(null); setCode(''); setFamilyPhotos([])
      setScreen('home')
      setNotice(copyText('deletedGroup'))
    } catch (e) {
      setNotice(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  // Fotos e histórico do assistente carregam quando o ecrã abre
  useEffect(() => {
    if (screen === 'reveal' && token) void loadFamilyPhotos()
    if (screen === 'assistant' && token) {
      assistantGet(token)
        .then(({ history, turnsLeft: left }) => {
          setTurnsLeft(left)
          setChat(history.length
            ? history.map((h) => ({ role: h.role, text: h.content }))
            : [{ role: 'assistant', text: copyText('hello', { name: self?.name ?? '', match: match?.name ?? '' }) }])
        })
        .catch(() => setNotice(copyText('chatUnavailable')))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, token])

  const groupLink = () => `${window.location.origin}/grupo/${code}`

  const share = async () => {
    try {
      await navigator.clipboard.writeText(groupLink())
      setNotice(copyText('copied'))
    } catch {
      setNotice(groupLink())
    }
  }

  const handleShareNative = async () => {
    if (navigator.share && group) {
      try {
        await navigator.share({ title: group.name, text: copyText('shareText'), url: groupLink() })
        return
      } catch { /* cancelado: cai para cópia */ }
    }
    await share()
  }

  const copyGameLink = async () => {
    if (!token) return
    const url = `${window.location.origin}/?jogo=${token}`
    try {
      await navigator.clipboard.writeText(url)
      setNotice(copyText('gameLinkCopied'))
    } catch {
      setNotice(url)
    }
  }

  // ---------- Histórias ----------

  const advance = () => {
    if (screen === 'suspense') {
      if (step === 0) { setStoryCountdown(3); setStep(1) }
      return
    }
    if (screen === 'match') setScreen('ideas')
    else if (screen === 'ideas') setScreen('end')
    else if (screen === 'end') setScreen('group')
    else if (screen === 'reveal') setRevealStep((value) => Math.min(value + 1, 5))
  }

  const giftIdeas = self && group ? (lang.startsWith('pt') ? selectLocalGifts : selectGiftIdeas)({ participantId: self.id, groupId: group.id, gender: match?.gender ?? 'nd', page: giftPage, excluded: shownGiftIds }) : []

  const refreshIdeas = () => {
    setShownGiftIds((ids) => [...ids, ...giftIdeas.map((idea) => idea.id)])
    setGiftPage((page) => page + 1)
  }

  const handleStoryCanvasClick = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('button, input, select, label, article')) return
    const forward = event.clientX >= window.innerWidth / 2
    if (screen === 'suspense') {
      if (forward) advance()
      else if (step === 1) { setStep(0); setStoryCountdown(3) }
    } else if (screen === 'match') setScreen(forward ? 'ideas' : 'suspense')
    else if (screen === 'ideas') setScreen(forward ? 'end' : 'match')
    else if (screen === 'end') setScreen(forward ? 'group' : 'ideas')
    else if (screen === 'reveal') setRevealStep((value) => Math.max(0, Math.min(value + (forward ? 1 : -1), 5)))
  }

  const storyScreens: Screen[] = ['suspense', 'match', 'ideas', 'end', 'reveal']
  const isStory = storyScreens.includes(screen)

  useEffect(() => {
    if (!isStory) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') advance()
      if (event.key === 'ArrowLeft' && screen === 'reveal') setRevealStep((value) => Math.max(0, value - 1))
      if (event.key === 'ArrowLeft' && screen === 'suspense' && step === 1) { setStep(0); setStoryCountdown(3) }
      if (event.key === 'ArrowLeft' && screen === 'match') setScreen('suspense')
      if (event.key === 'ArrowLeft' && screen === 'ideas') setScreen('match')
      if (event.key === 'ArrowLeft' && screen === 'end') setScreen('ideas')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isStory, screen, step])

  // Atualiza o painel do organizador enquanto está aberto
  useEffect(() => {
    if (!orgId || screen !== 'group') return
    const id = window.setInterval(() => { loadOrganizer(orgId).catch(() => undefined) }, 8000)
    return () => window.clearInterval(id)
  }, [orgId, screen])

  // Ao abrir: código/link na URL ou link pessoal (?jogo=)
  useEffect(() => {
    setLastOrgGroup(window.localStorage.getItem('amigo:orgGroup'))
    const jogo = new URLSearchParams(window.location.search).get('jogo')
    if (initialCode) void enterByCode(initialCode)
    else if (jogo) void enterByToken(jogo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const countdownDays = group ? Math.max(0, Math.ceil((new Date(group.revealAt).getTime() - clock) / 86400000)) : 0
  const countdownLabel = copyText('countdown').replace(/\s+(?:em|in)$/i, '')
  const countdownText = group && countdownDays > 0 ? `${countdownLabel} ${new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(countdownDays, 'day')}` : ''
  const activeStoryStep = screen === 'suspense' && step === 1 ? 1 : screen === 'match' ? 2 : screen === 'ideas' ? 3 : screen === 'end' ? 4 : 0
  const isAr = lang === 'ar'
  const available = group?.members.filter((m) => !m.claimed) ?? []
  const matchedNames = useMemo(() => {
    if (!group || normalizeName(query).length < 2) return []
    const value = normalizeName(query)
    return group.members.filter((member) => (normalizeName(member.name).includes(value) || levenshtein(normalizeName(member.name), value) <= Math.max(1, Math.floor(value.length / 4))))
  }, [group, query])

  return <>
    <BootLine label={copyText('home')} />
  <main dir={isAr ? 'rtl' : 'ltr'} data-screen={screen} className={`story-shell relative min-h-screen overflow-hidden bg-[#121212] text-white ${isStory ? 'is-story' : ''}`}>
    <StoryBackground variant={isStory ? 'text' : 'full'} />
    <div key={screen} className={`${fx.enter} relative z-10 mx-auto flex min-h-screen w-full flex-col ${screen === 'assistant' ? 'px-4 pb-5 pt-4 sm:px-6 sm:pb-8 sm:pt-5' : 'px-6 pb-8 pt-5'} md:pt-8 ${isStory ? 'max-w-[440px]' : screen === 'group' ? 'max-w-5xl' : screen === 'assistant' ? 'max-w-[440px] md:max-w-[680px] lg:max-w-[760px]' : 'max-w-[440px]'}`}>
      
      {isStory && <div className="mb-5 flex gap-1.5" aria-label={`${copyText('progress')} ${screen}`}>
        {Array.from({ length: screen === 'reveal' ? 6 : 5 }, (_, index) => <span key={`${screen}-${index}`} className={`h-1 flex-1 rounded-full ${screen === 'reveal' ? index <= revealStep ? 'bg-[#F09088]' : 'bg-white/20' : activeStoryStep >= index ? 'bg-[#F09088]' : 'bg-white/20'}`}/>) }
      </div>}
      <header className={`flex items-center justify-between ${isStory ? 'mb-6' : screen === 'assistant' ? 'mb-5' : 'mb-8'}`}>
        {isStory ? <button aria-label={copyText('home')} onClick={() => setScreen('home')} className="flex size-10 items-center justify-center rounded-full border border-white/15 text-white/80 transition hover:text-white"><ArrowLeft size={18}/></button> : <span aria-hidden="true" />}
        {isStory ? <button onClick={() => (screen === 'reveal' && revealStep < 3 ? setRevealStep(3) : setScreen(screen === 'reveal' || screen === 'ideas' || screen === 'end' ? 'group' : 'ideas'))} className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/70">{copyText('skip')}</button> : <label className="relative"><span className="sr-only">{copyText('language')}</span><select aria-label={copyText('language')} className="max-w-[130px] appearance-none rounded-lg border border-white/10 bg-transparent py-2 pl-3 pr-8 text-xs text-white" value={lang} onChange={(e) => setLang(e.target.value)}>{LANGUAGES.map(([code, label]) => <option className="bg-[#202020]" value={code} key={code}>{label}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-2.5 size-3 text-white/60"/></label>}
      </header>

      {screen === 'home' && <section className="home-stage flex flex-1 flex-col justify-center gap-7 pb-12">
        <div className="home-hero story-page">
          
          <h1 className="home-title font-display text-balance text-[clamp(2.75rem,13vw,5rem)] font-bold leading-[1.04] tracking-[-0.06em] text-[#F09088]"><RevealText text={copyText('home')} className="sr-only" /><span aria-hidden="true" className="contents"><RevealText text={copyText('home')} as="span" /></span></h1>
          
        </div>
        <div className="home-actions flex flex-col gap-3">
          <button className={`${button} home-primary`} disabled={busy} onClick={() => void openCreate()}><Plus size={18}/>{copyText('create')}</button>
          {lastOrgGroup && <button className={secondary} disabled={busy} onClick={() => void continueLast()}>{copyText('lastGroup')}</button>}
          <div className="home-join flex flex-col gap-3"><label htmlFor="invite" className="text-sm font-medium text-white/80">{copyText('join')}</label><div className="flex gap-2"><input id="invite" value={invite} onChange={(e) => setInvite(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void enterByCode(invite) }} autoComplete="off" autoCapitalize="characters" spellCheck={false} className={`${select} min-w-0 flex-1 font-mono tracking-wider`} placeholder={copyText('invitePlaceholder')}/><button disabled={busy} className="min-h-12 shrink-0 rounded-xl border border-white/15 px-5 text-sm font-medium text-white transition hover:border-[#F09088]/60 active:scale-[0.97] disabled:opacity-40" onClick={() => void enterByCode(invite)}>{copyText('enter')}</button></div></div>
        </div>
        <div className="flex flex-col items-center gap-2 pt-2 text-center text-xs text-white/40"><p>{copyText('newModes')}</p><nav aria-label={copyText('legal')} className="flex gap-4"><a className="underline underline-offset-4 hover:text-white/70" href="/privacidade">{copyText('privacy')}</a><a className="underline underline-offset-4 hover:text-white/70" href="/cookies">{copyText('cookies')}</a></nav></div>
      </section>}

      {screen === 'create' && <section className="flex flex-1 flex-col gap-5"><button className="mb-1 flex w-fit items-center gap-2 text-sm text-white/60" onClick={() => setScreen('home')}><ArrowLeft size={16}/>{copyText('back')}</button><div><p className="mb-2 text-sm text-[#F09088]">{copyText('startSimple')}</p><h1 className="font-display text-3xl font-semibold text-[#F09088]">{copyText('createTitle')}</h1></div>
        <label className="flex flex-col gap-2 text-sm">{copyText('groupName')}<input autoFocus value={groupName} onChange={(e) => setGroupName(e.target.value)} className={select} placeholder={copyText('groupExample')}/></label>
        <fieldset className="flex flex-col gap-2"><legend className="mb-1 text-sm">{copyText('kind')}</legend><div className="grid grid-cols-3 gap-2">{(['familia','empresa','amigos'] as const).map((item) => <button type="button" key={item} onClick={() => setKind(item)} className={`min-h-12 rounded-xl border px-2 text-sm ${kind === item ? 'border-[#F09088] bg-[#F09088]/10 text-[#F09088]' : 'border-white/10 text-white/70'}`}>{copyText(item === 'familia' ? 'family' : item === 'empresa' ? 'work' : 'friends')}</button>)}</div></fieldset>
        <label className="flex flex-col gap-2 text-sm">{copyText('language')}<select className={select} value={lang} onChange={(e) => setLang(e.target.value)}>{LANGUAGES.map(([code, label]) => <option className="bg-[#202020]" value={code} key={code}>{label}</option>)}</select></label>
        <label className="flex flex-col gap-2 text-sm">{copyText('date')}<input type="datetime-local" value={revealAt} onChange={(e) => setRevealAt(e.target.value)} className={select}/></label>
        <label className="flex flex-col gap-2 text-sm">{copyText('auto')}<select className={select} value={autoHours} onChange={(e) => setAutoHours(Number(e.target.value) as 4 | 5)}><option value="4">{copyText('after4')}</option><option value="5">{copyText('after5')}</option></select></label>
        {notice && <p role="alert" className="text-sm text-[#F09088]">{notice}</p>}<button className={button} disabled={busy} onClick={() => void createNow()}>{copyText('createNow')}<ArrowRight size={18}/></button>
      </section>}

      {screen === 'group' && group && <section className="organizer-panel flex flex-1 flex-col gap-5"><button className="flex w-fit items-center gap-2 text-sm text-white/60" onClick={() => setScreen('home')}><ArrowLeft size={16}/>{copyText('back')}</button><div className="organizer-overview rounded-2xl border border-[#F09088]/20 bg-[#202020] p-5"><p className="text-sm text-[#F09088]">{copyText(isOrganizer ? 'organizer' : 'groupName')}</p><h1 className="mt-1 font-display text-3xl font-semibold text-[#F09088]">{group.name}</h1>{isOrganizer && <p className="mt-2 text-sm text-white/60">{group.members.filter((m) => m.drawn).length} / {group.members.length} {copyText('count')}</p>}{countdownText && <p className="mt-3 text-sm leading-relaxed text-white/70" aria-live="polite">{countdownText}</p>}</div>
        <button onClick={() => void handleShareNative()} className={secondary}><Share2 size={16}/>{copyText('share')}</button>
        {isOrganizer && !group.locked && <div className="organizer-add rounded-2xl border border-white/10 bg-[#202020] p-4"><p className="mb-3 text-sm font-medium">{copyText('addMember')}</p><div className="flex flex-col gap-3"><input aria-label={copyText('memberName')} value={newName} onChange={(e) => setNewName(e.target.value)} className={select} placeholder={copyText('memberName')}/><select aria-label={copyText('genderLabel')} className={select} value={gender} onChange={(e) => setGender(e.target.value)}><option value="nd">{copyText('genderNoSay')}</option><option value="f">{copyText('female')}</option><option value="m">{copyText('male')}</option><option value="o">{copyText('other')}</option></select><button className={button} onClick={() => void addMember()}><Plus size={18}/>{copyText('add')}</button></div></div>}
        {group.locked && <p className="rounded-xl bg-[#1F4A3A]/50 px-4 py-3 text-sm text-white/80">{copyText('locked')}</p>}
        {isOrganizer && <div className="organizer-list rounded-2xl border border-white/10 bg-[#202020] p-4"><h2 className="mb-3 text-sm font-medium">{copyText('members')} <span className="text-white/50">· {group.members.length}</span></h2><ul className="flex flex-col divide-y divide-white/10">{group.members.map((member) => <li key={member.id} className="flex items-center justify-between gap-3 py-3 text-sm"><span>{member.name}</span><span className="flex items-center gap-3 text-xs text-white/50">{member.drawn ? <span className="text-[#F09088]">{copyText('drawn')}</span> : copyText('waiting')}{!member.drawn && !group.locked && <button type="button" aria-label={copyText('removeMember')} onClick={() => void removeMember(member.id)} className="text-white/50 transition hover:text-[#E8483C]"><Trash2 size={14}/></button>}</span></li>)}</ul></div>}
        {!self && <button onClick={() => { setQuery(''); setCandidate(null); setNotice(''); setScreen('lookup') }} className={button}><Users size={18}/>{copyText('start')}</button>}
        {self && !self.drawn && <button onClick={() => { setNotice(''); setScreen('pre-draw') }} className={button}><Gift size={18}/>{copyText('reveal')}</button>}
        {self?.drawn && <div className="flex flex-col gap-3"><button className={button} onClick={() => setScreen('match')}>{copyText('yours')} <ArrowRight size={16}/></button><button className={secondary} hidden={!ASSISTANT_ON} onClick={() => setScreen('assistant')}><MessageCircle size={16}/>{copyText('assistant')}</button></div>}
        {isOrganizer && group.state === 'sorteado' && <button className={secondary} onClick={() => void markRevealedNow()}>{copyText('revealNow')}</button>}
        {group.state === 'revelado' && token && <div className="flex flex-col gap-3"><button className={button} disabled={busy} onClick={() => void openReveal()}>{copyText('revealAll')}<ArrowRight size={16}/></button>{self?.drawn && <button className={secondary} hidden={!ASSISTANT_ON} onClick={() => setScreen('assistant')}><MessageCircle size={16}/>{copyText('assistant')}</button>}<button className={secondary} onClick={() => void openQuiz()}>{copyText('gamePlay')}</button><button className={secondary} onClick={() => void copyGameLink()}>{copyText('copyGameLink')}</button></div>}
        {isOrganizer && <button className={secondary} onClick={() => void deleteGroupNow()}>{copyText('deleteGroup')}</button>}
        {notice && <p role="status" className="text-sm text-[#F09088]">{notice}</p>}
      </section>}

      {screen === 'lookup' && group && <LoadingGate><section className="flex flex-1 flex-col gap-5"><button className="flex w-fit items-center gap-2 text-sm text-white/60" onClick={() => setScreen('group')}><ArrowLeft size={16}/>{copyText('back')}</button><div><p className="mb-2 text-sm text-[#F09088]">{group.name}</p><h1 className="font-display text-3xl font-semibold text-[#F09088]">{copyText('search')}</h1></div><input autoFocus value={query} onChange={(e) => { setQuery(e.target.value); setCandidate(null) }} className={select} placeholder={copyText('search')}/>
        {matchedNames.map((member) => <button key={member.id} disabled={member.claimed} className={`${secondary} justify-between`} onClick={() => { setCandidate(member); setScreen('confirm') }}><span>{member.name}</span>{member.claimed ? <span className="text-xs text-white/50">{copyText('taken')}</span> : <ArrowRight size={16}/>}</button>)}
        {query.length > 1 && matchedNames.length === 0 && <div className="flex flex-col gap-3"><p className="text-sm text-[#F09088]">{copyText('notFound')}</p><button onClick={() => setNotice(`${copyText('available')}: ${available.map((m) => m.name).join(', ') || copyText('notAdded')}`)} className={secondary}>{copyText('noMatch')}</button></div>}
        {notice && <p role="status" className="text-sm text-white/70">{notice}</p>}
      </section></LoadingGate>}
      {screen === 'confirm' && candidate && <section className="flex flex-1 flex-col justify-center gap-5"><div className="text-center"><div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full border border-[#F09088]/35 bg-[#F09088]/10 text-[#F09088]"><Check size={28}/></div><p className="text-white/70">{copyText('guess')}</p><h1 className="mt-1 font-display text-3xl font-semibold text-[#F09088]">{candidate.name}?</h1></div><button className={button} disabled={busy} onClick={() => void confirmClaim()}>{copyText('yes')}</button><button className={secondary} onClick={() => setScreen('lookup')}>{copyText('no')}</button></section>}
      {screen === 'pre-draw' && self && group && <div className="flex flex-1 flex-col gap-4"><DrawScreen lang={lang} busy={busy} name={self.name} onComplete={() => void drawName()} t={copyText} />{notice && <p role="status" className="text-center text-sm text-[#F09088]">{notice}</p>}<button type="button" onClick={() => setScreen('group')} className="min-h-11 text-sm text-white/70 underline underline-offset-4">{copyText('back')}</button></div>}

      {screen === 'suspense' && <section key={`suspense-${step}`} onClick={handleStoryCanvasClick} className="story-page flex flex-1 flex-col items-start justify-center gap-8 text-left"><p className="text-base text-white/70">{step === 0 ? `${proofCount} ${copyText('members').toLowerCase()} neste grupo` : copyText('yours')}</p><h1 className="font-display text-4xl font-semibold leading-tight text-[#F09088]">{step === 0 ? suspense(lang).title0 : suspense(lang).title1}</h1>{step === 1 && <p className="story-glow-number font-display text-6xl font-semibold text-white" aria-live="polite">{storyCountdown}</p>}<p className="text-base leading-relaxed text-white/70">{step === 0 ? suspense(lang).text0 : suspense(lang).text1}</p>{step === 0 && <button className={button} onClick={advance}>{copyText('go')}<ArrowRight size={18}/></button>}</section>}
      {screen === 'match' && <section onClick={handleStoryCanvasClick} className="story-page flex flex-1 flex-col items-start justify-center gap-6 text-left"><p className="text-base text-white/70">{lang.startsWith('pt') && match?.gender === 'f' ? (lang === 'pt-BR' ? 'Sua amiga secreta é' : 'A tua amiga oculta é') : copyText('yours')}</p><h1 aria-label={match?.name ?? '—'} className="font-display text-5xl font-semibold leading-tight text-[#F09088]" key={match?.name}><DecodeText text={match?.name ?? '—'} /></h1><div className="w-full border-t border-white/20 pt-5"><p className="text-base text-white/70">{copyText('personality')}</p><p className="mt-2 text-lg leading-relaxed">{phrase(lang, `${group?.id}${self?.id}`)}</p></div><button className={secondary + ' w-full'} onClick={advance}>{copyText('gifts')}<ArrowRight size={18}/></button></section>}
      {screen === 'ideas' && <LoadingGate><section className="flex flex-1 flex-col gap-5"><div><p className="text-sm text-white/70">{copyText('for')} {match?.name}</p><h1 className="font-display text-3xl font-semibold text-[#F09088]">{copyText('gifts')}</h1></div><p className="text-sm leading-relaxed text-white/65">{copyText('categories')}</p><div className="flex flex-col gap-2">{giftIdeas.map((idea) => <article key={idea.id} className="rounded-xl border border-white/10 bg-white/[.035] p-4"><div className="flex items-baseline justify-between gap-3"><p className="text-xs text-[#F09088]">{idea.category}</p><span className="shrink-0 text-xs text-white/50">{idea.price}</span></div><p className="mt-1 text-base font-medium leading-relaxed">{idea.title}</p><p className="mt-1 text-sm leading-relaxed text-white/65">{idea.description}</p></article>)}</div>{!giftIdeas.length && <p className="text-sm text-white/60">{copyText('noMoreIdeas')}</p>}<button className={secondary + ' w-full'} disabled={!giftIdeas.length} onClick={refreshIdeas}>{copyText('otherIdeas')}</button><button className={button} hidden={!ASSISTANT_ON} onClick={() => setScreen('assistant')}><MessageCircle size={18}/>{copyText('assistant')}</button><button className={secondary + ' w-full'} onClick={advance}>{copyText('next')}<ChevronDown size={18}/></button></section></LoadingGate>}
      {screen === 'end' && group && <section onClick={handleStoryCanvasClick} className="story-page flex flex-1 flex-col justify-center gap-6" key="individual-end"><p className="text-base text-white/70">{group.name}</p><Countdown target={group.revealAt} lang={lang} title={copyText('countdownTitle')} line={copyText('countdownLine')} />{token && code ? <SavePlace code={code} token={token} t={copyText} /> : null}<button className={secondary + ' w-full'} onClick={() => setScreen('group')}>{copyText('go')}<ArrowRight size={18}/></button></section>}
      {screen === 'assistant' && <section className="assistant-screen flex min-h-0 flex-1 flex-col gap-4">
        <header className="assistant-header flex items-center gap-3">
          <button className="assistant-back flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 text-white/70 transition hover:border-[#F09088]/50 hover:text-white" onClick={() => setScreen('group')} aria-label={copyText('back')}><ArrowLeft size={17}/></button>
          <div className="assistant-mark flex size-11 shrink-0 items-center justify-center rounded-full"><Gift size={19} aria-hidden="true"/></div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium tracking-wide text-white/55">{match?.name}</p>
            <h1 className="font-display text-xl font-semibold leading-tight text-[#F09088]">{copyText('assistant')}</h1>
          </div>
          <span className="assistant-status" aria-hidden="true"/>
        </header>
        <div className="assistant-conversation flex min-h-64 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl border border-white/10 p-4" role="log" aria-live="polite" aria-label={copyText('assistant')}>
          {chat.map((item, i) => <div key={i} className={`assistant-message flex items-end gap-2 ${item.role === 'user' ? 'assistant-message-user self-end' : 'assistant-message-bot self-start'}`}>
            {item.role === 'assistant' && <span className="assistant-avatar flex size-7 shrink-0 items-center justify-center rounded-full" aria-hidden="true"><Gift size={13}/></span>}
            <p className={`assistant-bubble max-w-[min(78vw,21rem)] rounded-2xl px-4 py-3 text-sm leading-relaxed ${item.role === 'user' ? 'bg-[#1F4A3A] text-white' : 'bg-white/[.07] text-white/90'}`}>{item.text}</p>
          </div>)}
          {turnsLeft !== null && turnsLeft <= 5 && <p className="assistant-limit text-xs leading-relaxed text-[#F09088]">{copyText('chatLimit')}</p>}
        </div>
        <div className="assistant-compose flex items-center gap-2 rounded-2xl border border-white/10 p-2">
          <input className="assistant-input min-w-0 flex-1 bg-transparent px-3 py-2 text-base text-white outline-none placeholder:text-white/40" aria-label={copyText('giftsPrompt')} value={message} onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) void sendMessage() }} placeholder={copyText('giftsPrompt')}/>
          <button className="assistant-send flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#181818] transition hover:bg-[#f5d2ce] disabled:cursor-not-allowed disabled:opacity-45" aria-label={copyText('send')} onClick={() => void sendMessage()} disabled={!message.trim() || chatBusy}><ArrowRight size={18}/></button>
        </div>
        <button className="assistant-export w-fit text-sm text-white/55 underline underline-offset-4 transition hover:text-white/85" onClick={() => { const text = chat.map((item) => `${item.role === 'user' ? self?.name : copyText('assistant')}: ${item.text}`).join('\n\n'); const blob = new Blob([text], { type: 'text/markdown' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'conversa-presentes.md'; a.click(); URL.revokeObjectURL(a.href) }}>{copyText('export')}</button>
      </section>}
      {screen === 'reveal' && group && <RevealFlow group={group} selfId={self?.id} step={revealStep} setStep={setRevealStep} familyPhotos={familyPhotos} onPhoto={(file) => void uploadFamilyPhoto(file)} onNotice={setNotice} onShare={() => void handleShareNative()} onCanvasClick={handleStoryCanvasClick} onExit={() => setScreen('group')} onPlay={() => void openQuiz()} dateLabel={new Date(group.revealAt).toLocaleDateString(lang)} t={copyText} />}
      {screen === 'quiz' && group && <QuizGame groupId={group.id} members={group.members} onExit={() => setScreen('group')} t={copyText} />}
      {notice && screen !== 'group' && screen !== 'lookup' && screen !== 'pre-draw' && <p role="status" className="mt-4 text-center text-sm text-[#F09088]">{notice}</p>}
    </div>
  </main>
  </>
}
