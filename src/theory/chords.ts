import { transpose } from './intervals'
import { fromMidi, LETTERS, pitchClassName, toMidi, type Pitch } from './pitch'

export type ChordQuality = 'major' | 'minor' | 'diminished' | 'augmented' | 'maj7' | 'dom7' | 'min7'

export const CHORD_INFO: Record<ChordQuality, { label: string; symbol: string; intervals: string[]; sound: string }> = {
  major: { label: 'Major', symbol: '', intervals: ['P1', 'M3', 'P5'], sound: 'Bright, stable, happy.' },
  minor: { label: 'Minor', symbol: 'm', intervals: ['P1', 'm3', 'P5'], sound: 'Darker, sadder, more serious.' },
  diminished: { label: 'Diminished', symbol: 'dim', intervals: ['P1', 'm3', 'd5'], sound: 'Tense and unstable, like suspense music.' },
  augmented: { label: 'Augmented', symbol: 'aug', intervals: ['P1', 'M3', 'A5'], sound: 'Dreamy and floating, a bit eerie.' },
  maj7: { label: 'Major 7th', symbol: 'maj7', intervals: ['P1', 'M3', 'P5', 'M7'], sound: 'Smooth, jazzy, wistful.' },
  dom7: { label: 'Dominant 7th', symbol: '7', intervals: ['P1', 'M3', 'P5', 'm7'], sound: 'Bluesy, wants to move somewhere.' },
  min7: { label: 'Minor 7th', symbol: 'm7', intervals: ['P1', 'm3', 'P5', 'm7'], sound: 'Mellow and soulful.' },
}

export const TONE_NAMES = ['Root', '3rd', '5th', '7th']

export function buildChord(root: Pitch, quality: ChordQuality): Pitch[] {
  return CHORD_INFO[quality].intervals.map((iv) => transpose(root, iv))
}

export interface ChordId {
  root: Pitch
  quality: ChordQuality
  /** 0 root position, 1 first inversion, 2 second, 3 third */
  inversion: number
  name: string
}

const pcSet = (semis: number[]) => [...new Set(semis.map((s) => ((s % 12) + 12) % 12))].sort((a, b) => a - b).join(',')

const TEMPLATES = (Object.keys(CHORD_INFO) as ChordQuality[]).map((q) => ({
  quality: q,
  key: pcSet(CHORD_INFO[q].intervals.map((iv) => toMidi(transpose({ letter: 'C', acc: 0, octave: 4 }, iv)) - 60)),
}))

/** Identify a chord from any set of notes (any order, any octave, doubled notes ok). */
export function identifyChord(notes: Pitch[]): ChordId | null {
  if (notes.length < 3) return null
  const sorted = [...notes].sort((a, b) => toMidi(a) - toMidi(b))
  const bass = sorted[0]
  for (const note of sorted) {
    const key = pcSet(sorted.map((n) => toMidi(n) - toMidi(note)))
    const t = TEMPLATES.find((t) => t.key === key)
    if (!t) continue
    const candidate = bestRootSpelling(note, t.quality)
    const tones = buildChord(candidate, t.quality)
    const bassPc = ((toMidi(bass) % 12) + 12) % 12
    const inversion = Math.max(0, tones.findIndex((p) => ((toMidi(p) % 12) + 12) % 12 === bassPc))
    const name = `${pitchClassName(candidate)} ${CHORD_INFO[t.quality].label.toLowerCase()}`
    return { root: candidate, quality: t.quality, inversion, name }
  }
  return null
}

export const INVERSION_NAMES = ['root position', '1st inversion', '2nd inversion', '3rd inversion']

const accCount = (ps: Pitch[]) => ps.reduce((s, p) => s + Math.abs(p.acc), 0)

/** Pick the spelling of a root (e.g. D♯ vs E♭) that gives the chord the fewest accidentals. */
function bestRootSpelling(root: Pitch, quality: ChordQuality): Pitch {
  if (root.acc === 0) return root
  const sharp = fromMidi(toMidi(root), false)
  const flat = fromMidi(toMidi(root), true)
  return accCount(buildChord(flat, quality)) < accCount(buildChord(sharp, quality)) ? flat : sharp
}

/** Respell notes (same keys) so they read correctly as the chord they form, e.g. D♯ G A♯ -> E♭ G B♭. */
export function respellChord(notes: Pitch[]): Pitch[] {
  const id = identifyChord(notes)
  if (!id) return notes
  const tones = buildChord(id.root, id.quality)
  return notes.map((n) => {
    const t = tones.find((t) => (((toMidi(t) - toMidi(n)) % 12) + 12) % 12 === 0)
    if (!t) return n
    const letterSemis = [0, 2, 4, 5, 7, 9, 11][LETTERS.indexOf(t.letter)]
    return { letter: t.letter, acc: t.acc, octave: Math.round((toMidi(n) - letterSemis - t.acc) / 12) - 1 }
  })
}
