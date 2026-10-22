import { useState } from 'react'
import { playNote } from '../audio/engine'
import type { Pitch } from '../theory/pitch'
import type { Duration, NoteEvent } from '../theory/rhythm'

let nextId = 1
const newId = () => `n${Date.now().toString(36)}${nextId++}`

/** All melody edits go through here so undo, selection and sound stay consistent. */
export function useMelodyEditor(melody: NoteEvent[], setMelody: (m: NoteEvent[]) => void) {
  const [history, setHistory] = useState<NoteEvent[][]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const commit = (next: NoteEvent[]) => {
    setHistory((h) => [...h.slice(-49), melody])
    setMelody(next)
  }

  const selected = melody.find((n) => n.id === selectedId) ?? null

  return {
    selectedId,
    selected,
    select: (id: string | null) => setSelectedId(id),
    canUndo: history.length > 0,

    add(pitches: Pitch[], dur: Duration, sound = true) {
      commit([...melody, { id: newId(), pitches, dur }])
      if (sound && pitches[0]) playNote(pitches[0])
    },
    move(id: string, pitchIndex: number, p: Pitch) {
      commit(melody.map((n) => (n.id === id ? { ...n, pitches: n.pitches.map((x, i) => (i === pitchIndex ? p : x)) } : n)))
      setSelectedId(id)
      playNote(p)
    },
    /** change the selected note's duration or accidental */
    updateSelected(patch: { dur?: Duration; acc?: number }) {
      if (!selected) return
      commit(
        melody.map((n) =>
          n.id !== selected.id
            ? n
            : { ...n, dur: patch.dur ?? n.dur, pitches: patch.acc === undefined ? n.pitches : n.pitches.map((p) => ({ ...p, acc: patch.acc! })) },
        ),
      )
      const p = selected.pitches[0]
      if (p && patch.acc !== undefined) playNote({ ...p, acc: patch.acc })
    },
    removeSelectedOrLast() {
      if (!melody.length) return
      const id = selectedId ?? melody[melody.length - 1].id
      commit(melody.filter((n) => n.id !== id))
      setSelectedId(null)
    },
    clear() {
      if (melody.length) commit([])
      setSelectedId(null)
    },
    undo() {
      if (!history.length) return
      setMelody(history[history.length - 1])
      setHistory((h) => h.slice(0, -1))
      setSelectedId(null)
    },
    load(events: Omit<NoteEvent, 'id'>[]) {
      commit(events.map((e) => ({ ...e, id: newId() })))
      setSelectedId(null)
    },
  }
}
