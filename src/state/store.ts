import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Clef } from '../theory/staff'
import type { NoteEvent } from '../theory/rhythm'
import type { Pitch } from '../theory/pitch'
import type { ScaleType } from '../theory/scales'

export type Mode = 'learning' | 'challenge'

export interface LevelProgress {
  completed: boolean
  stars: number
  /** best accuracy without hints, 0-1 */
  bestAccuracy: number
  bestTimeMs?: number
  attempts: number
}

export interface MasteryStat {
  seen: number
  correct: number
  /** correct in a row, without hints */
  run: number
  lastSeen: number
}

export interface DayRecord {
  ms: number
  answered: number
  correct: number
}

export interface Settings {
  mode: Mode
  timed: boolean
  showNoteNames: boolean
  labelKeys: boolean
  dailyGoalMin: number
  /** open every lesson regardless of progress, e.g. on a new computer */
  unlockAll: boolean
}

/** Where the learner is inside a level, including scores from practice steps already done. */
export interface LessonPlace {
  step: number
  clean: number
  total: number
  ms: number
}

export interface PlaygroundState {
  clef: Clef
  tool: string
  showNames: boolean
  melody: NoteEvent[]
  tempo: number
  scaleRoot: Pitch
  scaleType: ScaleType
  intervalNotes: Pitch[]
  chordNotes: Pitch[]
  rhythm: NoteEvent[]
  beatsPerMeasure: number
}

export interface Achievement {
  id: string
  at: number
}

export interface State {
  settings: Settings
  levels: Record<string, LevelProgress>
  mastery: Record<string, MasteryStat>
  days: Record<string, DayRecord>
  achievements: Achievement[]
  daily: Record<string, { score: number; total: number }>
  /** where the learner was in each lesson, so hopping to the playground keeps their place */
  lessonPlace: Record<string, LessonPlace>
  lastLesson?: string
  playground: PlaygroundState
  /** queue of achievements to toast */
  toast: string[]

  setSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void
  recordAnswer: (key: string, correct: boolean, usedHints: boolean) => void
  addPracticeTime: (ms: number) => void
  /** `graded` false for levels with no scored answers (e.g. composing): no "clean run" for those */
  finishLevel: (id: string, accuracy: number, timeMs: number, graded?: boolean) => { stars: number; newBest: boolean; prevAccuracy: number }
  setLessonPlace: (id: string, place: LessonPlace) => void
  setPlayground: (patch: Partial<State['playground']>) => void
  unlock: (id: string) => void
  finishDaily: (score: number, total: number) => void
  popToast: () => void
  resetProgress: () => void
}

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function starsFor(accuracy: number): number {
  if (accuracy >= 0.95) return 3
  if (accuracy >= 0.8) return 2
  if (accuracy >= 0.5) return 1
  return 0
}

