import { useEffect, useState } from 'react'
import { playChord } from '../../audio/engine'
import { Piano, type KeyState } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Button, Paper } from '../../components/ui/controls'
import { SpeakerIcon } from '../../components/ui/icons'
import { explainInterval, INTERVAL_SOUNDS, intervalBetween, parseInterval, transpose } from '../../theory/intervals'
import { parsePitch, toMidi, type Pitch } from '../../theory/pitch'
import { clefFor, RANGE } from '../../tools/shared'
import { Choices } from '../Choices'
import { newQid, pickOne, pickWeighted } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, Question } from '../types'

type Spec = Extract<ExerciseSpec, { type: 'nameInterval' }>
const NUM_LABEL = ['', 'Unison', '2nd', '3rd', '4th', '5th', '6th', '7th', 'Octave']
const notesOf = (q: Question) => q.data.notes as Pitch[]
const answerOf = (q: Question, short: string) => ((q.spec as Spec).answer === 'number' ? String(parseInterval(short).number) : short)
const labelOf = (spec: Spec, v: string) => (spec.answer === 'number' ? NUM_LABEL[Number(v)] : intervalBetween(parsePitch('C4'), transpose(parsePitch('C4'), v)).name)

function make(spec: Spec, short: string, root: string): Question {
  const lo = parsePitch(root)
  return { id: newQid(), type: 'nameInterval', key: `iv:${short}`, spec, data: { short, notes: [lo, transpose(lo, short)] } }
}

function NameInterval({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const spec = q.spec as Spec
  const [lo, hi] = notesOf(q)
  const iv = intervalBetween(lo, hi)
  const correct = answerOf(q, iv.short)
  const [picked, setPicked] = useState<string | null>(null)
  const sortKey = (v: string) => (spec.answer === 'number' ? Number(v) : parseInterval(v).semitones)
  const opts = [...new Set(spec.intervals.map((s) => answerOf(q, s)))].sort((a, b) => sortKey(a) - sortKey(b))
  const clef = clefFor([lo, hi])

  useEffect(() => {
    const t = setTimeout(() => playChord([lo, hi], 1.2, 0.6), 350)
    return () => clearTimeout(t)
  }, [q, lo, hi])

  const pick = (v: string) => {
    setPicked(v)
    playChord([lo, hi], 1.6)
    onAnswer(
      v === correct
        ? { correct: true, headline: `Yes, a ${iv.name}.`, detail: `${explainInterval(lo, hi)} ${INTERVAL_SOUNDS[iv.short] ?? ''}` }
        : { correct: false, headline: `It's a ${spec.answer === 'number' ? NUM_LABEL[iv.number] : iv.name}, not a ${labelOf(spec, v)}.`, detail: explainInterval(lo, hi) },
    )
  }

  const highlights: Record<number, KeyState> = { [toMidi(lo)]: 'selected', [toMidi(hi)]: 'selected' }
  const markers: Record<number, string> = {}
  if (hintLevel >= 3 || answered) for (let m = toMidi(lo) + 1; m <= toMidi(hi); m++) markers[m] = String(m - toMidi(lo))

  return (
    <div className="flex flex-col gap-5">
      <Paper>
        <Staff clef={clef} minSpaces={26} showNames={hintLevel >= 2 || !!answered}
          notes={[{ id: 'a', pitches: [lo], animate: true }, { id: 'b', pitches: [hi], animate: true }, { id: 'ab', pitches: [lo, hi], label: answered ? iv.name : '' }]}
          onNoteClick={(n) => playChord(n.pitches, 1.2)} />
      </Paper>
      <div className="flex justify-center gap-3">
        <Button onClick={() => playChord([lo, hi], 1.2, 0.6)}><SpeakerIcon /> One after the other</Button>
        <Button onClick={() => playChord([lo, hi], 1.8)}><SpeakerIcon /> Together</Button>
      </div>
      <Choices label="Interval" options={opts.map((v) => ({ value: v, label: labelOf(spec, v) }))} correct={correct} picked={picked} answered={!!answered} onPick={pick} />
      <Piano {...RANGE[clef]} highlights={highlights} markers={markers} />
    </div>
  )
}

export const nameInterval: ExerciseModule = {
  generate: (spec, ctx) => {
    const s = spec as Spec
    return make(s, pickWeighted(s.intervals, (i) => `iv:${i}`, ctx), pickOne(s.roots, ctx.rand))
  },
  similar: (q, ctx) => make(q.spec as Spec, q.data.short as string, pickOne((q.spec as Spec).roots, ctx.rand)),
  hints: (q) => {
    const [lo, hi] = notesOf(q)
    const iv = intervalBetween(lo, hi)
    return [
      'Count every line and space from the lower note up to the higher one, counting both notes.',
      'Letter names are now shown under the notes. Count the letters from bottom to top.',
      `The keyboard now counts half steps: ${iv.semitones}.`,
      `It's a ${iv.name}.`,
    ]
  },
  prompt: (q) => ((q.spec as Spec).answer === 'number' ? 'What number is this interval?' : 'Name this interval.'),
  Component: NameInterval,
}
