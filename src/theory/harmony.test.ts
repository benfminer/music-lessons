import { describe, expect, it } from 'vitest'
import { fillsBars, reviewMelody, type CheckId } from './composeCheck'
import { cadenceType, chordForNumeral, COMPOSE_PROGRESSIONS, diatonicTriads, isChordTone, isInKey, progressionChords, soundsFinished } from './harmony'
import { parsePitch as p, pitchName } from './pitch'
import type { DurationValue, NoteEvent } from './rhythm'

const names = (ps: ReturnType<typeof p>[]) => ps.map((x) => pitchName(x, false)).join(' ')

/** "C4/q E4/h r/q" -> melody events */
let n = 0
const mel = (s: string): NoteEvent[] =>
  s.split(/\s+/).filter(Boolean).map((tok) => {
    const [pc, d] = tok.split('/')
    return { id: `t${n++}`, pitches: pc === 'r' ? [] : [p(pc)], dur: { value: d.replace('.', '') as DurationValue, dotted: d.endsWith('.') } }
  })

describe('chords in a key', () => {
  it('stacks the seven triads of C major with the right qualities', () => {
    const c = diatonicTriads('C')
    expect(c.map((x) => x.symbol)).toEqual(['C', 'Dm', 'Em', 'F', 'G', 'Am', 'B°'])
    expect(c.map((x) => x.numeral)).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'])
  })

  it('spells chords with the key signature', () => {
    expect(names(chordForNumeral('G', 'IV').notes)).toBe('C E G')
    expect(names(chordForNumeral('G', 'V').notes)).toBe('D F♯ A')
    expect(names(chordForNumeral('F', 'vii°').notes)).toBe('E G B♭')
    expect(names(chordForNumeral('D', 'iii').notes)).toBe('F♯ A C♯')
    expect(chordForNumeral('Bb', 'IV').symbol).toBe('E♭')
    expect(chordForNumeral('Bb', 'ii').name).toBe('C minor')
  })

  it('voices chords low, starting in octave 3', () => {
    expect(chordForNumeral('C', 'I').notes.map((x) => pitchName(x))).toEqual(['C3', 'E3', 'G3'])
    expect(chordForNumeral('C', 'vi').notes.map((x) => pitchName(x))).toEqual(['A3', 'C4', 'E4'])
  })

  it('checks chord tones and key membership in any octave', () => {
    const v = chordForNumeral('G', 'V')
    expect(isChordTone(p('F#5'), v)).toBe(true)
    expect(isChordTone(p('F5'), v)).toBe(false)
    expect(isInKey(p('Bb4'), 'F')).toBe(true)
    expect(isInKey(p('B4'), 'F')).toBe(false)
  })

  it('names cadences from the last two chords', () => {
    expect(cadenceType(['I', 'IV', 'V', 'I'])).toBe('authentic')
    expect(cadenceType(['I', 'IV', 'I', 'IV', 'I'])).toBe('plagal')
    expect(cadenceType(['I', 'vi', 'IV', 'V'])).toBe('half')
    expect(cadenceType(['I', 'V', 'vi', 'IV'])).toBe('none')
    expect(soundsFinished(['I', 'IV', 'V', 'I'])).toBe(true)
    expect(soundsFinished(['I', 'vi', 'IV', 'V'])).toBe(false)
  })

  it('compose frames ask a question on bar 4 and answer on bar 8', () => {
    for (const prog of COMPOSE_PROGRESSIONS) {
      expect(prog.numerals).toHaveLength(8)
      expect(prog.numerals[3]).toBe('V')
      expect(cadenceType(prog.numerals)).toBe('authentic')
    }
  })
})

