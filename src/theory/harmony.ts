// Chords that belong to a major key, Roman numerals, progressions and cadences.
// Every chord is stacked from the key's own scale (every other note), so the
// qualities (I major, ii minor ... vii° diminished) fall out of the scale itself.

import type { ChordQuality } from './chords'
import type { KeyName } from './keys'
import { parsePitch, pitchClassName, toMidi, type Pitch } from './pitch'
import { buildScale } from './scales'

/** Keys used for composing: few accidentals, and they fit a 25-key keyboard. */
export const COMPOSE_KEYS: KeyName[] = ['C', 'G', 'F']

export type Numeral = 'I' | 'ii' | 'iii' | 'IV' | 'V' | 'vi' | 'vii°'
export const NUMERALS: Numeral[] = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']

export const NUMERAL_ROLE: Record<Numeral, string> = {
  I: 'home',
  ii: 'on the way to V',
  iii: 'a softer stand-in for I',
  IV: 'a step away from home',
  V: 'tension that pulls back home',
  vi: 'home’s darker cousin',
  'vii°': 'unstable, leans hard toward I',
}

export interface KeyChord {
  numeral: Numeral
  /** 1..7 */
  degree: number
  quality: ChordQuality
  /** root position, root in octave 3 (comfortable under a treble melody) */
  notes: Pitch[]
  /** "Am", "B°", "F" */
  symbol: string
  /** "A minor" */
  name: string
}

const pc = (p: Pitch) => ((toMidi(p) % 12) + 12) % 12

export const tonicOf = (key: KeyName, octave = 4): Pitch => parsePitch(`${key}${octave}`)

/** The seven notes of the key, from the tonic up (no repeated top note). */
export function scaleOf(key: KeyName, octave = 4): Pitch[] {
  return buildScale(tonicOf(key, octave), 'major').slice(0, 7)
}

const QUALITY_SYMBOL: Partial<Record<ChordQuality, string>> = { minor: 'm', diminished: '°' }

/** Build one chord of the key by stacking scale notes. */
function stack(key: KeyName, degree: number): KeyChord {
  const scale = [...scaleOf(key, 3), ...scaleOf(key, 4), ...scaleOf(key, 5)]
  const i = degree - 1
  const notes = [scale[i], scale[i + 2], scale[i + 4]]
  const third = (toMidi(notes[1]) - toMidi(notes[0]) + 12) % 12
  const fifth = (toMidi(notes[2]) - toMidi(notes[0]) + 12) % 12
  const quality: ChordQuality = third === 4 ? 'major' : fifth === 6 ? 'diminished' : 'minor'
  const root = pitchClassName(notes[0])
  return {
    numeral: NUMERALS[i],
    degree,
    quality,
    notes,
    symbol: root + (QUALITY_SYMBOL[quality] ?? ''),
    name: `${root} ${quality}`,
  }
}

export function diatonicTriads(key: KeyName): KeyChord[] {
  return NUMERALS.map((_, i) => stack(key, i + 1))
}

export function chordForNumeral(key: KeyName, numeral: Numeral): KeyChord {
  return stack(key, NUMERALS.indexOf(numeral) + 1)
}

/** True if the note's letter-and-sharp (any octave) is one of the chord's notes. */
export function isChordTone(p: Pitch, chord: KeyChord): boolean {
  return chord.notes.some((n) => pc(n) === pc(p))
}

export function isInKey(p: Pitch, key: KeyName): boolean {
  return scaleOf(key).some((n) => pc(n) === pc(p))
}

/** A scale degree as a melody pitch: 1 is the tonic in octave 4, 8 the tonic above, 0 the 7th below. */
export function degreePitch(key: KeyName, degree: number): Pitch {
  return [...scaleOf(key, 3), ...scaleOf(key, 4), ...scaleOf(key, 5)][degree + 6]
}

export const isTonic = (p: Pitch, key: KeyName) => pc(p) === pc(tonicOf(key))

export type Cadence = 'authentic' | 'plagal' | 'half' | 'none'

/** How a phrase ends, read from its last two chords. */
export function cadenceType(numerals: Numeral[]): Cadence {
  const last = numerals[numerals.length - 1]
  const before = numerals[numerals.length - 2]
  if (last === 'V') return 'half'
  if (last === 'I' && before === 'V') return 'authentic'
  if (last === 'I' && before === 'IV') return 'plagal'
  return 'none'
}

/** Finished endings sound like a full stop; the rest sound like a question. */
export const soundsFinished = (numerals: Numeral[]) => {
  const c = cadenceType(numerals)
  return c === 'authentic' || c === 'plagal'
}

export const CADENCE_INFO: Record<Cadence, { label: string; text: string }> = {
  authentic: { label: 'V to I', text: 'V pulls back to I. The strongest "the end" sound in music.' },
  plagal: { label: 'IV to I', text: 'IV settles onto I. A gentler ending, the "A-men" at the end of a hymn.' },
  half: { label: 'ends on V', text: 'Stopping on V leaves the tension hanging, like a question waiting for an answer.' },
  none: { label: 'open', text: 'It does not land on home, so it sounds unfinished.' },
}

export interface Progression {
  id: string
  label: string
  numerals: Numeral[]
  blurb: string
}

/** Four-chord loops for the progression demo. */
export const PROGRESSIONS: Progression[] = [
  { id: 'classic', label: 'I–IV–V–I', numerals: ['I', 'IV', 'V', 'I'], blurb: 'The classic. Leave home, build tension, come back.' },
  { id: 'pop', label: 'I–V–vi–IV', numerals: ['I', 'V', 'vi', 'IV'], blurb: 'Hundreds of pop songs. Loops forever because it never quite lands.' },
  { id: 'fifties', label: 'I–vi–IV–V', numerals: ['I', 'vi', 'IV', 'V'], blurb: 'The 1950s doo-wop loop. Ends on V, so it begs to start again.' },
  { id: 'hymn', label: 'I–IV–I–IV–I', numerals: ['I', 'IV', 'I', 'IV', 'I'], blurb: 'Rocks gently between home and IV, then settles.' },
]

/** Eight-bar question-and-answer frames for composing: bar 4 rests on V, bar 8 lands on I. */
export const COMPOSE_PROGRESSIONS: Progression[] = [
  { id: 'simple', label: 'Simple', numerals: ['I', 'I', 'IV', 'V', 'I', 'IV', 'V', 'I'], blurb: 'Only the three home-team chords. A good first piece.' },
  { id: 'classic', label: 'Classic', numerals: ['I', 'IV', 'V', 'V', 'I', 'IV', 'V', 'I'], blurb: 'A long build to V, then the answer resolves.' },
  { id: 'fifties', label: 'Fifties', numerals: ['I', 'vi', 'IV', 'V', 'I', 'vi', 'V', 'I'], blurb: 'Adds vi for a little shadow.' },
]

/** Chord names for a progression in a key: ["C", "Am", "F", "G"]. */
export const progressionChords = (key: KeyName, numerals: Numeral[]) => numerals.map((n) => chordForNumeral(key, n))
