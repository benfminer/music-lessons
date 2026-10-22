import { useState } from 'react'
import { CircleOfFifths } from '../../components/circle/CircleOfFifths'
import { countFifth, countFourth, keyLabel, nextOnCircle as stepFrom, type KeyName } from '../../theory/keys'
import { majorScale, useScalePlayer } from '../../lesson/demos/keyShared'
import { Choices } from '../Choices'
import { newQid, pickWeighted } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, GenContext, Question } from '../types'
import { keyChoices } from './keyLogic'

type Spec = Extract<ExerciseSpec, { type: 'nextOnCircle' }>
const fromOf = (q: Question) => q.data.from as KeyName
const dirOf = (q: Question) => (q.spec as Spec).dir
const answerOf = (q: Question) => stepFrom(fromOf(q), dirOf(q))
const make = (spec: Spec, from: KeyName, ctx: GenContext): Question => {
  const answer = stepFrom(from, spec.dir)
  // likeliest mistakes: going the wrong way, or two steps instead of one
  const likely = [stepFrom(from, spec.dir === 'cw' ? 'ccw' : 'cw'), stepFrom(answer, spec.dir)]
  return { id: newQid(), type: 'nextOnCircle', key: `circle:${spec.dir}:${from}`, spec, data: { from, options: keyChoices(answer, likely, ctx.rand, [from]) } }
}

const how = (q: Question) =>
  dirOf(q) === 'cw'
    ? `Clockwise is up a 5th: count 5 letters starting on ${keyLabel(fromOf(q))}: ${countFifth(fromOf(q))}.`
    : `Counterclockwise is up a 4th: count 4 letters starting on ${keyLabel(fromOf(q))}: ${countFourth(fromOf(q))}.`

function NextOnCircle({ q, answered, onAnswer }: ExerciseProps) {
  const answer = answerOf(q)
  const [picked, setPicked] = useState<KeyName | null>(null)
  const player = useScalePlayer()
  const pick = (k: KeyName) => {
    setPicked(k)
    player.playScale(majorScale(answer))
    onAnswer(
      k === answer
        ? { correct: true, headline: `Yes, ${keyLabel(answer)}.`, detail: how(q) }
        : { correct: false, headline: `It's ${keyLabel(answer)}.`, detail: how(q) },
    )
  }
  return (
    <div className="flex flex-col gap-5">
      <Choices label="Key choices" options={(q.data.options as KeyName[]).map((k) => ({ value: k, label: keyLabel(k) }))}
        correct={answer} picked={picked} answered={!!answered} onPick={pick} />
      {answered && (
        <div className="animate-fade-up">
          <CircleOfFifths value={answer} step={{ from: fromOf(q), to: answer }} size={300} />
        </div>
      )}
    </div>
  )
}

export const nextOnCircle: ExerciseModule = {
  generate: (spec, ctx) => {
    const s = spec as Spec
    return make(s, pickWeighted(s.keys, (k) => `circle:${s.dir}:${k}`, ctx), ctx)
  },
  similar: (q, ctx) => make(q.spec as Spec, fromOf(q), ctx),
  hints: (q) => [
    dirOf(q) === 'cw' ? 'Clockwise adds a sharp (or takes away a flat). Each step is up a 5th.' : 'Counterclockwise adds a flat (or takes away a sharp). Each step is up a 4th.',
    how(q).replace(/: [^:]*\.$/, '.'),
    how(q),
  ],
  prompt: (q) => `Going ${dirOf(q) === 'cw' ? 'clockwise' : 'counterclockwise'} on the circle, what comes after ${keyLabel(fromOf(q))}?`,
  Component: NextOnCircle,
}
