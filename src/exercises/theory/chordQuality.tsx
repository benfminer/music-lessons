import { useEffect, useMemo, useState } from 'react'
import { playChord } from '../../audio/engine'
import { Piano, type KeyState } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Button, Paper } from '../../components/ui/controls'
import { SpeakerIcon } from '../../components/ui/icons'
import { buildChord, CHORD_INFO, type ChordQuality } from '../../theory/chords'
import { parsePitch, pitchName, toMidi, type Pitch } from '../../theory/pitch'
import { Choices } from '../Choices'
import { newQid, pickOne, pickWeighted } from '../pick'
import type { ExerciseModule, ExerciseProps, ExerciseSpec, Question } from '../types'

type Spec = Extract<ExerciseSpec, { type: 'chordQuality' }>
const root = (q: Question) => q.data.root as Pitch
const quality = (q: Question) => q.data.quality as ChordQuality
const make = (spec: Spec, r: string, qual: ChordQuality): Question => ({ id: newQid(), type: 'chordQuality', key: `ear:${qual}`, spec, data: { root: parsePitch(r), quality: qual } })

function ChordQualityEx({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const spec = q.spec as Spec
  const tones = useMemo(() => buildChord(root(q), quality(q)), [q])
  const [picked, setPicked] = useState<ChordQuality | null>(null)
  useEffect(() => {
    const t = setTimeout(() => playChord(tones), 350)
    return () => clearTimeout(t)
  }, [q, tones])

  const pick = (v: ChordQuality) => {
    setPicked(v)
    playChord(tones)
    const name = `${pitchName(root(q), false)} ${CHORD_INFO[quality(q)].label.toLowerCase()}`
    onAnswer(
      v === quality(q)
        ? { correct: true, headline: `Yes, ${CHORD_INFO[v].label.toLowerCase()}. It was ${name}.`, detail: CHORD_INFO[v].sound }
        : { correct: false, headline: `That was ${CHORD_INFO[quality(q)].label.toLowerCase()} (${name}).`, detail: `${CHORD_INFO[quality(q)].label}: ${CHORD_INFO[quality(q)].sound} ${CHORD_INFO[v].label}: ${CHORD_INFO[v].sound} Use the compare buttons to hear both.` },
    )
  }

  const highlights: Record<number, KeyState> = {}
  if (hintLevel >= 3 || answered) tones.forEach((t) => (highlights[toMidi(t)] = 'chord'))

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="primary" size="lg" onClick={() => playChord(tones)}><SpeakerIcon /> Play the chord</Button>
        <Button size="lg" onClick={() => playChord(tones, 1.6, 0.3)}>Broken up</Button>
      </div>
      {(hintLevel >= 2 || answered) && (
        <div className="flex flex-wrap justify-center gap-2 animate-fade-up">
          <span className="self-center text-sm text-soft">Compare on {pitchName(root(q), false)}:</span>
          {spec.qualities.map((c) => (
            <Button key={c} size="sm" variant="ghost" onClick={() => playChord(buildChord(root(q), c))}><SpeakerIcon /> {CHORD_INFO[c].label}</Button>
          ))}
        </div>
      )}
      <Choices label="Chord quality" options={spec.qualities.map((c) => ({ value: c, label: CHORD_INFO[c].label }))} correct={quality(q)} picked={picked} answered={!!answered} onPick={pick} />
      {answered && (
        <Paper className="animate-fade-up">
          <Staff clef="treble" minSpaces={20} showNames notes={[{ id: 'c', pitches: tones, state: 'correct', label: tones.map((t) => pitchName(t, false)).join(' ') }]} />
        </Paper>
      )}
      <Piano from={55} to={84} highlights={highlights} />
    </div>
  )
}

export const chordQuality: ExerciseModule = {
  generate: (spec, ctx) => {
    const s = spec as Spec
    return make(s, pickOne(s.roots, ctx.rand), pickWeighted(s.qualities, (x) => `ear:${x}`, ctx))
  },
  similar: (q, ctx) => make(q.spec as Spec, pickOne((q.spec as Spec).roots, ctx.rand), quality(q)),
  hints: (q) => [
    'Major chords sound bright and settled. Minor chords sound darker, more serious.',
    'Compare buttons appeared: hear each kind built on the same root, then play the mystery chord again.',
    'The chord notes now show on the keyboard. Is the middle note 4 half steps above the bottom (major) or 3 (minor)?',
    `It's ${CHORD_INFO[quality(q)].label.toLowerCase()}. Listen once more so the sound sticks.`,
  ],
  prompt: () => 'Listen. What kind of chord is it?',
  Component: ChordQualityEx,
}
