import { useEffect, useState } from 'react'
import { playChord } from '../../audio/engine'
import { Piano } from '../../components/piano/Piano'
import { Button } from '../../components/ui/controls'
import { SpeakerIcon } from '../../components/ui/icons'
import { chordForNumeral, isChordTone, scaleOf, type Numeral } from '../../theory/harmony'
import { keyLabel, type KeyName } from '../../theory/keys'
import { pitchClassName, toMidi, type Pitch } from '../../theory/pitch'
import { chordHighlights } from '../../lesson/demos/composeShared'
import { Choices } from '../Choices'
import { newQid, pickOne, pickWeighted, shuffle } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, GenContext, Question } from '../types'

type Spec = Extract<ExerciseSpec, { type: 'fitNote' }>
const keyOf = (q: Question) => q.data.key as KeyName
const chordOf = (q: Question) => chordForNumeral(keyOf(q), q.data.numeral as Numeral)
const optionsOf = (q: Question) => q.data.options as Pitch[]
const answerOf = (q: Question) => optionsOf(q).find((p) => isChordTone(p, chordOf(q)))!
const tones = (q: Question) => chordOf(q).notes.map((n) => pitchClassName(n)).join(' ')

/** One note from the chord and three scale notes that are not in it, all in the melody octave. */
const make = (spec: Spec, key: KeyName, numeral: Numeral, ctx: GenContext): Question => {
  const chord = chordForNumeral(key, numeral)
  const scale = scaleOf(key)
  const fits = scale.filter((p) => isChordTone(p, chord))
  const rubs = scale.filter((p) => !isChordTone(p, chord))
  const options = shuffle([pickOne(fits, ctx.rand), ...shuffle(rubs, ctx.rand).slice(0, 3)], ctx.rand)
  return { id: newQid(), type: 'fitNote', key: `fit:${numeral}`, spec, data: { key, numeral, options } }
}

function FitNote({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const chord = chordOf(q)
  const answer = answerOf(q)
  const [picked, setPicked] = useState<string | null>(null)
  useEffect(() => {
    const t = setTimeout(() => playChord(chordOf(q).notes), 350)
    return () => clearTimeout(t)
  }, [q])

  const pick = (name: string) => {
    const p = optionsOf(q).find((x) => pitchClassName(x) === name)!
    setPicked(name)
    playChord([...chord.notes, p])
    const ok = isChordTone(p, chord)
    onAnswer(
      ok
        ? { correct: true, headline: `Yes, ${name}.`, detail: `${name} is one of the notes of ${chord.symbol} (${tones(q)}), so it sounds settled on the strong beat.` }
        : { correct: false, headline: `${pitchClassName(answer)} fits best.`, detail: `${name} is not in ${chord.symbol} (${tones(q)}), so it rubs against the chord on beat 1. It works fine as a passing note between beats.` },
    )
  }
  const highlights = hintLevel >= 3 || answered ? chordHighlights(chord) : {}
  if (answered) highlights[toMidi(answer)] = 'correct'

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-1" data-testid="fit-chord" data-key={keyOf(q)} data-numeral={chord.numeral}>
        <span className="font-display text-4xl">{chord.symbol}</span>
        <span className="text-sm text-soft">the {chord.numeral} chord in {keyLabel(keyOf(q))} major{hintLevel >= 2 || answered ? `: ${tones(q)}` : ''}</span>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => playChord(chord.notes)}><SpeakerIcon /> Play the chord</Button>
        {(hintLevel >= 2 || answered) && optionsOf(q).map((p) => (
          <Button key={pitchClassName(p)} size="sm" variant="ghost" onClick={() => playChord([...chord.notes, p])}>Try {pitchClassName(p)} on top</Button>
        ))}
      </div>
      <Choices label="Note for beat 1" options={optionsOf(q).map((p) => ({ value: pitchClassName(p), label: pitchClassName(p) }))}
        correct={pitchClassName(answer)} picked={picked} answered={!!answered} onPick={pick} />
      <Piano from={48} to={84} highlights={highlights} />
    </div>
  )
}

export const fitNote: ExerciseModule = {
  generate: (spec, ctx) => {
    const s = spec as Spec
    return make(s, pickOne(s.keys, ctx.rand), pickWeighted(s.numerals, (n) => `fit:${n}`, ctx), ctx)
  },
  similar: (q, ctx) => make(q.spec as Spec, pickOne((q.spec as Spec).keys, ctx.rand), q.data.numeral as Numeral, ctx),
  hints: (q) => [
    'A note sounds settled on beat 1 when it is one of the chord’s own notes.',
    `The chord is ${tones(q)}. Try buttons let you hear each choice on top.`,
    'The chord is lit on the keyboard.',
    `${pitchClassName(answerOf(q))} is in the chord.`,
  ],
  prompt: () => 'This bar starts on the chord below. Which note fits best on beat 1?',
  Component: FitNote,
}
