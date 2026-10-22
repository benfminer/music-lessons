import { useState } from 'react'
import { playChord } from '../../audio/engine'
import { Piano, type KeyState } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Button, Paper } from '../../components/ui/controls'
import { buildChord as chordOf, CHORD_INFO, respellChord, type ChordQuality } from '../../theory/chords'
import { fromMidi, parsePitch, pitchName, toMidi, type Pitch } from '../../theory/pitch'
import { newQid, pickOne, pickWeighted } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, Question } from '../types'

type Spec = Extract<ExerciseSpec, { type: 'buildChord' }>
const root = (q: Question) => q.data.root as Pitch
const quality = (q: Question) => q.data.quality as ChordQuality
const chordName = (q: Question) => `${pitchName(root(q), false)} ${CHORD_INFO[quality(q)].label.toLowerCase()}`
const make = (spec: Spec, r: string, quality: ChordQuality): Question => ({ id: newQid(), type: 'buildChord', key: `chord:${quality}`, spec, data: { root: parsePitch(r), quality } })
const pc = (m: number) => ((m % 12) + 12) % 12

function BuildChord({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const tones = chordOf(root(q), quality(q))
  const [picked, setPicked] = useState<number[]>([])

  const toggle = (m: number) => {
    if (answered) return
    setPicked((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]))
  }

  const check = () => {
    const want = new Set(tones.map((t) => pc(toMidi(t))))
    const have = new Set(picked.map(pc))
    const missing = tones.filter((t) => !have.has(pc(toMidi(t))))
    const extra = picked.filter((m) => !want.has(pc(m)))
    const ok = missing.length === 0 && extra.length === 0
    playChord(ok ? picked.map((m) => fromMidi(m)) : tones)
    if (ok) {
      onAnswer({ correct: true, headline: `That's ${chordName(q)}.`, detail: `${CHORD_INFO[quality(q)].intervals.slice(1).join(' and ')} above ${pitchName(root(q), false)}. ${CHORD_INFO[quality(q)].sound}` })
      return
    }
    const parts: string[] = []
    if (extra.length) parts.push(`${extra.map((m) => pitchName(fromMidi(m, root(q).acc < 0), false)).join(', ')} ${extra.length > 1 ? "aren't" : "isn't"} in this chord`)
    if (missing.length) parts.push(`it still needs ${missing.map((t) => pitchName(t, false)).join(', ')}`)
    const third = tones[1]
    const thirdTip = quality(q) === 'minor' ? `Minor chords use a minor 3rd: ${pitchName(third, false)} is 3 half steps above the root.` : quality(q) === 'major' ? `Major chords use a major 3rd: ${pitchName(third, false)} is 4 half steps above the root.` : ''
    onAnswer({ correct: false, headline: `Not quite: ${parts.join(', and ')}.`, detail: `${chordName(q)} is ${tones.map((t) => pitchName(t, false)).join(' - ')}. ${thirdTip} Listen to how it should sound.` })
  }

  const highlights: Record<number, KeyState> = {}
  picked.forEach((m) => (highlights[m] = 'selected'))
  if (hintLevel >= 3 && !answered) highlights[toMidi(root(q))] = 'hint'
  if (answered) {
    picked.forEach((m) => (highlights[m] = tones.some((t) => pc(toMidi(t)) === pc(m)) ? 'correct' : 'wrong'))
    if (!answered.correct) tones.forEach((t) => (highlights[toMidi(t)] = highlights[toMidi(t)] ?? 'chord'))
  }
  const shown = answered && !answered.correct ? tones : respellChord(picked.map((m) => fromMidi(m, root(q).acc < 0)))

  return (
    <div className="flex flex-col gap-5">
      <Paper>
        <Staff clef="treble" minSpaces={24} showNames={!!answered}
          notes={shown.length ? [{ id: 'c', pitches: shown, state: answered ? (answered.correct ? 'correct' : 'hint') : undefined, label: answered ? chordName(q) : '' }] : []} />
      </Paper>
      <div className="flex items-center justify-center gap-3">
        <Button variant="primary" disabled={!!answered || picked.length < 3} onClick={check}>Check chord</Button>
        <Button variant="ghost" disabled={!!answered || !picked.length} onClick={() => setPicked([])}>Clear</Button>
        <Button variant="ghost" disabled={!picked.length} onClick={() => playChord(picked.map((m) => fromMidi(m)))}>Hear my chord</Button>
      </div>
      <Piano from={55} to={84} highlights={highlights} computerKeys onPress={toggle} />
    </div>
  )
}

export const buildChord: ExerciseModule = {
  generate: (spec, ctx) => {
    const s = spec as Spec
    return make(s, pickOne(s.roots, ctx.rand), pickWeighted(s.qualities, (x) => `chord:${x}`, ctx))
  },
  similar: (q, ctx) => make(q.spec as Spec, pickOne((q.spec as Spec).roots, ctx.rand), quality(q)),
  hints: (q) => [
    quality(q) === 'minor' ? 'Minor: from the root go up 3 half steps, then 4 more.' : quality(q) === 'major' ? 'Major: from the root go up 4 half steps, then 3 more.' : `Built from ${CHORD_INFO[quality(q)].intervals.join(', ')}.`,
    `Stack every other letter: ${chordOf(root(q), quality(q)).map((t) => t.letter).join(', ')}. Then check each one's sharp or flat.`,
    'The root key now glows. Start there.',
    `The notes are ${chordOf(root(q), quality(q)).map((t) => pitchName(t, false)).join(', ')}.`,
  ],
  prompt: (q) => `Build ${chordName(q)}: click its keys, then check.`,
  Component: BuildChord,
}
