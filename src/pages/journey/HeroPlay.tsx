import { useState } from 'react'
import { Piano } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Paper } from '../../components/ui/controls'
import { fromMidi, pitchName, toMidi, type Pitch } from '../../theory/pitch'
import { describePosition, staffPosition } from '../../theory/staff'
import { clefFor } from '../../tools/shared'

interface Played {
  id: number
  p: Pitch
}

let n = 0

/** The first thing on the page: play anything (mouse, computer keys or a USB keyboard) and watch it get written down. */
export function HeroPlay() {
  const [played, setPlayed] = useState<Played[]>([])
  const last = played[played.length - 1]
  const recent = played.slice(-12)
  const clef = clefFor(recent.map((x) => x.p))

  return (
    <div className="flex flex-col gap-4">
      <Paper className="relative">
        <Staff clef={clef} showNames slotSpaces={3.6} minSpaces={52} maxScale={1.9}
          notes={recent.map((x, i) => ({ id: String(x.id), pitches: [x.p], dur: { value: 'q' }, animate: true, state: i === recent.length - 1 ? 'active' : undefined }))} />
        <div className="flex min-h-12 items-center justify-between gap-3 border-t border-ink/8 px-1 py-3 text-sm" aria-live="polite">
          {last ? (
            <span>
              <b className="mr-2 font-display text-lg">{pitchName(last.p)}</b>
              <span className="text-ink-soft">sits on the {describePosition(staffPosition(last.p, clef))} of the {clef} staff.</span>
            </span>
          ) : (
            <span className="text-ink-soft">Play anything: click the keys, use your computer keyboard (A S D F…), or a USB keyboard. Every note gets written down.</span>
          )}
          {played.length > 0 && (
            <button type="button" onClick={() => setPlayed([])} className="shrink-0 text-ink-soft underline-offset-4 hover:text-ink hover:underline">Clear</button>
          )}
        </div>
      </Paper>
      <Piano from={48} to={84} computerKeys labels="c"
        highlights={last ? { [toMidi(last.p)]: 'active' } : {}}
        onPress={(m) => setPlayed((xs) => [...xs.slice(-40), { id: ++n, p: fromMidi(m) }])} />
    </div>
  )
}