describe('melody review', () => {
  // Simple frame in C: C C F G | C F G C
  const chords = progressionChords('C', COMPOSE_PROGRESSIONS[0].numerals)
  const review = (s: string) => reviewMelody(mel(s), { key: 'C', chords })
  const kindOf = (s: string, check: CheckId) => review(s).find((c) => c.check === check)?.kind

  // a tidy 8-bar tune: chord tones on beat 1, steps, bar 4 on G, ends on C, bar 1 rhythm returns in bar 5
  const GOOD = 'E4/q D4/q C4/q D4/q E4/q F4/q G4/h A4/q G4/q F4/q E4/q D4/q E4/q D4/h ' +
    'E4/q D4/q C4/q D4/q F4/q E4/q D4/h D4/q E4/q F4/q D4/q C4/w'

  it('praises a well-shaped melody on every check', () => {
    const r = review(GOOD)
    expect(r.filter((c) => c.kind === 'tip')).toEqual([])
    expect(r.map((c) => c.check).sort()).toEqual(['ending', 'key', 'length', 'motif', 'motion', 'question', 'range', 'strongBeats'])
  })

  it('handles an empty melody', () => {
    expect(review('')).toEqual([expect.objectContaining({ check: 'length', kind: 'tip' })])
    expect(review('r/q')[0].text).toMatch(/Nothing to listen to/)
  })

  it('counts beats left and beats over', () => {
    expect(review('C4/w C4/w').find((c) => c.check === 'length')?.text).toMatch(/^24 beats to go/)
    expect(review(GOOD + ' C4/h').find((c) => c.check === 'length')?.text).toMatch(/Runs 2 beats past/)
    expect(fillsBars(mel(GOOD), 8)).toBe(true)
    expect(fillsBars(mel('C4/w'), 8)).toBe(false)
  })

  it('wants the end on the home note', () => {
    expect(kindOf('C4/w C4/w', 'ending')).toBe('good')
    expect(review('C4/w D4/w').find((c) => c.check === 'ending')?.text).toMatch(/Ends on D\. Try finishing on C/)
  })

  it('wants the question to stop on the V chord, not on home', () => {
    expect(kindOf('E4/w E4/w F4/w D4/w', 'question')).toBe('good')
    expect(review('E4/w E4/w F4/w C4/w').find((c) => c.check === 'question')?.text).toMatch(/already lands on C/)
    expect(kindOf('E4/w E4/w F4/w A4/w', 'question')).toBe('tip')
    // not judged until bar 4 is written
    expect(kindOf('E4/w E4/w', 'question')).toBeUndefined()
  })

  it('names bars whose first note is not in the chord', () => {
    const r = review('D4/w C4/w F4/w D4/w').find((c) => c.check === 'strongBeats')
    expect(r?.kind).toBe('tip')
    expect(r?.text).toMatch(/bar 1 starts on D over C \(C, E and G\)/)
    expect(r?.text).not.toMatch(/bar 2/)
  })

  it('flags leaps bigger than a 5th and praises stepwise motion', () => {
    expect(review('C4/q A4/q G4/q F4/q').find((c) => c.check === 'motion')?.text).toMatch(/C4 to A4 is bigger than a 5th/)
    expect(kindOf('C4/q D4/q E4/q F4/q', 'motion')).toBe('good')
    expect(kindOf('C4/q E4/q G4/q E4/q C4/q', 'motion')).toBe('tip')
  })

  it('points out notes outside the key', () => {
    expect(review('C4/q F#4/q G4/q Bb4/q').find((c) => c.check === 'key')?.text).toMatch(/^F♯ and B♭ are not in C major/)
  })

  it('notices a repeated bar rhythm, or suggests one', () => {
    expect(kindOf('C4/h E4/h G4/h E4/h', 'motif')).toBe('good')
    expect(kindOf('C4/w E4/h G4/h E4/q D4/q C4/h G4/q. E4/8 C4/h', 'motif')).toBe('tip')
  })

  it('checks the range', () => {
    expect(kindOf('C4/q E4/q G4/q C5/q', 'range')).toBe('good')
    expect(kindOf('C4/q E4/q G4/q C5/q E5/q G5/q', 'range')).toBe('tip')
  })
})
