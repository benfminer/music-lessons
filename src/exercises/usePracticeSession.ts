import { useCallback, useMemo, useRef, useState } from 'react'
import { stopAll } from '../audio/engine'
import { masteryLevel, useStore } from '../state/store'
import { EXERCISES } from './registry'
import type { AnswerResult, ExerciseSpec, GenContext, Question } from './types'

export type Outcome = 'clean' | 'hinted' | 'missed'

export interface SessionSummary {
  /** answered right on the first try with no hints */
  clean: number
  total: number
  timeMs: number
  outcomes: Outcome[]
}

/**
 * Runs a set of questions. Score = first-try answers without hints, so the number
 * reflects real recall. A miss is followed by one similar question for practice,
 * which is not scored.
 */
export function usePracticeSession(slots: ExerciseSpec[], onFinish: (s: SessionSummary) => void, rand: () => number = Math.random) {
  const recordAnswer = useStore((s) => s.recordAnswer)
  const addPracticeTime = useStore((s) => s.addPracticeTime)
  const ctx = useMemo<GenContext>(() => ({ rand, mastery: (k) => masteryLevel(useStore.getState().mastery[k]) }), [rand])

  const [slot, setSlot] = useState(0)
  const [q, setQ] = useState<Question>(() => EXERCISES[slots[0].type].generate(slots[0], ctx))
  const [isRetry, setIsRetry] = useState(false)
  const [hintLevel, setHintLevel] = useState(0)
  const [answered, setAnswered] = useState<AnswerResult | null>(null)
  const [outcomes, setOutcomes] = useState<Outcome[]>([])
  const [run, setRun] = useState(0)
  const started = useRef(Date.now())
  const lastActive = useRef(Date.now())

  const onAnswer = useCallback(
    (r: AnswerResult) => {
      if (answered) return
      setAnswered(r)
      recordAnswer(q.key, r.correct, hintLevel > 0)
      const now = Date.now()
      addPracticeTime(Math.min(now - lastActive.current, 60000))
      lastActive.current = now
      setRun((n) => (r.correct && hintLevel === 0 ? n + 1 : 0))
      if (!isRetry) setOutcomes((o) => [...o, r.correct ? (hintLevel ? 'hinted' : 'clean') : 'missed'])
    },
    [answered, q.key, hintLevel, isRetry, recordAnswer, addPracticeTime],
  )

  const show = (next: Question, retry: boolean) => {
    stopAll()
    setQ(next)
    setIsRetry(retry)
    setHintLevel(0)
    setAnswered(null)
  }

  const next = useCallback(() => {
    // a retry belongs to the slot it followed, so either way we move to the next slot
    const n = slot + 1
    if (n >= slots.length) {
      stopAll()
      const final = outcomes
      onFinish({ clean: final.filter((o) => o === 'clean').length, total: slots.length, timeMs: Date.now() - started.current, outcomes: final })
      return
    }
    setSlot(n)
    show(EXERCISES[slots[n].type].generate(slots[n], { ...ctx, lastKey: q.key }), false)
  }, [slot, slots, outcomes, onFinish, ctx, q.key])

  const retry = useCallback(() => {
    show(EXERCISES[q.type].similar(q, ctx), true)
  }, [q, ctx])

  return {
    q,
    module: EXERCISES[q.type],
    slot,
    total: slots.length,
    isRetry,
    hintLevel,
    moreHint: () => setHintLevel((h) => h + 1),
    answered,
    onAnswer,
    outcomes,
    run,
    next,
    retry,
    startedAt: started.current,
  }
}
