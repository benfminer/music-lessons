import { useState } from 'react'
import { playNote } from '../../audio/engine'
import { Piano } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Paper, Toggle } from '../../components/ui/controls'
import { pitchName, toMidi, type Pitch } from '../../theory/pitch'
import { describePosition, MNEMONICS, pitchAtPosition, staffPosition, type Clef } from '../../theory/staff'
import { pitchFromKey, RANGE } from '../../tools/shared'

export interface StaffMapDemoProps {
  clef: Clef
}

/** Every note from just below to just above the staff. Click a note or a key: both light up together. */
export function StaffMapDemo({ clef }: StaffMapDemoProps) {
  const [names, setNames] = useState(true)
  const [sel, setSel] = useState<Pitch | null>(null)
  const span = clef === 'treble' ? [-2, 11] : [-1, 10]
  const notes: Pitch[] = []
  for (let pos = span[0]; pos <= span[1]; pos++) notes.push(pitchAtPosition(pos, clef))

  const pick = (p: Pitch) => {
    setSel(p)
    playNote(p)
  }

  return (
    <div className="flex flex-col gap-4">
      <Toggle checked={names} onChange={setNames} label="Show names" />
      <Paper>
        <Staff clef={clef} showNames={names} slotSpaces={3} minSpaces={30}
          notes={notes.map((p) => ({ id: pitchName(p), pitches: [p], dur: { value: 'q' }, state: sel && toMidi(sel) === toMidi(p) ? 'active' : undefined }))}
          onNoteClick={(n) => pick(n.pitches[0])} />
        <p className="border-t border-ink/10 px-1 py-2.5 text-sm text-ink-soft" aria-live="polite">
          {sel ? `${pitchName(sel)} sits on the ${describePosition(staffPosition(sel, clef))}.` : `${MNEMONICS[clef].lines}. ${MNEMONICS[clef].spaces}.`}
        </p>
      </Paper>
      <Piano {...RANGE[clef]} highlights={sel ? { [toMidi(sel)]: 'active' } : {}} onPress={(m) => setSel(pitchFromKey(m))} computerKeys />
    </div>
  )
}
