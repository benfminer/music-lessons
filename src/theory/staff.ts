import { diatonicIndex, fromDiatonicIndex, pitch, type Pitch } from './pitch'

export type Clef = 'treble' | 'bass'

// Bottom line of each staff: treble E4, bass G2.
const BOTTOM_LINE: Record<Clef, Pitch> = { treble: pitch('E', 4), bass: pitch('G', 2) }

/**
 * Staff position: 0 = bottom line, 1 = first space, 2 = second line ... 8 = top line.
 * Negative values sit below the staff, values above 8 sit above it.
 */
export function staffPosition(p: Pitch, clef: Clef): number {
  return diatonicIndex(p) - diatonicIndex(BOTTOM_LINE[clef])
}

export function pitchAtPosition(pos: number, clef: Clef, acc = 0): Pitch {
  return fromDiatonicIndex(diatonicIndex(BOTTOM_LINE[clef]) + pos, acc)
}

export const isLine = (pos: number) => pos % 2 === 0

/** Staff positions that need short ledger lines drawn for a note at `pos`. */
export function ledgerLines(pos: number): number[] {
  const out: number[] = []
  for (let l = -2; l >= pos; l -= 2) out.push(l)
  for (let l = 10; l <= pos; l += 2) out.push(l)
  return out
}

/** Stem points down for notes on or above the middle line. */
export function stemDown(pos: number): boolean {
  return pos >= 4
}

const ORD = ['1st', '2nd', '3rd', '4th', '5th']

/** Human description: "2nd line", "3rd space", "1st ledger line below", "space above the staff". */
export function describePosition(pos: number): string {
  if (pos >= 0 && pos <= 8) {
    return isLine(pos) ? `${ORD[pos / 2]} line` : `${ORD[(pos - 1) / 2]} space`
  }
  if (pos === -1) return 'space just below the staff'
  if (pos === 9) return 'space just above the staff'
  if (pos < 0) {
    const n = Math.floor(-pos / 2)
    return isLine(pos) ? `${ORD[n - 1]} ledger line below` : `space below ledger line ${n}`
  }
  const n = Math.floor((pos - 8) / 2)
  return isLine(pos) ? `${ORD[n - 1]} ledger line above` : `space above ledger line ${n}`
}

/** Landmark notes learners anchor to. */
export const LANDMARKS: Record<Clef, Pitch[]> = {
  treble: [pitch('C', 4), pitch('G', 4), pitch('C', 5), pitch('G', 5)],
  bass: [pitch('F', 3), pitch('C', 3), pitch('C', 4), pitch('F', 2)],
}

export function nearestLandmark(p: Pitch, clef: Clef): Pitch {
  const pos = staffPosition(p, clef)
  return [...LANDMARKS[clef]].sort(
    (a, b) => Math.abs(staffPosition(a, clef) - pos) - Math.abs(staffPosition(b, clef) - pos),
  )[0]
}

export const LANDMARK_WHY: Record<string, string> = {
  'treble:C4': 'Middle C sits on its own ledger line just below the treble staff.',
  'treble:G4': 'The treble clef is a fancy G. Its curl wraps around the 2nd line, which is G.',
  'treble:C5': 'Treble C sits in the 3rd space, right in the middle of F-A-C-E.',
  'treble:G5': 'High G sits just above the top line.',
  'bass:F3': 'The bass clef is an F clef. Its two dots surround the 4th line, which is F.',
  'bass:C3': 'Bass C sits in the 2nd space.',
  'bass:C4': 'Middle C sits on its own ledger line just above the bass staff.',
  'bass:F2': 'Low F sits in the space just below the bass staff.',
}

export const MNEMONICS: Record<Clef, { lines: string; spaces: string }> = {
  treble: { lines: 'Every Good Boy Does Fine (E G B D F, bottom to top)', spaces: 'The spaces spell FACE (F A C E, bottom to top)' },
  bass: { lines: 'Good Boys Do Fine Always (G B D F A, bottom to top)', spaces: 'All Cows Eat Grass (A C E G, bottom to top)' },
}
