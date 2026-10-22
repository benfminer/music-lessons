import { useEffect, useRef, useState } from 'react'

// Home row plays white keys, the row above plays black keys, like a DAW.
const KEYMAP = ['a', 'w', 's', 'e', 'd', 'f', 't', 'g', 'y', 'h', 'u', 'j', 'k', 'o', 'l', 'p', ';']

interface Options {
  enabled: boolean
  baseMidi: number
  min: number
  max: number
  onDown: (midi: number) => void
  onUp: (midi: number) => void
}

/** Lets the computer keyboard play the piano. Z / X shift the octave. */
export function useComputerKeys({ enabled, baseMidi, min, max, onDown, onUp }: Options) {
  const [octaveShift, setOctaveShift] = useState(0)
  const held = useRef(new Map<string, number>())
  const cb = useRef({ onDown, onUp })
  cb.current = { onDown, onUp }

  useEffect(() => {
    if (!enabled) return
    const typing = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      return t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable
    }
    const down = (e: KeyboardEvent) => {
      if (typing(e) || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      const k = e.key.toLowerCase()
      if (k === 'z') return setOctaveShift((s) => Math.max(s - 1, Math.floor((min - baseMidi) / 12)))
      if (k === 'x') return setOctaveShift((s) => Math.min(s + 1, Math.floor((max - baseMidi) / 12)))
      const i = KEYMAP.indexOf(k)
      if (i < 0) return
      const midi = baseMidi + octaveShift * 12 + i
      if (midi < min || midi > max) return
      held.current.set(k, midi)
      cb.current.onDown(midi)
    }
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      const midi = held.current.get(k)
      if (midi === undefined) return
      held.current.delete(k)
      cb.current.onUp(midi)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [enabled, baseMidi, octaveShift, min, max])

  return { octaveShift, keyFor: (midi: number) => KEYMAP[midi - baseMidi - octaveShift * 12] }
}
