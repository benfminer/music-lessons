import { playChord, playNote } from '../audio/engine'
import { Piano, type KeyState } from '../components/piano/Piano'
import { Staff } from '../components/staff/Staff'
import { Button } from '../components/ui/controls'
import { SpeakerIcon } from '../components/ui/icons'
import { useStore } from '../state/store'
import { explainInterval, INTERVAL_SOUNDS, intervalBetween, transpose } from '../theory/intervals'
import { fromMidi, isBlackKey, pitchName, toMidi, type Pitch } from '../theory/pitch'
import { InstrumentLayout } from './InstrumentLayout'
import { pitchFromKey, RANGE } from './shared'

const PRESETS = ['m2', 'M2', 'm3', 'M3', 'P4', 'A4', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8']

export function IntervalTool() {
  const pg = useStore((s) => s.playground)
  const setPg = useStore((s) => s.setPlayground)
  const notes = pg.intervalNotes
  const setNotes = (intervalNotes: Pitch[]) => setPg({ intervalNotes })
  const complete = notes.length === 2
  const iv = complete ? intervalBetween(notes[0], notes[1]) : null
  const [lo, hi] = complete ? [...notes].sort((a, b) => toMidi(a) - toMidi(b)) : [notes[0], undefined]

  const pick = (m: number) => {
    const p = pitchFromKey(m)
    if (complete) setNotes([p])
    else {
      setNotes([notes[0], p])
      setTimeout(() => playChord([notes[0], p], 1.4), 450)
    }
  }

  const respell = () => {
    const i = notes.findIndex((p) => isBlackKey(toMidi(p)) && p === hi)
    if (i < 0) return
    const flipped = fromMidi(toMidi(notes[i]), notes[i].acc > 0)
    setNotes(notes.map((p, j) => (j === i ? flipped : p)))
  }

  const highlights: Record<number, KeyState> = {}
  const markers: Record<number, string> = {}
  if (lo && hi) for (let m = toMidi(lo) + 1; m < toMidi(hi); m++) markers[m] = String(m - toMidi(lo))
  if (lo && hi && iv && iv.semitones > 0) markers[toMidi(hi)] = String(iv.semitones)
  notes.forEach((p) => (highlights[toMidi(p)] = 'selected'))

  const staffNotes = notes.map((p, i) => ({ id: `n${i}`, pitches: [p], dur: { value: 'w' as const } }))
  if (complete) staffNotes.push({ id: 'together', pitches: notes, dur: { value: 'w' } })

  return (
    <InstrumentLayout
      top={
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm text-soft">From {notes[0] ? pitchName(notes[0]) : '…'}, jump to:</span>
          {PRESETS.map((s) => (
            <Button key={s} size="sm" variant="ghost" className="px-2" onClick={() => { const up = transpose(notes[0], s); setNotes([notes[0], up]); playChord([notes[0], up], 1.4, 0.45) }}>
              {s === 'A4' ? 'TT' : s}
            </Button>
          ))}
        </div>
      }
      staff={
        <Staff clef={pg.clef} notes={staffNotes} showNames={pg.showNames} minSpaces={22}
          onNoteClick={(n) => (n.id === 'together' ? playChord(n.pitches) : playNote(n.pitches[0]))}
          onMove={(id, _pi, p) => { if (id === 'together') return; const i = Number(id.slice(1)); setNotes(notes.map((x, j) => (j === i ? p : x))); playNote(p) }}
          ariaLabel="Interval staff. The two notes, then both together. Drag a note to change it." />
      }
      caption={
        iv ? (
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-6">
            <div className="shrink-0">
              <div className="font-display text-2xl text-ink" data-testid="interval-name">{iv.name}</div>
              <div className="text-xs">{iv.semitones} half steps · {iv.short}</div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-ink">{explainInterval(notes[0], notes[1])}</span>
              <span className="italic">{INTERVAL_SOUNDS[iv.short] ?? ''}</span>
            </div>
          </div>
        ) : (
          <span>Now click a second key. The numbers on the keys will count the half steps between them.</span>
        )
      }
      piano={<Piano {...RANGE[pg.clef]} highlights={highlights} markers={markers} sound computerKeys onPress={pick} />}
      bottom={
        <>
          <Button variant="primary" disabled={!complete} onClick={() => playChord(notes, 1.2, 0.6)}><SpeakerIcon /> One after the other</Button>
          <Button disabled={!complete} onClick={() => playChord(notes, 2)}><SpeakerIcon /> Together</Button>
          {hi && isBlackKey(toMidi(hi)) && (
            <Button variant="ghost" onClick={respell}>Spell {pitchName(hi, false)} as {pitchName(fromMidi(toMidi(hi), hi.acc > 0), false)}</Button>
          )}
          <span className="text-sm text-soft">Click two keys, or drag the notes on the staff.</span>
        </>
      }
    />
  )
}
