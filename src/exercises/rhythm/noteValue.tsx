import { useState } from 'react'
import { usePlayer } from '../../audio/usePlayer'
import { BeatDots } from '../../components/BeatDots'
import { Staff } from '../../components/staff/Staff'
import { Button, Paper } from '../../components/ui/controls'
import { SpeakerIcon } from '../../components/ui/icons'
import { pitch } from '../../theory/pitch'
import { beats, DURATION_NAMES, type DurationValue } from '../../theory/rhythm'
import { Choices } from '../Choices'
import { newQid, pickWeighted } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, Question } from '../types'
import { BEAT_WORDS } from './patterns'

type Spec = Extract<ExerciseSpec, { type: 'noteValue' }>
const B4 = pitch('B', 4)
const dv = (q: Question) => q.data.value as DurationValue
const ANSWERS = ['0.5', '1', '2', '4']
const LABEL: Record<string, string> = { '0.5': '½ beat', '1': '1 beat', '2': '2 beats', '4': '4 beats' }

const make = (spec: Spec, value: DurationValue): Question => ({ id: newQid(), type: 'noteValue', key: `dur:${value}`, spec, data: { value } })

function NoteValue({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const value = dv(q)
  const player = usePlayer()
  const [picked, setPicked] = useState<string | null>(null)
  const correct = String(beats({ value }))

  const hear = () => player.play({ items: [{ pitches: [B4], beat: 0, length: beats({ value }) }], bpm: 80, click: true, beatsPerMeasure: 4, tailBeats: 4 - Math.ceil(beats({ value })) })
  const pick = (v: string) => {
    setPicked(v)
    hear()
    const name = DURATION_NAMES[value]
    onAnswer(
      v === correct
        ? { correct: true, headline: `Right: a ${name} lasts ${BEAT_WORDS[value]}.`, detail: 'Listen to it ring against the clicks.' }
        : { correct: false, headline: `This is a ${name}: ${BEAT_WORDS[value]}.`, detail: hollowStemFlagRule(value) },
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <Paper>
        <Staff clef="treble" timeSig={[4, 4]} minSpaces={24} notes={[{ id: q.id, pitches: [B4], dur: { value }, animate: true, label: answered ? DURATION_NAMES[value] : '' }]} showNames />
        {hintLevel >= 3 && !answered && <p className="border-t border-ink/10 px-1 py-2.5 text-sm text-ink-soft">Whole = 4 · Half = 2 · Quarter = 1 · Eighth = ½</p>}
      </Paper>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Button onClick={hear}><SpeakerIcon /> Hear it with the beat</Button>
        <BeatDots count={4} beat={player.beat} />
      </div>
      <Choices label="How many beats" options={ANSWERS.map((a) => ({ value: a, label: LABEL[a] }))} correct={correct} picked={picked} answered={!!answered} onPick={pick} />
    </div>
  )
}

function hollowStemFlagRule(v: DurationValue): string {
  return {
    w: 'Hollow and no stem means a whole note: it fills a whole 4/4 measure.',
    h: 'Hollow with a stem means a half note: half a measure, 2 beats.',
    q: 'Filled in with a stem means a quarter note: one beat, the basic pulse.',
    '8': 'Filled in with a flag means an eighth note: two of them fit in one beat.',
    '16': 'Two flags means a sixteenth note: four fit in one beat.',
  }[v]
}

export const noteValue: ExerciseModule = {
  generate: (spec, ctx) => make(spec as Spec, pickWeighted((spec as Spec).pool, (v) => `dur:${v}`, ctx)),
  similar: (q) => make(q.spec as Spec, dv(q)),
  hints: (q) => [
    'Is the notehead hollow or filled in?',
    'Does it have a stem? A flag on the stem?',
    'Whole = 4, half = 2, quarter = 1, eighth = ½ (shown under the staff).',
    `It's a ${DURATION_NAMES[dv(q)]}: ${BEAT_WORDS[dv(q)]}.`,
  ],
  prompt: () => 'How many beats does this note last in 4/4?',
  Component: NoteValue,
}
