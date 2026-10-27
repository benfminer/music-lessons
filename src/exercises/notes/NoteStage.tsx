import { playNote } from '../../audio/engine'
import { Piano, type KeyState, type PressSource } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import type { StaffNote } from '../../components/staff/types'
import { Paper } from '../../components/ui/controls'
import { pitchName, toMidi, type Pitch } from '../../theory/pitch'
import { staffPosition } from '../../theory/staff'
import { RANGE } from '../../tools/shared'
import type { Question } from '../types'
import { landmarkFor, noteClef, noteKey, notePitch } from './noteLogic'

export interface NoteStageProps {
  q: Question
  hintLevel: number
  answered: boolean
  correct?: boolean
  /** the learner's wrong pick, drawn in red */
  picked?: Pitch | null
  /** hide the target until answered (placeNote) */
  hideTarget?: boolean
  onStaffAdd?: (p: Pitch) => void
  onKey?: (midi: number, source: PressSource) => void
  caption?: string
}

/** Big staff + keyboard pair used by every note-reading exercise, with hint and answer overlays. */
export function NoteStage({ q, hintLevel, answered, picked, hideTarget, onStaffAdd, onKey, caption }: NoteStageProps) {
  const target = notePitch(q)
  const clef = noteClef(q)
  const { landmark, steps } = landmarkFor(target, clef)
  const notes: StaffNote[] = []

  if (hintLevel >= 2 && steps !== 0 && !answered) {
    notes.push({ id: 'ref', pitches: [landmark], state: 'reference', label: pitchName(landmark, false), animate: true })
  }
  if (picked && answered && hideTarget) {
    notes.push({ id: 'picked', pitches: [picked], state: 'wrong', label: `you: ${pitchName(picked, false)}` })
  }
  if (!hideTarget || answered || hintLevel >= 4) {
    notes.push({
      id: `t-${q.id}`,
      pitches: [target],
      state: answered ? 'correct' : hintLevel >= 4 ? 'hint' : undefined,
      label: answered || hintLevel >= 4 ? pitchName(target, false) : '',
      animate: true,
    })
  }

  const highlights: Record<number, KeyState> = {}
  if (picked && answered) highlights[toMidi(picked)] = 'wrong'
  if (answered) highlights[toMidi(target)] = 'correct'
  else if (hintLevel >= 4) highlights[toMidi(target)] = 'hint'

  return (
    <div className="flex flex-col gap-4">
      <Paper>
        <Staff
          clef={clef}
          keySig={noteKey(q)}
          notes={notes}
          showNames
          minSpaces={24}
          glow={hintLevel >= 1 && !answered ? [staffPosition(target, clef)] : undefined}
          editable={!!onStaffAdd && !answered}
          hoverNames={false}
          onAdd={onStaffAdd}
          onNoteClick={(n) => n.pitches[0] && playNote(n.pitches[0])}
          ariaLabel={hideTarget && !answered ? `${clef} staff, empty. Click to place the note.` : `${clef} staff showing the note to identify`}
        />
        {caption && <p className="border-t border-ink/10 px-1 py-2.5 text-sm text-ink-soft">{caption}</p>}
      </Paper>
      <Piano {...RANGE[clef]} highlights={highlights} computerKeys={!!onKey} onPress={onKey} disabled={!!onKey && answered} />
    </div>
  )
}
