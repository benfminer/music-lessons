import { describe, expect, it } from 'vitest'
import { buildChord, identifyChord, respellChord } from './chords'
import { explainInterval, intervalBetween, transpose } from './intervals'
import { fromMidi, parsePitch as p, pitchName, toMidi } from './pitch'
import { applyKey, countFifth, describeSignature, keySignature, nextOnCircle } from './keys'
import { buildScale, stepPattern } from './scales'
import { beats, gradeTaps, measureBreaks } from './rhythm'
import { parseMidi } from '../audio/midiParse'
import { nextReachLow } from '../audio/midiReach'
import { octaveSlip } from '../exercises/notes/noteLogic'
import { seeded } from '../exercises/pick'
import { keyChoices, mirrorKey, signatureTrick } from '../exercises/theory/keyLogic'
import { describePosition, ledgerLines, pitchAtPosition, staffPosition } from './staff'

const names = (ps: ReturnType<typeof p>[]) => ps.map((x) => pitchName(x, false)).join(' ')

describe('pitch', () => {
  it('converts to and from midi', () => {
    expect(toMidi(p('C4'))).toBe(60)
    expect(toMidi(p('A4'))).toBe(69)
    expect(toMidi(p('B#3'))).toBe(60)
    expect(toMidi(p('Cb4'))).toBe(59)
    expect(pitchName(fromMidi(61))).toBe('C♯4')
    expect(pitchName(fromMidi(61, true))).toBe('D♭4')
  })
})

describe('staff', () => {
  it('places treble notes', () => {
    expect(staffPosition(p('E4'), 'treble')).toBe(0)
    expect(staffPosition(p('G4'), 'treble')).toBe(2)
    expect(staffPosition(p('F5'), 'treble')).toBe(8)
    expect(staffPosition(p('C4'), 'treble')).toBe(-2)
    expect(staffPosition(p('F#5'), 'treble')).toBe(8)
  })
  it('places bass notes', () => {
    expect(staffPosition(p('G2'), 'bass')).toBe(0)
    expect(staffPosition(p('F3'), 'bass')).toBe(6)
    expect(staffPosition(p('C4'), 'bass')).toBe(10)
  })
  it('maps positions back to pitches', () => {
    expect(pitchName(pitchAtPosition(5, 'treble'))).toBe('C5')
    expect(pitchName(pitchAtPosition(-2, 'treble'))).toBe('C4')
    expect(pitchName(pitchAtPosition(7, 'bass'))).toBe('G3')
  })
  it('computes ledger lines', () => {
    expect(ledgerLines(-2)).toEqual([-2])
    expect(ledgerLines(-5)).toEqual([-2, -4])
    expect(ledgerLines(12)).toEqual([10, 12])
    expect(ledgerLines(4)).toEqual([])
  })
  it('describes positions', () => {
    expect(describePosition(2)).toBe('2nd line')
    expect(describePosition(5)).toBe('3rd space')
    expect(describePosition(-2)).toBe('1st ledger line below')
    expect(describePosition(9)).toBe('space just above the staff')
  })
})

describe('intervals', () => {
  it('names intervals', () => {
    expect(intervalBetween(p('C4'), p('E4')).name).toBe('Major 3rd')
    expect(intervalBetween(p('E4'), p('G4')).name).toBe('minor 3rd')
    expect(intervalBetween(p('C4'), p('G4')).name).toBe('Perfect 5th')
    expect(intervalBetween(p('B3'), p('F4')).name).toBe('diminished 5th')
    expect(intervalBetween(p('F4'), p('B4')).name).toBe('Augmented 4th')
    expect(intervalBetween(p('C4'), p('C5')).name).toBe('Octave')
    expect(intervalBetween(p('C5'), p('G4')).name).toBe('Perfect 4th')
    expect(intervalBetween(p('C4'), p('D#4')).name).toBe('Augmented 2nd')
    expect(intervalBetween(p('C4'), p('Eb4')).name).toBe('minor 3rd')
  })
  it('transposes with correct spelling', () => {
    expect(pitchName(transpose(p('D4'), 'M3'))).toBe('F♯4')
    expect(pitchName(transpose(p('Eb4'), 'P5'))).toBe('B♭4')
    expect(pitchName(transpose(p('B3'), 'd5'))).toBe('F4')
  })
  it('explains from the calculation', () => {
    const e = explainInterval(p('C4'), p('E4'))
    expect(e).toContain('C-D-E')
    expect(e).toContain('4 half steps')
  })
})

