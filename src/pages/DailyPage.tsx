import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/controls'
import { ALL_LEVELS } from '../content/worlds'
import { PracticeSession } from '../exercises/PracticeSession'
import { pickOne, seeded, seedFromString } from '../exercises/pick'
import type { ExerciseSpec } from '../exercises/types'
import type { SessionSummary } from '../exercises/usePracticeSession'
import { todayKey, useStore } from '../state/store'

// quick question types only, so the daily stays around 3 minutes
const QUICK = new Set(['noteName', 'findKey', 'placeNote', 'noteValue', 'nameInterval', 'chordQuality', 'rhythmPick'])

function dailySlots(completed: Set<string>, rand: () => number): ExerciseSpec[] {
  const learned = ALL_LEVELS.filter((l) => completed.has(l.id))
  const source = learned.length ? learned : ALL_LEVELS.slice(0, 1)
  const specs = source.flatMap((l) => l.steps.flatMap((s) => (s.kind === 'practice' ? s.slots : []))).filter((s) => QUICK.has(s.type))
  return Array.from({ length: 10 }, () => pickOne(specs, rand))
}

export function DailyPage() {
  const levels = useStore((s) => s.levels)
  const daily = useStore((s) => s.daily)
  const finishDaily = useStore((s) => s.finishDaily)
  const [result, setResult] = useState<SessionSummary | null>(null)
  const [attempt, setAttempt] = useState(0)
  const today = todayKey()

  const { slots, rand } = useMemo(() => {
    const r = seeded(seedFromString(today + attempt))
    const done = new Set(Object.keys(levels).filter((k) => levels[k].completed))
    return { slots: dailySlots(done, r), rand: r }
    // the set of questions is fixed for the day (and attempt), even as progress changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today, attempt])

  const best = Math.max(0, ...Object.entries(daily).filter(([d]) => d !== today).map(([, v]) => v.score))

  if (result) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-5 py-12 text-center" data-testid="daily-done">
        <p className="text-sm font-semibold uppercase tracking-widest text-hint">Daily challenge</p>
        <h1 className="font-display text-5xl tabular-nums">{result.clean} / {result.total}</h1>
        <p className="text-soft">
          {result.clean > best && best > 0 ? `New best: your previous top score was ${best}.` : best > 0 ? `Your best so far is ${best}.` : 'Your first daily challenge. Come back tomorrow for a new set.'}
        </p>
        <p className="text-sm text-soft">The notes and skills you missed now come up more often in practice.</p>
        <div className="flex gap-3">
          <Button onClick={() => { setResult(null); setAttempt((a) => a + 1) }}>Another round</Button>
          <Link to="/"><Button variant="primary">Back to journey</Button></Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Link to="/" className="text-sm text-soft hover:text-text">← Journey</Link>
      <PracticeSession key={attempt} title="Daily challenge" slots={slots} rand={rand} forceChallenge
        onFinish={(s) => { finishDaily(s.clean, s.total); setResult(s) }} />
    </div>
  )
}
