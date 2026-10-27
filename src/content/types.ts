import type { ExerciseSpec } from '../exercises/types'
import type { Clef } from '../theory/staff'

export type DemoId = 'beat' | 'noteValues' | 'steps' | 'scaleTool' | 'intervalTool' | 'chordTool' | 'trebleMap' | 'bassMap' | 'majorMinor' | 'keyScale' | 'keySignature' | 'circleSharps' | 'circleFlats' | 'keyChords' | 'progression' | 'chordTones' | 'questionAnswer'

export type Step =
  /** introduce notes one at a time: animate, play, light the key, then the learner plays it */
  | { kind: 'reveal'; title: string; text: string; clef: Clef; notes: { pitch: string; say: string }[] }
  /** a hands-on demo widget with a few things to try */
  | { kind: 'demo'; title: string; text: string; demo: DemoId; tries?: string[] }
  | { kind: 'practice'; title: string; slots: ExerciseSpec[] }
  /** write a melody over a chord progression and get teacher-style comments (never graded) */
  | { kind: 'compose'; title: string; text: string; keys: string[] }

export interface Level {
  id: string
  title: string
  blurb: string
  minutes: number
  checkpoint?: boolean
  steps: Step[]
}

export interface World {
  id: string
  title: string
  subtitle: string
  /** world that must be finished first */
  requires?: string
  levels: Level[]
}
