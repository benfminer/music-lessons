import { useRef } from 'react'

// px per SVG unit at most, so short staves don't balloon to fill wide screens
const MAX_SCALE = 2.3
import { pitchAtPosition, type Clef } from '../../theory/staff'
import type { Pitch } from '../../theory/pitch'
import { measureBreaks } from '../../theory/rhythm'
import { FONT, GLYPH, H, HEAD_W, S, yOf } from './geometry'
import { KeySig, keySigWidth } from './KeySig'
import { NoteGlyph } from './NoteGlyph'
import type { StaffNote } from './types'
import { useStaffPointer } from './useStaffPointer'

export interface StaffProps {
  clef: Clef
  notes: StaffNote[]
  timeSig?: [number, number]
  /** major key whose signature is drawn after the clef, e.g. "G" or "Bb" */
  keySig?: string
  showNames?: boolean
  /** staff positions to softly highlight (hint: "it's on this line") */
  glow?: number[]
  /** click empty space to add notes; drag notes to move them */
  editable?: boolean
  addAccidental?: number
  /** minimum width, in staff spaces */
  minSpaces?: number
  slotSpaces?: number
  /** translucent preview note shown in the slot after the last note */
  preview?: Pitch | null
  onNoteClick?: (note: StaffNote, pitchIndex: number) => void
  onAdd?: (p: Pitch) => void
  onMove?: (id: string, pitchIndex: number, p: Pitch) => void
  ariaLabel?: string
  /** label the hover preview note with its name (off in quizzes) */
  hoverNames?: boolean
  /** cap on px per SVG unit, for compact staves */
  maxScale?: number
}

export function Staff(props: StaffProps) {
  const { clef, notes, timeSig, showNames, glow, editable, addAccidental = 0, minSpaces = 26, slotSpaces = 4.2, preview } = props
  const svgRef = useRef<SVGSVGElement>(null)
  const ptr = useStaffPointer({ ...props, svgRef, addAccidental })

  const sigW = keySigWidth(props.keySig)
  const sigX = 4.7 * S
  const timeX = sigW ? sigX + sigW + 0.5 * S : 5 * S
  const x0 = timeX + (timeSig ? 2.2 * S : 0)
  const slots = notes.length + (editable || preview ? 1 : 0)
  const width = Math.max(minSpaces * S, x0 + slots * slotSpaces * S + 2 * S)
  // one or two display notes get spread across the staff instead of bunched left
  const spread = notes.length > 0 && notes.length <= 2 && !editable ? (width - x0 - 2 * S) / slots : slotSpaces * S
  const slotX = (i: number) => x0 + i * spread + spread / 2 - HEAD_W.other / 2
  const lineYs = [0, 2, 4, 6, 8].map(yOf)
  const bars = timeSig ? measureBreaks(notes.map((n) => ({ dur: n.dur ?? { value: 'q' } })), timeSig[0] * (4 / timeSig[1])) : []
  const interactive = !!(props.onNoteClick || props.onMove)

  return (
    <svg
      ref={svgRef}
      className={`staff ${editable ? 'staff-editable' : ''}`}
      viewBox={`0 0 ${width} ${H}`}
      style={{ maxWidth: width * (props.maxScale ?? MAX_SCALE) }}
      role="group"
      aria-label={props.ariaLabel ?? `${clef} staff`}
      {...ptr.handlers}
    >
      <rect x={0} y={0} width={width} height={H} fill="transparent" onPointerDown={ptr.onSurfaceDown} data-testid="staff-surface" />

      {glow?.map((pos) => (
        <rect
          key={`g${pos}`}
          className="staff-glow"
          x={x0 - S}
          width={width - x0}
          {...(pos % 2 === 0 ? { y: yOf(pos) - 2.2, height: 4.4, rx: 2.2 } : { y: yOf(pos + 1) + 1.5, height: S - 3, rx: 3 })}
        />
      ))}

      {lineYs.map((y, i) => (
        <line key={i} className="staff-line" x1={S} x2={width - S} y1={y} y2={y} />
      ))}
      {[S, width - S].map((x) => (
        <line key={x} className="staff-bar" x1={x} x2={x} y1={lineYs[4]} y2={lineYs[0]} />
      ))}
      <text className="glyph" x={S * 1.6} y={yOf(clef === 'treble' ? 2 : 6)} fontSize={FONT}>
        {clef === 'treble' ? GLYPH.gClef : GLYPH.fClef}
      </text>
      {props.keySig && <KeySig keyName={props.keySig} clef={clef} x={sigX} />}
      {timeSig && (
        <g className="glyph">
          <text x={timeX} y={yOf(6)} fontSize={FONT}>{GLYPH.digit(timeSig[0])}</text>
          <text x={timeX} y={yOf(2)} fontSize={FONT}>{GLYPH.digit(timeSig[1])}</text>
        </g>
      )}
      {bars.map((i) => {
        const x = (slotX(i) + slotX(i + 1)) / 2 + HEAD_W.other / 2
        return <line key={`b${i}`} className="staff-bar" x1={x} x2={x} y1={lineYs[4]} y2={lineYs[0]} />
      })}

      {notes.map((note, i) => (
        <NoteGlyph
          key={note.id}
          note={{ ...note, pitches: ptr.displayPitches(note) }}
          clef={clef}
          keySig={props.keySig}
          x={slotX(i)}
          showName={showNames}
          interactive={interactive}
          onPointerDown={(pi, e) => ptr.startDrag(note, pi, e)}
          onKey={(pi) => props.onNoteClick?.(note, pi)}
        />
      ))}

      {preview && (
        <NoteGlyph note={{ id: 'preview', pitches: [preview], dur: { value: 'q' }, state: 'ghost' }} clef={clef} keySig={props.keySig} x={slotX(notes.length)} showName={showNames} interactive={false} />
      )}
      {editable && ptr.hoverPos !== null && !ptr.dragging && !preview && (
        <g pointerEvents="none">
          <NoteGlyph
            note={{ id: 'hover', pitches: [pitchAtPosition(ptr.hoverPos, clef, addAccidental)], dur: { value: 'q' }, state: 'ghost' }}
            clef={clef}
            x={slotX(notes.length)}
            showName={props.hoverNames ?? true}
            interactive={false}
          />
        </g>
      )}
    </svg>
  )
}