export const initial = {
  settings: { mode: 'learning' as Mode, timed: false, showNoteNames: false, labelKeys: true, dailyGoalMin: 5, unlockAll: false },
  levels: {},
  mastery: {},
  days: {},
  achievements: [],
  daily: {},
  lessonPlace: {},
  playground: {
    clef: 'treble' as Clef,
    tool: 'melody',
    showNames: false,
    melody: [],
    tempo: 90,
    scaleRoot: { letter: 'C', acc: 0, octave: 4 } as Pitch,
    scaleType: 'major' as ScaleType,
    intervalNotes: [{ letter: 'C', acc: 0, octave: 4 }, { letter: 'E', acc: 0, octave: 4 }] as Pitch[],
    chordNotes: [{ letter: 'C', acc: 0, octave: 4 }, { letter: 'E', acc: 0, octave: 4 }, { letter: 'G', acc: 0, octave: 4 }] as Pitch[],
    rhythm: [],
    beatsPerMeasure: 4,
  },
  toast: [],
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initial,
      setSetting: (k, v) => set((s) => ({ settings: { ...s.settings, [k]: v } })),

      recordAnswer: (key, correct, usedHints) => {
        const day = todayKey()
        set((s) => {
          const m = s.mastery[key] ?? { seen: 0, correct: 0, run: 0, lastSeen: 0 }
          const d = s.days[day] ?? { ms: 0, answered: 0, correct: 0 }
          return {
            mastery: {
              ...s.mastery,
              [key]: {
                seen: m.seen + 1,
                correct: m.correct + (correct && !usedHints ? 1 : 0),
                run: correct && !usedHints ? m.run + 1 : 0,
                lastSeen: Date.now(),
              },
            },
            days: { ...s.days, [day]: { ...d, answered: d.answered + 1, correct: d.correct + (correct ? 1 : 0) } },
          }
        })
        checkMasteryAchievements(get, key)
      },

      addPracticeTime: (ms) => {
        const day = todayKey()
        set((s) => {
          const d = s.days[day] ?? { ms: 0, answered: 0, correct: 0 }
          return { days: { ...s.days, [day]: { ...d, ms: d.ms + ms } } }
        })
        const s = get()
        if ((s.days[day]?.ms ?? 0) >= s.settings.dailyGoalMin * 60000) get().unlock('goal-met')
        if (streakInfo(s.days, s.settings.dailyGoalMin).current >= 7) get().unlock('streak-7')
      },

      finishLevel: (id, accuracy, timeMs, graded = true) => {
        const prev = get().levels[id]
        const stars = Math.max(starsFor(accuracy), prev?.stars ?? 0)
        const newBest = !prev || accuracy > prev.bestAccuracy
        set((s) => ({
          levels: {
            ...s.levels,
            [id]: {
              completed: true,
              stars,
              bestAccuracy: Math.max(accuracy, prev?.bestAccuracy ?? 0),
              bestTimeMs: prev?.bestTimeMs ? Math.min(prev.bestTimeMs, timeMs) : timeMs,
              attempts: (prev?.attempts ?? 0) + 1,
            },
          },
          lessonPlace: { ...s.lessonPlace, [id]: { step: 0, clean: 0, total: 0, ms: 0 } },
        }))
        get().unlock('first-level')
        if (id === 'keys-check') get().unlock('circle')
        if (accuracy >= 1 && graded) get().unlock('flawless')
        if (prev && accuracy > prev.bestAccuracy && prev.bestAccuracy < 0.8) get().unlock('comeback')
        return { stars: starsFor(accuracy), newBest, prevAccuracy: prev?.bestAccuracy ?? 0 }
      },

      setLessonPlace: (id, place) => set((s) => ({ lessonPlace: { ...s.lessonPlace, [id]: place }, lastLesson: id })),
      setPlayground: (patch) => set((s) => ({ playground: { ...s.playground, ...patch } })),

      unlock: (id) => {
        if (get().achievements.some((a) => a.id === id)) return
        set((s) => ({ achievements: [...s.achievements, { id, at: Date.now() }], toast: [...s.toast, id] }))
      },

      finishDaily: (score, total) => {
        // keep the best attempt of the day
        set((s) => {
          const prev = s.daily[todayKey()]
          return { daily: { ...s.daily, [todayKey()]: prev && prev.score >= score ? prev : { score, total } } }
        })
        get().unlock('daily-1')
      },

      popToast: () => set((s) => ({ toast: s.toast.slice(1) })),
      resetProgress: () => set({ ...initial, settings: get().settings }),
    }),
    {
      name: 'music-lessons',
      version: 1,
      partialize: ({ toast: _t, ...rest }) => rest,
      // fill in any new playground fields for people with older saved state
      merge: (saved, current) => {
        const s = saved as Partial<State>
        return { ...current, ...s, settings: { ...current.settings, ...s?.settings }, playground: { ...current.playground, ...s?.playground } }
      },
    },
  ),
)

