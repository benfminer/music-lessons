import { useState } from 'react'
import { Piano } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Button, Paper } from '../../components/ui/controls'
import { SpeakerIcon } from '../../components/ui/icons'
import { describeSignature, keyLabel } from '../../theory/keys'
import { pitchName } from '../../theory/pitch'
import { stepPattern } from '../../theory/scales'
import { KeyPicker, majorScale, scaleHighlights, useScalePlayer } from './keyShared'

/** Build the major scale on different roots and watch the step pattern force sharps or flats. */
export function KeyScaleDemo() {
  const [key, setKey] = useState('G')
  const notes = majorScale(key)
  const steps = stepPattern(notes)
  const player = useScalePlayer()
  const pick = (k: string) => {
    setKey(k)
    player.playScale(majorScale(k))
  }
  const black = notes.slice(0, 7).filter((p) => p.acc !== 0)
  // playback goes up then back down: map the sounding step to its note
  const ai = player.activeIndex
  const sounding = ai === null ? null : ai < notes.length ? ai : 2 * (notes.length - 1) - ai

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <KeyPicker keys={['C', 'G', 'D', 'F', 'Bb']} value={key} onChange={pick} />
        <Button size="sm" onClick={() => player.playScale(notes)}><SpeakerIcon /> Play</Button>
      </div>
      <Paper>
        <Staff clef="treble" showNames minSpaces={34}
          notes={notes.map((p, i) => ({ id: `${key}${i}`, pitches: [p], dur: { value: 'q' }, state: sounding === i ? 'active' : p.acc ? 'hint' : undefined }))} />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 px-1 py-3 text-sm">
          <span className="text-ink-soft">Steps: <b className="tracking-wider text-ink">{steps.join(' ')}</b></span>
          <span data-testid="key-needs">
            {black.length
              ? <>To keep that pattern, {keyLabel(key)} major needs <b>{black.map((p) => pitchName(p, false)).join(' and ')}</b>.</>
              : <>{keyLabel(key)} major fits the pattern with white keys only: {describeSignature(key)}.</>}
          </span>
        </div>
      </Paper>
      <Piano from={60} to={84} highlights={scaleHighlights(notes)} preferFlats={key.includes('b') || key === 'F'} />
    </div>
  )
}
