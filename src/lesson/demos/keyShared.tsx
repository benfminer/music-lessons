import { useCallback } from 'react'
import { usePlayer } from '../../audio/usePlayer'
import { Segmented } from '../../components/ui/controls'
import { keyLabel, type KeyName } from '../../theory/keys'
import { parsePitch, toMidi, type Pitch } from '../../theory/pitch'
import { buildScale } from '../../theory/scales'
import type { KeyState } from '../../components/piano/Piano'

/** Major scale of a key, tonic in octave 4 (Ab and Bb stay readable on the treble staff). */
export const majorScale = (key: KeyName): Pitch[] => buildScale(parsePitch(`${key}4`), 'major')

/** Scale keys lit on the piano: black keys stand out, since those are the sharps and flats. */
export function scaleHighlights(notes: Pitch[]): Record<number, KeyState> {
  const h: Record<number, KeyState> = {}
  notes.forEach((p) => (h[toMidi(p)] = p.acc !== 0 ? 'active' : 'scale'))
  return h
}

/** Plays a scale up and back down. */
export function useScalePlayer() {
  const player = usePlayer()
  const playScale = useCallback(
    (notes: Pitch[]) => {
      const run = [...notes, ...notes.slice(0, -1).reverse()]
      player.play({ items: run.map((p, i) => ({ pitches: [p], beat: i * 0.5, length: 0.5 })), bpm: 112 })
    },
    [player],
  )
  return { ...player, playScale }
}

export interface KeyPickerProps {
  keys: KeyName[]
  value: KeyName
  onChange: (k: KeyName) => void
}

export function KeyPicker({ keys, value, onChange }: KeyPickerProps) {
  return <Segmented label="Key" value={value} onChange={onChange} options={keys.map((k) => ({ value: k, label: keyLabel(k) }))} />
}
