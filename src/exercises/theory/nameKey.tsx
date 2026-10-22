import { useState } from 'react'
import { Staff } from '../../components/staff/Staff'
import { Paper } from '../../components/ui/controls'
import { describeSignature, keyLabel, keySignature, type KeyName } from '../../theory/keys'
import { majorScale, useScalePlayer } from '../../lesson/demos/keyShared'
import { Choices } from '../Choices'
import { newQid, pickWeighted } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, GenContext, Question } from '../types'
import { keyChoices, mirrorKey, signatureTrick } from './keyLogic'

type Spec = Extract<ExerciseSpec, { type: 'nameKey' }>
const answerOf = (q: Question) => q.data.key as KeyName
const make = (spec: Spec, key: KeyName, ctx: GenContext): Question => ({
  id: newQid(),
  type: 'nameKey',
  key: `keysig:${key}`,
  spec,
  data: { key, options: keyChoices(key, [mirrorKey(key)], ctx.rand) },
})

function NameKey({ q, answered, onAnswer }: ExerciseProps) {
  const spec = q.spec as Spec
  const key = answerOf(q)
  const [picked, setPicked] = useState<KeyName | null>(null)
  const player = useScalePlayer()

  const pick = (k: KeyName) => {
    setPicked(k)
    player.playScale(majorScale(key))
    onAnswer(
      k === key
        ? { correct: true, headline: `Yes, ${keyLabel(key)} major.`, detail: signatureTrick(key) }
        : {
            correct: false,
            headline: `This is ${keyLabel(key)} major.`,
            detail: `${keyLabel(k)} major has ${describeSignature(k)}. This signature has ${describeSignature(key)}. ${signatureTrick(key)}`,
          },
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <Paper>
        <Staff clef={spec.clef} keySig={key} minSpaces={18} maxScale={2.6} notes={[]} ariaLabel={`${spec.clef} staff with a key signature`} />
      </Paper>
      <Choices label="Key choices" options={(q.data.options as KeyName[]).map((k) => ({ value: k, label: `${keyLabel(k)} major` }))}
        correct={key} picked={picked} answered={!!answered} onPick={pick} />
    </div>
  )
}

export const nameKey: ExerciseModule = {
  generate: (spec, ctx) => {
    const s = spec as Spec
    return make(s, pickWeighted(s.keys, (k) => `keysig:${k}`, ctx), ctx)
  },
  similar: (q, ctx) => make(q.spec as Spec, answerOf(q), ctx),
  hints: (q) => {
    const sig = keySignature(answerOf(q))
    return [
      sig.type === 'none' ? 'Look right after the clef. Is anything there?' : `Count them: how many ${sig.type}s are after the clef?`,
      sig.type === 'flat' ? 'For flats: the second-to-last flat names the key. (One flat on its own is F major.)' : 'For sharps: find the last sharp (furthest right). The key is one half step above it.',
      signatureTrick(answerOf(q)),
    ]
  },
  prompt: () => 'Which major key is this?',
  Component: NameKey,
}
