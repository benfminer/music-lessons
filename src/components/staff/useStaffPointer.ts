import { useState, type PointerEvent as RPointerEvent, type RefObject } from 'react'
import { pitchAtPosition, staffPosition, type Clef } from '../../theory/staff'
import type { Pitch } from '../../theory/pitch'
import { MAX_POS, MIN_POS, S, TOP } from './geometry'
import type { StaffNote } from './types'

interface DragState {
  id: string
  pitchIndex: number
  pos: number
  startPos: number
  moved: boolean
}

interface Options {
  svgRef: RefObject<SVGSVGElement | null>
  clef: Clef
  notes: StaffNote[]
  editable?: boolean
  addAccidental: number
  onNoteClick?: (note: StaffNote, pitchIndex: number) => void
  onAdd?: (p: Pitch) => void
  onMove?: (id: string, pitchIndex: number, p: Pitch) => void
}

/** Pointer handling for the staff: hover preview, click-to-add, click/drag notes. */
export function useStaffPointer({ svgRef, clef, notes, editable, addAccidental, onNoteClick, onAdd, onMove }: Options) {
  const [hoverPos, setHoverPos] = useState<number | null>(null)
  const [drag, setDrag] = useState<DragState | null>(null)

  function eventPos(e: RPointerEvent): number {
    const svg = svgRef.current!
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const loc = pt.matrixTransform(svg.getScreenCTM()!.inverse())
    return Math.max(MIN_POS, Math.min(MAX_POS, Math.round(8 - ((loc.y - TOP) * 2) / S)))
  }

  const onPointerMove = (e: RPointerEvent) => {
    if (drag) {
      const pos = eventPos(e)
      if (pos !== drag.pos) setDrag({ ...drag, pos, moved: true })
    } else if (editable) setHoverPos(eventPos(e))
  }

  const onPointerUp = () => {
    if (!drag) return
    const note = notes.find((n) => n.id === drag.id)
    if (note) {
      if (drag.moved && drag.pos !== drag.startPos && onMove) {
        onMove(drag.id, drag.pitchIndex, pitchAtPosition(drag.pos, clef, note.pitches[drag.pitchIndex].acc))
      } else onNoteClick?.(note, drag.pitchIndex)
    }
    setDrag(null)
  }

  const onSurfaceDown = (e: RPointerEvent) => {
    if (!editable || !onAdd || drag) return
    onAdd(pitchAtPosition(eventPos(e), clef, addAccidental))
  }

  const startDrag = (note: StaffNote, pitchIndex: number, e: RPointerEvent) => {
    e.stopPropagation()
    svgRef.current?.setPointerCapture?.(e.pointerId)
    const pos = staffPosition(note.pitches[pitchIndex], clef)
    setDrag({ id: note.id, pitchIndex, pos, startPos: pos, moved: false })
  }

  /** The note as it should be drawn right now (follows the pointer while dragging). */
  const displayPitches = (note: StaffNote) =>
    drag && drag.id === note.id
      ? note.pitches.map((p, i) => (i === drag.pitchIndex ? pitchAtPosition(drag.pos, clef, p.acc) : p))
      : note.pitches

  return {
    hoverPos,
    dragging: drag !== null,
    displayPitches,
    startDrag,
    handlers: { onPointerMove, onPointerUp, onPointerLeave: () => setHoverPos(null) },
    onSurfaceDown,
  }
}
