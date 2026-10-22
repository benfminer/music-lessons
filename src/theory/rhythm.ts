import type { Pitch } from './pitch'

export type DurationValue = 'w' | 'h' | 'q' | '8' | '16'

export interface Duration {
  value: DurationValue
  dotted?: boolean
}

const BASE_BEATS: Record<DurationValue, number> = { w: 4, h: 2, q: 1, '8': 0.5, '16': 0.25 }

export const DURATION_NAMES: Record<DurationValue, string> = {
  w: 'whole note',
  h: 'half note',
  q: 'quarter note',
  '8': 'eighth note',
  '16': 'sixteenth note',
}

export const REST_NAMES: Record<DurationValue, string> = {
  w: 'whole rest',
  h: 'half rest',
  q: 'quarter rest',
  '8': 'eighth rest',
  '16': 'sixteenth rest',
}

/** Length in beats, where a quarter note gets one beat. */
export function beats(d: Duration): number {
  return BASE_BEATS[d.value] * (d.dotted ? 1.5 : 1)
}

export function durationName(d: Duration, rest = false): string {
  return (d.dotted ? 'dotted ' : '') + (rest ? REST_NAMES : DURATION_NAMES)[d.value]
}

export const secondsPerBeat = (bpm: number) => 60 / bpm

/** One event in a melody. `pitches` empty = rest; more than one = chord. */
export interface NoteEvent {
  id: string
  pitches: Pitch[]
  dur: Duration
}

export interface TimedEvent<T> {
  event: T
  startBeat: number
  lengthBeats: number
}

export function layout<T extends { dur: Duration }>(events: T[]): TimedEvent<T>[] {
  let t = 0
  return events.map((event) => {
    const lengthBeats = beats(event.dur)
    const out = { event, startBeat: t, lengthBeats }
    t += lengthBeats
    return out
  })
}

export function totalBeats(events: { dur: Duration }[]): number {
  return events.reduce((s, e) => s + beats(e.dur), 0)
}

/** Split events into measures; events never straddle in our editors, so a simple fill works. */
export function measureBreaks(events: { dur: Duration }[], beatsPerMeasure: number): number[] {
  const breaks: number[] = []
  let t = 0
  events.forEach((e, i) => {
    t += beats(e.dur)
    if (Math.abs(t % beatsPerMeasure) < 1e-6 && i < events.length - 1) breaks.push(i)
  })
  return breaks
}

export interface TapGrade {
  /** offset in ms for each expected beat (null if missed) */
  offsets: (number | null)[]
  hits: number
  extraTaps: number
  /** mean absolute offset of hits in ms */
  meanError: number
}

/**
 * Grade taps against expected onset times (both in seconds).
 * Browsers add ~10-30ms of timing jitter, so the window is forgiving by default.
 */
export function gradeTaps(expected: number[], taps: number[], windowMs = 150): TapGrade {
  const used = new Set<number>()
  const offsets = expected.map((e) => {
    let best = -1
    let bestD = Infinity
    taps.forEach((t, i) => {
      if (used.has(i)) return
      const d = Math.abs(t - e) * 1000
      if (d < bestD) {
        bestD = d
        best = i
      }
    })
    if (best >= 0 && bestD <= windowMs) {
      used.add(best)
      return (taps[best] - e) * 1000
    }
    return null
  })
  const hitOffsets = offsets.filter((o): o is number => o !== null)
  return {
    offsets,
    hits: hitOffsets.length,
    extraTaps: taps.length - used.size,
    meanError: hitOffsets.length ? hitOffsets.reduce((s, o) => s + Math.abs(o), 0) / hitOffsets.length : 0,
  }
}
