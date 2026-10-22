import { useState } from 'react'
import { playNote } from '../../audio/engine'
import { Staff } from '../../components/staff/Staff'
import { Paper } from '../../components/ui/controls'
import { masteryLevel, useStore } from '../../state/store'
import { pitchName, type Pitch } from '../../theory/pitch'
import { pitchAtPosition, type Clef } from '../../theory/staff'

export interface MasteryStaffProps {
  clef: Clef
}

/** Every note on the staff, colored by how well you know it. Click to hear and see your stats. */
export function MasteryStaff({ clef }: MasteryStaffProps) {
  const mastery = useStore((s) => s.mastery)
  const [sel, setSel] = useState<Pitch | null>(null)
  const notes: Pitch[] = []
  for (let pos = clef === 'treble' ? -2 : -1; pos <= (clef === 'treble' ? 11 : 10); pos++) notes.push(pitchAtPosition(pos, clef))
  const stat = (p: Pitch) => mastery[`${clef}:${pitchName(p)}`]
  const selStat = sel ? stat(sel) : undefined

  return (
    <Paper>
      <div className="flex items-center justify-between pt-2">
        <h3 className="font-display text-lg capitalize">{clef} clef</h3>
        <div className="flex gap-3 text-xs text-ink-soft">
          <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-good" /> solid</span>
          <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-accent" /> learning</span>
          <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-ink/30" /> not yet</span>
        </div>
      </div>
      <Staff clef={clef} showNames slotSpaces={3} minSpaces={30}
        notes={notes.map((p) => {
          const m = masteryLevel(stat(p))
          return { id: pitchName(p), pitches: [p], dur: { value: 'q' }, state: m >= 0.8 ? 'correct' : m > 0 ? 'active' : 'muted' }
        })}
        onNoteClick={(n) => { setSel(n.pitches[0]); playNote(n.pitches[0]) }} />
      <p className="border-t border-ink/10 px-1 py-2.5 text-sm text-ink-soft">
        {sel
          ? selStat
            ? `${pitchName(sel)}: ${selStat.correct} clean of ${selStat.seen} answers, ${selStat.run} in a row right now.`
            : `${pitchName(sel)}: not practiced yet.`
          : 'Click a note for details. A note counts as solid after several clean answers in a row.'}
      </p>
    </Paper>
  )
}
