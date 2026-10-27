import type { KeyState } from '../../components/piano/Piano'
import type { KeyChord } from '../../theory/harmony'
import { keySignature, type KeyName } from '../../theory/keys'
import { fromMidi, parsePitch, toMidi } from '../../theory/pitch'
import type { NoteEvent } from '../../theory/rhythm'

/** Every key in the range that is one of the chord's notes, in any octave: where a beat-1 note could go. */
export function chordToneKeys(chord: KeyChord, range: { from: number; to: number }): Record<number, KeyState> {
  const pcs = new Set(chord.notes.map((n) => toMidi(n) % 12))
  const h: Record<number, KeyState> = {}
  for (let m = range.from; m <= range.to; m++) if (pcs.has(m % 12)) h[m] = 'chord'
  return h
}

/** Move a melody to another key by the nearest distance (never more than a tritone), spelled for the new key. */
export function transposeMelody(melody: NoteEvent[], from: KeyName, to: KeyName): Omit<NoteEvent, 'id'>[] {
  const raw = (toMidi(parsePitch(`${to}4`)) - toMidi(parsePitch(`${from}4`)) + 12) % 12
  const shift = raw > 6 ? raw - 12 : raw
  const flats = keySignature(to).type === 'flat'
  return melody.map((n) => ({ dur: n.dur, pitches: n.pitches.map((p) => fromMidi(toMidi(p) + shift, flats)) }))
}
