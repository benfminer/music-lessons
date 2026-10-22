import { useState } from 'react'
import { playNote } from '../audio/engine'
import { usePlayer } from '../audio/usePlayer'
import { Piano, type KeyState } from '../components/piano/Piano'
import { Staff } from '../components/staff/Staff'
import { Transport } from '../components/Transport'
import { Segmented, Toggle } from '../components/ui/controls'
import { useStore } from '../state/store'
import { pitchName, toMidi } from '../theory/pitch'
import { buildScale, SCALE_INFO, stepPattern, type ScaleType } from '../theory/scales'
import { InstrumentLayout } from './InstrumentLayout'
import { RootPicker } from './RootPicker'
import { pitchFromKey, RANGE } from './shared'

const TYPES: ScaleType[] = ['major', 'naturalMinor', 'harmonicMinor', 'majorPentatonic', 'minorPentatonic', 'chromatic']

export function ScaleTool() {
  const pg = useStore((s) => s.playground)
  const setPg = useStore((s) => s.setPlayground)
  const player = usePlayer()
  const [roundTrip, setRoundTrip] = useState(false)
  const [halfSpeed, setHalfSpeed] = useState(false)

  const octave = pg.clef === 'treble' ? 4 : 3
  const root = { ...pg.scaleRoot, octave }
  const notes = buildScale(root, pg.scaleType)
  const sequence = roundTrip ? [...notes, ...notes.slice(0, -1).reverse()] : notes
  const steps = stepPattern(notes)

  const highlights: Record<number, KeyState> = {}
  const markers: Record<number, string> = {}
  notes.forEach((p, i) => {
    highlights[toMidi(p)] = i === 0 || i === notes.length - 1 ? 'root' : 'scale'
    markers[toMidi(p)] = String(i + 1)
  })
  if (player.activeIndex !== null) highlights[toMidi(sequence[player.activeIndex])] = 'active'
  const activeStaffIndex = player.activeIndex === null ? null : player.activeIndex < notes.length ? player.activeIndex : sequence.length - 1 - player.activeIndex

  const play = () =>
    player.play({ items: sequence.map((p, i) => ({ pitches: [p], beat: i, length: 1 })), bpm: halfSpeed ? pg.tempo / 2 : pg.tempo })

  return (
    <InstrumentLayout
      top={
        <>
          <RootPicker value={pg.scaleRoot} onChange={(scaleRoot) => { player.stop(); setPg({ scaleRoot }) }} />
          <Segmented<ScaleType> label="Scale type" size="sm" value={pg.scaleType} onChange={(scaleType) => { player.stop(); setPg({ scaleType }) }}
            options={TYPES.map((t) => ({ value: t, label: SCALE_INFO[t].label }))} />
        </>
      }
      staff={
        <Staff
          clef={pg.clef}
          notes={notes.map((p, i) => ({ id: `${pitchName(p)}-${i}`, pitches: [p], dur: { value: 'q' }, state: activeStaffIndex === i ? 'active' : undefined, animate: true }))}
          showNames={pg.showNames}
          slotSpaces={pg.scaleType === 'chromatic' ? 3.2 : 4.6}
          onNoteClick={(n) => playNote(n.pitches[0])}
          ariaLabel={`${pitchName(root, false)} ${SCALE_INFO[pg.scaleType].label} scale`}
        />
      }
      caption={
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1 font-semibold text-ink" aria-label="Step pattern">
            {notes.map((p, i) => (
              <span key={i} className="flex items-center gap-1">
                <span className="rounded-md bg-ink/5 px-1.5 py-0.5">{pitchName(p, false)}</span>
                {i < steps.length && (
                  <span className={`rounded px-1 text-xs ${steps[i] === 'H' ? 'bg-hint/20 text-[#5a48c9]' : 'text-ink-soft'}`}>{steps[i]}</span>
                )}
              </span>
            ))}
          </div>
          <span>{SCALE_INFO[pg.scaleType].blurb} Click any key to start the scale there.</span>
        </div>
      }
      piano={
        <Piano {...RANGE[pg.clef]} highlights={highlights} markers={markers} computerKeys preferFlats={pg.scaleRoot.acc < 0}
          onPress={(m) => { player.stop(); setPg({ scaleRoot: pitchFromKey(m, pg.scaleRoot.acc < 0) }) }} />
      }
      bottom={
        <>
          <Transport playing={player.playing} onPlay={play} onStop={player.stop} tempo={pg.tempo} onTempo={(tempo) => setPg({ tempo })}
            halfSpeed={halfSpeed} onHalfSpeed={setHalfSpeed} playLabel="Play scale" />
          <Toggle checked={roundTrip} onChange={setRoundTrip} label="Up and back down" />
        </>
      }
    />
  )
}
