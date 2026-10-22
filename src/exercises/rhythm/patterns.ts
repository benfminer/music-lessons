import { pitch } from '../../theory/pitch'
import { beats, DURATION_NAMES, type DurationValue, type NoteEvent } from '../../theory/rhythm'

const MIDDLE = pitch('B', 4)

/** "q q h" -> events. Prefix r for a rest ("rq"), suffix . for dotted ("h."). */
export function parsePattern(s: string): NoteEvent[] {
  return s.split(/\s+/).map((tok, i) => {
    const rest = tok.startsWith('r')
    const body = rest ? tok.slice(1) : tok
    const dotted = body.endsWith('.')
    const value = body.replace('.', '') as DurationValue
    return { id: `p${i}`, pitches: rest ? [] : [MIDDLE], dur: { value, dotted } }
  })
}

export const patternBeats = (s: string) => parsePattern(s).reduce((t, e) => t + beats(e.dur), 0)

export function describePattern(s: string): string {
  return parsePattern(s)
    .map((e) => (e.pitches.length ? '' : 'rest: ') + (e.dur.dotted ? 'dotted ' : '') + DURATION_NAMES[e.dur.value].replace(' note', ''))
    .join(', ')
}

export const BEAT_WORDS: Record<DurationValue, string> = { w: '4 beats', h: '2 beats', q: '1 beat', '8': 'half a beat', '16': 'a quarter of a beat' }
