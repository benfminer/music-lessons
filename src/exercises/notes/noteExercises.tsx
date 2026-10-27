import { useEffect, useState } from 'react'
import { playNote } from '../../audio/engine'
import type { PressSource } from '../../components/piano/Piano'
import { diatonicIndex, fromMidi, LETTERS, pitchName, toMidi, type Letter, type Pitch } from '../../theory/pitch'
import { staffPosition } from '../../theory/staff'
import type { ExerciseModule, ExerciseProps } from '../types'
import { describeOctave, explainNoteMiss, generateNote, keyReminder, noteClef, noteHints, noteKey, notePitch, noteReinforce, octaveSlip, similarNote } from './noteLogic'
import { NoteStage } from './NoteStage'

const shared = { generate: generateNote, similar: similarNote, hints: noteHints }

/** Play the note when a new question appears, so sight and sound connect. */
function usePlayOnShow(q: ExerciseProps['q'], enabled = true) {
  useEffect(() => {
    if (enabled) {
      const t = setTimeout(() => playNote(notePitch(q)), 350)
      return () => clearTimeout(t)
    }
  }, [q, enabled])
}

function NoteName({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const target = notePitch(q)
  const clef = noteClef(q)
  const [picked, setPicked] = useState<Pitch | null>(null)
  usePlayOnShow(q)

  const choose = (l: Letter) => {
    if (answered) return
    const ok = l === target.letter
    // compare against the same letter in the nearest octave, so the explanation makes sense
    const guess = nearestWithLetter(target, l)
    setPicked(ok ? null : guess)
    playNote(target)
    onAnswer(
      ok
        ? { correct: true, headline: `Yes, that's ${l}.`, detail: noteReinforce(target, clef) }
        : { correct: false, headline: `Not quite. It's ${target.letter}.`, detail: explainNoteMiss(target, guess, clef, false) },
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <NoteStage q={q} hintLevel={hintLevel} answered={!!answered} picked={picked} />
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Note name choices">
        {LETTERS.map((l) => {
          const state = answered && l === target.letter ? 'bg-good text-white' : answered && picked?.letter === l ? 'bg-bad text-white animate-shake' : answered ? 'bg-panel opacity-40' : 'bg-panel hover:bg-panel-2 hover:-translate-y-0.5'
          return (
            <button key={l} type="button" disabled={!!answered} onClick={() => choose(l)}
              className={`h-16 w-16 rounded-full font-display text-2xl transition duration-200 active:scale-95 ${state}`}>
              {l}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function nearestWithLetter(target: Pitch, letter: Letter): Pitch {
  const options = [target.octave - 1, target.octave, target.octave + 1].map((octave) => ({ letter, acc: 0, octave }))
  return options.sort((a, b) => Math.abs(toMidi(a) - toMidi(target)) - Math.abs(toMidi(b) - toMidi(target)))[0]
}

function FindKey({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const target = notePitch(q)
  const [picked, setPicked] = useState<Pitch | null>(null)
  usePlayOnShow(q, false)
  const press = (midi: number, source: PressSource) => {
    if (answered) return
    const slip = source === 'midi' ? octaveSlip(target, midi) : null
    if (slip) {
      setPicked(null)
      onAnswer({ correct: true, headline: `Yes, that's ${pitchName(target)}.`, detail: slip })
      return
    }
    const ok = midi === toMidi(target)
    const p = fromMidi(midi, target.acc < 0)
    setPicked(ok ? null : p)
    if (!ok) setTimeout(() => playNote(target), 500)
    const reminder = keyReminder(target, noteKey(q))
    // the classic key-signature trap: right line or space, but the plain white key
    const forgotKey = reminder && diatonicIndex(p) === diatonicIndex(target) && p.acc !== target.acc
    onAnswer(
      ok
        ? { correct: true, headline: `Yes, that's ${pitchName(target)}.`, detail: `${reminder ?? noteReinforce(target, noteClef(q))} ${describeOctave(target)}` }
        : forgotKey
          ? { correct: false, headline: `Right spot, but it's ${pitchName(target, false)} here.`, detail: `${reminder} The note is on the staff as a plain ${target.letter}, but the key signature changes it. Play the ${target.acc > 0 ? 'black key just to the right' : 'black key just to the left'}.` }
          : { correct: false, headline: `That key is ${pitchName(p, false)}. The note is ${pitchName(target, false)}.`, detail: explainNoteMiss(target, p, noteClef(q), true) },
    )
  }
  return <NoteStage q={q} hintLevel={hintLevel} answered={!!answered} picked={picked} onKey={press} caption="Find this exact note on the keyboard, in the right octave." />
}

function PlaceNote({ q, hintLevel, answered, onAnswer }: ExerciseProps) {
  const target = notePitch(q)
  const clef = noteClef(q)
  const [picked, setPicked] = useState<Pitch | null>(null)
  const place = (p: Pitch) => {
    if (answered) return
    const ok = staffPosition(p, clef) === staffPosition(target, clef)
    setPicked(ok ? null : p)
    playNote(target)
    onAnswer(
      ok
        ? { correct: true, headline: `Yes, ${pitchName(target, false)} goes right there.`, detail: noteReinforce(target, clef) }
        : { correct: false, headline: `That spot is ${pitchName(p, false)}.`, detail: explainNoteMiss(target, p, clef, true) },
    )
  }
  return <NoteStage q={q} hintLevel={hintLevel} answered={!!answered} picked={picked} hideTarget onStaffAdd={place} caption="Click the line or space where this note belongs." />
}

export const noteName: ExerciseModule = { ...shared, Component: NoteName, prompt: () => 'Name this note.' }
export const findKey: ExerciseModule = { ...shared, Component: FindKey, prompt: () => 'Play this note on the piano.' }
export const placeNote: ExerciseModule = {
  ...shared,
  Component: PlaceNote,
  prompt: (q) => `Put ${pitchName(notePitch(q))} on the staff. ${describeOctave(notePitch(q))}`,
}
