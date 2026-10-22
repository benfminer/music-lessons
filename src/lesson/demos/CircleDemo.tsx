import { useState } from 'react'
import { CircleOfFifths, type CircleFocus } from '../../components/circle/CircleOfFifths'
import { Piano } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Paper } from '../../components/ui/controls'
import { countFifth, countFourth, describeSignature, keyLabel, keySignature, nextOnCircle } from '../../theory/keys'
import { majorScale, scaleHighlights, useScalePlayer } from './keyShared'

export interface CircleDemoProps {
  focus: CircleFocus
}

const ORDER = {
  sharps: { order: 'F C G D A E B', mnemonic: 'Father Charles Goes Down And Ends Battle', trick: 'The last sharp is one half step below the key: last sharp C♯, key of D.' },
  flats: { order: 'B E A D G C F', mnemonic: 'BEAD, then G C F', trick: 'The second-to-last flat is the key: flats B♭ E♭ A♭, key of E♭. (F major, with one flat, you just remember.)' },
}

/** The wheel plus the key it's pointing at, on the staff and the piano. */
export function CircleDemo({ focus }: CircleDemoProps) {
  const [key, setKey] = useState(focus === 'sharps' ? 'G' : 'F')
  const player = useScalePlayer()
  const select = (k: string) => {
    setKey(k)
    player.playScale(majorScale(k))
  }
  const notes = majorScale(key)
  const sig = keySignature(key)
  const prev = nextOnCircle(key, focus === 'sharps' ? 'ccw' : 'cw')
  const fromPrev = focus === 'sharps' ? `Up a 5th from ${keyLabel(prev)}: ${countFifth(prev)}.` : `Up a 4th from ${keyLabel(prev)}: ${countFourth(prev)}.`
  const explain =
    key === 'C'
      ? 'C major is the top of the circle: no sharps, no flats.'
      : sig.type === (focus === 'sharps' ? 'sharp' : 'flat')
        ? `${fromPrev} One more ${sig.type} than ${keyLabel(prev)}.`
        : `That's on the ${sig.type} side of the circle. This lesson walks the ${focus} side.`

  return (
    <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,400px)_1fr]">
      <CircleOfFifths value={key} onSelect={select} focus={focus} />
      <div className="flex flex-col gap-4">
        <Paper>
          <div className="flex items-baseline justify-between gap-3 px-1 pt-3">
            <span className="font-display text-2xl">{keyLabel(key)} major</span>
            <span className="text-sm text-ink-soft" data-testid="circle-sig">{describeSignature(key)}</span>
          </div>
          <Staff clef="treble" keySig={key} minSpaces={22} notes={[{ id: key, pitches: [notes[0]], dur: { value: 'w' } }]} />
          <p className="border-t border-ink/10 px-1 py-3 text-sm text-ink-soft">
            {explain}
          </p>
        </Paper>
        <div className="rounded-[20px] bg-panel p-4 text-sm">
          <p><b>Order of {focus}:</b> {ORDER[focus].order} <span className="text-soft">({ORDER[focus].mnemonic})</span></p>
          <p className="mt-1 text-soft">{ORDER[focus].trick}</p>
        </div>
        <Piano from={60} to={84} highlights={scaleHighlights(notes)} preferFlats={sig.type === 'flat'} />
      </div>
    </div>
  )
}
