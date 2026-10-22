import { useEffect, useRef } from 'react'
import { claimMidi } from '../../audio/midi'

/** While this piano is on screen, notes from a USB keyboard press its keys. */
export function useMidiInput(down: (midi: number, velocity: number) => void, up: (midi: number) => void) {
  const cb = useRef({ down, up })
  useEffect(() => {
    cb.current = { down, up }
  })
  useEffect(() => claimMidi({ down: (n, v) => cb.current.down(n, v), up: (n) => cb.current.up(n) }), [])
}