function checkMasteryAchievements(get: () => State, key: string) {
  const m = get().mastery
  const mastered = (k: string) => (m[k]?.run ?? 0) >= 3
  const all = (keys: string[]) => keys.every(mastered)
  if (key.startsWith('treble:') && all(['E4', 'G4', 'B4', 'D5', 'F5'].map((n) => `treble:${n}`))) get().unlock('treble-lines')
  if (key.startsWith('treble:') && all(['F4', 'A4', 'C5', 'E5'].map((n) => `treble:${n}`))) get().unlock('treble-spaces')
  if (key.startsWith('bass:') && all(['G2', 'B2', 'D3', 'F3', 'A3', 'A2', 'C3', 'E3', 'G3'].map((n) => `bass:${n}`)))
    get().unlock('bass-all')
}

/** Mastery 0..1 for a key: blends accuracy with recent run so one lucky answer is not "mastered". */
export function masteryLevel(s?: MasteryStat): number {
  if (!s || s.seen === 0) return 0
  const acc = s.correct / s.seen
  return Math.min(1, acc * 0.6 + Math.min(s.run, 3) / 3 * 0.4)
}

/**
 * Streaks count days where you practiced at all. One missed day per 7 is forgiven
 * (a rest day), so a single busy day does not wipe out weeks of practice.
 */
export function streakInfo(days: Record<string, DayRecord>, _goalMin: number) {
  const practiced = (k: string) => (days[k]?.answered ?? 0) > 0 || (days[k]?.ms ?? 0) > 60000
  const d = new Date()
  let current = 0
  let restUsed = 0
  let restsAvailable = 1
  // today not practiced yet does not break the streak
  if (!practiced(todayKey(d))) d.setDate(d.getDate() - 1)
  for (let i = 0; i < 400; i++) {
    if (practiced(todayKey(d))) {
      current++
      if (current % 7 === 0) restsAvailable++
    } else if (restUsed < restsAvailable && current > 0) {
      restUsed++
    } else break
    d.setDate(d.getDate() - 1)
  }
  const best = Math.max(current, bestStreak(days))
  return { current, best, restUsed }
}

function bestStreak(days: Record<string, DayRecord>) {
  const keys = Object.keys(days).filter((k) => days[k].answered > 0).sort()
  let best = 0
  let run = 0
  let prev: Date | null = null
  for (const k of keys) {
    const d = new Date(k + 'T12:00:00')
    run = prev && Math.round((d.getTime() - prev.getTime()) / 86400000) <= 2 ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

export const ACHIEVEMENTS: Record<string, { title: string; desc: string }> = {
  'first-level': { title: 'First steps', desc: 'Finished your first level.' },
  flawless: { title: 'Clean run', desc: 'Finished a level with every answer right and no hints.' },
  comeback: { title: 'Comeback', desc: 'Replayed a level and beat a score under 80%.' },
  'treble-lines': { title: 'Line reader', desc: 'Named every treble line note right 3 times in a row.' },
  'treble-spaces': { title: 'FACE value', desc: 'Named every treble space note right 3 times in a row.' },
  'bass-all': { title: 'Low end', desc: 'Mastered every note on the bass staff.' },
  'first-chord': { title: 'First chord', desc: 'Built a chord the app could name.' },
  'first-melody': { title: 'Composer', desc: 'Wrote and played back a melody of 8+ notes.' },
  'steady-hands': { title: 'Steady hands', desc: 'Tapped a rhythm with average error under 40 ms.' },
  'goal-met': { title: 'Daily goal', desc: 'Hit your daily practice goal.' },
  'daily-1': { title: 'Daily challenger', desc: 'Completed a daily challenge.' },
  'streak-7': { title: 'A week of music', desc: 'Practiced on 7 days in a row (rest days allowed).' },
  circle: { title: 'Around the circle', desc: 'Finished the circle of fifths checkpoint: all nine key signatures.' },
  'first-composition': { title: 'Songwriter', desc: 'Wrote and finished your first 8-bar piece over chords.' },
}
