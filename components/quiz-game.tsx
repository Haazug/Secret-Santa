'use client'
import { ArrowRight, Check, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import fx from './motion.module.css'
import { RevealText } from './reveal-text'
import { buildQuizzes } from './quiz'

type Member = { id: string; name: string; receiverId?: string | null }

type Props = {
  groupId: string | number
  members: Member[]
  onExit: () => void
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: (key: any) => string
}

const QUESTIONS = 3
const primary =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#181818] transition active:scale-[0.97] disabled:cursor-not-allowed'
const ghost =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-white/15 px-6 text-sm font-medium text-white transition hover:border-[#F09088]/60 active:scale-[0.97]'

const fill = (text: string, vars: Record<string, string>) =>
  Object.keys(vars).reduce((acc, key) => acc.split(`{${key}}`).join(vars[key]), text)

// Sem temporizador: cada pessoa joga ao seu ritmo, quando quiser.
export function QuizGame({ groupId, members, onExit, t }: Props) {
  const [round, setRound] = useState(0)
  const [index, setIndex] = useState(0)
  const [choice, setChoice] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)

  const membersKey = members.map((m) => `${m.id}:${m.receiverId ?? ''}`).join('|')
  const quizzes = useMemo(
    () => buildQuizzes(`${groupId}-${round}`, members, QUESTIONS),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [groupId, round, membersKey]
  )

  const nameOf = (id: string) => members.find((m) => m.id === id)?.name ?? '—'

  const restart = () => {
    setRound((r) => r + 1)
    setIndex(0)
    setChoice(null)
    setScore(0)
    setFinished(false)
  }

  if (quizzes.length === 0) {
    return (
      <section className="story-page flex flex-1 flex-col justify-center gap-6">
        <p className="text-base text-white/70">{t('gameNeedMore')}</p>
        <button type="button" className={ghost} onClick={onExit}>{t('gameBack')}</button>
      </section>
    )
  }

  if (finished) {
    return (
      <section className="story-page flex flex-1 flex-col justify-center gap-6">
        <p className="text-base text-white/70">{t('gameTitle')}</p>
        <RevealText
          text={fill(t('gameScore'), { score: String(score), total: String(quizzes.length) })}
          className="font-display text-4xl font-semibold leading-tight text-[#F09088]"
        />
        <div className="mt-auto flex flex-col gap-3 pt-6">
          <button type="button" className={primary} onClick={restart}>{t('gameAgain')}</button>
          <button type="button" className={ghost} onClick={onExit}>{t('gameBack')}</button>
        </div>
      </section>
    )
  }

  const quiz = quizzes[index]
  const answered = choice !== null
  const correct = choice === quiz.correctId
  const isLast = index + 1 >= quizzes.length

  const pick = (id: string) => {
    if (answered) return
    setChoice(id)
    if (id === quiz.correctId) setScore((s) => s + 1)
  }

  const next = () => {
    if (isLast) {
      setFinished(true)
      return
    }
    setIndex(index + 1)
    setChoice(null)
  }

  return (
    <section className="story-page relative flex flex-1 flex-col gap-6">
      <div key={`${round}-${index}`} className={`${fx.enter} flex flex-1 flex-col justify-center gap-6`}>
        <p className="text-base text-white/70">
          {t('guessLead')} · {index + 1}/{quizzes.length}
        </p>
        <h1 className="font-display text-3xl font-semibold leading-tight text-[#F09088]">
          {fill(t('revealQuestion'), { name: quiz.target.name })}
        </h1>
        <div className="flex flex-col gap-2">
          {quiz.options.map((id) => {
            const option = members.find((m) => m.id === id)
            if (!option) return null
            const isRight = answered && id === quiz.correctId
            const isWrong = answered && id === choice && id !== quiz.correctId
            const tone = isRight
              ? 'border-[#3CE07A] bg-[#3CE07A]/10 text-white'
              : isWrong
                ? `border-[#E8483C] bg-[#E8483C]/10 text-white ${fx.shake}`
                : 'border-white/10 text-white/85 hover:border-[#F09088]/60'
            return (
              <button
                key={`${index}-${id}`}
                type="button"
                disabled={answered}
                onClick={() => pick(id)}
                className={`min-h-12 rounded-xl border px-4 text-left text-base transition ${tone}`}
              >
                <span className="flex items-center justify-between gap-3">
                  {option.name}
                  {isRight && <Check size={18} className="text-[#3CE07A]" aria-hidden="true" />}
                  {isWrong && <X size={18} className="text-[#E8483C]" aria-hidden="true" />}
                </span>
              </button>
            )
          })}
        </div>
        {answered && (
          <p aria-live="polite" className={`${fx.enter} text-sm text-white/80`}>
            {correct ? t('revealRight') : fill(t('revealWrong'), { name: nameOf(quiz.correctId) })}
          </p>
        )}
      </div>
      <div className="mt-auto flex flex-col gap-3 pt-6">
        <button type="button" className={primary} disabled={!answered} onClick={next}>
          {isLast ? t('gameFinish') : t('gameNext')}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
