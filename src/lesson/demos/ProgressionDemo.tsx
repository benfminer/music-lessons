import { useState } from 'react'
import { usePlayer } from '../../audio/usePlayer'
import { Piano } from '../../components/piano/Piano'
import { Button, Segmented, Toggle } from '../../components/ui/controls'
import { PlayIcon, StopIcon } from '../../components/ui/icons'
import { CADENCE_INFO, cadenceType, COMPOSE_KEYS, NUMERALS, progressionChords, PROGRESSIONS, soundsFinished, type Numeral } from '../../theory/harmony'
import type { KeyName } from '../../theory/keys'
import { chordHighlights } from './composeShared'
import { KeyPicker } from './keyShared'

const BEATS_PER_CHORD = 2

/** Loop a progression, swap any chord, and hear whether the ending lands. */
export function ProgressionDemo() {
  const [key, setKey] = useState<KeyName>('C')
  const [preset, setPreset] = useState(PROGRESSIONS[0].id)
  const [numerals, setNumerals] = useState<Numeral[]>(PROGRESSIONS[0].numerals)
  const [loop, setLoop] = useState(false)
  const player = usePlayer()
  const chords = progressionChords(key, numerals)
  const cadence = cadenceType(numerals)
  const finished = soundsFinished(numerals)
  const active = player.activeIndex

  const play = (ns = numerals, k = key) =>
    player.play({ items: progressionChords(k, ns).map((c, i) => ({ pitches: c.notes, beat: i * BEATS_PER_CHORD, length: BEATS_PER_CHORD })), bpm: 96, loop })
  const choosePreset = (id: string) => {
    const p = PROGRESSIONS.find((x) => x.id === id)!
    setPreset(id)
    setNumerals(p.numerals)
    play(p.numerals)
  }
  const swap = (i: number, n: Numeral) => {
    const next = numerals.map((x, j) => (j === i ? n : x))
    setNumerals(next)
    setPreset('')
    play(next)
  }
  const blurb = PROGRESSIONS.find((p) => p.id === preset)?.blurb

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <KeyPicker keys={COMPOSE_KEYS} value={key} onChange={(k) => { setKey(k); play(numerals, k) }} />
        <Segmented label="Progression" size="sm" value={preset} onChange={choosePreset} options={PROGRESSIONS.map((p) => ({ value: p.id, label: p.label }))} />
      </div>
      {blurb && <p className="text-sm text-soft">{blurb}</p>}
      <div className="flex flex-wrap gap-2">
        {chords.map((c, i) => (
          <label key={i} className={`flex flex-col items-center gap-1 rounded-2xl border px-4 py-3 transition ${active === i ? 'border-accent bg-accent/15' : 'border-line bg-panel'}`}>
            <span className="text-lg font-semibold">{c.symbol}</span>
            <select aria-label={`Chord ${i + 1}`} value={numerals[i]} onChange={(e) => swap(i, e.target.value as Numeral)}
              className="rounded-lg border border-line bg-bg px-2 py-1 font-display text-lg">
              {NUMERALS.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {player.playing
          ? <Button variant="primary" onClick={player.stop}><StopIcon /> Stop</Button>
          : <Button variant="primary" onClick={() => play()}><PlayIcon /> Play</Button>}
        <Toggle checked={loop} onChange={setLoop} label="Loop" />
      </div>
      <p className={`rounded-2xl p-3 text-sm ${finished ? 'bg-good/10 text-good' : 'bg-hint/10 text-hint'}`} aria-live="polite" data-testid="cadence-readout">
        <strong>{finished ? 'Sounds finished' : 'Sounds like a question'} ({CADENCE_INFO[cadence].label}).</strong> {CADENCE_INFO[cadence].text}
      </p>
      <Piano from={48} to={72} highlights={chordHighlights(active !== null ? chords[active] : undefined)} />
    </div>
  )
}
