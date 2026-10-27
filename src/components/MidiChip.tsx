import { useEffect, useRef, useState } from 'react'
import { autoConnectMidi, connectMidi, getMidiStatus, onMidiEvent, onMidiStatus, type MidiStatus } from '../audio/midi'
import { Button } from './ui/controls'

const LABEL: Record<MidiStatus['kind'], string> = {
  unsupported: 'Keyboard',
  idle: 'Connect keyboard',
  denied: 'Keyboard blocked',
  'no-device': 'No keyboard found',
  connected: 'Keyboard',
}

/** Header control for a USB MIDI keyboard: connect, see status, get setup tips. */
export function MidiChip() {
  const [status, setStatus] = useState<MidiStatus>(getMidiStatus())
  const [open, setOpen] = useState(false)
  const [flash, setFlash] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    const off = onMidiStatus(setStatus)
    autoConnectMidi()
    return off
  }, [])

  // the dot blinks with every note you play, so you can see the keyboard is talking to the app
  useEffect(
    () =>
      onMidiEvent((e) => {
        if (e.type !== 'on') return
        setFlash(true)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setFlash(false), 120)
      }),
    [],
  )

  const connected = status.kind === 'connected'
  const name = connected ? status.names[0] : null

  return (
    <div className="relative">
      <button
        type="button"
        data-testid="midi-chip"
        data-status={status.kind}
        onClick={() => (status.kind === 'idle' || status.kind === 'no-device' ? connectMidi().then(() => setOpen(true)) : setOpen((o) => !o))}
        className="flex h-8 items-center gap-2 rounded-full bg-panel px-3 text-xs font-semibold text-text transition hover:bg-panel-2"
      >
        <span className={`h-2 w-2 rounded-full transition ${connected ? (flash ? 'scale-150 bg-accent' : 'bg-good') : 'bg-soft/40'}`} />
        <span className="max-w-36 truncate">{name ?? LABEL[status.kind]}</span>
      </button>
      {open && (
        <div role="dialog" aria-label="Keyboard setup" className="absolute right-0 top-11 z-50 w-80 rounded-3xl bg-white p-5 text-sm shadow-[0_20px_60px_-15px_rgba(0,0,0,0.35)] animate-fade-up">
          <MidiHelp status={status} />
          <div className="mt-4 flex justify-end gap-2">
            {!connected && status.kind !== 'unsupported' && <Button size="sm" onClick={() => connectMidi()}>Try again</Button>}
            <Button size="sm" variant="primary" onClick={() => setOpen(false)}>Done</Button>
          </div>
        </div>
      )}
    </div>
  )
}

interface MidiHelpProps {
  status: MidiStatus
}

function MidiHelp({ status }: MidiHelpProps) {
  if (status.kind === 'connected')
    return (
      <>
        <p className="font-display text-lg">{status.names.join(', ')} connected</p>
        <p className="mt-2 text-soft">Play any key: it works everywhere the on-screen piano does, including answering questions. Pads and keys also count as taps in rhythm practice. The sustain pedal works too.</p>
        <p className="mt-2 text-soft"><b className="text-text">Tip for the MPK mini Play:</b> it has its own speaker. Turn its volume knob all the way down so you only hear the app's piano.</p>
        <p className="mt-2 text-soft"><b className="text-text">Octaves:</b> the orange bar over the on-screen piano shows which keys your keyboard reaches. It moves after you press OCT - or OCT + and play a note. With both OCT lights off, middle C is the white key in the center.</p>
      </>
    )
  if (status.kind === 'unsupported')
    return <p className="text-soft">This browser can't talk to USB keyboards. Open the app in <b className="text-text">Chrome</b> or <b className="text-text">Arc</b> instead (Safari doesn't support MIDI).</p>
  if (status.kind === 'denied')
    return <p className="text-soft">Keyboard access was blocked. Click the icon at the left of the address bar, allow MIDI devices, then try again.</p>
  return <p className="text-soft">Plug the keyboard in with its USB cable, wait a second, then press Try again. No drivers needed.</p>
}
