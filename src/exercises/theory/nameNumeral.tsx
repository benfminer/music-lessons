import { useEffect, useState } from 'react'
import { playChord } from '../../audio/engine'
import { Piano } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Button, Paper } from '../../components/ui/controls'
import { SpeakerIcon } from '../../components/ui/icons'
import { chordForNumeral, NUMERAL_ROLE, NUMERALS, scaleOf, type Numeral } from '../../theory/harmony'
import { keyLabel, type KeyName } from '../../theory/keys'
import { pitchClassName } from '../../theory/pitch'
import { chordHighlights } from '../../lesson/demos/composeShared'
import { Choices } from '../Choices'
import { newQid, pickOne, pickWeighted } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, Question } from '../types'

type Spec = Extract<ExerciseSpec, { type: 'nameNumeral' }>
const keyOf = (q: Question) => q.data.key as KeyName
const numeralOf = (q: Question) => q.data.numeral as Numeral
const chordOf = (q: Question) => chordForNumeral(keyOf(q), numeralOf(q))
const make = (spec: Spec, key: KeyName, numeral: Numeral): Question => ({ id: newQid(), type: 'nameNumeral', key: `numeral:${numeral}`, spec, data: { key, numeral } })

const why = (q: Question) => {
  const c = chordOf(q)
  return `${c.symbol} is built on ${pitchClassName(c.notes[0])}, note ${c.degree} of ${keyLabel(keyOf(q))} major, so it's ${c.numeral}: ${NUMERAL_ROLE[c.numeral]}.`
}

function NameNumeral({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const spec = q.spec as Spec
  const chord = chordOf(q)
  const [picked, setPicked] = useState<Numeral | null>(null)
  useEffect(() => {
    const t = setTimeout(() => playChord(chordForNumeral(keyOf(q), numeralOf(q)).notes), 350)
    return () => clearTimeout(t)
  }, [q])

  const pick = (n: Numeral) => {
    setPicked(n)
    playChord(chord.notes)
    onAnswer(n === chord.numeral ? { correct: true, headline: `Yes, ${n}.`, detail: why(q) } : { correct: false, headline: `It's ${chord.numeral}, not ${n}.`, detail: why(q) })
  }
  const scale = scaleOf(keyOf(q))

  return (
    <div className="flex flex-col gap-5">
      <Paper>
        <Staff clef="bass" keySig={keyOf(q)} minSpaces={18} showNames={!!answered}
          notes={[{ id: 'c', pitches: chord.notes, state: answered ? 'correct' : undefined, label: answered ? chord.symbol : undefined }]}
          onNoteClick={() => playChord(chord.notes)} ariaLabel="The chord to name" />
      </Paper>
      <div className="flex justify-center"><Button onClick={() => playChord(chord.notes)}><SpeakerIcon /> Play the chord</Button></div>
      {(hintLevel >= 2 || answered) && (
        <div className="flex flex-wrap justify-center gap-2 text-sm animate-fade-up" data-testid="numeral-ladder">
          {scale.map((p, i) => (
            <span key={i} className={`rounded-full px-3 py-1 ${hintLevel >= 3 && i === chord.degree - 1 ? 'bg-hint text-white' : 'bg-panel'}`}>
              {pitchClassName(p)} = {NUMERALS[i]}
            </span>
          ))}
        </div>
      )}
      <Choices label="Roman numeral" options={spec.numerals.map((n) => ({ value: n, label: n }))} correct={chord.numeral} picked={picked} answered={!!answered} onPick={pick} />
      <Piano from={48} to={72} highlights={hintLevel >= 3 || answered ? chordHighlights(chord) : {}} />
    </div>
  )
}

export const nameNumeral: ExerciseModule = {
  generate: (spec, ctx) => {
    const s = spec as Spec
    return make(s, pickOne(s.keys, ctx.rand), pickWeighted(s.numerals, (n) => `numeral:${n}`, ctx))
  },
  similar: (q, ctx) => make(q.spec as Spec, pickOne((q.spec as Spec).keys, ctx.rand), numeralOf(q)),
  hints: (q) => [
    `Find the bottom note of the chord. Counting up the ${keyLabel(keyOf(q))} major scale from ${keyLabel(keyOf(q))}, which number is it?`,
    'Each scale note gets a numeral. The ladder is showing now.',
    `The bottom note is ${pitchClassName(chordOf(q).notes[0])}, highlighted on the ladder.`,
    `It's ${chordOf(q).numeral}.`,
  ],
  prompt: (q) => `This chord is in ${keyLabel(keyOf(q))} major. Which numeral is it?`,
  Component: NameNumeral,
}
