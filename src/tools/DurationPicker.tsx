import type { DurationValue } from '../theory/rhythm'
import { DURATION_NAMES } from '../theory/rhythm'

const GLYPHS: Record<DurationValue, string> = { w: '', h: '', q: '', '8': '', '16': '' }
const REST_GLYPHS: Record<DurationValue, string> = { w: '', h: '', q: '', '8': '', '16': '' }

export interface DurationPickerProps {
  value: DurationValue
  onChange: (v: DurationValue) => void
  rest?: boolean
  options?: DurationValue[]
}

/** Note-value buttons drawn with real notation glyphs. */
export function DurationPicker({ value, onChange, rest, options = ['w', 'h', 'q', '8'] }: DurationPickerProps) {
  return (
    <div role="radiogroup" aria-label="Note length" className="inline-flex rounded-xl border border-line bg-panel p-1">
      {options.map((d) => (
        <button
          key={d}
          type="button"
          role="radio"
          aria-checked={value === d}
          aria-label={DURATION_NAMES[d]}
          title={DURATION_NAMES[d]}
          onClick={() => onChange(d)}
          className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${value === d ? 'bg-paper text-ink' : 'text-soft hover:text-text'}`}
        >
          <span className="font-['Bravura'] text-[22px] leading-none" style={{ transform: `translateY(${rest ? 2 : d === 'w' ? -1 : 7}px)` }}>
            {rest ? REST_GLYPHS[d] : GLYPHS[d]}
          </span>
        </button>
      ))}
    </div>
  )
}
