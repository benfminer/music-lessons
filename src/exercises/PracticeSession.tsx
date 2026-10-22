import { useEffect, useState } from 'react'
import { useStore } from '../state/store'
import { FeedbackPanel } from './FeedbackPanel'
import { HintLadder } from './HintLadder'
import type { ExerciseSpec } from './types'
import { usePracticeSession, type Outcome, type SessionSummary } from './usePracticeSession'

export interface PracticeSessionProps {
  slots: ExerciseSpec[]
  onFinish: (s: SessionSummary) => void
  rand?: () => number
  /** force challenge mode (daily challenge) */
  forceChallenge?: boolean
  title?: string
}

const SEG: Record<Outcome, string> = { clean: 'bg-good', hinted: 'bg-accent', missed: 'bg-bad' }

export function PracticeSession({ slots, onFinish, rand, forceChallenge, title }: PracticeSessionProps) {
  const settings = useStore((s) => s.settings)
  const challenge = forceChallenge || settings.mode === 'challenge'
  const s = usePracticeSession(slots, onFinish, rand)
  const Ex = s.module.Component

  return (
    <div className="flex flex-col gap-5" data-testid="practice">
      <div className="flex flex-wrap items-center gap-4">
        {title && <span className="text-sm font-semibold text-soft">{title}</span>}
        <div className="flex flex-1 gap-1" aria-label={`Question ${s.slot + 1} of ${s.total}`}>
          {Array.from({ length: s.total }, (_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full transition-colors ${s.outcomes[i] ? SEG[s.outcomes[i]] : i === s.slot ? 'bg-soft/60' : 'bg-line'}`} />
          ))}
        </div>
        <span className="text-sm tabular-nums text-soft">{Math.min(s.slot + 1, s.total)} / {s.total}</span>
        {settings.timed && <Timer startedAt={s.startedAt} />}
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${challenge ? 'bg-bad/15 text-bad' : 'bg-hint/15 text-hint'}`}>
          {challenge ? 'Challenge mode' : 'Learning mode'}
        </span>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl" data-testid="prompt">{s.module.prompt(s.q)}</h2>
        {s.isRetry && <span className="text-sm text-accent-ink">Practice round: a similar one to lock it in</span>}
      </div>

      {!challenge && !s.answered && <HintLadder hints={s.module.hints(s.q)} level={s.hintLevel} onMore={s.moreHint} />}

      <Ex key={s.q.id} q={s.q} hintLevel={challenge ? 0 : s.hintLevel} answered={s.answered} onAnswer={s.onAnswer} />

      {s.answered && (
        <div className="sticky bottom-4 z-20">
          <FeedbackPanel result={s.answered} usedHints={s.hintLevel > 0} offerRetry={!s.answered.correct && !s.isRetry}
            runLength={s.run} onNext={s.next} onRetry={s.retry} />
        </div>
      )}
    </div>
  )
}

interface TimerProps {
  startedAt: number
}

function Timer({ startedAt }: TimerProps) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  const sec = Math.floor((now - startedAt) / 1000)
  return <span className="font-mono text-sm tabular-nums text-accent-ink">{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}</span>
}
