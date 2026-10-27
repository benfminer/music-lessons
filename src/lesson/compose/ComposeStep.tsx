import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Piano } from '../../components/piano/Piano'
import { Staff } from '../../components/staff/Staff'
import { Button, Segmented } from '../../components/ui/controls'
import { ArrowIcon, PlayIcon, StopIcon, TrashIcon, UndoIcon } from '../../components/ui/icons'
import { NextHint } from '../../components/ui/NextHint'
import { useNextKey } from '../../components/ui/useNextKey'
import type { Step } from '../../content/types'
import { useStore } from '../../state/store'
import { fillsBars, reviewMelody } from '../../theory/composeCheck'
import { COMPOSE_PROGRESSIONS, progressionChords } from '../../theory/harmony'
import { applyKey, keySignature, type KeyName } from '../../theory/keys'
import { totalBeats, type DurationValue, type NoteEvent } from '../../theory/rhythm'
import { DurationPicker } from '../../tools/DurationPicker'
import { InstrumentLayout } from '../../tools/InstrumentLayout'
import { keyStates, pitchFromKey, RANGE } from '../../tools/shared'
import { useMelodyEditor } from '../../tools/useMelodyEditor'
import { KeyPicker } from '../demos/keyShared'
import { barLabels, useBackingPlayer } from '../demos/composeShared'
import { ComposeFeedback } from './ComposeFeedback'
import { chordToneKeys, transposeMelody } from './composeHelpers'

export interface ComposeStepProps {
  step: Extract<Step, { kind: 'compose' }>
  onDone: () => void
}

const BPM = 90

export function ComposeStep({ step, onDone }: ComposeStepProps) {
  const [key, setKey] = useState<KeyName>(step.keys[0])
  const [progId, setProgId] = useState(COMPOSE_PROGRESSIONS[0].id)
  const [melody, setMelody] = useState<NoteEvent[]>([])
  const [dur, setDur] = useState<DurationValue>('q')
  const [showFeedback, setShowFeedback] = useState(false)
  const ed = useMelodyEditor(melody, setMelody)
  const player = useBackingPlayer()
  const navigate = useNavigate()
  const setPg = useStore((s) => s.setPlayground)
  const unlock = useStore((s) => s.unlock)
  const playgroundHasMelody = useStore((s) => s.playground.melody.length > 0)

  const prog = COMPOSE_PROGRESSIONS.find((p) => p.id === progId)!
  const chords = progressionChords(key, prog.numerals)
  const filled = fillsBars(melody, chords.length)
  const written = totalBeats(melody)
  const bar = Math.min(Math.floor(written / 4), chords.length - 1)
  const preferFlats = keySignature(key).type === 'flat'
  const duration = { value: dur }

  const finish = (toPlayground: boolean) => {
    player.stop()
    unlock('first-composition')
    if (toPlayground) setPg({ melody, clef: 'treble', tool: 'melody' })
    onDone()
    if (toPlayground) navigate('/playground')
  }
  useNextKey(filled ? () => finish(false) : null)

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

  const changeKey = (k: KeyName) => {
    if (melody.length) ed.load(transposeMelody(melody, key, k))
    setKey(k)
  }
  const highlights = chordToneKeys(player.activeBar !== null ? chords[player.activeBar] : chords[bar], RANGE.treble)
  keyStates(player.activeNote !== null ? melody[player.activeNote]?.pitches ?? [] : ed.selected?.pitches ?? [], player.activeNote !== null ? 'active' : 'selected', highlights)

  return (
    <div className="flex flex-col gap-5">
      <p className="max-w-3xl text-soft">{step.text}</p>
      <InstrumentLayout
        top={
          <>
            <KeyPicker keys={step.keys} value={key} onChange={changeKey} />
            <Segmented label="Chords" size="sm" value={progId} onChange={setProgId}
              options={COMPOSE_PROGRESSIONS.map((p) => ({ value: p.id, label: p.label, title: p.numerals.join(' ') }))} />
            <DurationPicker value={dur} onChange={(d) => { setDur(d); if (ed.selected) ed.updateSelected({ dur: { value: d } }) }} />
            <Button size="sm" onClick={() => ed.add([], duration, false)}>Add rest</Button>
          </>
        }
        staff={
          <Staff clef="treble" keySig={key} timeSig={[4, 4]} editable slotSpaces={3.4}
            notes={melody.map((n, i) => ({ ...n, state: player.activeNote === i ? 'active' : ed.selectedId === n.id ? 'selected' : undefined }))}
            chordLabels={barLabels(chords)} activeBar={player.activeBar}
            onAdd={(p) => ed.add([applyKey(p, key)], duration)}
            onMove={(id, i, p) => ed.move(id, i, applyKey(p, key))}
            onNoteClick={(n) => ed.select(ed.selectedId === n.id ? null : n.id)}
            ariaLabel="Your melody. Click the staff to add a note, drag a note to change it." />
        }
        caption={
          <div className="flex flex-wrap items-center justify-between gap-2" data-testid="compose-status">
            <span>{filled ? 'All bars filled. Listen back, check the feedback, then finish.' : `Bar ${bar + 1} of ${chords.length}: the chord is ${chords[bar].symbol} (${chords[bar].numeral}). Its notes are lit on the keyboard.`}</span>
            <span className="tabular-nums">{Math.min(written, chords.length * 4)} / {chords.length * 4} beats</span>
          </div>
        }
        piano={<Piano {...RANGE.treble} highlights={highlights} computerKeys preferFlats={preferFlats} onPress={(m) => ed.add([pitchFromKey(m, preferFlats)], duration, false)} />}
        bottom={
          <>
            {player.playing
              ? <Button variant="primary" onClick={player.stop}><StopIcon /> Stop</Button>
              : <Button variant="primary" onClick={() => player.play(melody, chords, { bpm: BPM })}><PlayIcon /> {melody.length ? 'Play with chords' : 'Hear the chords'}</Button>}
            <Button onClick={() => setShowFeedback(true)} disabled={!melody.length}>Get feedback</Button>
            <div className="ml-auto flex gap-2">
              <Button size="sm" variant="ghost" onClick={ed.undo} disabled={!ed.canUndo}><UndoIcon /> Undo</Button>
              <Button size="sm" variant="ghost" onClick={ed.clear} disabled={!melody.length}><TrashIcon /> Clear</Button>
            </div>
          </>
        }
      />
      {showFeedback && <ComposeFeedback comments={reviewMelody(melody, { key, chords })} />}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {filled && <NextHint />}
        <Button onClick={() => finish(true)} disabled={!filled}
          title={playgroundHasMelody ? 'Replaces the melody currently in the Playground' : undefined}>
          Finish and open in Playground
        </Button>
        <Button variant="primary" onClick={() => finish(false)} disabled={!filled}>Finish <ArrowIcon /></Button>
      </div>
    </div>
  )
}
