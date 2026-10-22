import { Button, Slider, Toggle } from './ui/controls'
import { LoopIcon, PlayIcon, StopIcon } from './ui/icons'

export interface TransportProps {
  playing: boolean
  onPlay: () => void
  onStop: () => void
  tempo: number
  onTempo: (bpm: number) => void
  halfSpeed?: boolean
  onHalfSpeed?: (v: boolean) => void
  loop?: boolean
  onLoop?: (v: boolean) => void
  disabled?: boolean
  playLabel?: string
}

/** Play / stop, tempo, slow-down and loop controls shared by every playable thing. */
export function Transport(p: TransportProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      {p.playing ? (
        <Button variant="primary" onClick={p.onStop} aria-label="Stop">
          <StopIcon /> Stop
        </Button>
      ) : (
        <Button variant="primary" onClick={p.onPlay} disabled={p.disabled} aria-label={p.playLabel ?? 'Play'}>
          <PlayIcon /> {p.playLabel ?? 'Play'}
        </Button>
      )}
      <Slider label="Tempo" value={p.tempo} min={40} max={180} onChange={p.onTempo} format={(v) => `${v} bpm`} />
      {p.onHalfSpeed && <Toggle checked={!!p.halfSpeed} onChange={p.onHalfSpeed} label="Half speed" />}
      {p.onLoop && (
        <button
          type="button"
          aria-pressed={!!p.loop}
          onClick={() => p.onLoop!(!p.loop)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm ${p.loop ? 'text-accent-ink' : 'text-soft hover:text-text'}`}
        >
          <LoopIcon /> Loop
        </button>
      )}
    </div>
  )
}
