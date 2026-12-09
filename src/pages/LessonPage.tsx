import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { stopAll } from '../audio/engine'
import { levelAfter, levelUnlocked } from '../content/progress'
import { findLevel } from '../content/worlds'
import { PracticeSession } from '../exercises/PracticeSession'
import type { SessionSummary } from '../exercises/usePracticeSession'
import { ComposeStep } from '../lesson/compose/ComposeStep'
import { DemoStep } from '../lesson/DemoStep'
import { LevelComplete, type LevelResult } from '../lesson/LevelComplete'
import { RevealStep } from '../lesson/RevealStep'
import { useStore } from '../state/store'

const EMPTY = { step: 0, clean: 0, total: 0, ms: 0 }

export function LessonPage() {
  const { id = '' } = useParams()
  const level = findLevel(id)
  const levels = useStore((s) => s.levels)
  const unlockAll = useStore((s) => s.settings.unlockAll)
  const place = useStore((s) => s.lessonPlace[id]) ?? EMPTY
  const setPlace = useStore((s) => s.setLessonPlace)
  const finishLevel = useStore((s) => s.finishLevel)
  const [result, setResult] = useState<LevelResult | null>(null)
  const [run, setRun] = useState(0)
  /** revisiting an earlier explanation step without losing your place */
  const [review, setReview] = useState<number | null>(null)

  if (!level) return <Navigate to="/" replace />
  if (!unlockAll && !levelUnlocked(id, levels)) return <Navigate to="/" replace />

  const current = review ?? Math.min(place.step, level.steps.length - 1)
  const step = level.steps[current]

  const advance = (extra?: SessionSummary) => {
    stopAll()
    const next = { step: place.step + 1, clean: place.clean + (extra?.clean ?? 0), total: place.total + (extra?.total ?? 0), ms: place.ms + (extra?.timeMs ?? 0) }
    if (next.step < level.steps.length) {
      setPlace(id, next)
      return
    }
    const accuracy = next.total ? next.clean / next.total : 1
    const r = finishLevel(id, accuracy, next.ms, next.total > 0)
    setResult({ ...r, accuracy, timeMs: next.ms, clean: next.clean, total: next.total })
  }

  if (result) {
    return <LevelComplete level={level} result={result} nextId={levelAfter(id)} onReplay={() => { setResult(null); setPlace(id, EMPTY); setRun((r) => r + 1) }} />
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="text-sm text-soft hover:text-text">← Journey</Link>
          <div className="flex items-center gap-1.5" aria-label={`Step ${place.step + 1} of ${level.steps.length}`}>
            {level.steps.map((s, i) => (
              <button key={i} type="button" disabled={i >= place.step || s.kind === 'practice' || s.kind === 'compose'} onClick={() => setReview(i)}
                title={s.title} aria-label={`Go to step ${i + 1}: ${s.title}`}
                className={`h-2 rounded-full transition-all ${i === current ? 'w-8 bg-accent' : i < place.step ? 'w-4 bg-good hover:bg-good/70' : 'w-4 bg-line'}`} />
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold text-accent-ink">{level.title} · Step {current + 1} of {level.steps.length}{review !== null && ' (review)'}</p>
          <h1 className="font-display text-3xl">{step.title}</h1>
        </div>
      </header>

      <div key={`${run}-${current}`} className="animate-fade-up">
        {step.kind === 'reveal' && <RevealStep step={step} onDone={() => (review !== null ? setReview(null) : advance())} />}
        {step.kind === 'demo' && <DemoStep step={step} onDone={() => (review !== null ? setReview(null) : advance())} />}
        {step.kind === 'practice' && <PracticeSession slots={step.slots} onFinish={advance} />}
        {step.kind === 'compose' && <ComposeStep step={step} onDone={() => advance()} />}
      </div>
    </div>
  )
}
