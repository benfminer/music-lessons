import { useState } from 'react'
import { Piano } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Paper, Segmented } from '../../components/ui/controls'
import { keyLabel, keySignature } from '../../theory/keys'
import { KeyPicker, majorScale, scaleHighlights } from './keyShared'

/** The same notes written two ways: every sharp spelled out, or once at the start as a key signature. */
export function KeySignatureDemo() {
  const [key, setKey] = useState('G')
  const [mode, setMode] = useState<'written' | 'signature'>('written')
  const scale = majorScale(key)
  // start three notes below the tonic, so in G major the F♯ shows up in two octaves
  const notes = [...scale.slice(4, 7).map((p) => ({ ...p, octave: p.octave - 1 })), ...scale]
  const sig = keySignature(key)
  const changed = sig.letters.map((l) => l + (sig.type === 'sharp' ? '♯' : '♭')).join(', ')

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <KeyPicker keys={['G', 'D', 'F', 'Bb']} value={key} onChange={setKey} />
        <Segmented label="How it's written" value={mode} onChange={setMode}
          options={[{ value: 'written', label: 'Every sharp or flat written' }, { value: 'signature', label: 'Key signature' }]} />
      </div>
      <Paper>
        <Staff clef="treble" keySig={mode === 'signature' ? key : undefined} minSpaces={40}
          notes={notes.map((p, i) => ({ id: `${key}${i}`, pitches: [p], dur: { value: 'q' }, state: sig.letters.includes(p.letter) ? 'hint' : undefined }))} />
        <p className="border-t border-ink/10 px-1 py-3 text-sm text-ink-soft">
          {mode === 'written'
            ? <>Every {changed} is marked, every time. Now flip to <b className="text-ink">Key signature</b>.</>
            : <>Same notes, same sound. The {sig.type} after the clef says: in {keyLabel(key)} major, <b className="text-ink">every {sig.letters.join(', ')} is played {changed}</b>, in every octave, until the music says otherwise.</>}
        </p>
      </Paper>
      <Piano from={55} to={84} highlights={scaleHighlights(notes)} preferFlats={sig.type === 'flat'} />
    </div>
  )
}
