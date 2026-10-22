import { useEffect, useState } from 'react'
import { getMidiStatus, onMidiStatus } from '../../audio/midi'

/** Small reminder beside a "go on" button that you don't need the mouse. */
export function NextHint() {
  const [midi, setMidi] = useState(getMidiStatus().kind === 'connected')
  useEffect(() => onMidiStatus((s) => setMidi(s.kind === 'connected')), [])
  return (
    <span className="hidden self-center text-xs text-soft sm:inline" data-testid="next-hint">
      <kbd className="rounded-md bg-panel px-1.5 py-0.5 font-sans font-semibold text-text">Enter</kbd>
      {midi && <> or any <b className="text-text">pad</b></>}
    </span>
  )
}
