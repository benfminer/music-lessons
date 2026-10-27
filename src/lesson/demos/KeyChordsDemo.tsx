import { useState } from 'react'
import { playChord } from '../../audio/engine'
import { Piano } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Paper } from '../../components/ui/controls'
import { COMPOSE_KEYS, diatonicTriads, NUMERAL_ROLE, type KeyChord } from '../../theory/harmony'
import { keyLabel, type KeyName } from '../../theory/keys'
import { pitchClassName, type Pitch } from '../../theory/pitch'
import { chordHighlights } from './composeShared'
import { KeyPicker } from './keyShared'

const up = (p: Pitch): Pitch => ({ ...p, octave: p.octave + 1 })
const HOME_TEAM = ['I', 'IV', 'V']

/** The seven chords of a key, stacked from its own scale. */
export function KeyChordsDemo() {
  const [key, setKey] = useState<KeyName>('C')
  const [sel, setSel] = useState(0)
  const chords = diatonicTriads(key)
  const chord = chords[sel]
  const pick = (i: number, c: KeyChord) => {
    setSel(i)
    playChord(c.notes)
  }

  return (
    <div className="flex flex-col gap-4">
      <KeyPicker keys={COMPOSE_KEYS} value={key} onChange={(k) => { setKey(k); setSel(0); playChord(diatonicTriads(k)[0].notes) }} />
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7" role="group" aria-label="Chords in the key">
        {chords.map((c, i) => (
          <button key={c.numeral} type="button" onClick={() => pick(i, c)} data-testid={`key-chord-${c.numeral}`}
            className={`flex flex-col items-center rounded-2xl border px-2 py-3 transition active:scale-95 ${sel === i ? 'border-accent bg-accent/15' : 'border-line bg-panel hover:bg-panel-2'} ${HOME_TEAM.includes(c.numeral) ? 'ring-1 ring-good/40' : ''}`}>
            <span className="font-display text-2xl">{c.numeral}</span>
            <span className="text-sm font-semibold">{c.symbol}</span>
            <span className="text-xs text-soft">{c.notes.map((n) => pitchClassName(n)).join(' ')}</span>
          </button>
        ))}
      </div>
      <p className="text-soft" aria-live="polite">
        <strong className="text-text">{chord.numeral} in {keyLabel(key)} major is {chord.name}</strong>: {NUMERAL_ROLE[chord.numeral]}.
        {' '}Big Roman numerals are major chords, small ones are minor, and ° means diminished. The green-ringed I, IV and V are the home team: the only major chords in the key.
      </p>
      <Paper>
        <Staff clef="treble" keySig={key} minSpaces={30}
          notes={chords.map((c, i) => ({ id: c.numeral, pitches: c.notes.map(up), state: i === sel ? 'active' : undefined, label: c.numeral }))}
          showNames onNoteClick={(n) => { const i = chords.findIndex((c) => c.numeral === n.id); pick(i, chords[i]) }}
          ariaLabel="The seven chords of the key on the staff" />
      </Paper>
      <Piano from={48} to={72} highlights={chordHighlights(chord)} />
    </div>
  )
}
