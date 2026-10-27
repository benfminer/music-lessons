import { applyKey, keyAcc, keyLabel } from '../../theory/keys'
import { accidentalSymbol, diatonicIndex, parsePitch, pitchName, toMidi, type Pitch } from '../../theory/pitch'
import { describePosition, isLine, LANDMARK_WHY, MNEMONICS, nearestLandmark, staffPosition, type Clef } from '../../theory/staff'
import { newQid, pickOne, pickWeighted } from '../pick'
import type { ExerciseSpec, GenContext, Question } from '../types'

type NoteSpec = Extract<ExerciseSpec, { type: 'noteName' | 'findKey' | 'placeNote' }>

export const notePitch = (q: Question) => q.data.pitch as Pitch
export const noteClef = (q: Question) => (q.spec as NoteSpec).clef
export const noteKey = (q: Question) => (q.spec as NoteSpec).key

export function generateNote(spec: ExerciseSpec, ctx: GenContext): Question {
  const s = spec as NoteSpec
  const name = pickWeighted(s.pool, (n) => (s.key ? `${s.key}:${s.clef}:${n}` : `${s.clef}:${n}`), ctx)
  return makeQ(s, name)
}

function makeQ(spec: NoteSpec, name: string): Question {
  const p = spec.key ? applyKey(parsePitch(name), spec.key) : parsePitch(name)
  const skill = spec.key ? `${spec.key}:${spec.clef}:${name}` : `${spec.clef}:${pitchName(p).replace('♯', '#').replace('♭', 'b')}`
  return { id: newQid(), type: spec.type, key: skill, spec, data: { pitch: p } }
}

/** After a miss: the same note again, or a close neighbor, so the fix gets practiced right away. */
export function similarNote(q: Question, ctx: GenContext): Question {
  const s = q.spec as NoteSpec
  const target = diatonicIndex(notePitch(q))
  const near = s.pool.filter((n) => Math.abs(diatonicIndex(parsePitch(n)) - target) <= 2)
  return makeQ(s, ctx.rand() < 0.5 || near.length === 0 ? s.pool.find((n) => diatonicIndex(parsePitch(n)) === target) ?? s.pool[0] : pickOne(near, ctx.rand))
}

export function landmarkFor(p: Pitch, clef: Clef) {
  const lm = nearestLandmark(p, clef)
  const steps = diatonicIndex(p) - diatonicIndex(lm)
  return { landmark: lm, steps, why: LANDMARK_WHY[`${clef}:${pitchName(lm)}`] ?? '' }
}

export function noteHints(q: Question): string[] {
  const p = notePitch(q)
  const clef = noteClef(q)
  const pos = staffPosition(p, clef)
  const { landmark, steps, why } = landmarkFor(p, clef)
  const dir = steps > 0 ? `up ${steps} step${steps > 1 ? 's' : ''}` : `down ${-steps} step${steps < -1 ? 's' : ''}`
  const mn = MNEMONICS[clef]
  const mnemonic =
    pos < 0 || pos > 8
      ? `Notes off the staff keep the same pattern: each line or space is the next letter. Count from the nearest staff note.`
      : isLine(pos)
        ? `Lines: ${mn.lines}.`
        : `Spaces: ${mn.spaces}.`
  const reminder = keyReminder(p, noteKey(q))
  return [
    `${reminder ? `${reminder} ` : ''}Look closely: the note sits on the ${describePosition(pos)}.`,
    steps === 0 ? `${why}` : `Start from the landmark ${pitchName(landmark, false)} (shown faintly). ${why} Count ${dir}.`,
    mnemonic,
    `It's ${pitchName(p, false)}. ${describeOctave(p)}`,
  ]
}

export function describeOctave(p: Pitch): string {
  const m = toMidi(p)
  if (m === 60) return 'This is middle C.'
  if (m > 60 && m < 72) return `This ${p.letter} is in the octave just above middle C.`
  if (m >= 72 && m < 84) return `This ${p.letter} is in the second octave above middle C.`
  if (m < 60 && m >= 48) return `This ${p.letter} is in the octave just below middle C.`
  return `This ${p.letter} is two octaves below middle C.`
}

/** Explain exactly how a wrong note relates to the right one. */
export function explainNoteMiss(target: Pitch, picked: Pitch, clef: Clef, sameOctaveMatters: boolean): string {
  const tPos = staffPosition(target, clef)
  if (target.letter === picked.letter && sameOctaveMatters) {
    const up = toMidi(picked) > toMidi(target)
    return `Right letter, wrong octave: you went one octave too ${up ? 'high' : 'low'}. ${describeOctave(target)}`
  }
  const d = diatonicIndex(picked) - diatonicIndex(target)
  const off = Math.abs(d) === 1 ? 'one step' : `${Math.abs(d)} steps`
  const pickedWhere = staffPosition(picked, clef)
  const where = sameOctaveMatters
    ? `${pitchName(picked, false)} would sit on the ${describePosition(pickedWhere)}`
    : `${pitchName(picked, false)} is ${off} ${d > 0 ? 'higher' : 'lower'}`
  return `${where}, but this note is on the ${describePosition(tPos)}, so it's ${pitchName(target, false)}.`
}

export function noteReinforce(p: Pitch, clef: Clef): string {
  const pos = staffPosition(p, clef)
  const { why, steps } = landmarkFor(p, clef)
  if (steps === 0 && why) return why
  return `${pitchName(p, false)} sits on the ${describePosition(pos)}.`
}

/** "The key signature has F♯, so every F is played F♯." when the key changes this note's letter, else null. */
export function keyReminder(p: Pitch, key?: string): string | null {
  if (!key) return null
  const acc = keyAcc(key, p.letter)
  if (acc === 0) return null
  const named = p.letter + accidentalSymbol(acc)
  return `The key signature (${keyLabel(key)} major) has ${named}, so every ${p.letter} is played ${named}.`
}

/**
 * Played on the USB keyboard: right note, wrong octave counts, with a friendly word about which octave.
 * Returns that word, or null when it's not just an octave slip. Small keyboards shift octaves easily.
 */
export function octaveSlip(target: Pitch, midi: number): string | null {
  const diff = midi - toMidi(target)
  if (diff === 0 || diff % 12 !== 0) return null
  const n = Math.abs(diff / 12)
  const by = n === 1 ? 'one octave' : `${n} octaves`
  return `Right note! You played it ${by} ${diff > 0 ? 'higher' : 'lower'} than the one on the staff, which still counts on your keyboard. ${describeOctave(target)}`
}
