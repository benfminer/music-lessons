import { useRef, useState } from 'react'
import { usePlayer } from '../../audio/usePlayer'
import { BeatDots } from '../../components/BeatDots'
import { Staff } from '../../components/staff/Staff'
import { Transport } from '../../components/Transport'
import { Paper } from '../../components/ui/controls'
import { pitch } from '../../theory/pitch'

const B4 = pitch('B', 4)
const BAR = Array.from({ length: 8 }, (_, i) => ({ id: `b${i}`, pitches: [B4], dur: { value: 'q' as const } }))

/** A steady beat you can speed up and slow down, plus a tap pad that measures your own tempo. */
export function BeatDemo() {
  const player = usePlayer()
  const [tempo, setTempo] = useState(80)
  const [taps, setTaps] = useState<number[]>([])
  const last = useRef(0)

  const tap = () => {
    const now = performance.now()
    // a pause of 2s starts a fresh measurement
    const next = now - last.current > 2000 ? [now] : [...taps, now].slice(-8)
    last.current = now
    setTaps(next)
  }
  const gaps = taps.slice(1).map((t, i) => t - taps[i])
  const avg = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0
  const spread = gaps.length > 1 ? Math.max(...gaps) - Math.min(...gaps) : 0
  const yourBpm = avg ? Math.round(60000 / avg) : null

  return (
    <div className="flex flex-col gap-5">
      <Paper>
        <Staff clef="treble" timeSig={[4, 4]} slotSpaces={4.4} notes={BAR.map((n, i) => ({ ...n, state: player.activeIndex === i ? 'active' : undefined }))} />
      </Paper>
      <div className="flex flex-wrap items-center gap-6">
        <Transport playing={player.playing} tempo={tempo} onTempo={setTempo} onStop={player.stop}
          onPlay={() => player.play({ items: BAR.map((_, i) => ({ pitches: [B4], beat: i, length: 1 })), bpm: tempo, click: true, loop: true })} />
        <BeatDots count={4} beat={player.beat} />
      </div>
      <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-line bg-panel p-4">
        <button type="button" onPointerDown={tap} className="h-20 w-36 rounded-2xl bg-panel-2 text-lg font-semibold ring-1 ring-line transition active:scale-95 active:bg-accent active:text-ink">
          Tap
        </button>
        <div aria-live="polite">
          {yourBpm ? (
            <>
              <div className="font-display text-3xl tabular-nums" data-testid="your-bpm">{yourBpm} bpm</div>
              <div className="text-sm text-soft">
                {gaps.length < 3 ? 'Keep tapping…' : spread < 60 ? 'Very steady. That is a solid pulse.' : 'A bit uneven. Try to make every gap the same.'}
              </div>
            </>
          ) : (
            <div className="text-sm text-soft">Tap a steady beat (4 or more taps) and we'll measure your tempo.</div>
          )}
        </div>
      </div>
    </div>
  )
}
