// Teacher-style comments on a melody written over one chord per bar.
// Nothing here is pass/fail: every check returns either something done well or a tip.

import { isChordTone, isInKey, isTonic, type KeyChord } from './harmony'
import { keyLabel, type KeyName } from './keys'
import { pitchClassName, pitchName, toMidi } from './pitch'
import { layout, totalBeats, type NoteEvent, type TimedEvent } from './rhythm'

export type CheckId = 'length' | 'ending' | 'question' | 'strongBeats' | 'motion' | 'key' | 'motif' | 'range'

export interface Comment {
  check: CheckId
  kind: 'good' | 'tip'
  text: string
}

export interface ReviewOptions {
  key: KeyName
  /** one chord per bar */
  chords: KeyChord[]
  beatsPerMeasure?: number
}

const EPS = 1e-6
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const chordNotes = (c: KeyChord) => list(c.notes.map((n) => pitchClassName(n)))
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** Has the learner written enough to fill every bar? */
export function fillsBars(melody: NoteEvent[], bars: number, beatsPerMeasure = 4): boolean {
  return totalBeats(melody) >= bars * beatsPerMeasure - EPS
}

export function reviewMelody(melody: NoteEvent[], opts: ReviewOptions): Comment[] {
  const bpm = opts.beatsPerMeasure ?? 4
  const { key, chords } = opts
  const home = keyLabel(key)
  const timed = layout(melody)
  const sounding = timed.filter((t) => t.event.pitches.length)
  if (!sounding.length) return [{ check: 'length', kind: 'tip', text: 'Nothing to listen to yet. Click the staff or play your keyboard to write the first note.' }]

  const out: Comment[] = []
  const top = (t: TimedEvent<NoteEvent>) => t.event.pitches[0]
  const target = chords.length * bpm
  const total = totalBeats(melody)

  // length
  if (Math.abs(total - target) < EPS) out.push({ check: 'length', kind: 'good', text: `Fills all ${chords.length} bars exactly.` })
  else if (total < target) out.push({ check: 'length', kind: 'tip', text: `${plural(+(target - total).toFixed(2), 'beat')} to go before the last chord is covered.` })
  else out.push({ check: 'length', kind: 'tip', text: `Runs ${plural(+(total - target).toFixed(2), 'beat')} past the last bar, where there is no chord underneath. Trim the end so it stops with the music.` })

  // ending on home
  const last = sounding[sounding.length - 1]
  if (isTonic(top(last), key)) out.push({ check: 'ending', kind: 'good', text: `Ends on ${home}, the home note. That is what makes it sound finished.` })
  else out.push({ check: 'ending', kind: 'tip', text: `Ends on ${pitchClassName(top(last))}. Try finishing on ${home}, the home note, so the answer feels complete.` })

  // question phrase: an 8-bar frame whose bar 4 sits on V
  if (chords.length >= 8 && chords[3].numeral === 'V') {
    const qEnd = sounding.filter((t) => t.startBeat < 4 * bpm - EPS).pop()
    if (qEnd && total >= 4 * bpm - EPS) {
      const v = chords[3]
      const name = pitchClassName(top(qEnd))
      if (isTonic(top(qEnd), key)) out.push({ check: 'question', kind: 'tip', text: `Bar 4 already lands on ${home}, so the piece sounds finished halfway. Try ${chordNotes(v)} (the V chord) there so it asks a question.` })
      else if (isChordTone(top(qEnd), v)) out.push({ check: 'question', kind: 'good', text: `The first half stops on ${name}, part of the V chord, so it sounds like a question waiting for an answer.` })
      else out.push({ check: 'question', kind: 'tip', text: `The first half stops on ${name}. Ending bar 4 on ${chordNotes(v)} (the V chord) makes the question clearer.` })
    }
  }

  // chord tones on beat 1 of each bar
  const misses: string[] = []
  let checked = 0
  chords.forEach((chord, b) => {
    const t = b * bpm
    const at = timed.find((x) => x.startBeat <= t + EPS && t < x.startBeat + x.lengthBeats - EPS)
    if (!at || !at.event.pitches.length) return
    checked++
    if (!isChordTone(top(at), chord)) misses.push(`bar ${b + 1} starts on ${pitchClassName(top(at))} over ${chord.symbol} (${chordNotes(chord)})`)
  })
  if (checked && !misses.length) out.push({ check: 'strongBeats', kind: 'good', text: 'Every bar starts on a note from its chord, so melody and chords lock together.' })
  else if (misses.length) {
    const shown = misses.slice(0, 3)
    const more = misses.length > 3 ? `, plus ${misses.length - 3} more` : ''
    out.push({ check: 'strongBeats', kind: 'tip', text: `Beat 1 is the strongest beat, so a chord note there sounds settled. Right now ${list(shown)}${more}.` })
  }

  // steps vs leaps
  const moves = sounding.slice(1).map((t, i) => ({ from: top(sounding[i]), to: top(t), size: Math.abs(toMidi(top(t)) - toMidi(top(sounding[i]))) }))
  if (moves.length >= 3) {
    const steps = moves.filter((m) => m.size <= 2).length
    const big = moves.find((m) => m.size > 7)
    if (big) out.push({ check: 'motion', kind: 'tip', text: `The jump from ${pitchName(big.from)} to ${pitchName(big.to)} is bigger than a 5th, which is hard to sing. After a big leap, try stepping back the other way.` })
    else if (steps / moves.length >= 0.6) out.push({ check: 'motion', kind: 'good', text: `Moves mostly by step (${steps} of ${moves.length} moves), which makes it easy to sing.` })
    else out.push({ check: 'motion', kind: 'tip', text: `Only ${steps} of ${moves.length} moves are steps. Tunes are easier to follow when most notes are next-door neighbors, with a leap here and there for interest.` })
  }

  // in the key
  const outside = [...new Set(sounding.filter((t) => !isInKey(top(t), key)).map((t) => pitchClassName(top(t))))]
  if (!outside.length) out.push({ check: 'key', kind: 'good', text: `Uses only notes from ${home} major.` })
  else out.push({ check: 'key', kind: 'tip', text: `${list(outside)} ${outside.length > 1 ? 'are' : 'is'} not in ${home} major. That can be a nice spice, but check it is the sound you want.` })

  // a repeated rhythm idea (motif)
  const barRhythm = (b: number) => {
    const inBar = timed.filter((t) => t.startBeat >= b * bpm - EPS && t.startBeat < (b + 1) * bpm - EPS)
    const len = inBar.reduce((s, t) => s + t.lengthBeats, 0)
    if (!inBar.length || Math.abs(len - bpm) > EPS) return null
    return inBar.map((t) => `${t.lengthBeats}${t.event.pitches.length ? '' : 'r'}`).join(',')
  }
  const fullBars = Math.floor(Math.min(total, target) / bpm + EPS)
  if (fullBars >= 2) {
    const first = barRhythm(0)
    const again = first ? Array.from({ length: fullBars - 1 }, (_, i) => i + 1).find((b) => barRhythm(b) === first) : undefined
    if (again !== undefined) out.push({ check: 'motif', kind: 'good', text: `Bar 1's rhythm comes back in bar ${again + 1}. Repeating an idea is what makes a tune stick.` })
    else if (fullBars >= 4) out.push({ check: 'motif', kind: 'tip', text: 'Every bar has a new rhythm. Try reusing bar 1’s rhythm later (bar 5 is a great spot) so the listener hears an idea return.' })
  }

  // comfortable range
  if (sounding.length >= 4) {
    const ms = sounding.map((t) => toMidi(top(t)))
    const span = Math.max(...ms) - Math.min(...ms)
    if (span <= 12) out.push({ check: 'range', kind: 'good', text: 'Stays within an octave, a comfortable range to sing or play.' })
    else if (span > 16) out.push({ check: 'range', kind: 'tip', text: `Spans ${span} half steps. Keeping it near an octave makes it easier to sing.` })
  }

  return out
}
