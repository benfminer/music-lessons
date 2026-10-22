import { useState } from 'react'
import { playNote } from '../../audio/engine'
import { Piano, type KeyState } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Button, Paper } from '../../components/ui/controls'
import { UndoIcon } from '../../components/ui/icons'
import { fromMidi, pitchName } from '../../theory/pitch'

/** Walk up the keyboard by whole and half steps and watch the path appear on the staff. */
export function StepsDemo() {
  const [path, setPath] = useState<{ midi: number; step: 'W' | 'H' | null }[]>([{ midi: 60, step: null }])
  const cur = path[path.length - 1].midi

  const go = (step: 'W' | 'H') => {
    const midi = cur + (step === 'W' ? 2 : 1)
    if (midi > 84) return
    setPath([...path, { midi, step }])
    playNote(fromMidi(midi))
  }
  const restart = (midi: number) => {
    setPath([{ midi, step: null }])
    playNote(fromMidi(midi))
  }

  const highlights: Record<number, KeyState> = {}
  path.forEach((p) => (highlights[p.midi] = 'scale'))
  highlights[cur] = 'active'
  if (path.length > 1 && path[path.length - 1].step === 'W') highlights[cur - 1] = 'hint'

  const last = path[path.length - 1]
  return (
    <div className="flex flex-col gap-4">
      <Paper>
        <Staff clef="treble" showNames slotSpaces={3.6} minSpaces={36}
          notes={path.slice(-12).map((p, i) => ({ id: `${i}-${p.midi}`, pitches: [fromMidi(p.midi)], dur: { value: 'q' }, label: p.step ? `${p.step} ${pitchName(fromMidi(p.midi), false)}` : pitchName(fromMidi(p.midi), false), animate: true }))}
          onNoteClick={(n) => playNote(n.pitches[0])} />
        <p className="border-t border-ink/10 px-1 py-2.5 text-sm text-ink-soft" aria-live="polite">
          {last.step === 'W'
            ? `Whole step: skipped ${pitchName(fromMidi(cur - 1), false)} and landed on ${pitchName(fromMidi(cur), false)}.`
            : last.step === 'H'
              ? `Half step: the very next key, ${pitchName(fromMidi(cur), false)}.`
              : 'Start anywhere: click a key to begin there.'}
        </p>
      </Paper>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={() => go('W')}>Whole step up</Button>
        <Button onClick={() => go('H')}>Half step up</Button>
        <Button variant="ghost" disabled={path.length < 2} onClick={() => setPath(path.slice(0, -1))}><UndoIcon /> Back</Button>
        <span className="text-sm text-soft">{path.length - 1} step{path.length === 2 ? '' : 's'} taken</span>
      </div>
      <Piano from={55} to={84} highlights={highlights} sound={false} onPress={restart} />
    </div>
  )
}
