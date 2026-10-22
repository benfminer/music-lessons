import { keyAcc, keySignature, type KeyName } from '../../theory/keys'
import { parsePitch, type Pitch } from '../../theory/pitch'
import { staffPosition, type Clef } from '../../theory/staff'
import { FONT, GLYPH, S, yOf } from './geometry'

// Where each sharp or flat sits, in the order they're written (standard engraving)
const SPOTS: Record<Clef, Record<'sharp' | 'flat', string[]>> = {
  treble: { sharp: ['F5', 'C5', 'G5', 'D5', 'A4', 'E5', 'B4'], flat: ['B4', 'E5', 'A4', 'D5', 'G4', 'C5', 'F4'] },
  bass: { sharp: ['F3', 'C3', 'G3', 'D3', 'A2', 'E3', 'B2'], flat: ['B2', 'E3', 'A2', 'D3', 'G2', 'C3', 'F2'] },
}
const STEP = { sharp: 1.0 * S, flat: 0.9 * S }

/** Horizontal room the signature takes, in SVG units. */
export function keySigWidth(key?: KeyName): number {
  if (!key) return 0
  const sig = keySignature(key)
  return sig.type === 'none' ? 0 : sig.letters.length * STEP[sig.type]
}

/** The accidental to print next to a note, given the key: null when the key already says it. */
export function shownAccidental(p: Pitch, key?: KeyName): number | null {
  const implied = key ? keyAcc(key, p.letter) : 0
  return p.acc === implied ? null : p.acc
}

export interface KeySigProps {
  keyName: KeyName
  clef: Clef
  x: number
}

export function KeySig({ keyName, clef, x }: KeySigProps) {
  const sig = keySignature(keyName)
  if (sig.type === 'none') return null
  const t = sig.type
  return (
    <g className="glyph key-sig" data-testid="key-sig" data-count={sig.letters.length} data-type={t}>
      {sig.letters.map((_, i) => (
        <text key={i} x={x + i * STEP[t]} y={yOf(staffPosition(parsePitch(SPOTS[clef][t][i]), clef))} fontSize={FONT}>
          {GLYPH.acc[t === 'sharp' ? '1' : '-1']}
        </text>
      ))}
    </g>
  )
}
