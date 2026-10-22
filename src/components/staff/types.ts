import type { Pitch } from '../../theory/pitch'
import type { Duration } from '../../theory/rhythm'

export type NoteState = 'active' | 'correct' | 'wrong' | 'ghost' | 'muted' | 'hint' | 'selected' | 'reference'

export interface StaffNote {
  id: string
  /** empty = rest */
  pitches: Pitch[]
  dur?: Duration
  state?: NoteState
  /** per-pitch state, for chord tones */
  pitchStates?: (NoteState | undefined)[]
  label?: string
  /** play the drop-in animation */
  animate?: boolean
}
