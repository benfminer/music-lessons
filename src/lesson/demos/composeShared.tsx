import { useCallback, useState } from 'react'
import { usePlayer } from '../../audio/usePlayer'
import type { SeqItem } from '../../audio/engine'
import type { KeyState } from '../../components/piano/Piano'
import { COMPOSE_PROGRESSIONS, degreePitch, progressionChords, type KeyChord } from '../../theory/harmony'
import type { KeyName } from '../../theory/keys'
import { toMidi } from '../../theory/pitch'
import { beats, layout, type DurationValue, type NoteEvent } from '../../theory/rhythm'

export interface Phrase {
  id: string
  /** scale degrees with durations, "3/q 2/q 5/h"; bars 1-4 are the question, 5-8 the answer */
  degrees: string
}

/** Example tunes over the "simple" frame (I I IV V | I IV V I), written in scale degrees so they work in any key. */
export const PHRASES: Phrase[] = [
  { id: 'stepwise', degrees: '3/q 2/q 1/q 2/q 3/q 4/q 5/h 6/q 5/q 4/q 3/q 2/q 3/q 2/h 3/q 2/q 1/q 2/q 4/q 3/q 2/h 2/q 3/q 4/q 2/q 1/w' },
  { id: 'arch', degrees: '1/q 3/q 5/h 5/q 6/q 5/q 3/q 4/h 6/h 5/w 1/q 3/q 5/h 6/q 5/q 4/h 5/q 4/q 3/q 2/q 1/w' },
]
export const PHRASE_FRAME = COMPOSE_PROGRESSIONS[0]

/** Turn a degree phrase into notes in a key. */
export function realizePhrase(phrase: Phrase, key: KeyName): NoteEvent[] {
  return phrase.degrees.split(' ').map((tok, i) => {
    const [d, dur] = tok.split('/')
    return { id: `${phrase.id}-${i}`, pitches: [degreePitch(key, Number(d))], dur: { value: dur.replace('.', '') as DurationValue, dotted: dur.endsWith('.') } }
  })
}

/** Rewrite some notes of a phrase by scale degree, e.g. nudge every bar's first note up a step. */
export function editPhrase(phrase: Phrase, change: (degree: number, startBeat: number, index: number, count: number) => number): Phrase {
  const toks = phrase.degrees.split(' ')
  let beat = 0
  const out = toks.map((tok, i) => {
    const [d, dur] = tok.split('/')
    const start = beat
    beat += beats({ value: dur.replace('.', '') as DurationValue, dotted: dur.endsWith('.') })
    return `${change(Number(d), start, i, toks.length)}/${dur}`
  })
  return { ...phrase, degrees: out.join(' ') }
}

export const frameChords = (key: KeyName) => progressionChords(key, PHRASE_FRAME.numerals)

/** Melody items first, then one soft chord per bar, so player step indices still point at melody notes. */
export function backingItems(melody: NoteEvent[], chords: KeyChord[], beatsPerMeasure = 4, fromBar = 0): SeqItem[] {
  const offset = fromBar * beatsPerMeasure
  const notes = layout(melody)
    .filter((t) => t.startBeat >= offset)
    .map((t) => ({ pitches: t.event.pitches, beat: t.startBeat - offset, length: t.lengthBeats }))
  const bars = chords.slice(fromBar).map((c, b) => ({ pitches: c.notes, beat: b * beatsPerMeasure, length: beatsPerMeasure, velocity: 0.45 }))
  return [...notes, ...bars]
}

/** Plays a melody over its chords and reports which melody note and which bar are sounding. */
export function useBackingPlayer(beatsPerMeasure = 4) {
  const player = usePlayer()
  const { play: playItems } = player
  const [note, setNote] = useState<number | null>(null)
  const [bar, setBar] = useState<number | null>(null)
  const play = useCallback(
    (melody: NoteEvent[], chords: KeyChord[], opts: { bpm: number; loop?: boolean; fromBar?: number }) => {
      const fromBar = opts.fromBar ?? 0
      const items = backingItems(melody, chords, beatsPerMeasure, fromBar)
      const notes = items.length - (chords.length - fromBar)
      const first = melody.length - notes
      return playItems({
        items,
        bpm: opts.bpm,
        loop: opts.loop,
        beatsPerMeasure,
        onStep: (i) => (i < notes ? setNote(i + first) : setBar(i - notes + fromBar)),
      })
    },
    [playItems, beatsPerMeasure],
  )
  return { ...player, play, activeNote: player.playing ? note : null, activeBar: player.playing ? bar : null }
}

/** What prints above each bar: "G · V" */
export const barLabels = (chords: KeyChord[]) => chords.map((c) => `${c.symbol} · ${c.numeral}`)

/** Light a chord on the piano. */
export function chordHighlights(chord: KeyChord | undefined, state: KeyState = 'chord'): Record<number, KeyState> {
  const h: Record<number, KeyState> = {}
  chord?.notes.forEach((p) => (h[toMidi(p)] = state))
  return h
}
