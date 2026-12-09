import { initial, type State } from './store'

/**
 * Moving progress between computers without accounts: the saved state becomes one
 * line of text ("progress code") you copy on one computer and paste on another.
 */

const PREFIX = 'ML1.'

/** The parts of the store that make up "your progress" (no actions, no toast queue). */
const KEYS = ['settings', 'levels', 'mastery', 'days', 'achievements', 'daily', 'lessonPlace', 'lastLesson', 'playground'] as const
type Saved = Pick<State, (typeof KEYS)[number]>

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export function exportProgress(state: Saved): string {
  const data: Record<string, unknown> = {}
  for (const k of KEYS) if (state[k] !== undefined) data[k] = state[k]
  const bytes = new TextEncoder().encode(JSON.stringify(data))
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return PREFIX + btoa(bin)
}

export type ImportResult = { ok: true; data: Saved } | { ok: false; error: string }

export function parseProgress(code: string): ImportResult {
  const bad = { ok: false, error: "That doesn't look like a progress code. Copy it again and paste the whole thing." } as const
  const text = code.replace(/\s+/g, '')
  if (!text.startsWith(PREFIX)) return bad
  let raw: unknown
  try {
    const bin = atob(text.slice(PREFIX.length))
    raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))))
  } catch {
    return bad
  }
  if (!isObj(raw) || !isObj(raw.levels)) return bad
  for (const k of ['settings', 'mastery', 'days', 'daily', 'lessonPlace', 'playground'] as const)
    if (raw[k] !== undefined && !isObj(raw[k])) return bad
  if (raw.achievements !== undefined && !Array.isArray(raw.achievements)) return bad

  // fill anything missing (an older code, or fields added since) from the defaults
  const r = raw as Partial<Saved>
  return {
    ok: true,
    data: {
      settings: { ...initial.settings, ...r.settings },
      levels: r.levels!,
      mastery: r.mastery ?? {},
      days: r.days ?? {},
      achievements: r.achievements ?? [],
      daily: r.daily ?? {},
      lessonPlace: r.lessonPlace ?? {},
      lastLesson: typeof r.lastLesson === 'string' ? r.lastLesson : undefined,
      playground: { ...initial.playground, ...r.playground },
    },
  }
}

/** How much progress a code holds, so the paste screen can say what it is about to load. */
export function summarize(data: Saved): { lessons: number; stars: number } {
  const done = Object.values(data.levels).filter((l) => l?.completed)
  return { lessons: done.length, stars: done.reduce((s, l) => s + (l.stars ?? 0), 0) }
}
