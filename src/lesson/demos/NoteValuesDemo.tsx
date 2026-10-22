import { useState } from 'react'
import { usePlayer } from '../../audio/usePlayer'
import { BeatDots } from '../../components/BeatDots'
import { Staff } from '../../components/staff/Staff'
import { Button, Paper, Toggle } from '../../components/ui/controls'
import { PlayIcon, StopIcon } from '../../components/ui/icons'
import { pitch } from '../../theory/pitch'
import { beats, DURATION_NAMES, layout, type DurationValue } from '../../theory/rhythm'

const B4 = pitch('B', 4)
const ROWS: { value: DurationValue; count: number }[] = [
  { value: 'w', count: 1 },
  { value: 'h', count: 2 },
  { value: 'q', count: 4 },
  { value: '8', count: 8 },
]

/** Each row fills one 4-beat measure with a different note value. Play them against the same click. */
export function NoteValuesDemo() {
  const player = usePlayer()
  const [row, setRow] = useState<DurationValue | null>(null)
  const [slow, setSlow] = useState(false)

  const play = (value: DurationValue, count: number) => {
    setRow(value)
    const events = Array.from({ length: count }, (_, i) => ({ id: `${i}`, pitches: [B4], dur: { value } }))
    player.play({ items: layout(events).map((t) => ({ pitches: [B4], beat: t.startBeat, length: t.lengthBeats })), bpm: slow ? 50 : 72, click: true, countIn: 1 })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-5">
        <Toggle checked={slow} onChange={setSlow} label="Slow" />
        <BeatDots count={4} beat={player.beat} countIn />
      </div>
      {ROWS.map(({ value, count }) => {
        const active = player.playing && row === value
        return (
          <div key={value} className="grid items-center gap-3 md:grid-cols-[180px_1fr]">
            <div className="flex items-center gap-3">
              <Button size="sm" variant={active ? 'primary' : 'secondary'} onClick={() => (active ? player.stop() : play(value, count))} aria-label={`${active ? 'Stop' : 'Play'} ${DURATION_NAMES[value]}s`}>
                {active ? <StopIcon /> : <PlayIcon />}
              </Button>
              <div>
                <div className="font-semibold capitalize">{DURATION_NAMES[value]}s</div>
                <div className="text-xs text-soft">{beats({ value })} beat{beats({ value }) === 1 ? '' : 's'} each · {count} per measure</div>
              </div>
            </div>
            <Paper className="py-0">
              <Staff clef="treble" timeSig={[4, 4]} slotSpaces={3.4} minSpaces={40} maxScale={1.5}
                notes={Array.from({ length: count }, (_, i) => ({ id: `${value}${i}`, pitches: [B4], dur: { value }, state: active && player.activeIndex === i ? 'active' : undefined }))} />
            </Paper>
          </div>
        )
      })}
    </div>
  )
}
