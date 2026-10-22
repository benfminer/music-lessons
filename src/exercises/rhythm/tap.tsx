import { useEffect } from 'react'
import { useTapAlong } from '../../audio/useTapAlong'
import { BeatDots } from '../../components/BeatDots'
import { Staff } from '../../components/staff/Staff'
import { TapFeedback } from '../../components/TapFeedback'
import { Button, Paper } from '../../components/ui/controls'
import { PlayIcon } from '../../components/ui/icons'
import { useStore } from '../../state/store'
import { newQid, pickWeighted } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, Question } from '../types'
import { describePattern, parsePattern } from './patterns'

type Spec = Extract<ExerciseSpec, { type: 'tap' }>
const pat = (q: Question) => q.data.pattern as string
const make = (spec: Spec, pattern: string): Question => ({ id: newQid(), type: 'tap', key: `tap:${pattern}`, spec, data: { pattern } })

function Tap({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const t = useTapAlong()
  const unlock = useStore((s) => s.unlock)
  const spec = q.spec as Spec
  const events = parsePattern(pat(q))
  const bpm = hintLevel >= 3 ? Math.round(spec.bpm * 0.75) : spec.bpm

  useEffect(() => {
    const r = t.result
    if (!r || answered) return
    const ok = r.hits >= Math.ceil(r.offsets.length * 0.75) && r.extraTaps <= 2
    if (r.hits === r.offsets.length && r.meanError < 40) unlock('steady-hands')
    onAnswer(
      ok
        ? { correct: true, headline: `Nice timing: ${r.hits} of ${r.offsets.length} on the beat.`, detail: 'Each note started right where it should.' }
        : { correct: false, headline: `${r.hits} of ${r.offsets.length} notes landed.`, detail: `Tap once at the start of each note, not on every click. The rhythm is: ${describePattern(pat(q))}.` },
    )
  }, [t.result])

  return (
    <div className="flex flex-col gap-5">
      <Paper>
        <Staff clef="treble" timeSig={[4, 4]} slotSpaces={5} minSpaces={30}
          notes={events.map((n, i) => ({ ...n, state: t.activeIndex === i && hintLevel >= 4 ? 'active' : undefined }))} />
      </Paper>
      <div className="flex flex-wrap items-center justify-center gap-5">
        <Button variant="primary" size="lg" disabled={t.playing || !!answered} onClick={() => t.start(events, bpm, 4, hintLevel >= 2)}>
          <PlayIcon /> {t.result ? 'Try again' : 'Start'}
        </Button>
        <BeatDots count={4} beat={t.beat} countIn />
        <button type="button" onPointerDown={t.tap} disabled={!t.playing}
          className="h-20 w-48 rounded-3xl border-2 border-dashed border-accent/60 text-base font-semibold text-accent-ink transition active:scale-95 active:bg-accent active:text-ink disabled:border-line disabled:text-soft">
          TAP (or Space)
        </button>
      </div>
      <p className="text-center text-sm text-soft">
        You get one measure of clicks to count in, then tap once at the start of every note. {hintLevel >= 2 ? 'The notes now sound as you go.' : 'The notes are silent: your taps make the rhythm.'}
      </p>
      {t.result && <TapFeedback {...t.result} />}
    </div>
  )
}

export const tap: ExerciseModule = {
  generate: (spec, ctx) => make(spec as Spec, pickWeighted((spec as Spec).patterns, (p) => `tap:${p}`, ctx)),
  similar: (q) => make(q.spec as Spec, pat(q)),
  hints: () => [
    'Count "1, 2, 3, 4" out loud with the clicks before you start tapping.',
    'Now the notes play too. Tap along with them.',
    'Slowed down a bit. Hold still through the long notes.',
    'Watch the staff: tap exactly when each note lights up.',
  ],
  prompt: (q) => `Tap this rhythm: ${describePattern(pat(q))}.`,
  Component: Tap,
}
