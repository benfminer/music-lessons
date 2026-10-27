import { useState } from 'react'
import { Button, Paper } from '../../components/ui/controls'
import { Staff } from '../../components/staff/Staff'
import type { StaffNote } from '../../components/staff/types'
import { PlayIcon, StopIcon } from '../../components/ui/icons'
import { degreePitch, isTonic } from '../../theory/harmony'
import { keyLabel, type KeyName } from '../../theory/keys'
import { pitchClassName } from '../../theory/pitch'
import { barLabels, editPhrase, frameChords, PHRASES, realizePhrase, useBackingPlayer } from '../../lesson/demos/composeShared'
import { Choices } from '../Choices'
import { newQid, pickOne, pickWeighted, shuffle } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, GenContext, Question } from '../types'

type Spec = Extract<ExerciseSpec, { type: 'endPhrase' }>
const keyOf = (q: Question) => q.data.key as KeyName
const phraseOf = (q: Question) => PHRASES.find((p) => p.id === q.data.phrase)!
/** home, plus a step above, the 5th, and the note just below home */
const ENDINGS = [1, 2, 5, 0]
const make = (spec: Spec, key: KeyName, ctx: GenContext): Question => ({
  id: newQid(), type: 'endPhrase', key: `end:${key}`, spec, data: { key, phrase: pickOne(PHRASES, ctx.rand).id, options: shuffle(ENDINGS, ctx.rand) },
})
const endingOn = (q: Question, degree: number) => realizePhrase(editPhrase(phraseOf(q), (d, _s, i, n) => (i === n - 1 ? degree : d)), keyOf(q))
const nameOf = (q: Question, degree: number) => pitchClassName(degreePitch(keyOf(q), degree))

function EndPhrase({ q, answered, onAnswer }: ExerciseProps) {
  const [picked, setPicked] = useState<string | null>(null)
  const player = useBackingPlayer()
  const chords = frameChords(keyOf(q))
  const full = endingOn(q, 1)
  const home = keyLabel(keyOf(q))
  const shown: StaffNote[] = answered
    ? full.map((n, i) => (i === full.length - 1 ? { ...n, state: 'correct' } : n))
    : [...full.slice(0, -1), { id: 'gap', pitches: [], dur: { value: 'w' }, state: 'hint', label: '?' }]

  const pick = (degree: string) => {
    const d = Number(degree)
    setPicked(degree)
    player.play(endingOn(q, d), chords, { bpm: 100, fromBar: 6 })
    const name = nameOf(q, d)
    onAnswer(
      isTonic(degreePitch(keyOf(q), d), keyOf(q))
        ? { correct: true, headline: `Yes, ${home}.`, detail: `Landing on ${home}, the home note, over the I chord is the full stop. That is what turns the question into an answer.` }
        : { correct: false, headline: `${home} sounds most finished.`, detail: `Ending on ${name} over the I chord still leans somewhere. ${home} is the home note of ${home} major, so it is the one that sounds like the end.` },
    )
  }

  return (
    <div className="flex flex-col gap-5" data-testid="end-phrase" data-key={keyOf(q)}>
      <Paper>
        <Staff clef="treble" keySig={keyOf(q)} timeSig={[4, 4]} slotSpaces={3.2}
          notes={shown.map((n, i) => (player.activeNote === i ? { ...n, state: 'active' } : n))}
          chordLabels={barLabels(chords)} activeBar={player.activeBar} showNames={!!answered}
          ariaLabel="A tune with its last note missing" />
      </Paper>
      <div className="flex justify-center">
        {player.playing
          ? <Button variant="primary" onClick={player.stop}><StopIcon /> Stop</Button>
          : <Button variant="primary" onClick={() => player.play(full.slice(0, -1), chords, { bpm: 100 })}><PlayIcon /> Play the tune so far</Button>}
      </div>
      <Choices label="Last note" options={(q.data.options as number[]).map((d) => ({ value: String(d), label: nameOf(q, d) }))}
        correct="1" picked={picked} answered={!!answered} onPick={pick} />
    </div>
  )
}

export const endPhrase: ExerciseModule = {
  generate: (spec, ctx) => {
    const s = spec as Spec
    return make(s, pickWeighted(s.keys, (k) => `end:${k}`, ctx), ctx)
  },
  similar: (q, ctx) => make(q.spec as Spec, keyOf(q), ctx),
  hints: (q) => [
    'The first four bars asked a question. The answer should sound like a full stop.',
    'Look at the last chord: it is I, the home chord.',
    `Which note gives the key its name? The key is ${keyLabel(keyOf(q))} major.`,
    `End on ${keyLabel(keyOf(q))}.`,
  ],
  prompt: () => 'The tune is missing its last note. Which ending makes the answer sound finished?',
  Component: EndPhrase,
}
