import { useEffect, useState } from 'react'
import { startMetronome, stopAll } from '../audio/engine'
import { useTapAlong } from '../audio/useTapAlong'
import { BeatDots } from '../components/BeatDots'
import { Staff } from '../components/staff/Staff'
import { TapFeedback } from '../components/TapFeedback'
import { Button, Paper, Segmented, Slider } from '../components/ui/controls'
import { PlayIcon, StopIcon, TrashIcon } from '../components/ui/icons'
import { useStore } from '../state/store'
import { pitch } from '../theory/pitch'
import { durationName, totalBeats, type DurationValue } from '../theory/rhythm'
import { DurationPicker } from './DurationPicker'

const MIDDLE = pitch('B', 4)

export function RhythmTool() {
  const pg = useStore((s) => s.playground)
  const setPg = useStore((s) => s.setPlayground)
  const unlock = useStore((s) => s.unlock)
  const tapper = useTapAlong()
  const [metroBeat, setMetroBeat] = useState<number | null>(null)
  const [dur, setDur] = useState<DurationValue>('q')
  const per = pg.beatsPerMeasure
  const filled = totalBeats(pg.rhythm)

  useEffect(() => () => stopAll(), [])
  useEffect(() => {
    if (tapper.result && tapper.result.hits === tapper.result.offsets.length && tapper.result.meanError < 40) unlock('steady-hands')
  }, [tapper.result, unlock])

  const toggleMetronome = () => {
    if (metroBeat !== null) {
      stopAll()
      setMetroBeat(null)
    } else {
      tapper.stop()
      startMetronome(pg.tempo, per, (b) => setMetroBeat(b))
    }
  }
  const add = (rest: boolean) => setPg({ rhythm: [...pg.rhythm, { id: `r${Date.now()}`, pitches: rest ? [] : [MIDDLE], dur: { value: dur } }] })

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-center gap-5 rounded-2xl border border-line bg-panel p-5">
        <h3 className="font-display text-lg">Metronome</h3>
        <Button variant={metroBeat !== null ? 'secondary' : 'primary'} onClick={toggleMetronome}>
          {metroBeat !== null ? <><StopIcon /> Stop</> : <><PlayIcon /> Start</>}
        </Button>
        <Slider label="Tempo" value={pg.tempo} min={40} max={200} onChange={(tempo) => setPg({ tempo })} format={(v) => `${v} bpm`} />
        <Segmented label="Beats per measure" size="sm" value={String(per)} onChange={(v) => { setPg({ beatsPerMeasure: Number(v) }); if (metroBeat !== null) { stopAll(); setMetroBeat(null) } }}
          options={[{ value: '2', label: '2/4' }, { value: '3', label: '3/4' }, { value: '4', label: '4/4' }]} />
        <BeatDots count={per} beat={metroBeat} />
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="mr-2 font-display text-lg">Rhythm builder</h3>
          <DurationPicker value={dur} onChange={setDur} options={['w', 'h', 'q', '8', '16']} />
          <Button size="sm" onClick={() => add(false)}>Add {durationName({ value: dur })}</Button>
          <Button size="sm" onClick={() => add(true)}>Add rest</Button>
          <Button size="sm" variant="ghost" disabled={!pg.rhythm.length} onClick={() => setPg({ rhythm: pg.rhythm.slice(0, -1) })}>Remove last</Button>
          <Button size="sm" variant="ghost" disabled={!pg.rhythm.length} onClick={() => setPg({ rhythm: [] })}><TrashIcon /> Clear</Button>
        </div>
        <Paper>
          <Staff clef="treble" timeSig={[per, 4]} slotSpaces={3.6}
            notes={pg.rhythm.map((n, i) => ({ ...n, state: tapper.activeIndex === i ? 'active' : undefined }))} />
          <div className="border-t border-ink/10 px-1 py-3 text-sm text-ink-soft">
            {filled} beat{filled === 1 ? '' : 's'} so far{filled % per !== 0 ? ` (${per - (filled % per)} more to fill the measure)` : ''}. Every note sits on the middle line here: only the timing matters.
          </div>
        </Paper>
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="primary" disabled={!pg.rhythm.length} onClick={() => (tapper.playing ? tapper.stop() : tapper.start(pg.rhythm, pg.tempo, per))}>
            {tapper.playing ? <><StopIcon /> Stop</> : <><PlayIcon /> Play and tap along</>}
          </Button>
          <BeatDots count={per} beat={tapper.beat} countIn />
          <button type="button" onPointerDown={tapper.tap} disabled={!tapper.playing}
            className="ml-auto h-14 w-40 rounded-2xl border-2 border-dashed border-line text-sm font-semibold text-soft active:bg-accent active:text-ink disabled:opacity-40">
            Tap here or press Space ({tapper.tapCount})
          </button>
        </div>
        {tapper.result && <TapFeedback {...tapper.result} />}
      </section>
    </div>
  )
}
