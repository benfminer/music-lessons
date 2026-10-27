import { useEffect, useState } from 'react'
import { getMidiReach, getMidiStatus, onMidiReach, onMidiStatus, type MidiReach } from '../../audio/midi'

/** The notes the USB keyboard can reach right now, or null when no keyboard is plugged in. */
export function useMidiReach(): MidiReach | null {
  const [connected, setConnected] = useState(getMidiStatus().kind === 'connected')
  const [reach, setReach] = useState(getMidiReach)
  useEffect(() => onMidiStatus((s) => setConnected(s.kind === 'connected')), [])
  useEffect(() => onMidiReach(setReach), [])
  return connected ? reach : null
}
