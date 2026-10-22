import type { GenContext } from './types'

/** Seeded RNG (mulberry32), so the daily challenge is the same all day. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const seedFromString = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)

export function pickOne<T>(items: T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)]
}

/**
 * Pick from a pool, favoring skills the learner is weaker at
 * and never repeating the previous question when there is a choice.
 */
export function pickWeighted<T>(items: T[], keyOf: (t: T) => string, ctx: GenContext): T {
  const candidates = items.length > 1 ? items.filter((t) => keyOf(t) !== ctx.lastKey) : items
  const weights = candidates.map((t) => 1 + 2 * (1 - ctx.mastery(keyOf(t))))
  let r = ctx.rand() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i]
    if (r <= 0) return candidates[i]
  }
  return candidates[candidates.length - 1]
}

export function shuffle<T>(items: T[], rand: () => number): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

let qid = 0
export const newQid = () => `q${++qid}`
