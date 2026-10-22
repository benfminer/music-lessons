import { useEffect, useState } from 'react'
import { usePlayer } from '../../audio/usePlayer'
import { BeatDots } from '../../components/BeatDots'
import { Staff } from '../../components/staff/Staff'
import { Button, Toggle } from '../../components/ui/controls'
import { SpeakerIcon } from '../../components/ui/icons'
import { layout } from '../../theory/rhythm'
import { newQid, pickWeighted, shuffle } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, Question } from '../types'
import { describePattern, parsePattern, patternBeats } from './patterns'

type Spec = Extract<ExerciseSpec, { type: 'rhythmPick' }>
const target = (q: Question) => q.data.pattern as string
const options = (q: Question) => q.data.options as string[]

function make(spec: Spec, pattern: string, rand: () => number): Question {
  const others = shuffle(spec.patterns.filter((p) => p !== pattern && patternBeats(p) === patternBeats(pattern)), rand).slice(0, 2)
  return { id: newQid(), type: 'rhythmPick', key: `rhythm:${pattern}`, spec, data: { pattern, options: shuffle([pattern, ...others], rand) } }
}

function RhythmPick({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const player = usePlayer()
  const [picked, setPicked] = useState<string | null>(null)
  const [playingOpt, setPlayingOpt] = useState<string | null>(null)
  const [slow, setSlow] = useState(false)
  const bpm = slow || hintLevel >= 3 ? 55 : 80

  const play = (pattern: string) => {
    setPlayingOpt(pattern)
    player.play({
      items: layout(parsePattern(pattern)).map((t) => ({ pitches: t.event.pitches, beat: t.startBeat, length: t.lengthBeats })),
      bpm, click: true, beatsPerMeasure: 4, countIn: 1,
    })
  }
  useEffect(() => {
    const t = setTimeout(() => play(target(q)), 400)
    return () => clearTimeout(t)
  }, [q])

  const pick = (p: string) => {
    if (answered) return
    setPicked(p)
    const ok = p === target(q)
    onAnswer(
      ok
        ? { correct: true, headline: 'Yes, that is the rhythm you heard.', detail: describePattern(p) + '.' }
        : { correct: false, headline: 'Not that one. The green one is what played.', detail: `You heard: ${describePattern(target(q))}. Press the speaker on each option to compare them.` },
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Button variant="primary" onClick={() => play(target(q))}><SpeakerIcon /> Play the mystery rhythm</Button>
        <Toggle checked={slow || hintLevel >= 3} onChange={setSlow} label="Slower" />
        <BeatDots count={4} beat={player.beat} countIn />
      </div>
      <div className="grid gap-3 md:grid-cols-3" role="group" aria-label="Rhythm choices">
        {options(q).map((opt, i) => {
          const state = !answered ? 'border-transparent hover:border-accent' : opt === target(q) ? 'border-good ring-2 ring-good' : opt === picked ? 'border-bad ring-2 ring-bad' : 'border-transparent opacity-60'
          return (
            <div key={opt} className={`relative rounded-2xl border-2 bg-paper text-ink transition ${state}`}>
              <button type="button" disabled={!!answered} onClick={() => pick(opt)} aria-label={`Option ${i + 1}: ${describePattern(opt)}`} className="block w-full px-2 pt-1 disabled:cursor-default">
                <Staff clef="treble" timeSig={[4, 4]} slotSpaces={3.2} minSpaces={30} maxScale={1.3}
                  notes={parsePattern(opt).map((n, j) => ({ ...n, state: playingOpt === opt && player.activeIndex === j ? 'active' : undefined }))} />
              </button>
              {answered && (
                <button type="button" onClick={() => play(opt)} aria-label={`Hear option ${i + 1}`} className="absolute right-2 top-2 rounded-full bg-ink/10 p-2 hover:bg-ink/20">
                  <SpeakerIcon />
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export const rhythmPick: ExerciseModule = {
  generate: (spec, ctx) => make(spec as Spec, pickWeighted((spec as Spec).patterns, (p) => `rhythm:${p}`, ctx), ctx.rand),
  similar: (q, ctx) => make(q.spec as Spec, target(q), ctx.rand),
  hints: (q) => [
    `Count how many sounds you hear: there are ${parsePattern(target(q)).filter((e) => e.pitches.length).length}.`,
    'Listen for where the long notes fall. A long note means fewer sounds in that part of the measure.',
    'It now plays slower. Count "1, 2, 3, 4" along with the clicks.',
    `The answer: ${describePattern(target(q))}.`,
  ],
  prompt: () => 'Listen, then pick the rhythm you heard.',
  Component: RhythmPick,
}
