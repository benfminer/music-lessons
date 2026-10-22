import { diatonicIndex, fromDiatonicIndex, LETTERS, letterIndex, pitchClassName, toMidi, type Pitch } from './pitch'

// Semitones for the "perfect" or "major" version of each simple interval number.
const BASE_SEMIS = [0, 2, 4, 5, 7, 9, 11, 12] // unison..octave
const PERFECT = new Set([1, 4, 5, 8])

export type Quality = 'P' | 'M' | 'm' | 'A' | 'd'
const QUALITY_NAMES: Record<Quality, string> = { P: 'Perfect', M: 'Major', m: 'minor', A: 'Augmented', d: 'diminished' }
const NUMBER_NAMES = ['', 'unison', '2nd', '3rd', '4th', '5th', '6th', '7th', 'octave', '9th', '10th', '11th', '12th', '13th']

export interface Interval {
  quality: Quality
  /** 1 = unison, 2 = second ... 8 = octave */
  number: number
  semitones: number
  short: string
  name: string
}

function qualityFromOffset(number: number, offset: number): Quality | null {
  const simple = ((number - 1) % 7) + 1
  if (PERFECT.has(simple)) return offset === 0 ? 'P' : offset === 1 ? 'A' : offset === -1 ? 'd' : null
  return offset === 0 ? 'M' : offset === -1 ? 'm' : offset === 1 ? 'A' : offset === -2 ? 'd' : null
}

function baseSemitones(number: number): number {
  const octaves = Math.floor((number - 1) / 7)
  return BASE_SEMIS[(number - 1) % 7] + 12 * octaves
}

export function intervalName(quality: Quality, number: number): string {
  const n = NUMBER_NAMES[number] ?? `${number}th`
  if (number === 1 && quality === 'P') return 'Unison'
  if (number === 8 && quality === 'P') return 'Octave'
  return `${QUALITY_NAMES[quality]} ${n}`
}

/** Interval from the lower to the higher of two pitches. */
export function intervalBetween(a: Pitch, b: Pitch): Interval {
  const [lo, hi] = diatonicIndex(a) <= diatonicIndex(b) ? [a, b] : [b, a]
  const number = diatonicIndex(hi) - diatonicIndex(lo) + 1
  const semitones = toMidi(hi) - toMidi(lo)
  const q = qualityFromOffset(number, semitones - baseSemitones(number)) ?? 'A'
  return { quality: q, number, semitones, short: `${q}${number}`, name: intervalName(q, number) }
}

const SHORT_RE = /^([PMmAd])(\d+)$/

export function parseInterval(short: string): { quality: Quality; number: number; semitones: number } {
  const m = SHORT_RE.exec(short)
  if (!m) throw new Error(`Bad interval ${short}`)
  const quality = m[1] as Quality
  const number = Number(m[2])
  const simple = ((number - 1) % 7) + 1
  const offset = PERFECT.has(simple)
    ? { P: 0, A: 1, d: -1, M: 0, m: 0 }[quality]
    : { M: 0, m: -1, A: 1, d: -2, P: 0 }[quality]
  return { quality, number, semitones: baseSemitones(number) + offset }
}

/** Correctly spelled pitch a given interval above `root`. */
export function transpose(root: Pitch, short: string): Pitch {
  const { number, semitones } = parseInterval(short)
  const target = fromDiatonicIndex(diatonicIndex(root) + number - 1)
  target.acc = toMidi(root) + semitones - toMidi(target)
  return target
}

/** Plain-language explanation built from the actual calculation. */
export function explainInterval(a: Pitch, b: Pitch): string {
  const iv = intervalBetween(a, b)
  const [lo, hi] = diatonicIndex(a) <= diatonicIndex(b) ? [a, b] : [b, a]
  const letters: string[] = []
  for (let i = 0; i < Math.min(iv.number, 8); i++) letters.push(LETTERS[(letterIndex(lo.letter) + i) % 7])
  const countPart =
    iv.number === 1
      ? 'Both notes use the same letter, so it is a unison.'
      : `Count letter names from ${pitchClassName(lo)} up to ${pitchClassName(hi)}: ${letters.join('-')}${iv.number > 8 ? '...' : ''}. That is ${iv.number} letters, so it is a ${NUMBER_NAMES[iv.number] ?? iv.number + 'th'}.`
  const semis = `${iv.semitones} half step${iv.semitones === 1 ? '' : 's'}`
  const simple = ((iv.number - 1) % 7) + 1
  const baseQ = PERFECT.has(simple) ? 'perfect' : 'major'
  const base = baseSemitones(iv.number)
  let qPart: string
  if (iv.semitones === base) qPart = `It spans ${semis}, the normal size for a ${baseQ} ${NUMBER_NAMES[iv.number] ?? ''}`.trim() + '.'
  else if (iv.semitones < base) qPart = `It spans ${semis}, one less than a ${baseQ} would (${base}), so it is ${QUALITY_NAMES[iv.quality].toLowerCase()}.`
  else qPart = `It spans ${semis}, more than a ${baseQ} would (${base}), so it is augmented.`
  return `${countPart} ${qPart}`
}

/** Short character description to help ears remember. */
export const INTERVAL_SOUNDS: Record<string, string> = {
  P1: 'The same note twice.',
  m2: 'Tense and crunchy, like the Jaws theme.',
  M2: 'A step. The first two notes of "Happy Birthday".',
  m3: 'Dark and a bit sad. The bottom of a minor chord.',
  M3: 'Bright and happy. The bottom of a major chord.',
  P4: 'Open and strong, like "Here Comes the Bride".',
  A4: 'The tritone. Unstable, wants to resolve.',
  d5: 'The tritone. Unstable, wants to resolve.',
  P5: 'Hollow and powerful. Think "Star Wars" opening leap.',
  m6: 'Bittersweet.',
  M6: 'Warm and open, like "My Bonnie Lies Over the Ocean".',
  m7: 'Bluesy, unresolved.',
  M7: 'Dreamy and very tense, one step short of an octave.',
  P8: 'The same note, higher. Sounds like one note.',
}
