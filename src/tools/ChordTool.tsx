import { useState } from 'react'
import { playChord, playNote } from '../audio/engine'
import { Piano, type KeyState } from '../components/piano/Piano'
import { Staff } from '../components/staff/Staff'
import { Button, Segmented } from '../components/ui/controls'
import { SpeakerIcon, TrashIcon } from '../components/ui/icons'
import { useStore } from '../state/store'
import { buildChord, CHORD_INFO, identifyChord, respellChord, INVERSION_NAMES, TONE_NAMES, type ChordQuality } from '../theory/chords'
import { toMidi, type Pitch } from '../theory/pitch'
import { InstrumentLayout } from './InstrumentLayout'
import { RootPicker } from './RootPicker'
import { clefFor, pitchFromKey, WIDE_RANGE } from './shared'

const QUALITIES: ChordQuality[] = ['major', 'minor', 'diminished', 'augmented', 'maj7', 'dom7', 'min7']

export function ChordTool() {
  const pg = useStore((s) => s.playground)
  const setPg = useStore((s) => s.setPlayground)
  const unlock = useStore((s) => s.unlock)
  const [root, setRoot] = useState<Pitch>(pg.chordNotes[0] ?? { letter: 'C', acc: 0, octave: 4 })
  const [quality, setQuality] = useState<ChordQuality>('major')
  const notes = respellChord([...pg.chordNotes].sort((a, b) => toMidi(a) - toMidi(b)))
  const setNotes = (chordNotes: Pitch[]) => {
    setPg({ chordNotes })
    if (identifyChord(chordNotes)) unlock('first-chord')
  }
  const id = identifyChord(notes)
  const clef = clefFor(notes)

  const toggle = (m: number) => {
    const exists = notes.find((p) => toMidi(p) === m)
    setNotes(exists ? notes.filter((p) => p !== exists) : [...notes, pitchFromKey(m, root.acc < 0)])
  }
  const build = (r: Pitch, q: ChordQuality) => {
    const chord = buildChord(r, q)
    setNotes(chord)
    playChord(chord)
  }
  const invert = () => {
    if (notes.length < 2) return
    const [low, ...rest] = notes
    const next = [...rest, { ...low, octave: low.octave + 1 }]
    setNotes(next)
    playChord(next)
  }

  // label each key with its job in the chord: R, 3, 5, 7
  const highlights: Record<number, KeyState> = {}
  const markers: Record<number, string> = {}
  const tones = id ? buildChord(id.root, id.quality) : []
  notes.forEach((p) => {
    const ti = tones.findIndex((t) => (toMidi(t) - toMidi(p)) % 12 === 0)
    highlights[toMidi(p)] = ti === 0 ? 'root' : 'chord'
    if (ti >= 0) markers[toMidi(p)] = ti === 0 ? 'R' : TONE_NAMES[ti].replace(/\D/g, '')
  })

  return (
    <InstrumentLayout
      top={
        <>
          <RootPicker value={root} onChange={(r) => { setRoot(r); build(r, quality) }} />
          <Segmented<ChordQuality> label="Chord quality" size="sm" value={quality} onChange={(q) => { setQuality(q); build(root, q) }}
            options={QUALITIES.map((q) => ({ value: q, label: CHORD_INFO[q].label }))} />
        </>
      }
      staff={
        <Staff clef={clef} minSpaces={22} showNames={pg.showNames}
          notes={notes.length ? [{ id: 'block', pitches: notes, dur: { value: 'w' }, label: id?.name }] : []}
          onNoteClick={(_n, pi) => playNote(notes[pi])}
          onMove={(_id, pi, p) => { setNotes(notes.map((x, i) => (i === pi ? p : x))); playNote(p) }}
          ariaLabel="Chord staff. Drag a note to change it." />
      }
      caption={
        id ? (
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-6">
            <span className="font-display text-2xl text-ink" data-testid="chord-name">{id.name}</span>
            <span>{INVERSION_NAMES[id.inversion]}. {CHORD_INFO[id.quality].sound} Built as {CHORD_INFO[id.quality].intervals.slice(1).join(' + ')} above the root.</span>
          </div>
        ) : (
          <span>{notes.length < 3 ? `Click keys to stack notes (${notes.length} so far). Three or more make a chord.` : "That stack isn't a standard chord yet. Try moving one note by a half step."}</span>
        )
      }
      piano={<Piano {...WIDE_RANGE} highlights={highlights} markers={markers} computerKeys onPress={toggle} />}
      bottom={
        <>
          <Button variant="primary" disabled={!notes.length} onClick={() => playChord(notes)}><SpeakerIcon /> Play chord</Button>
          <Button disabled={!notes.length} onClick={() => playChord(notes, 1.6, 0.28)}>Arpeggio</Button>
          <Button disabled={notes.length < 2} onClick={invert} title="Move the lowest note up an octave">Invert</Button>
          <Button variant="ghost" disabled={!notes.length} onClick={() => setNotes([])}><TrashIcon /> Clear</Button>
          <span className="text-sm text-soft">Click keys to add or remove notes. R = root.</span>
        </>
      }
    />
  )
}
