import { useCallback, useEffect, useRef, useState } from 'react'
import { attack, release } from '../../audio/engine'
import { fromMidi, isBlackKey, pitchName } from '../../theory/pitch'
import { PianoKey, type KeyState } from './PianoKey'
import { useComputerKeys } from './useComputerKeys'
import { useMidiInput } from './useMidiInput'

export type { KeyState }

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
  onPress?: (midi: number) => void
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
    (midi: number, velocity = 0.8) => {
      // a disabled piano still makes sound, it just stops counting as an answer
      if (sound) attack(fromMidi(midi), velocity)
      if (disabled) return
      setPressed((s) => new Set(s).add(midi))
      onPress?.(midi)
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

  useMidiInput(down, up)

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

  return (
    <div
      className="relative h-40 w-full select-none touch-none rounded-[22px] bg-[#151515] p-2 pt-3.5 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.45)] sm:h-52"
      role="group"
      aria-label="Piano keyboard"
    >
      <div className="relative h-full w-full">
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