describe('scales', () => {
  it('spells major scales', () => {
    expect(names(buildScale(p('C4'), 'major'))).toBe('C D E F G A B C')
    expect(names(buildScale(p('F4'), 'major'))).toBe('F G A B♭ C D E F')
    expect(names(buildScale(p('D4'), 'major'))).toBe('D E F♯ G A B C♯ D')
    expect(names(buildScale(p('Bb3'), 'major'))).toBe('B♭ C D E♭ F G A B♭')
  })
  it('spells minor scales', () => {
    expect(names(buildScale(p('A3'), 'naturalMinor'))).toBe('A B C D E F G A')
    expect(names(buildScale(p('A3'), 'harmonicMinor'))).toBe('A B C D E F G♯ A')
  })
  it('has the W W H W W W H pattern', () => {
    expect(stepPattern(buildScale(p('G4'), 'major')).join(' ')).toBe('W W H W W W H')
  })
})

describe('chords', () => {
  it('builds chords', () => {
    expect(names(buildChord(p('C4'), 'major'))).toBe('C E G')
    expect(names(buildChord(p('D4'), 'minor'))).toBe('D F A')
    expect(names(buildChord(p('B3'), 'diminished'))).toBe('B D F')
    expect(names(buildChord(p('G3'), 'dom7'))).toBe('G B D F')
  })
  it('identifies chords and inversions', () => {
    const c = identifyChord([p('E4'), p('G4'), p('C5')])!
    expect(c.name).toBe('C major')
    expect(c.inversion).toBe(1)
    expect(identifyChord([p('A3'), p('C4'), p('E4')])!.name).toBe('A minor')
    expect(identifyChord([p('G3'), p('B3'), p('D4'), p('F4')])!.name).toBe('G dominant 7th')
    expect(identifyChord([p('C4'), p('D4'), p('E4')])).toBeNull()
  })
  it('respells keyboard picks to read as the chord', () => {
    expect(names(respellChord([p('D#4'), p('G4'), p('A#4')]))).toBe('E♭ G B♭')
    expect(pitchName(respellChord([p('C4'), p('D#4'), p('G4')])[1])).toBe('E♭4')
    expect(pitchName(respellChord([p('B3'), p('D#4'), p('F#4')])[1])).toBe('D♯4')
  })
})

describe('rhythm', () => {
  it('computes beats', () => {
    expect(beats({ value: 'h', dotted: true })).toBe(3)
    expect(beats({ value: '8' })).toBe(0.5)
  })
  it('finds measure breaks', () => {
    const q = { dur: { value: 'q' as const } }
    expect(measureBreaks([q, q, q, q, q, q, q, q], 4)).toEqual([3])
  })
  it('grades taps with a forgiving window', () => {
    const g = gradeTaps([0, 0.5, 1, 1.5], [0.02, 0.48, 1.4, 2.5])
    expect(g.hits).toBe(3)
    expect(g.offsets[2]).toBeNull()
    expect(g.extraTaps).toBe(1)
    expect(Math.round(g.meanError)).toBe(47)
  })
})

