import { useEffect, useState } from 'react'
import { playChord } from '../audio/engine'
import { usePlayer } from '../audio/usePlayer'
import { Piano } from '../components/piano/Piano'
import { Staff } from '../components/staff/Staff'
import { Transport } from '../components/Transport'
import { Button, Segmented, Toggle } from '../components/ui/controls'
import { TrashIcon, UndoIcon } from '../components/ui/icons'
import { useStore } from '../state/store'
import { layout, type DurationValue } from '../theory/rhythm'
import { EXAMPLES } from './examples'
import { DurationPicker } from './DurationPicker'
import { InstrumentLayout } from './InstrumentLayout'
import { keyStates, pitchFromKey, RANGE } from './shared'
import { useMelodyEditor } from './useMelodyEditor'

export function MelodyTool() {
  const pg = useStore((s) => s.playground)
  const setPg = useStore((s) => s.setPlayground)
  const unlock = useStore((s) => s.unlock)
  const ed = useMelodyEditor(pg.melody, (melody) => setPg({ melody }))
  const player = usePlayer()
  const [dur, setDur] = useState<DurationValue>('q')
  const [dotted, setDotted] = useState(false)
  const [acc, setAcc] = useState(0)
  const [writeFromPiano, setWriteFromPiano] = useState(true)
  const [halfSpeed, setHalfSpeed] = useState(false)
  const [loop, setLoop] = useState(false)
  const [previewMidi, setPreviewMidi] = useState<number | null>(null)

  const duration = { value: dur, dotted }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'Backspace' || e.key === 'Delete') && (e.target as HTMLElement).tagName !== 'INPUT') {
        e.preventDefault()
        ed.removeSelectedOrLast()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const play = () => {
    if (pg.melody.length >= 8) unlock('first-melody')
    player.play({
      items: layout(pg.melody).map((t) => ({ pitches: t.event.pitches, beat: t.startBeat, length: t.lengthBeats })),
      bpm: halfSpeed ? pg.tempo / 2 : pg.tempo,
      loop,
    })
  }

  const active = player.activeIndex !== null ? pg.melody[player.activeIndex] : null
  const highlights = keyStates(active?.pitches ?? ed.selected?.pitches ?? [], active ? 'active' : 'selected')
  const pickDur = (d: DurationValue) => {
    setDur(d)
    if (ed.selected) ed.updateSelected({ dur: { value: d, dotted } })
  }
  const pickAcc = (a: number) => {
    setAcc(a)
    if (ed.selected) ed.updateSelected({ acc: a })
  }

  return (
    <InstrumentLayout
      top={
        <>
          <DurationPicker value={dur} onChange={pickDur} />
          <Toggle checked={dotted} onChange={(v) => { setDotted(v); if (ed.selected) ed.updateSelected({ dur: { value: dur, dotted: v } }) }} label="Dotted" />
          <Segmented label="Accidental" size="sm" value={String(acc)} onChange={(v) => pickAcc(Number(v))}
            options={[{ value: '-1', label: '♭ flat' }, { value: '0', label: '♮' }, { value: '1', label: '♯ sharp' }]} />
          <Button size="sm" onClick={() => ed.add([], duration, false)} title="Add a rest of the chosen length">Add rest</Button>
        </>
      }
      staff={
        <Staff
          clef={pg.clef}
          notes={pg.melody.map((n, i) => ({
            ...n,
            state: player.activeIndex === i ? 'active' : ed.selectedId === n.id ? 'selected' : undefined,
          }))}
          timeSig={[pg.beatsPerMeasure, 4]}
          showNames={pg.showNames}
          editable
          addAccidental={acc}
          preview={previewMidi !== null ? pitchFromKey(previewMidi, acc < 0) : null}
          onAdd={(p) => ed.add([p], duration)}
          onMove={ed.move}
          onNoteClick={(n) => { ed.select(ed.selectedId === n.id ? null : n.id); if (n.pitches.length) playChord(n.pitches, 1) }}
          ariaLabel="Melody staff. Click to add a note, drag a note to change it."
        />
      }
      caption={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            {ed.selected
              ? 'Note selected: drag it up or down, pick a new length or accidental, or press Delete.'
              : 'Click the staff to place a note, or play the piano to write. Drag notes to move them.'}
          </span>
          <span className="tabular-nums">{pg.melody.length} notes</span>
        </div>
      }
      piano={
        <Piano
          {...RANGE[pg.clef]}
          highlights={highlights}
          computerKeys
          preferFlats={acc < 0}
          onPress={(m) => (writeFromPiano ? ed.add([pitchFromKey(m, acc < 0)], duration, false) : setPreviewMidi(m))}
          onRelease={() => setPreviewMidi(null)}
        />
      }
      bottom={
        <>
          <Transport playing={player.playing} onPlay={play} onStop={player.stop} tempo={pg.tempo} onTempo={(tempo) => setPg({ tempo })}
            halfSpeed={halfSpeed} onHalfSpeed={setHalfSpeed} loop={loop} onLoop={setLoop} disabled={!pg.melody.length} />
          <Toggle checked={writeFromPiano} onChange={setWriteFromPiano} label="Piano writes notes" />
          <div className="ml-auto flex gap-2">
            <Button size="sm" variant="ghost" onClick={ed.undo} disabled={!ed.canUndo}><UndoIcon /> Undo</Button>
            <Button size="sm" variant="ghost" onClick={ed.clear} disabled={!pg.melody.length}><TrashIcon /> Clear</Button>
            <select aria-label="Load an example tune" className="h-8 rounded-lg border border-line bg-panel px-2 text-sm text-soft" value=""
              onChange={(e) => { const ex = EXAMPLES[Number(e.target.value)]; setPg({ clef: ex.clef }); ed.load(ex.notes) }}>
              <option value="" disabled>Load a tune…</option>
              {EXAMPLES.map((ex, i) => <option key={ex.name} value={i}>{ex.name}</option>)}
            </select>
          </div>
        </>
      }
    />
  )
}
