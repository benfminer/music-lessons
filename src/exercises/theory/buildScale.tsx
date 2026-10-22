import { useState } from 'react'
import { playNote } from '../../audio/engine'
import { usePlayer } from '../../audio/usePlayer'
import { Piano, type KeyState } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Paper } from '../../components/ui/controls'
import { parsePitch, pitchName, toMidi, type Pitch } from '../../theory/pitch'
import { buildScale as scaleOf, SCALE_INFO, stepPattern } from '../../theory/scales'
import { pickWeighted } from '../pick'
import { newQid } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, Question } from '../types'

type Spec = Extract<ExerciseSpec, { type: 'buildScale' }>
const scale = (q: Question) => scaleOf(q.data.root as Pitch, (q.spec as Spec).scaleType)
const make = (spec: Spec, root: string): Question => ({ id: newQid(), type: 'buildScale', key: `scale:${root}`, spec, data: { root: parsePitch(root) } })
const stepWord = (s: string) => (s === 'W' ? 'a whole step (skip one key)' : s === 'H' ? 'a half step (the very next key)' : `${s} half steps`)

function BuildScale({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const notes = scale(q)
  const steps = stepPattern(notes)
  const player = usePlayer()
  const [done, setDone] = useState<Pitch[]>([notes[0]])
  const [wrongMidi, setWrongMidi] = useState<number | null>(null)
  const next = notes[done.length]

  const finish = (ok: boolean, detail: string, headline: string) => {
    onAnswer({ correct: ok, headline, detail })
    setDone(notes)
    setTimeout(() => player.play({ items: notes.map((p, i) => ({ pitches: [p], beat: i * 0.5, length: 0.5 })), bpm: 90 }), 600)
  }

  const press = (midi: number) => {
    if (answered || !next) return
    if (midi === toMidi(next)) {
      const d = [...done, next]
      setDone(d)
      if (d.length === notes.length) finish(true, `${steps.join(' ')}. ${SCALE_INFO[(q.spec as Spec).scaleType].blurb}`, `That's the ${pitchName(notes[0], false)} ${SCALE_INFO[(q.spec as Spec).scaleType].label.toLowerCase()} scale.`)
      return
    }
    setWrongMidi(midi)
    const prev = done[done.length - 1]
    const need = steps[done.length - 1]
    const went = midi - toMidi(prev)
    finish(
      false,
      `After ${pitchName(prev, false)} the pattern needs ${stepWord(need)}, which lands on ${pitchName(next, false)}. You moved ${went} half step${Math.abs(went) === 1 ? '' : 's'}. Listen to the whole scale now.`,
      `Step ${done.length} should be ${pitchName(next, false)}.`,
    )
  }

  const highlights: Record<number, KeyState> = {}
  const markers: Record<number, string> = {}
  done.forEach((p, i) => {
    highlights[toMidi(p)] = i === 0 ? 'root' : 'correct'
    markers[toMidi(p)] = String(i + 1)
  })
  if (wrongMidi !== null && answered) highlights[wrongMidi] = 'wrong'
  if (!answered && next && hintLevel >= 3) highlights[toMidi(next)] = 'hint'
  if (player.activeIndex !== null) highlights[toMidi(notes[player.activeIndex])] = 'active'

  return (
    <div className="flex flex-col gap-5">
      <Paper>
        <Staff clef="treble" minSpaces={30} slotSpaces={4.4} showNames
          notes={done.map((p, i) => ({ id: `s${i}`, pitches: [p], dur: { value: 'q' }, animate: true, state: player.activeIndex === i ? 'active' : answered ? (answered.correct ? 'correct' : undefined) : undefined }))}
          onNoteClick={(n) => playNote(n.pitches[0])} />
        <div className="flex flex-wrap items-center gap-1.5 border-t border-ink/10 px-1 py-2.5 text-sm text-ink-soft">
          {hintLevel >= 1 || answered
            ? steps.map((s, i) => <span key={i} className={`rounded px-1.5 font-semibold ${i < done.length - 1 ? 'bg-good/20 text-ink' : i === done.length - 1 && !answered ? 'bg-accent/40 text-ink' : 'bg-ink/5'}`}>{s}</span>)
            : <span>{done.length} of {notes.length} notes. Use the hint button if you need the step pattern.</span>}
        </div>
      </Paper>
      <Piano from={55} to={84} highlights={highlights} markers={markers} computerKeys onPress={press} disabled={!!answered} />
    </div>
  )
}

export const buildScale: ExerciseModule = {
  generate: (spec, ctx) => make(spec as Spec, pickWeighted((spec as Spec).roots, (r) => `scale:${r}`, ctx)),
  similar: (q) => make(q.spec as Spec, pitchName(q.data.root as Pitch).replace('♯', '#').replace('♭', 'b')),
  hints: (q) => [
    `The step pattern is shown under the staff: ${stepPattern(scale(q)).join(' ')}.`,
    'W = whole step: skip exactly one key (black or white). H = half step: the very next key.',
    'The next key now glows.',
    `The notes are ${scale(q).map((p) => pitchName(p, false)).join(' ')}.`,
  ],
  prompt: (q) => `Build the ${pitchName(q.data.root as Pitch, false)} ${SCALE_INFO[(q.spec as Spec).scaleType].label.toLowerCase()} scale. The first note is in. Play the next 7 keys going up.`,
  Component: BuildScale,
}