describe('midi', () => {
  it('parses note on/off, running note-off as velocity 0, and sustain', () => {
    expect(parseMidi(new Uint8Array([0x90, 60, 127]))).toEqual({ type: 'on', note: 60, velocity: 1, channel: 0 })
    expect(parseMidi(new Uint8Array([0x99, 36, 64]))).toMatchObject({ type: 'on', note: 36, channel: 9 })
    expect(parseMidi(new Uint8Array([0x90, 60, 0]))).toEqual({ type: 'off', note: 60, channel: 0 })
    expect(parseMidi(new Uint8Array([0x80, 60, 40]))).toEqual({ type: 'off', note: 60, channel: 0 })
    expect(parseMidi(new Uint8Array([0xb0, 64, 127]))).toEqual({ type: 'sustain', down: true })
    expect(parseMidi(new Uint8Array([0xb0, 1, 127]))).toBeNull()
  })

  it('slides the keyboard reach by whole octaves only when a note falls outside it', () => {
    expect(nextReachLow(48, 60)).toBe(48)
    expect(nextReachLow(48, 72)).toBe(48)
    expect(nextReachLow(48, 73)).toBe(60)
    expect(nextReachLow(48, 90)).toBe(72)
    expect(nextReachLow(60, 59)).toBe(48)
    expect(nextReachLow(60, 30)).toBe(24)
  })

  it('accepts a right note in the wrong octave with a word about which octave', () => {
    const e4 = p('E4')
    expect(octaveSlip(e4, 64)).toBeNull()
    expect(octaveSlip(e4, 65)).toBeNull()
    expect(octaveSlip(e4, 52)).toMatch(/one octave lower/)
    expect(octaveSlip(e4, 88)).toMatch(/2 octaves higher/)
  })
})

describe('keys', () => {
  const TEXTBOOK: Record<string, string> = {
    C: '', G: 'F', D: 'F C', A: 'F C G', E: 'F C G D', B: 'F C G D A', 'F#': 'F C G D A E', 'C#': 'F C G D A E B',
    F: 'B', Bb: 'B E', Eb: 'B E A', Ab: 'B E A D', Db: 'B E A D G', Gb: 'B E A D G C', Cb: 'B E A D G C F',
  }
  it('derives every major key signature from its scale', () => {
    for (const [k, letters] of Object.entries(TEXTBOOK)) {
      const sig = keySignature(k)
      expect(sig.letters.join(' '), k).toBe(letters)
      expect(sig.type).toBe(letters === '' ? 'none' : k === 'F' || k.endsWith('b') ? 'flat' : 'sharp')
    }
  })
  it('walks the circle', () => {
    let k = 'C'
    const seen = []
    for (let i = 0; i < 12; i++) seen.push((k = nextOnCircle(k, 'cw')))
    expect(seen.join(' ')).toBe('G D A E B F# Db Ab Eb Bb F C')
    expect(nextOnCircle('C', 'ccw')).toBe('F')
    expect(nextOnCircle('Gb', 'cw')).toBe('Db')
  })
  it('applies a key to plain notes', () => {
    expect(pitchName(applyKey(p('F4'), 'G'))).toBe('F♯4')
    expect(pitchName(applyKey(p('E5'), 'G'))).toBe('E5')
    expect(pitchName(applyKey(p('A3'), 'Eb'))).toBe('A♭3')
    expect(describeSignature('Eb')).toBe('3 flats: B♭ E♭ A♭')
    expect(describeSignature('C')).toBe('no sharps or flats')
    expect(countFifth('D')).toBe('D E F♯ G A')
  })
})

describe('key quiz choices', () => {
  it('offers 4 distinct drilled keys, including the answer and never an excluded key', () => {
    const rand = seeded(3)
    for (const from of ['C', 'G', 'D', 'A', 'F', 'Bb', 'Eb']) {
      const answer = nextOnCircle(from, 'cw')
      const opts = keyChoices(answer, [nextOnCircle(from, 'ccw')], rand, [from])
      expect(new Set(opts).size).toBe(4)
      expect(opts).toContain(answer)
      expect(opts).not.toContain(from)
    }
    expect(mirrorKey('G')).toBe('F')
    expect(mirrorKey('Eb')).toBe('A')
    expect(signatureTrick('Eb')).toContain('second-to-last flat is E♭')
    expect(signatureTrick('A')).toContain('last sharp is G♯')
  })
})
