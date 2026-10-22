import { useState } from 'react'
import { playChord } from '../../audio/engine'
import { Piano, type KeyState } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Button, Paper } from '../../components/ui/controls'
import { SpeakerIcon } from '../../components/ui/icons'
import { buildChord, type ChordQuality } from '../../theory/chords'
import { pitch, pitchName, toMidi } from '../../theory/pitch'
import { RootPicker } from '../../tools/RootPicker'

/** Same root, major vs minor, side by side. Only the 3rd moves. */
export function MajorMinorDemo() {
  const [root, setRoot] = useState(pitch('C', 4))
  const [last, setLast] = useState<ChordQuality>('major')
  const major = buildChord(root, 'major')
  const minor = buildChord(root, 'minor')
  const play = (q: ChordQuality) => {
    setLast(q)
    playChord(q === 'major' ? major : minor)
  }
  const shown = last === 'major' ? major : minor
  const highlights: Record<number, KeyState> = {}
  shown.forEach((p, i) => (highlights[toMidi(p)] = i === 1 ? 'active' : 'chord'))

  return (
    <div className="flex flex-col gap-4">
      <RootPicker value={root} onChange={(r) => setRoot({ ...r, octave: 4 })} />
      <div className="grid gap-4 md:grid-cols-2">
        {(['major', 'minor'] as const).map((q) => {
          const tones = q === 'major' ? major : minor
          return (
            <Paper key={q} className={last === q ? 'ring-2 ring-accent' : ''}>
              <div className="flex items-center justify-between pt-2">
                <span className="font-display text-xl capitalize">{pitchName(root, false)} {q}</span>
                <Button variant="paper" size="sm" onClick={() => play(q)}><SpeakerIcon /> Play</Button>
              </div>
              <Staff clef="treble" showNames minSpaces={16}
                notes={[{ id: q, pitches: tones, pitchStates: [undefined, 'active', undefined], label: tones.map((t) => pitchName(t, false)).join(' ') }]}
                onNoteClick={() => play(q)} />
              <p className="pb-2 text-sm text-ink-soft">
                3rd = {pitchName(tones[1], false)}, {q === 'major' ? 4 : 3} half steps above the root. {q === 'major' ? 'Bright.' : 'Darker.'}
              </p>
            </Paper>
          )
        })}
      </div>
      <Piano from={55} to={84} highlights={highlights} />
    </div>
  )
}
