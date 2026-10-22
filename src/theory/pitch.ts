// Core pitch model. Every staff, keyboard, exercise and sound in the app
// is derived from this one representation.

export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B'
export const LETTERS: Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const LETTER_SEMITONES: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

export interface Pitch {
  letter: Letter
  /** -2 double flat, -1 flat, 0 natural, 1 sharp, 2 double sharp */
  acc: number
  octave: number
}

export const pitch = (letter: Letter, octave: number, acc = 0): Pitch => ({ letter, acc, octave })

export function letterIndex(l: Letter): number {
  return LETTERS.indexOf(l)
}

/** MIDI number. Middle C (C4) = 60. */
export function toMidi(p: Pitch): number {
  return 12 * (p.octave + 1) + LETTER_SEMITONES[p.letter] + p.acc
}

/** Count of letter steps from C0. Used for staff placement (ignores accidentals). */
export function diatonicIndex(p: Pitch): number {
  return p.octave * 7 + letterIndex(p.letter)
}

export function fromDiatonicIndex(i: number, acc = 0): Pitch {
  const octave = Math.floor(i / 7)
  return { letter: LETTERS[((i % 7) + 7) % 7], acc, octave }
}

const SHARP_NAMES: [Letter, number][] = [
  ['C', 0], ['C', 1], ['D', 0], ['D', 1], ['E', 0], ['F', 0],
  ['F', 1], ['G', 0], ['G', 1], ['A', 0], ['A', 1], ['B', 0],
]
const FLAT_NAMES: [Letter, number][] = [
  ['C', 0], ['D', -1], ['D', 0], ['E', -1], ['E', 0], ['F', 0],
  ['G', -1], ['G', 0], ['A', -1], ['A', 0], ['B', -1], ['B', 0],
]

export function fromMidi(midi: number, preferFlats = false): Pitch {
  const pc = ((midi % 12) + 12) % 12
  const [letter, acc] = (preferFlats ? FLAT_NAMES : SHARP_NAMES)[pc]
  const octave = Math.floor(midi / 12) - 1
  return { letter, acc, octave }
}

export function isBlackKey(midi: number): boolean {
  return [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12)
}

export function accidentalSymbol(acc: number): string {
  return ['𝄫', '♭', '', '♯', '𝄪'][acc + 2] ?? ''
}

/** "C♯4" */
export function pitchName(p: Pitch, withOctave = true): string {
  return p.letter + accidentalSymbol(p.acc) + (withOctave ? String(p.octave) : '')
}

/** "C#4" style for audio libraries. */
export function asciiName(p: Pitch): string {
  const acc = p.acc > 0 ? '#'.repeat(p.acc) : 'b'.repeat(-p.acc)
  return p.letter + acc + p.octave
}

export function parsePitch(s: string): Pitch {
  const m = /^([A-Ga-g])(#{1,2}|b{1,2}|♯|♭)?(-?\d)$/.exec(s.trim())
  if (!m) throw new Error(`Bad pitch: ${s}`)
  const accStr = m[2] ?? ''
  const acc = accStr === '♯' ? 1 : accStr === '♭' ? -1 : accStr.startsWith('#') ? accStr.length : -accStr.length
  return { letter: m[1].toUpperCase() as Letter, acc, octave: Number(m[3]) }
}

export function samePitch(a: Pitch, b: Pitch): boolean {
  return a.letter === b.letter && a.acc === b.acc && a.octave === b.octave
}

export function frequency(p: Pitch): number {
  return 440 * Math.pow(2, (toMidi(p) - 69) / 12)
}

/** Name of a pitch class without octave, e.g. "F♯". */
export function pitchClassName(p: Pitch): string {
  return pitchName(p, false)
}
