import { useRef, type KeyboardEvent } from 'react'
import { CIRCLE, keyLabel, keySignature, type KeyName } from '../../theory/keys'

export type CircleFocus = 'sharps' | 'flats'

export interface CircleOfFifthsProps {
  value: KeyName | null
  onSelect?: (key: KeyName) => void
  /** dim the side of the circle not being taught */
  focus?: CircleFocus
  /** an arrow from one key to the next, shown after answering "what comes next?" */
  step?: { from: KeyName; to: KeyName }
  size?: number
}

const C = 200
const R_OUT = 190
const R_IN = 92
const at = (deg: number, r: number) => [C + r * Math.sin((deg * Math.PI) / 180), C - r * Math.cos((deg * Math.PI) / 180)] as const

function wedge(i: number) {
  const [a, b] = [i * 30 - 15 + 0.8, i * 30 + 15 - 0.8]
  const [x1, y1] = at(a, R_OUT)
  const [x2, y2] = at(b, R_OUT)
  const [x3, y3] = at(b, R_IN)
  const [x4, y4] = at(a, R_IN)
  return `M${x1} ${y1} A${R_OUT} ${R_OUT} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${R_IN} ${R_IN} 0 0 0 ${x4} ${y4} Z`
}

const count = (key: KeyName) => {
  const sig = keySignature(key)
  return sig.type === 'none' ? '' : `${sig.letters.length}${sig.type === 'sharp' ? '♯' : '♭'}`
}

/** Spoken label: "G major, 1 sharp" */
const speak = (key: KeyName) => {
  const sig = keySignature(key)
  const n = sig.letters.length
  return `${keyLabel(key).replace('♯', ' sharp').replace('♭', ' flat')} major, ${n ? `${n} ${sig.type}${n > 1 ? 's' : ''}` : 'no sharps or flats'}`
}

// slots 1-5 are the sharp side, 7-11 the flat side; C (0) and the bottom (6) belong to both
const inFocus = (i: number, focus?: CircleFocus) => !focus || i === 0 || i === 6 || (focus === 'sharps' ? i < 6 : i > 6)

/** The circle of fifths as a clickable wheel. Clockwise adds a sharp; counterclockwise adds a flat. */
export function CircleOfFifths({ value, onSelect, focus, step, size = 400 }: CircleOfFifthsProps) {
  const refs = useRef<(SVGGElement | null)[]>([])
  const sel = CIRCLE.findIndex((s) => s.key === value || s.alt === value)

  const onKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? 11 : 0
    if (d) {
      e.preventDefault()
      const j = (i + d) % 12
      refs.current[j]?.focus()
      onSelect?.(CIRCLE[j].key)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect?.(CIRCLE[i].key)
    }
  }

  return (
    <svg viewBox="0 0 400 400" width="100%" style={{ maxWidth: size }} role="radiogroup" aria-label="Circle of fifths" className="mx-auto select-none">
      {CIRCLE.map((slot, i) => {
        const on = i === sel
        const isStep = step && (slot.key === step.from || slot.key === step.to || slot.alt === step.to)
        const [lx, ly] = at(i * 30, (R_OUT + R_IN) / 2 + 8)
        const [cx, cy] = at(i * 30, R_IN + 22)
        return (
          <g
            key={slot.key}
            ref={(el) => void (refs.current[i] = el)}
            role="radio"
            aria-checked={on}
            aria-label={speak(slot.key)}
            data-key={slot.key}
            tabIndex={on || (sel < 0 && i === 0) ? 0 : -1}
            onClick={() => onSelect?.(slot.key)}
            onKeyDown={(e) => onKey(e, i)}
            className={`cursor-pointer outline-none transition-opacity duration-300 [&:focus-visible>path]:stroke-text [&:focus-visible>path]:stroke-2 ${inFocus(i, focus) ? '' : 'opacity-35'}`}
          >
            <path d={wedge(i)} className={`transition-colors duration-200 ${on ? 'fill-accent' : isStep ? 'fill-[#f7d394]' : 'fill-panel hover:fill-panel-2'}`} />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle"
              className={`font-display text-[26px] font-semibold ${slot.drilled || on ? 'fill-text' : 'fill-soft'}`}>
              {keyLabel(slot.key)}
              {slot.alt && <tspan className="text-[14px] font-medium" dx={2}>/{keyLabel(slot.alt)}</tspan>}
            </text>
            <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" className={`text-[13px] font-semibold ${on ? 'fill-text' : 'fill-soft'}`}>
              {count(slot.key)}
            </text>
          </g>
        )
      })}
      <g pointerEvents="none">
        <text x={C} y={C - 8} textAnchor="middle" className="font-display text-[38px] font-semibold fill-text" data-testid="circle-center">
          {value ? keyLabel(value) : ''}
        </text>
        <text x={C} y={C + 24} textAnchor="middle" className="text-[14px] fill-soft">
          {value ? 'major' : 'pick a key'}
        </text>
      </g>
    </svg>
  )
}
