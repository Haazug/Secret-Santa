'use client'

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown, Gift, MessageCircle, Plus, Share2, Users } from 'lucide-react'
import { createCycle, LANGUAGES, levenshtein, normalizeName, t, type Group, type Member } from '@/lib/amigo'
import { selectGiftIdeas } from '@/lib/gift-catalog'

type Screen = 'home' | 'create' | 'group' | 'lookup' | 'confirm' | 'pre-draw' | 'suspense' | 'match' | 'ideas' | 'end' | 'assistant' | 'reveal'
const select = 'w-full rounded-xl border border-white/10 bg-[#181818] px-4 py-3.5 text-base text-white outline-none transition focus:border-[#F09088]'
const button = 'flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-base font-semibold text-[#181818] transition hover:bg-[#f5d2ce] disabled:cursor-not-allowed disabled:opacity-45'
const secondary = 'flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-medium text-white transition hover:border-[#F09088]/70 hover:bg-white/5 disabled:opacity-40'

export default function AmigoApp() {
  const [screen, setScreen] = useState<Screen>('home')
  const [lang, setLang] = useState('pt-PT')
  const [group, setGroup] = useState<Group | null>(null)
  const [groupName, setGroupName] = useState('')
  const [kind, setKind] = useState<Group['kind']>('amigos')
  const [revealAt, setRevealAt] = useState('2026-12-24T20:00')
  const [autoHours, setAutoHours] = useState<4 | 5>(4)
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
  const [revealedAt, setRevealedAt] = useState<string | null>(null)
  const [storyCountdown, setStoryCountdown] = useState(3)
  const [proofCount, setProofCount] = useState(0)
  const [revealStep, setRevealStep] = useState(0)
  const [quizChoice, setQuizChoice] = useState<string | null>(null)
  const [familyPhoto, setFamilyPhoto] = useState<string | null>(null)
  const [giftPage, setGiftPage] = useState(0)
  const [shownGiftIds, setShownGiftIds] = useState<string[]>([])
  const [clock, setClock] = useState(Date.now())
  const [holding, setHolding] = useState(false)
  const holdTimer = useRef<number | null>(null)
  useEffect(() => {
    const browserLanguage = navigator.language.toLowerCase()
    const match = LANGUAGES.find(([code]) => browserLanguage.startsWith(code.toLowerCase()))
    if (match) setLang(match[0])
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
  useEffect(() => () => { if (familyPhoto) URL.revokeObjectURL(familyPhoto) }, [familyPhoto])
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
  const matchedNames = useMemo(() => {
    if (!group || normalizeName(query).length < 2) return []
    const value = normalizeName(query)
    return group.members.filter((member) => !member.claimed && (normalizeName(member.name).includes(value) || levenshtein(normalizeName(member.name), value) <= Math.max(1, Math.floor(value.length / 4))))
  }, [group, query])
  const ownMatch = self && group?.members.find((member) => member.id === self.id)?.receiverId ? group.members.find((member) => member.id === self.id)?.receiverId : undefined
  const recipient = ownMatch ? group?.members.find((member) => member.id === ownMatch) ?? match : match
  const giftIdeas = self && group ? selectGiftIdeas({ participantId: self.id, groupId: group.id, gender: recipient?.gender ?? 'nd', page: giftPage, excluded: shownGiftIds }) : []
  const updateGroup = (members: Member[], state = group?.state, locked = group?.locked) => group && setGroup({ ...group, members, state: state ?? group.state, locked: locked ?? group.locked })
  const createGroup = () => {
    if (!groupName.trim()) return setNotice(copyText('nameRequired'))
    const now = new Date().toISOString()
    const initial: Member[] = []
    setGroup({ id: crypto.randomUUID(), name: groupName.trim(), kind, language: lang, revealAt: new Date(revealAt).toISOString(), autoHours, state: 'por_sortear', locked: false, members: initial, organizer: true })
    setNotice('')
    setScreen('group')
  }
  const addMember = () => {
    if (!group || !newName.trim()) return
    const normalized = normalizeName(newName)
    if (group.members.some((member) => normalizeName(member.name) === normalized)) return setNotice(copyText('duplicate'))
    const near = group.members.find((member) => levenshtein(normalizeName(member.name), normalized) <= 2)
    if (near && !window.confirm(copyText('duplicateWarning', { name: near.name }))) return
    const member = { id: crypto.randomUUID(), name: newName.trim().replace(/\s+/g, ' '), gender, drawn: false }
    updateGroup([...group.members, member]); setNewName(''); setNotice('')
  }
  const drawName = () => {
    if (!group || !self) return
    if (group.members.length < 3) return setNotice(copyText('minMembers'))
    let cycle: Record<string, string>
    try {
      cycle = group.members.every((member) => member.receiverId)
        ? Object.fromEntries(group.members.map((member) => [member.id, member.receiverId as string]))
        : createCycle(group.members)
    } catch { return setNotice(copyText('drawFailed')) }
    const members = group.members.map((member) => ({ ...member, receiverId: cycle[member.id], drawn: member.id === self.id ? true : member.drawn }))
    updateGroup(members, 'sorteado', members.filter((member) => member.drawn).length >= 2 ? true : group.locked)
    setSelf(members.find((member) => member.id === self.id) ?? self)
    const target = members.find((member) => member.id === cycle[self.id]) ?? null
    setMatch(target); setStep(0); setStoryCountdown(3); setGiftPage(0); setShownGiftIds([]); setScreen('suspense'); setNotice('')
    setChat([{ role: 'assistant', text: copyText('hello', { name: self.name, match: target?.name ?? '' }) }])
  }
  const beginLongPress = () => {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current)
    setHolding(true)
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null
      setHolding(false)
      if ('vibrate' in navigator) navigator.vibrate(35)
      drawName()
    }, 1500)
  }
  const cancelLongPress = () => {
    if (holdTimer.current === null) return
    window.clearTimeout(holdTimer.current)
    holdTimer.current = null
    setHolding(false)
    setNotice(copyText('holdRelease'))
  }
  const selectSelf = (member: Member) => {
    setSelf(member)
    const first = !chat.length ? [{ role: 'assistant' as const, text: copyText('hello', { name: member.name, match: match?.name ?? '' }) }] : chat
    setChat(first)
    setScreen(member.drawn ? (member.receiverId ? 'match' : 'group') : 'group')
  }
  const confirmDrawn = () => {
    if (!candidate || !group) return
    setSelf(candidate)
    setGroup({ ...group, organizer: false, members: group.members.map((member) => member.id === candidate.id ? { ...member, claimed: true } : member) })
    setScreen('group')
  }
  const sendMessage = () => {
    if (!message.trim() || chat.filter((item) => item.role === 'user').length >= 30) return
    const text = message.trim()
    const answer = /presente|gift|ideia|idea|cadeau|geschenk|regalo|regalo|礼物|プレゼント|उपहार|هدية/i.test(text) ? copyText('chatGift', { name: recipient?.name ?? '' }) : copyText('chatGeneric', { name: self?.name ?? '', match: recipient?.name ?? '' })
    setChat([...chat, { role: 'user', text }, { role: 'assistant', text: answer }]); setMessage('')
  }
  const doReveal = () => {
    if (!group || group.state !== 'sorteado') {
      setNotice(copyText('revealUnavailable'))
      return
    }
    setGroup({ ...group, state: 'revelado' })
    setRevealedAt(new Date().toISOString())
    setRevealStep(0); setQuizChoice(null); setScreen('reveal')
  }
  const share = async () => { const url = `${window.location.origin}/grupo/${group?.id}`; try { await navigator.clipboard.writeText(url); setNotice(copyText('copied')) } catch { setNotice(url) } }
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
  const countdownDays = group ? Math.max(0, Math.ceil((new Date(group.revealAt).getTime() - clock) / 86400000)) : 0
  const countdownLabel = copyText('countdown').replace(/\s+(?:em|in)$/i, '')
  const countdownText = group && countdownDays > 0 ? `${countdownLabel} ${new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(countdownDays, 'day')}` : ''
  const quizTarget = group?.members.find((member) => member.receiverId)
  const quizOptions = group && quizTarget?.receiverId ? [quizTarget.receiverId, ...group.members.filter((member) => member.id !== quizTarget.receiverId).map((member) => member.id)].slice(0, 4) : []
  const activeStoryStep = screen === 'suspense' && step === 1 ? 1 : screen === 'match' ? 2 : screen === 'ideas' ? 3 : screen === 'end' ? 4 : 0
  const isAr = lang === 'ar'
  const handleShareNative = async () => { if (navigator.share && group) await navigator.share({ title: group.name, text: copyText('shareText'), url: `${location.origin}/grupo/${group.id}` }); else await share() }

  return <main dir={isAr ? 'rtl' : 'ltr'} data-screen={screen} className={`story-shell relative min-h-screen overflow-hidden bg-[#121212] text-white ${isStory ? 'is-story' : ''}`}>
    <div aria-hidden="true" className="story-wash"/>
    <div className={`relative z-10 mx-auto flex min-h-screen w-full flex-col ${screen === 'assistant' ? 'px-4 pb-5 pt-4 sm:px-6 sm:pb-8 sm:pt-5' : 'px-6 pb-8 pt-5'} md:pt-8 ${isStory ? 'max-w-[440px]' : screen === 'group' ? 'max-w-5xl' : screen === 'assistant' ? 'max-w-[440px] md:max-w-[560px] lg:max-w-[640px]' : 'max-w-[440px]'}`}>
      {isStory && <div className="mb-5 flex gap-1.5" aria-label={`${copyText('progress')} ${screen}`}>
        {Array.from({ length: screen === 'reveal' ? 6 : 5 }, (_, index) => <span key={`${screen}-${index}`} className={`h-1 flex-1 rounded-full ${screen === 'reveal' ? index <= revealStep ? 'bg-[#F09088]' : 'bg-white/20' : activeStoryStep >= index ? 'bg-[#F09088]' : 'bg-white/20'}`}/>) }
      </div>}
      <header className={`flex items-center justify-between ${isStory ? 'mb-6' : screen === 'assistant' ? 'mb-5' : 'mb-8'}`}>
        <button aria-label={copyText('home')} onClick={() => setScreen('home')} className="flex items-center gap-2 text-sm font-semibold text-white">{isStory ? <span className="max-w-[250px] truncate text-white/75">{group?.name}</span> : <><span className="flex size-9 items-center justify-center rounded-full border border-[#F09088]/45 text-[#F09088]"><Gift size={18}/></span>{copyText('home')}</>}</button>
        {isStory ? <button onClick={() => setScreen(screen === 'reveal' || screen === 'ideas' || screen === 'end' ? 'group' : 'ideas')} className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/70">{copyText('skip')}</button> : <label className="relative"><span className="sr-only">{copyText('language')}</span><select aria-label={copyText('language')} className="max-w-[130px] appearance-none rounded-lg border border-white/10 bg-transparent py-2 pl-3 pr-8 text-xs text-white" value={lang} onChange={(e) => setLang(e.target.value)}>{LANGUAGES.map(([code, label]) => <option className="bg-[#202020]" value={code} key={code}>{label}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-2.5 size-3 text-white/60"/></label>}
      </header>

      {screen === 'home' && <section className="home-stage flex flex-1 flex-col justify-center gap-7 pb-12">
        <div className="home-hero story-page">
          <p className="mb-4 text-sm font-medium tracking-wide text-[#3CE07A]">{copyText('tradition')}</p>
          <h1 className="home-title font-display text-balance text-[clamp(2.75rem,13vw,5rem)] font-bold leading-[1.04] tracking-[-0.06em] text-[#F09088]">{copyText('home')}</h1>
          <p className="mt-5 max-w-sm text-base leading-relaxed text-white/75">{copyText('lead')}</p>
          <div aria-hidden="true" className="home-signal mt-8 flex items-center gap-3 text-xs tracking-wide text-white/55"><span className="home-signal-line"/><span>{copyText('newModes')}</span></div>
        </div>
        <div className="home-actions flex flex-col gap-3">
          <button className={`${button} home-primary`} onClick={() => { setNotice(''); setScreen('create') }}><Plus size={18}/>{copyText('create')}</button>
          <div className="home-join"><label htmlFor="invite" className="mb-3 block text-sm font-medium">{copyText('join')}</label><div className="flex gap-2"><input id="invite" className={`${select} min-w-0`} placeholder={copyText('invitePlaceholder')} onChange={(e) => { if (e.target.value.includes('/grupo/')) setNotice(copyText('inviteDemo')) }}/><button className="min-h-12 shrink-0 rounded-xl border border-white/15 px-4 text-sm" onClick={() => setNotice(copyText('demoEnter'))}>{copyText('enter')}</button></div></div>
        </div>
      </section>}

      {screen === 'create' && <section className="flex flex-1 flex-col gap-5"><button className="mb-1 flex w-fit items-center gap-2 text-sm text-white/60" onClick={() => setScreen('home')}><ArrowLeft size={16}/>{copyText('back')}</button><div><p className="mb-2 text-sm text-[#F09088]">{copyText('startSimple')}</p><h1 className="font-display text-3xl font-semibold text-[#F09088]">{copyText('createTitle')}</h1></div>
        <label className="flex flex-col gap-2 text-sm">{copyText('groupName')}<input autoFocus value={groupName} onChange={(e) => setGroupName(e.target.value)} className={select} placeholder={copyText('groupExample')}/></label>
        <fieldset className="flex flex-col gap-2"><legend className="mb-1 text-sm">{copyText('kind')}</legend><div className="grid grid-cols-3 gap-2">{(['familia','empresa','amigos'] as const).map((item) => <button type="button" key={item} onClick={() => setKind(item)} className={`min-h-12 rounded-xl border px-2 text-sm ${kind === item ? 'border-[#F09088] bg-[#F09088]/10 text-[#F09088]' : 'border-white/10 text-white/70'}`}>{copyText(item === 'familia' ? 'family' : item === 'empresa' ? 'work' : 'friends')}</button>)}</div></fieldset>
        <label className="flex flex-col gap-2 text-sm">{copyText('language')}<select className={select} value={lang} onChange={(e) => setLang(e.target.value)}>{LANGUAGES.map(([code, label]) => <option className="bg-[#202020]" value={code} key={code}>{label}</option>)}</select></label>
        <label className="flex flex-col gap-2 text-sm">{copyText('date')}<input type="datetime-local" value={revealAt} onChange={(e) => setRevealAt(e.target.value)} className={select}/></label>
        <label className="flex flex-col gap-2 text-sm">{copyText('auto')}<select className={select} value={autoHours} onChange={(e) => setAutoHours(Number(e.target.value) as 4 | 5)}><option value="4">{copyText('after4')}</option><option value="5">{copyText('after5')}</option></select></label>
        {notice && <p role="alert" className="text-sm text-[#F09088]">{notice}</p>}<button className={button} onClick={createGroup}>{copyText('createNow')}<ArrowRight size={18}/></button>
      </section>}

      {screen === 'group' && group && <section className="organizer-panel flex flex-1 flex-col gap-5"><button className="flex w-fit items-center gap-2 text-sm text-white/60" onClick={() => setScreen('home')}><ArrowLeft size={16}/>{copyText('back')}</button><div className="organizer-overview rounded-2xl border border-[#F09088]/20 bg-[#202020] p-5"><p className="text-sm text-[#F09088]">{copyText(group.organizer ? 'organizer' : 'groupName')}</p><h1 className="mt-1 font-display text-3xl font-semibold text-[#F09088]">{group.name}</h1><p className="mt-2 text-sm text-white/60">{group.members.filter((m) => m.drawn).length} / {group.members.length} {copyText('count')}</p>{countdownText && <p className="mt-3 text-sm leading-relaxed text-white/70" aria-live="polite">{countdownText}</p>}</div>
        <button onClick={handleShareNative} className={secondary}><Share2 size={16}/>{copyText('share')}</button>
        {group.organizer && !group.locked && <div className="organizer-add rounded-2xl border border-white/10 bg-[#202020] p-4"><p className="mb-3 text-sm font-medium">{copyText('addMember')}</p><div className="flex flex-col gap-3"><input aria-label={copyText('memberName')} value={newName} onChange={(e) => setNewName(e.target.value)} className={select} placeholder={copyText('memberName')}/><select aria-label={copyText('genderLabel')} className={select} value={gender} onChange={(e) => setGender(e.target.value)}><option value="nd">{copyText('genderNoSay')}</option><option value="f">{copyText('female')}</option><option value="m">{copyText('male')}</option><option value="o">{copyText('other')}</option></select><button className={button} onClick={addMember}><Plus size={18}/>{copyText('add')}</button></div></div>}
        {group.locked && <p className="rounded-xl bg-[#1F4A3A]/50 px-4 py-3 text-sm text-white/80">{copyText('locked')}</p>}
        {group.organizer && <div className="organizer-list rounded-2xl border border-white/10 bg-[#202020] p-4"><h2 className="mb-3 text-sm font-medium">{copyText('members')} <span className="text-white/50">· {group.members.length}</span></h2><ul className="flex flex-col divide-y divide-white/10">{group.members.map((member) => <li key={member.id} className="flex items-center justify-between py-3 text-sm"><span>{member.name}</span><span className="text-xs text-white/50">{member.drawn ? <span className="text-[#F09088]">{copyText('drawn')}</span> : copyText('waiting')}</span></li>)}</ul></div>}
        {!self && <button onClick={() => { setQuery(''); setCandidate(null); setNotice(''); setScreen('lookup') }} className={button}><Users size={18}/>{copyText('start')}</button>}
        {self && !self.drawn && <button onClick={() => { setNotice(''); setScreen('pre-draw') }} className={button}><Gift size={18}/>{copyText('reveal')}</button>}
        {self?.drawn && <div className="flex flex-col gap-3"><button className={button} onClick={() => setScreen('match')}>{copyText('yours')} <ArrowRight size={16}/></button><button className={secondary} onClick={() => setScreen('assistant')}><MessageCircle size={16}/>{copyText('assistant')}</button></div>}
        {group.organizer && group.state === 'sorteado' && <button className={secondary} onClick={doReveal}>{copyText('revealNow')}</button>}
        {group.state === 'revelado' && <div className="flex flex-col gap-3"><button className={button} onClick={() => { setRevealStep(0); setQuizChoice(null); setScreen('reveal') }}>{copyText('revealAll')}<ArrowRight size={16}/></button>{self?.drawn && <button className={secondary} onClick={() => setScreen('assistant')}><MessageCircle size={16}/>{copyText('assistant')}</button>}</div>}
        {notice && <p role="status" className="text-sm text-[#F09088]">{notice}</p>}
      </section>}

      {screen === 'lookup' && group && <section className="flex flex-1 flex-col gap-5"><button className="flex w-fit items-center gap-2 text-sm text-white/60" onClick={() => setScreen('group')}><ArrowLeft size={16}/>{copyText('back')}</button><div><p className="mb-2 text-sm text-[#F09088]">{group.name}</p><h1 className="font-display text-3xl font-semibold text-[#F09088]">{copyText('search')}</h1></div><input autoFocus value={query} onChange={(e) => { setQuery(e.target.value); setCandidate(null) }} className={select} placeholder={copyText('search')}/>
        {matchedNames.map((member) => <button key={member.id} className={`${secondary} justify-between`} onClick={() => { setCandidate(member); setScreen('confirm') }}><span>{member.name}</span><ArrowRight size={16}/></button>)}
        {query.length > 1 && matchedNames.length === 0 && <div className="flex flex-col gap-3"><p className="text-sm text-[#F09088]">{copyText('notFound')}</p><button onClick={() => setNotice(`${copyText('available')}: ${group.members.filter((m) => !m.drawn).map((m) => m.name).join(', ') || copyText('notAdded')}`)} className={secondary}>{copyText('noMatch')}</button></div>}
        {notice && <p role="status" className="text-sm text-white/70">{notice}</p>}
      </section>}
      {screen === 'confirm' && candidate && <section className="flex flex-1 flex-col justify-center gap-5"><div className="text-center"><div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full border border-[#F09088]/35 bg-[#F09088]/10 text-[#F09088]"><Check size={28}/></div><p className="text-white/70">{copyText('guess')}</p><h1 className="mt-1 font-display text-3xl font-semibold text-[#F09088]">{candidate.name}?</h1></div><button className={button} onClick={confirmDrawn}>{copyText('yes')}</button><button className={secondary} onClick={() => setScreen('lookup')}>{copyText('no')}</button></section>}
      {screen === 'pre-draw' && self && group && <section className="story-page flex flex-1 flex-col items-center justify-center gap-7 text-center"><p className="text-base text-white/70">{group.name}</p><h1 className="font-display text-4xl font-semibold leading-tight text-[#F09088]">{copyText('yours')}, {self.name}.</h1><p className="max-w-xs text-base leading-relaxed text-white/70">{copyText('holdPrompt')}</p><button type="button" onPointerDown={beginLongPress} onPointerUp={cancelLongPress} onPointerLeave={cancelLongPress} onPointerCancel={cancelLongPress} onContextMenu={(event) => event.preventDefault()} className="relative flex size-52 touch-none select-none flex-col items-center justify-center rounded-full bg-[#F09088] px-8 text-center font-semibold text-[#181818] active:scale-[.97]" aria-label={`${copyText('reveal')}. ${copyText('holdPrompt')}`}><svg className="pointer-events-none absolute inset-0 size-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="rgba(24,24,24,.28)" strokeWidth="1.5"/><circle className={holding ? 'hold-ring hold-ring-active' : 'hold-ring'} cx="50" cy="50" r="46" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeDasharray="289" strokeDashoffset={holding ? '0' : '289'} strokeLinecap="round"/></svg><Gift size={28} aria-hidden="true"/><span className="mt-3">{copyText('reveal')}</span></button><p className="text-sm text-white/60">{copyText('holdPrompt')}</p>{notice && <p role="status" className="text-sm text-[#F09088]">{notice}</p>}<button type="button" onClick={() => setScreen('group')} className="min-h-11 px-4 text-sm text-white/70 underline underline-offset-4">{copyText('back')}</button></section>}

      {screen === 'suspense' && <section key={`suspense-${step}`} onClick={handleStoryCanvasClick} className="story-page flex flex-1 flex-col items-start justify-center gap-8 text-left"><p className="text-base text-white/70">{step === 0 ? `${proofCount} ${copyText('members').toLowerCase()} neste grupo` : copyText('yours')}</p><h1 className="font-display text-4xl font-semibold leading-tight text-[#F09088]">{step === 0 ? copyText('soon') : copyText('suspense')}</h1>{step === 1 && <p className="story-glow-number font-display text-6xl font-semibold text-white" aria-live="polite">{storyCountdown}</p>}<p className="text-base leading-relaxed text-white/70">{step === 0 ? copyText('lead') : copyText('hintBody')}</p>{step === 0 && <button className={button} onClick={advance}>{copyText('go')}<ArrowRight size={18}/></button>}</section>}
      {screen === 'match' && <section onClick={handleStoryCanvasClick} className="story-page flex flex-1 flex-col items-start justify-center gap-6 text-left"><p className="text-base text-white/70">{copyText('yours')}</p><h1 aria-label={recipient?.name ?? '—'} className="font-display text-5xl font-semibold leading-tight text-[#F09088]" key={recipient?.name}>{recipient?.name?.split(/\s+/).map((word, index) => <span aria-hidden="true" className="story-word inline-block pr-3" key={`${word}-${index}`} style={{ animationDelay: `${index * 120}ms` }}>{word}</span>) ?? '—'}</h1><div className="w-full border-t border-white/20 pt-5"><p className="text-base text-white/70">{copyText('personality')}</p><p className="mt-2 text-lg leading-relaxed">{copyText('hintBody')}</p></div><button className={button} onClick={handleShareNative}><Share2 size={18}/>{copyText('shareStory')}</button><button className={secondary + ' w-full'} onClick={advance}>{copyText('gifts')}<ArrowRight size={18}/></button></section>}
      {screen === 'ideas' && <section className="flex flex-1 flex-col gap-5"><div><p className="text-sm text-white/70">{copyText('for')} {recipient?.name}</p><h1 className="font-display text-3xl font-semibold text-[#F09088]">{copyText('gifts')}</h1></div><p className="text-sm leading-relaxed text-white/65">{copyText('categories')}</p><div className="flex flex-col gap-2">{giftIdeas.map((idea) => <article key={idea.id} className="rounded-xl border border-white/10 bg-white/[.035] p-4"><div className="flex items-baseline justify-between gap-3"><p className="text-xs text-[#F09088]">{idea.category}</p><span className="shrink-0 text-xs text-white/50">{idea.price}</span></div><p className="mt-1 text-base font-medium leading-relaxed">{idea.title}</p><p className="mt-1 text-sm leading-relaxed text-white/65">{idea.description}</p></article>)}</div>{!giftIdeas.length && <p className="text-sm text-white/60">Já viste todas as sugestões disponíveis.</p>}<button className={secondary + ' w-full'} disabled={!giftIdeas.length} onClick={refreshIdeas}>{copyText('otherIdeas')}</button><button className={button} onClick={() => setScreen('assistant')}><MessageCircle size={18}/>{copyText('assistant')}</button><button className={secondary + ' w-full'} onClick={advance}>{copyText('next')}<ChevronDown size={18}/></button></section>}
      {screen === 'end' && group && <section onClick={handleStoryCanvasClick} className="story-page flex flex-1 flex-col justify-center gap-6" key="individual-end"><p className="text-base text-white/70">{group.name}</p><h1 className="font-display text-4xl font-semibold leading-tight text-[#F09088]">{copyText('end')}</h1><p className="text-base text-white/70">{revealedAt ? new Date(revealedAt).toLocaleDateString(lang) : new Date(group.revealAt).toLocaleDateString(lang)}</p><button className={button} onClick={handleShareNative}><Share2 size={18}/>{copyText('shareStory')}</button><button className={secondary + ' w-full'} onClick={() => setScreen('group')}>{copyText('go')}<ArrowRight size={18}/></button></section>}
      {screen === 'assistant' && <section className="assistant-screen flex min-h-0 flex-1 flex-col gap-4">
        <header className="assistant-header flex items-center gap-3">
          <button className="assistant-back flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 text-white/70 transition hover:border-[#F09088]/50 hover:text-white" onClick={() => setScreen('group')} aria-label={copyText('back')}><ArrowLeft size={17}/></button>
          <div className="assistant-mark flex size-11 shrink-0 items-center justify-center rounded-full"><Gift size={19} aria-hidden="true"/></div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium tracking-wide text-white/55">{recipient?.name}</p>
            <h1 className="font-display text-xl font-semibold leading-tight text-[#F09088]">{copyText('assistant')}</h1>
          </div>
          <span className="assistant-status" aria-hidden="true"/>
        </header>
        <div className="assistant-conversation flex min-h-64 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl border border-white/10 p-4" role="log" aria-live="polite" aria-label={copyText('assistant')}>
          {chat.map((item, i) => <div key={i} className={`assistant-message flex items-end gap-2 ${item.role === 'user' ? 'assistant-message-user self-end' : 'assistant-message-bot self-start'}`}>
            {item.role === 'assistant' && <span className="assistant-avatar flex size-7 shrink-0 items-center justify-center rounded-full" aria-hidden="true"><Gift size={13}/></span>}
            <p className={`assistant-bubble max-w-[min(78vw,21rem)] rounded-2xl px-4 py-3 text-sm leading-relaxed ${item.role === 'user' ? 'bg-[#1F4A3A] text-white' : 'bg-white/[.07] text-white/90'}`}>{item.text}</p>
          </div>)}
          {chat.filter((item) => item.role === 'user').length >= 24 && <p className="assistant-limit text-xs leading-relaxed text-[#F09088]">{copyText('chatLimit')}</p>}
        </div>
        <div className="assistant-compose flex items-center gap-2 rounded-2xl border border-white/10 p-2">
          <input className="assistant-input min-w-0 flex-1 bg-transparent px-3 py-2 text-base text-white outline-none placeholder:text-white/40" aria-label={copyText('giftsPrompt')} value={message} onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) sendMessage() }} placeholder={copyText('giftsPrompt')}/>
          <button className="assistant-send flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#181818] transition hover:bg-[#f5d2ce] disabled:cursor-not-allowed disabled:opacity-45" aria-label={copyText('send')} onClick={sendMessage} disabled={!message.trim()}><ArrowRight size={18}/></button>
        </div>
        <button className="assistant-export w-fit text-sm text-white/55 underline underline-offset-4 transition hover:text-white/85" onClick={() => { const text = chat.map((item) => `${item.role === 'user' ? self?.name : copyText('assistant')}: ${item.text}`).join('\n\n'); const blob = new Blob([text], { type: 'text/markdown' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'conversa-presentes.md'; a.click(); URL.revokeObjectURL(a.href) }}>{copyText('export')}</button>
      </section>}
      {screen === 'reveal' && group && <section onClick={handleStoryCanvasClick} className="story-page flex flex-1 flex-col gap-6" key={`reveal-${revealStep}`}>
        {revealStep === 0 && <div className="flex flex-1 flex-col justify-center gap-5"><p className="text-base text-white/70">{group.kind === 'familia' ? copyText('revealFamily') : group.kind === 'empresa' ? copyText('revealWork') : copyText('revealFriends')}</p><h1 className="font-display text-4xl font-semibold leading-tight text-[#F09088]">{group.name}</h1><p className="text-base text-white/70">{revealedAt ? new Date(revealedAt).toLocaleDateString(lang) : new Date(group.revealAt).toLocaleDateString(lang)}</p></div>}
        {revealStep === 1 && <div className="flex flex-1 flex-col justify-center gap-5"><p className="text-base text-white/70">Adivinhação</p><h1 className="font-display text-3xl font-semibold leading-tight text-[#F09088]">{quizTarget ? `${quizTarget.name} tirou quem?` : copyText('pairs')}</h1><div className="flex flex-col gap-2">{quizOptions.map((id) => { const option = group.members.find((member) => member.id === id); return option && <button key={id} className={`${secondary} w-full justify-start ${quizChoice === id ? 'border-[#F09088] text-[#F09088]' : ''}`} onClick={() => setQuizChoice(id)}>{option.name}</button> })}</div>{quizChoice && <p className="text-sm text-white/70" aria-live="polite">{quizTarget?.receiverId === quizChoice ? 'Acertaste.' : `A resposta era ${group.members.find((member) => member.id === quizTarget?.receiverId)?.name ?? '—'}.`}</p>}</div>}
        {revealStep === 2 && <div className="flex flex-1 flex-col justify-center gap-5"><p className="text-base text-white/70">O ciclo do grupo</p><h1 className="font-display text-3xl font-semibold text-[#F09088]">A cadeia de presentes</h1><div className="flex flex-col gap-3">{group.members.map((member) => <p key={member.id} className="border-b border-white/15 pb-3 text-base">{member.name}<span className="px-3 text-[#F09088]">→</span>{group.members.find((other) => other.id === member.receiverId)?.name ?? '—'}</p>)}</div></div>}
        {revealStep === 3 && <div className="flex flex-1 flex-col gap-5"><h1 className="font-display text-3xl font-semibold text-[#F09088]">{copyText('pairs')}</h1><div className="flex flex-col gap-2">{group.members.map((member) => <div key={member.id} className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${member.id === self?.id ? 'border-[#F09088]/50 bg-[#F09088]/10' : 'border-white/10 bg-[#202020]'}`}><span>{member.name}</span><ArrowRight size={15} className="shrink-0 text-[#F09088]"/><span>{group.members.find((other) => other.id === member.receiverId)?.name ?? '—'}</span></div>)}</div></div>}
        {revealStep === 4 && <div className="flex flex-1 flex-col justify-center gap-5"><h1 className="font-display text-3xl font-semibold text-[#F09088]">{copyText('familyPhoto')}</h1>{familyPhoto ? <img src={familyPhoto} alt={`Fotografia do grupo ${group.name}`} className="max-h-[45vh] w-full rounded-xl object-cover"/> : <label className="flex min-h-48 cursor-pointer items-center justify-center rounded-xl border border-dashed border-white/25 px-5 text-center text-sm text-white/70">Selecionar uma fotografia da família<input className="sr-only" type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file && file.size <= 8_000_000) setFamilyPhoto(URL.createObjectURL(file)); else setNotice('Escolhe uma imagem com menos de 8 MB.') }}/></label>}</div>}
        {revealStep === 5 && <div className="flex flex-1 flex-col justify-center gap-5"><p className="text-base text-white/70">{group.name}</p><h1 className="font-display text-4xl font-semibold text-[#F09088]">{copyText('end')}</h1><p className="text-base text-white/70">{new Date(group.revealAt).toLocaleDateString(lang)}</p></div>}
        <div className="mt-auto flex flex-col gap-3">{revealStep === 5 && <button className={secondary + ' w-full'} onClick={handleShareNative}><Share2 size={18}/>{copyText('share')}</button>}<button className={button} onClick={() => revealStep < 5 ? advance() : setScreen('group')}>{revealStep < 5 ? copyText('go') : copyText('end')}<ArrowRight size={18}/></button></div>
      </section>}
      {notice && screen !== 'group' && screen !== 'lookup' && screen !== 'pre-draw' && <p role="status" className="mt-4 text-center text-sm text-[#F09088]">{notice}</p>}
    </div>
  </main>
}
