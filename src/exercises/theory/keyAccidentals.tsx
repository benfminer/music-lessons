import { useState } from 'react'
import { Staff } from '../../components/staff/Staff'
import { Paper } from '../../components/ui/controls'
import { describeSignature, keyLabel, keySignature, nextOnCircle, type KeyName } from '../../theory/keys'
import { majorScale, useScalePlayer } from '../../lesson/demos/keyShared'
import { Choices } from '../Choices'
import { newQid, pickWeighted } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, GenContext, Question } from '../types'
import { keyChoices, mirrorKey } from './keyLogic'

type Spec = Extract<ExerciseSpec, { type: 'keyAccidentals' }>
const keyOf = (q: Question) => q.data.key as KeyName
// choices are keys; each is shown as its signature ("2 sharps: F♯ C♯")
const make = (spec: Spec, key: KeyName, ctx: GenContext): Question => ({
  id: newQid(),
  type: 'keyAccidentals',
  key: `keyacc:${key}`,
  spec,
  data: { key, options: keyChoices(key, [mirrorKey(key)], ctx.rand) },
})

/** How you'd work it out without memorizing: walk the circle from C. */
function walkFromC(key: KeyName): string {
  const sig = keySignature(key)
  if (sig.type === 'none') return 'C major is the top of the circle: nothing added.'
  const dir = sig.type === 'sharp' ? 'cw' : 'ccw'
  const path = ['C']
  while (path[path.length - 1] !== key) path.push(nextOnCircle(path[path.length - 1], dir))
  return `From C, step ${dir === 'cw' ? 'clockwise' : 'counterclockwise'}: ${path.map(keyLabel).join(', ')}. That's ${sig.letters.length} step${sig.letters.length > 1 ? 's' : ''}, so ${sig.letters.length} ${sig.type}${sig.letters.length > 1 ? 's' : ''}.`
}

function KeyAccidentals({ q, answered, onAnswer }: ExerciseProps) {
  const key = keyOf(q)
  const [picked, setPicked] = useState<KeyName | null>(null)
  const player = useScalePlayer()
  const pick = (k: KeyName) => {
    setPicked(k)
    player.playScale(majorScale(key))
    onAnswer(
      k === key
        ? { correct: true, headline: `Yes: ${describeSignature(key)}.`, detail: walkFromC(key) }
        : { correct: false, headline: `${keyLabel(key)} major has ${describeSignature(key)}.`, detail: `What you picked belongs to ${keyLabel(k)} major. ${walkFromC(key)}` },
    )
  }
  return (
    <div className="flex flex-col gap-5">
      <Choices label="Signature choices" options={(q.data.options as KeyName[]).map((k) => ({ value: k, label: describeSignature(k) }))}
        correct={key} picked={picked} answered={!!answered} onPick={pick} />
      {answered && (
        <Paper className="animate-fade-up">
          <Staff clef="treble" keySig={key} minSpaces={18} notes={[]} ariaLabel={`${keyLabel(key)} major key signature`} />
        </Paper>
      )}
    </div>
  )
}

export const keyAccidentals: ExerciseModule = {
  generate: (spec, ctx) => {
    const s = spec as Spec
    return make(s, pickWeighted(s.keys, (k) => `keyacc:${k}`, ctx), ctx)
  },
  similar: (q, ctx) => make(q.spec as Spec, keyOf(q), ctx),
  hints: (q) => [
    'Keys with ♭ in their name, plus F, use flats. Every other key except C uses sharps.',
    `Count how many steps ${keyLabel(keyOf(q))} is from C around the circle. Each step adds one.`,
    walkFromC(keyOf(q)),
  ],
  prompt: (q) => `What's in the key signature of ${keyLabel(keyOf(q))} major?`,
  Component: KeyAccidentals,
}
