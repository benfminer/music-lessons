import type { PointerEvent as RPointerEvent } from 'react'
import { describePosition, ledgerLines, staffPosition, stemDown, type Clef } from '../../theory/staff'
import { pitchName } from '../../theory/pitch'
import { durationName } from '../../theory/rhythm'
import { FONT, GLYPH, H, HEAD_W, S, yOf } from './geometry'
import { shownAccidental } from './KeySig'
import type { StaffNote } from './types'

export interface NoteGlyphProps {
  note: StaffNote
  clef: Clef
  /** major key in force: accidentals it already implies aren't printed, and departures get a natural */
  keySig?: string
  x: number
  showName?: boolean
  interactive: boolean
  onPointerDown?: (pitchIndex: number, e: RPointerEvent) => void
  onKey?: (pitchIndex: number) => void
}

export function NoteGlyph({ note, clef, keySig, x, showName, interactive, onPointerDown, onKey }: NoteGlyphProps) {
  const dur = note.dur ?? { value: 'w' }
  const cls = `note ${note.state ?? ''} ${note.animate ? 'drop-in' : ''}`
  if (note.pitches.length === 0) return <RestGlyph note={note} x={x} className={cls} />

  const positions = note.pitches.map((p) => staffPosition(p, clef))
  const head = dur.value === 'w' ? GLYPH.whole : dur.value === 'h' ? GLYPH.half : GLYPH.black
  const headW = dur.value === 'w' ? HEAD_W.whole : HEAD_W.other
  const down = stemDown(positions.reduce((a, b) => a + b, 0) / positions.length)
  const lo = Math.min(...positions)
  const hi = Math.max(...positions)
  const shifted = secondsToShift(positions, down)
  const headX = (i: number) => x + (shifted.has(i) ? (down ? -headW + 0.1 * S : headW - 0.1 * S) : 0)

  const ledgers = new Set<number>()
  positions.forEach((p) => ledgerLines(p).forEach((l) => ledgers.add(l)))

  const stemX = down ? x + 0.06 * S : x + headW - 0.06 * S
  const stemY1 = down ? yOf(hi) : yOf(lo)
  const stemY2 = down ? yOf(lo) + 3.5 * S : yOf(hi) - 3.5 * S
  const flag =
    dur.value === '8' ? (down ? GLYPH.flag8Down : GLYPH.flag8Up) : dur.value === '16' ? (down ? GLYPH.flag16Down : GLYPH.flag16Up) : null
  const names = note.label ?? note.pitches.map((p) => pitchName(p, false)).join(' ')

  return (
    <g className={cls} data-note-id={note.id}>
      {[...ledgers].map((l) => (
        <line key={l} className="ledger" x1={x - 0.45 * S} x2={x + headW + 0.45 * S} y1={yOf(l)} y2={yOf(l)} />
      ))}
      {dur.value !== 'w' && <line className="stem" x1={stemX} x2={stemX} y1={stemY1} y2={stemY2} />}
      {flag && (
        <text className="glyph" x={stemX - 0.06 * S} y={stemY2} fontSize={FONT}>
          {flag}
        </text>
      )}
      {note.pitches.map((p, i) => {
        const acc = shownAccidental(p, keySig)
        return (
          <g
            key={i}
            className={`head ${note.pitchStates?.[i] ?? ''} ${interactive ? 'clickable' : ''}`}
            style={{ transform: `translateY(${yOf(positions[i])}px)` }}
            role={interactive ? 'button' : 'img'}
            tabIndex={interactive ? 0 : undefined}
            aria-label={`${pitchName(p)}, ${describePosition(positions[i])}`}
            data-pitch={pitchName(p)}
            onPointerDown={interactive ? (e) => onPointerDown?.(i, e) : undefined}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onKey?.(i)
              }
            }}
          >
            {interactive && <rect x={headX(i) - 4} y={-S * 0.75} width={headW + 8} height={S * 1.5} fill="transparent" />}
            {acc !== null && (
              <text className="glyph" x={headX(i) - 1.35 * S - (note.pitches.length > 1 ? (i % 2) * 0.9 * S : 0)} y={0} fontSize={FONT}>
                {GLYPH.acc[String(acc)]}
              </text>
            )}
            <text className="glyph" x={headX(i)} y={0} fontSize={FONT}>
              {head}
            </text>
            {dur.dotted && (
              <text className="glyph" x={headX(i) + headW + 0.4 * S} y={positions[i] % 2 === 0 ? -S / 2 : 0} fontSize={FONT}>
                {GLYPH.dot}
              </text>
            )}
          </g>
        )
      })}
      {showName && (
        <text className="note-name" x={x + headW / 2} y={H - S * 0.8} textAnchor="middle">
          {names}
        </text>
      )}
    </g>
  )
}

/** In a chord, notes a step apart (seconds) can't share a column: push one to the other side of the stem. */
function secondsToShift(positions: number[], down: boolean): Set<number> {
  const sorted = positions.map((p, i) => [p, i] as const).sort((a, b) => a[0] - b[0])
  const shifted = new Set<number>()
  for (let k = 1; k < sorted.length; k++) {
    if (sorted[k][0] - sorted[k - 1][0] === 1 && !shifted.has(sorted[k - 1][1])) {
      shifted.add(down ? sorted[k - 1][1] : sorted[k][1])
    }
  }
  return shifted
}

interface RestGlyphProps {
  note: StaffNote
  x: number
  className: string
}

function RestGlyph({ note, x, className }: RestGlyphProps) {
  const dur = note.dur ?? { value: 'w' }
  return (
    <g className={className} role="img" aria-label={durationName(dur, true)} data-note-id={note.id}>
      <text className="glyph" x={x} y={yOf(dur.value === 'w' ? 6 : 4)} fontSize={FONT}>
        {GLYPH.rest[dur.value]}
      </text>
      {dur.dotted && (
        <text className="glyph" x={x + 1.6 * S} y={yOf(5)} fontSize={FONT}>
          {GLYPH.dot}
        </text>
      )}
    </g>
  )
}
