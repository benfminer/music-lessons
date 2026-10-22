import { DRILLED_KEYS, FLAT_KEYS, keyLabel, keySignature, nextOnCircle, SHARP_KEYS, type KeyName } from '../../theory/keys'
import { accidentalSymbol } from '../../theory/pitch'
import { shuffle } from '../pick'

/** The key with the same number of accidentals of the other kind: G (1♯) <-> F (1♭). The easiest mix-up. */
export function mirrorKey(key: KeyName): KeyName | null {
  const i = SHARP_KEYS.indexOf(key)
  if (i >= 0) return FLAT_KEYS[i]
  const j = FLAT_KEYS.indexOf(key)
  return j >= 0 ? SHARP_KEYS[j] : null
}

/** Four answer choices: the right one plus the likeliest mistakes, all from the drilled keys. `exclude` never appears. */
export function keyChoices(answer: KeyName, likely: (KeyName | null)[], rand: () => number, exclude: KeyName[] = []): KeyName[] {
  const pool = [...likely, nextOnCircle(answer, 'cw'), nextOnCircle(answer, 'ccw'), ...DRILLED_KEYS]
  const wrong = [...new Set(pool)].filter((k): k is KeyName => !!k && k !== answer && !exclude.includes(k) && DRILLED_KEYS.includes(k)).slice(0, 3)
  return shuffle([answer, ...wrong], rand)
}

/** The shortcut for reading a key off its signature. */
export function signatureTrick(key: KeyName): string {
  const sig = keySignature(key)
  if (sig.type === 'none') return 'No sharps and no flats means C major.'
  if (sig.type === 'sharp') {
    const last = sig.letters[sig.letters.length - 1] + accidentalSymbol(1)
    return `The last sharp is ${last}. One half step above it is ${keyLabel(key)}, so it's ${keyLabel(key)} major.`
  }
  if (sig.letters.length === 1) return 'One flat (B♭) is F major. That one you just remember.'
  const second = sig.letters[sig.letters.length - 2] + accidentalSymbol(-1)
  return `The second-to-last flat is ${second}, so it's ${second} major.`
}
