import type { LevelProgress } from '../state/store'
import { WORLDS } from './worlds'

type Levels = Record<string, LevelProgress>

export function worldComplete(worldId: string, levels: Levels): boolean {
  const w = WORLDS.find((x) => x.id === worldId)
  return !!w && w.levels.every((l) => levels[l.id]?.completed)
}

export function worldUnlocked(worldId: string, levels: Levels): boolean {
  const w = WORLDS.find((x) => x.id === worldId)
  return !!w && (!w.requires || worldComplete(w.requires, levels))
}

/** Levels open in order inside a world; the first level opens when the world does. */
export function levelUnlocked(levelId: string, levels: Levels): boolean {
  for (const w of WORLDS) {
    const i = w.levels.findIndex((l) => l.id === levelId)
    if (i < 0) continue
    if (!worldUnlocked(w.id, levels)) return false
    return i === 0 || !!levels[w.levels[i - 1].id]?.completed
  }
  return false
}

/** The next thing to do: first unlocked, unfinished level. */
export function nextLevelId(levels: Levels): string | null {
  for (const w of WORLDS) for (const l of w.levels) if (!levels[l.id]?.completed && levelUnlocked(l.id, levels)) return l.id
  return null
}

export function levelAfter(levelId: string): string | null {
  const flat = WORLDS.flatMap((w) => w.levels.map((l) => l.id))
  const i = flat.indexOf(levelId)
  return i >= 0 && i < flat.length - 1 ? flat[i + 1] : null
}

export const totalStars = (levels: Levels) => Object.values(levels).reduce((s, l) => s + l.stars, 0)
export const maxStars = () => WORLDS.reduce((s, w) => s + w.levels.length * 3, 0)
