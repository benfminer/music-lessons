import { findKey, noteName, placeNote } from './notes/noteExercises'
import { noteValue } from './rhythm/noteValue'
import { rhythmPick } from './rhythm/rhythmPick'
import { tap } from './rhythm/tap'
import { buildChord } from './theory/buildChord'
import { buildScale } from './theory/buildScale'
import { cadenceEar } from './theory/cadenceEar'
import { chordQuality } from './theory/chordQuality'
import { endPhrase } from './theory/endPhrase'
import { fitNote } from './theory/fitNote'
import { keyAccidentals } from './theory/keyAccidentals'
import { nameInterval } from './theory/nameInterval'
import { nameKey } from './theory/nameKey'
import { nameNumeral } from './theory/nameNumeral'
import { nextOnCircle } from './theory/nextOnCircle'
import type { ExerciseModule, ExerciseType } from './types'

export const EXERCISES: Record<ExerciseType, ExerciseModule> = {
  noteName,
  findKey,
  placeNote,
  noteValue,
  rhythmPick,
  tap,
  buildScale,
  nameInterval,
  buildChord,
  chordQuality,
  nameKey,
  keyAccidentals,
  nextOnCircle,
  nameNumeral,
  cadenceEar,
  fitNote,
  endPhrase,
}
