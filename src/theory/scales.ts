import { transpose } from './intervals'
import { fromMidi, toMidi, type Pitch } from './pitch'

export type ScaleType = 'major' | 'naturalMinor' | 'harmonicMinor' | 'majorPentatonic' | 'minorPentatonic' | 'chromatic'

export const SCALE_INFO: Record<ScaleType, { label: string; intervals: string[]; blurb: string }> = {
  major: {
    label: 'Major',
    intervals: ['P1', 'M2', 'M3', 'P4', 'P5', 'M6', 'M7', 'P8'],
    blurb: 'Bright and settled. Built from the step pattern W W H W W W H.',
  },
  naturalMinor: {
    label: 'Natural minor',
    intervals: ['P1', 'M2', 'm3', 'P4', 'P5', 'm6', 'm7', 'P8'],
    blurb: 'Darker. Same notes as the major scale three half steps up. Pattern W H W W H W W.',
  },
  harmonicMinor: {
    label: 'Harmonic minor',
    intervals: ['P1', 'M2', 'm3', 'P4', 'P5', 'm6', 'M7', 'P8'],
    blurb: 'Minor with a raised 7th, giving that exotic step-and-a-half near the top.',
  },
  majorPentatonic: {
    label: 'Major pentatonic',
    intervals: ['P1', 'M2', 'M3', 'P5', 'M6', 'P8'],
    blurb: 'Five notes, no half steps. Hard to sound wrong, great for improvising.',
  },
  minorPentatonic: {
    label: 'Minor pentatonic',
    intervals: ['P1', 'm3', 'P4', 'P5', 'm7', 'P8'],
    blurb: 'The backbone of blues and rock solos.',
  },
  chromatic: {
    label: 'Chromatic',
    intervals: [],
    blurb: 'Every key, white and black, all half steps.',
  },
}

export function buildScale(root: Pitch, type: ScaleType): Pitch[] {
  if (type === 'chromatic') {
    const start = toMidi(root)
    return Array.from({ length: 13 }, (_, i) => fromMidi(start + i, root.acc < 0))
  }
  return SCALE_INFO[type].intervals.map((iv) => transpose(root, iv))
}

/** Step sizes between consecutive notes, as 'W', 'H', 'W+H' etc. */
export function stepPattern(notes: Pitch[]): string[] {
  const out: string[] = []
  for (let i = 1; i < notes.length; i++) {
    const d = toMidi(notes[i]) - toMidi(notes[i - 1])
    out.push(d === 1 ? 'H' : d === 2 ? 'W' : d === 3 ? 'W+H' : `${d}`)
  }
  return out
}
