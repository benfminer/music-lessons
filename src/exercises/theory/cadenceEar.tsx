import { useEffect, useState } from 'react'
import { usePlayer } from '../../audio/usePlayer'
import { Button } from '../../components/ui/controls'
import { SpeakerIcon } from '../../components/ui/icons'
import { CADENCE_INFO, cadenceType, progressionChords, soundsFinished, type Numeral } from '../../theory/harmony'
import { keyLabel, type KeyName } from '../../theory/keys'
import { Choices } from '../Choices'
import { newQid, pickOne, pickWeighted } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, Question } from '../types'

type Spec = Extract<ExerciseSpec, { type: 'cadenceEar' }>
type Verdict = 'finished' | 'question'
const keyOf = (q: Question) => q.data.key as KeyName
const numeralsOf = (q: Question) => q.data.numerals as Numeral[]
const verdictOf = (q: Question): Verdict => (soundsFinished(numeralsOf(q)) ? 'finished' : 'question')
const make = (spec: Spec, key: KeyName, numerals: Numeral[]): Question => ({ id: newQid(), type: 'cadenceEar', key: `cadence:${cadenceType(numerals)}`, spec, data: { key, numerals } })

/** each chord gets two beats; the last one rings a little longer */
const itemsOf = (q: Question) =>
  progressionChords(keyOf(q), numeralsOf(q)).map((c, i, all) => ({ pitches: c.notes, beat: i * 2, length: i === all.length - 1 ? 4 : 2 }))

const LABELS: Record<Verdict, string> = { finished: 'Sounds finished', question: 'Sounds like a question' }

function CadenceEar({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const [picked, setPicked] = useState<Verdict | null>(null)
  const player = usePlayer()
  const chords = progressionChords(keyOf(q), numeralsOf(q))
  const { play: playItems } = player
  const play = () => playItems({ items: itemsOf(q), bpm: 96 })
  useEffect(() => {
    const t = setTimeout(() => playItems({ items: itemsOf(q), bpm: 96 }), 350)
    return () => clearTimeout(t)
  }, [q, playItems])

  const answer = verdictOf(q)
  const info = CADENCE_INFO[cadenceType(numeralsOf(q))]
  const pick = (v: Verdict) => {
    setPicked(v)
    onAnswer(v === answer ? { correct: true, headline: `Yes. ${LABELS[answer]}.`, detail: info.text } : { correct: false, headline: `This one ${LABELS[answer].toLowerCase()}.`, detail: info.text })
  }
  const showNames = hintLevel >= 2 || !!answered

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap justify-center gap-2" aria-label="The chords">
        {chords.map((c, i) => (
          <span key={i} className={`flex min-w-16 flex-col items-center rounded-2xl border px-4 py-3 ${player.activeIndex === i ? 'border-accent bg-accent/15' : 'border-line bg-panel'}`}>
            <span className="font-display text-xl">{showNames ? c.numeral : '?'}</span>
            <span className="text-sm text-soft">{showNames ? c.symbol : ' '}</span>
          </span>
        ))}
      </div>
      <div className="flex justify-center"><Button variant="primary" size="lg" onClick={play}><SpeakerIcon /> Play again</Button></div>
      <Choices label="How does it end?" options={(['finished', 'question'] as Verdict[]).map((v) => ({ value: v, label: LABELS[v] }))} correct={answer} picked={picked} answered={!!answered} onPick={pick} />
    </div>
  )
}

export const cadenceEar: ExerciseModule = {
  generate: (spec, ctx) => {
    const s = spec as Spec
    return make(s, pickOne(s.keys, ctx.rand), pickWeighted(s.endings, (e) => `cadence:${cadenceType(e)}`, ctx))
  },
  similar: (q, ctx) => {
    const s = q.spec as Spec
    const same = s.endings.filter((e) => soundsFinished(e) === soundsFinished(numeralsOf(q)))
    return make(s, pickOne(s.keys, ctx.rand), pickOne(same, ctx.rand))
  },
  hints: (q) => [
    'Listen to the very last chord. Could the song stop right there?',
    'The chord names are showing now. Look at the last one.',
    'Ending on I sounds like home. Ending anywhere else, especially V, leaves you waiting.',
    `It ${LABELS[verdictOf(q)].toLowerCase()}.`,
  ],
  prompt: (q) => `Four chords in ${keyLabel(keyOf(q))} major. Does it sound finished, or like a question?`,
  Component: CadenceEar,
}
