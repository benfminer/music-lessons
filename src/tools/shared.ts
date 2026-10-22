import type { KeyState } from '../components/piano/Piano'
import { fromMidi, toMidi, type Pitch } from '../theory/pitch'
import type { Clef } from '../theory/staff'

/** Keyboard range that matches each staff (plus a little ledger-line room). */
export const RANGE: Record<Clef, { from: number; to: number }> = {
  treble: { from: 55, to: 84 },
  bass: { from: 36, to: 64 },
}

/** Both staves: used where notes can land anywhere (scales, chords). */
export const WIDE_RANGE = { from: 48, to: 84 }

export function keyStates(pitches: Pitch[], state: KeyState, into: Record<number, KeyState> = {}) {
  pitches.forEach((p) => (into[toMidi(p)] = state))
  return into
}

export const pitchFromKey = (midi: number, preferFlats = false): Pitch => fromMidi(midi, preferFlats)

/** Better clef for a set of notes: bass if they mostly sit below middle C. */
export function clefFor(pitches: Pitch[]): Clef {
  if (!pitches.length) return 'treble'
  const avg = pitches.reduce((s, p) => s + toMidi(p), 0) / pitches.length
  return avg < 60 ? 'bass' : 'treble'
}
