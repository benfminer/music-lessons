import { parsePitch } from '../theory/pitch'
import type { DurationValue, NoteEvent } from '../theory/rhythm'

// Tune data for the "load an example" menu. These load into the editor as normal,
// editable notes; nothing here is prerecorded audio.
const tune = (s: string): Omit<NoteEvent, 'id'>[] =>
  s.split(' ').map((tok) => {
    const [n, d] = tok.split('/')
    const dotted = d.endsWith('.')
    const value = d.replace('.', '') as DurationValue
    return { pitches: n === 'r' ? [] : [parsePitch(n)], dur: { value, dotted } }
  })

export const EXAMPLES: { name: string; clef: 'treble' | 'bass'; notes: Omit<NoteEvent, 'id'>[] }[] = [
  {
    name: 'Ode to Joy',
    clef: 'treble',
    notes: tune('E4/q E4/q F4/q G4/q G4/q F4/q E4/q D4/q C4/q C4/q D4/q E4/q E4/q. D4/8 D4/h'),
  },
  {
    name: 'Twinkle Twinkle',
    clef: 'treble',
    notes: tune('C4/q C4/q G4/q G4/q A4/q A4/q G4/h F4/q F4/q E4/q E4/q D4/q D4/q C4/h'),
  },
  {
    name: 'Frère Jacques',
    clef: 'treble',
    notes: tune('G4/q A4/q B4/q G4/q G4/q A4/q B4/q G4/q B4/q C5/q D5/h B4/q C5/q D5/h'),
  },
  {
    name: 'Bass walk',
    clef: 'bass',
    notes: tune('C3/q E3/q G3/q A3/q B♭3/q A3/q G3/q E3/q F3/q A3/q C4/q D4/q E♭4/q D4/q C4/q A3/q'),
  },
]
