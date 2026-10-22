// Major keys, key signatures and the circle of fifths.
// Signatures are derived from the major scale itself, so the "why" the lessons teach
// (the step pattern forces the sharps) is literally how the app computes them.

import { accidentalSymbol, parsePitch, type Letter, type Pitch } from './pitch'
import { buildScale } from './scales'

/** A major key named in ASCII: "C", "F#", "Bb". */
export type KeyName = string

export const ORDER_OF_SHARPS: Letter[] = ['F', 'C', 'G', 'D', 'A', 'E', 'B']
export const ORDER_OF_FLATS: Letter[] = [...ORDER_OF_SHARPS].reverse()

export interface KeySignature {
  type: 'sharp' | 'flat' | 'none'
  /** in the order they're written on the staff */
  letters: Letter[]
}

export interface CircleSlot {
  key: KeyName
  /** enharmonic twin at the bottom of the circle (F♯ / G♭) */
  alt?: KeyName
  /** quizzed in lessons (up to 4 sharps or flats) */
  drilled: boolean
}

/** Clockwise from C at the top. */
export const CIRCLE: CircleSlot[] = [
  { key: 'C', drilled: true },
  { key: 'G', drilled: true },
  { key: 'D', drilled: true },
  { key: 'A', drilled: true },
  { key: 'E', drilled: true },
  { key: 'B', alt: 'Cb', drilled: false },
  { key: 'F#', alt: 'Gb', drilled: false },
  { key: 'Db', alt: 'C#', drilled: false },
  { key: 'Ab', drilled: true },
  { key: 'Eb', drilled: true },
  { key: 'Bb', drilled: true },
  { key: 'F', drilled: true },
]

export const SHARP_KEYS: KeyName[] = ['G', 'D', 'A', 'E']
export const FLAT_KEYS: KeyName[] = ['F', 'Bb', 'Eb', 'Ab']
export const DRILLED_KEYS: KeyName[] = ['C', ...SHARP_KEYS, ...FLAT_KEYS]

const tonic = (key: KeyName): Pitch => parsePitch(`${key}4`)

/** "Bb" -> "B♭" */
export const keyLabel = (key: KeyName) => {
  const p = tonic(key)
  return p.letter + accidentalSymbol(p.acc)
}

export function keySignature(key: KeyName): KeySignature {
  const scale = buildScale(tonic(key), 'major').slice(0, 7)
  const sharps = scale.filter((p) => p.acc > 0).map((p) => p.letter)
  const flats = scale.filter((p) => p.acc < 0).map((p) => p.letter)
  if (sharps.length) return { type: 'sharp', letters: ORDER_OF_SHARPS.filter((l) => sharps.includes(l)) }
  if (flats.length) return { type: 'flat', letters: ORDER_OF_FLATS.filter((l) => flats.includes(l)) }
  return { type: 'none', letters: [] }
}

/** The accidental the key gives each letter: 1 sharp, -1 flat, 0 natural. */
export function keyAcc(key: KeyName, letter: Letter): number {
  const sig = keySignature(key)
  return sig.letters.includes(letter) ? (sig.type === 'sharp' ? 1 : -1) : 0
}

/** Read a plain note the way the key says to play it: F4 in G major is F♯4. */
export function applyKey(p: Pitch, key: KeyName): Pitch {
  return { ...p, acc: keyAcc(key, p.letter) }
}

/** "2 sharps: F♯ C♯" / "no sharps or flats" */
export function describeSignature(key: KeyName): string {
  const sig = keySignature(key)
  if (sig.type === 'none') return 'no sharps or flats'
  const sym = accidentalSymbol(sig.type === 'sharp' ? 1 : -1)
  const n = sig.letters.length
  return `${n} ${sig.type}${n > 1 ? 's' : ''}: ${sig.letters.map((l) => l + sym).join(' ')}`
}

/** One step around the circle. Clockwise is up a 5th; counterclockwise is up a 4th. */
export function nextOnCircle(key: KeyName, dir: 'cw' | 'ccw'): KeyName {
  const i = CIRCLE.findIndex((s) => s.key === key || s.alt === key)
  if (i < 0) throw new Error(`Not on the circle: ${key}`)
  return CIRCLE[(i + (dir === 'cw' ? 1 : 11)) % 12].key
}

/** The 5 letters you count to get from one key to the next clockwise: "D E F♯ G A". */
export function countFifth(key: KeyName): string {
  const scale = buildScale(tonic(key), 'major')
  return scale.slice(0, 5).map((p) => p.letter + accidentalSymbol(p.acc)).join(' ')
}

/** The 4 letters up from a key to the next one counterclockwise: "F G A B♭". */
export function countFourth(key: KeyName): string {
  return buildScale(tonic(key), 'major').slice(0, 4).map((p) => p.letter + accidentalSymbol(p.acc)).join(' ')
}

export const isKeyName = (k: string) => CIRCLE.some((s) => s.key === k || s.alt === k)

