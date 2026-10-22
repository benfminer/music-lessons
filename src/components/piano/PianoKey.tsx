import { fromMidi, pitchName } from '../../theory/pitch'

export type KeyState = 'pressed' | 'active' | 'correct' | 'wrong' | 'hint' | 'scale' | 'chord' | 'root' | 'selected'

export interface PianoKeyProps {
  midi: number
  black: boolean
  left: number
  width: number
  state?: KeyState
  marker?: string
  label?: string
  hotkey?: string
  onDown: () => void
  onEnter: () => void
  onLeave: () => void
}

const WHITE =
  'top-0 bottom-0 z-0 rounded-b-[7px] border-x border-[#d9d9d4] bg-gradient-to-b from-[#ffffff] to-[#f1f1ee] shadow-[inset_0_-6px_0_#e4e4df] ' +
  'data-[state=pressed]:from-[#f4d9a9] data-[state=pressed]:to-[#eec47b] data-[state=pressed]:translate-y-[2px] data-[state=pressed]:shadow-[inset_0_-2px_0_#e4e4df] ' +
  'data-[state=active]:from-[#f7d394] data-[state=active]:to-accent ' +
  'data-[state=selected]:from-[#f7d394] data-[state=selected]:to-accent ' +
  'data-[state=correct]:from-[#bfeedd] data-[state=correct]:to-good ' +
  'data-[state=wrong]:from-[#f8c8bc] data-[state=wrong]:to-bad ' +
  'data-[state=hint]:from-[#ddd5ff] data-[state=hint]:to-hint ' +
  'data-[state=scale]:from-[#fbf3df] data-[state=scale]:to-[#f3d79f] ' +
  'data-[state=chord]:from-[#fbf3df] data-[state=chord]:to-[#f3d79f] ' +
  'data-[state=root]:from-[#f7d394] data-[state=root]:to-accent'

const BLACK =
  'top-0 z-10 h-[62%] rounded-b-[5px] bg-gradient-to-b from-[#3a3a3a] to-[#111] shadow-[inset_0_-5px_0_#000,0_3px_5px_rgba(0,0,0,0.45)] ' +
  'data-[state=pressed]:from-[#7a5a22] data-[state=pressed]:to-[#b07a24] ' +
  'data-[state=active]:from-[#a87420] data-[state=active]:to-accent ' +
  'data-[state=selected]:from-[#a87420] data-[state=selected]:to-accent ' +
  'data-[state=correct]:from-[#17694f] data-[state=correct]:to-good ' +
  'data-[state=wrong]:from-[#86362a] data-[state=wrong]:to-bad ' +
  'data-[state=hint]:from-[#4f43a0] data-[state=hint]:to-hint ' +
  'data-[state=scale]:from-[#5a4320] data-[state=scale]:to-[#9c7330] ' +
  'data-[state=chord]:from-[#5a4320] data-[state=chord]:to-[#9c7330] ' +
  'data-[state=root]:from-[#a87420] data-[state=root]:to-accent'

export function PianoKey({ midi, black, left, width, state, marker, label, hotkey, onDown, onEnter, onLeave }: PianoKeyProps) {
  return (
    <button
      type="button"
      tabIndex={-1}
      data-midi={midi}
      data-state={state}
      aria-label={pitchName(fromMidi(midi))}
      className={`absolute flex flex-col items-center justify-end pb-2 transition-[background,transform,box-shadow] duration-150 ease-out outline-none ${black ? BLACK : WHITE}`}
      style={{ left: `${left}%`, width: `${width}%` }}
      onPointerDown={(e) => {
        e.preventDefault()
        ;(e.target as Element).releasePointerCapture?.(e.pointerId)
        onDown()
      }}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
    >
      {marker && (
        <span
          className={`mb-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
            black ? 'bg-paper text-ink' : 'bg-ink text-paper'
          }`}
        >
          {marker}
        </span>
      )}
      {label && <span className={`text-[10px] font-semibold ${black ? 'text-paper/80' : 'text-ink-soft'}`}>{label}</span>}
      {hotkey && (
        <span className={`mt-0.5 hidden text-[9px] uppercase lg:block ${black ? 'text-paper/40' : 'text-ink-soft/50'}`}>{hotkey}</span>
      )}
    </button>
  )
}
