import type { ReactNode } from 'react'
import type { ChordQuality } from '../theory/chords'
import type { Numeral } from '../theory/harmony'
import type { DurationValue } from '../theory/rhythm'
import type { ScaleType } from '../theory/scales'
import type { Clef } from '../theory/staff'

/** What a practice step asks for. Pitches are written as strings like "G4" or "Bb3". */
export type ExerciseSpec =
  // `key`: a major key in force. The pool stays plain letters and the key decides sharps/flats (F4 in G = F♯4).
  | { type: 'noteName'; clef: Clef; pool: string[]; key?: string }
  | { type: 'findKey'; clef: Clef; pool: string[]; key?: string }
  | { type: 'placeNote'; clef: Clef; pool: string[]; key?: string }
  | { type: 'noteValue'; pool: DurationValue[] }
  | { type: 'rhythmPick'; patterns: string[] }
  | { type: 'tap'; patterns: string[]; bpm: number }
  | { type: 'buildScale'; roots: string[]; scaleType: ScaleType }
  | { type: 'nameInterval'; roots: string[]; intervals: string[]; answer: 'number' | 'full' }
  | { type: 'buildChord'; roots: string[]; qualities: ChordQuality[] }
  | { type: 'chordQuality'; roots: string[]; qualities: ChordQuality[] }
  | { type: 'nameKey'; keys: string[]; clef: Clef }
  | { type: 'keyAccidentals'; keys: string[] }
  | { type: 'nextOnCircle'; keys: string[]; dir: 'cw' | 'ccw' }
  | { type: 'nameNumeral'; keys: string[]; numerals: Numeral[] }
  // `endings`: four-chord phrases to play; the learner says whether each sounds finished
  | { type: 'cadenceEar'; keys: string[]; endings: Numeral[][] }
  | { type: 'fitNote'; keys: string[]; numerals: Numeral[] }
  | { type: 'endPhrase'; keys: string[] }

export type ExerciseType = ExerciseSpec['type']

/** One generated question. `key` identifies the skill for mastery tracking. */
export interface Question {
  id: string
  type: ExerciseType
  key: string
  spec: ExerciseSpec
  /** type-specific data */
  data: Record<string, unknown>
}

export interface AnswerResult {
  correct: boolean
  /** short headline: "Yes, that's G." / "That's A, one step too high." */
  headline: string
  /** reinforcement or explanation of the mistake */
  detail: string
}

export interface ExerciseProps {
  q: Question
  /** 0 = no hints shown. Each level reveals more (learning mode only). */
  hintLevel: number
  /** set once the learner has answered; the exercise then shows the correct answer */
  answered: AnswerResult | null
  onAnswer: (r: AnswerResult) => void
}

export interface ExerciseModule {
  generate: (spec: ExerciseSpec, ctx: GenContext) => Question
  /** a question close to a missed one, for "try a similar one" */
  similar: (q: Question, ctx: GenContext) => Question
  /** text for each hint level, 1..4 */
  hints: (q: Question) => string[]
  /** short instruction shown above the activity */
  prompt: (q: Question) => ReactNode
  Component: (p: ExerciseProps) => ReactNode
}

export interface GenContext {
  rand: () => number
  /** 0..1 mastery for a skill key, used to bias toward weak spots */
  mastery: (key: string) => number
  /** previous question key, to avoid immediate repeats */
  lastKey?: string
}
