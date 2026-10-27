import { useCallback, useEffect, useRef, useState } from 'react'
import { attack, release } from '../../audio/engine'
import { fromMidi, isBlackKey, pitchName } from '../../theory/pitch'
import { PianoKey, type KeyState } from './PianoKey'
import { useComputerKeys } from './useComputerKeys'
import { useMidiInput } from './useMidiInput'
import { useMidiReach } from './useMidiReach'

export type { KeyState }

/** Where a press came from: the USB keyboard, or the screen / computer keys. */
export type PressSource = 'midi' | 'screen'

export interface PianoProps {
  /** lowest and highest MIDI notes shown (should be white keys) */
  from?: number
  to?: number
  highlights?: Record<number, KeyState>
  /** small marker text drawn on a key, e.g. scale degree or "R" for root */
  markers?: Record<number, string>
  labels?: 'none' | 'c' | 'all'
  /** play sound on press (default true) */
  sound?: boolean
  computerKeys?: boolean
  preferFlats?: boolean
  onPress?: (midi: number, source: PressSource) => void
  onRelease?: (midi: number) => void
  disabled?: boolean
}

export function Piano({
  from = 48,
  to = 84,
  highlights = {},
  markers = {},
  labels = 'c',
  sound = true,
  computerKeys = false,
  preferFlats = false,
  onPress,
  onRelease,
  disabled,
}: PianoProps) {
  const [pressed, setPressed] = useState<Set<number>>(new Set())
  const pressedRef = useRef(pressed)
  pressedRef.current = pressed
  const pointerDown = useRef(false)

  const down = useCallback(
    (midi: number, velocity = 0.8, source: PressSource = 'screen') => {
      // a disabled piano still makes sound, it just stops counting as an answer
      if (sound) attack(fromMidi(midi), velocity)
      if (disabled) return
      setPressed((s) => new Set(s).add(midi))
      onPress?.(midi, source)
    },
    [disabled, sound, onPress],
  )
  const up = useCallback(
    (midi: number) => {
      setPressed((s) => {
        if (!s.has(midi)) return s
        const n = new Set(s)
        n.delete(midi)
        return n
      })
      if (sound) release(fromMidi(midi))
      onRelease?.(midi)
    },
    [sound, onRelease],
  )

  const base = Math.max(from, Math.min(60, to - 16))
  const keys = useComputerKeys({ enabled: computerKeys && !disabled, baseMidi: base, min: from, max: to, onDown: down, onUp: up })

  useMidiInput((m, v) => down(m, v, 'midi'), up)
  const reach = useMidiReach()

  useEffect(() => {
    const stop = () => {
      pointerDown.current = false
      pressedRef.current.forEach((m) => up(m))
    }
    window.addEventListener('pointerup', stop)
    return () => window.removeEventListener('pointerup', stop)
  }, [up])

  const whites: number[] = []
  for (let m = from; m <= to; m++) if (!isBlackKey(m)) whites.push(m)
  const w = 100 / whites.length

  const all: { midi: number; left: number; black: boolean }[] = []
  for (let m = from; m <= to; m++) {
    const black = isBlackKey(m)
    const wi = whites.filter((x) => x < m).length
    all.push({ midi: m, black, left: black ? wi * w - w * 0.3 : wi * w })
  }

  // the stretch of this piano your USB keyboard covers right now (both ends are C, a white key)
  const leftOf = (m: number) => whites.filter((x) => x < m).length * w
  const band = reach && reach.high >= from && reach.low <= to ? { left: leftOf(Math.max(reach.low, from)), right: leftOf(Math.min(reach.high, to) + 1) } : null

  return (
    <div
      className="relative h-40 w-full select-none touch-none rounded-[22px] bg-[#151515] p-2 pt-3.5 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.45)] sm:h-52"
      role="group"
      aria-label="Piano keyboard"
    >
      {band && (
        <div
          data-testid="midi-reach"
          data-low={reach!.low}
          data-high={reach!.high}
          className="pointer-events-none absolute inset-x-2 top-0 h-3.5"
          title="The keys your keyboard can play right now. Use OCT - / OCT + on the keyboard to move it."
        >
          <div className="absolute top-1 h-1.5 rounded-full bg-accent transition-[left,width] duration-300" style={{ left: `${band.left}%`, width: `${band.right - band.left}%` }} />
        </div>
      )}
      <div className="relative h-full w-full">
        {band && (
          <>
            <div className="pointer-events-none absolute inset-y-0 left-0 z-20 bg-black/25 transition-[width] duration-300" style={{ width: `${band.left}%` }} />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-20 bg-black/25 transition-[width] duration-300" style={{ width: `${100 - band.right}%` }} />
          </>
        )}
        {all.map(({ midi, black, left }) => (
          <PianoKey
            key={midi}
            midi={midi}
            black={black}
            left={left}
            width={black ? w * 0.6 : w}
            state={pressed.has(midi) ? 'pressed' : highlights[midi]}
            marker={markers[midi]}
            label={labels === 'all' || (labels === 'c' && midi % 12 === 0) ? pitchName(fromMidi(midi, preferFlats)) : undefined}
            hotkey={computerKeys ? keys.keyFor(midi) : undefined}
            onDown={() => {
              pointerDown.current = true
              down(midi)
            }}
            onEnter={() => pointerDown.current && down(midi)}
            onLeave={() => pressed.has(midi) && up(midi)}
          />
        ))}
      </div>
    </div>
  )
}
