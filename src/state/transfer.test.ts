import { describe, expect, it } from 'vitest'
import { initial } from './store'
import { exportProgress, parseProgress, summarize } from './transfer'

const state = {
  ...initial,
  levels: { 'treble-lines': { completed: true, stars: 3, bestAccuracy: 1, attempts: 2 }, 'treble-spaces': { completed: true, stars: 1, bestAccuracy: 0.6, attempts: 1 } },
  mastery: { 'treble:E4': { seen: 4, correct: 3, run: 2, lastSeen: 1 } },
  days: { '2026-12-09': { ms: 60000, answered: 10, correct: 9 } },
  achievements: [{ id: 'first-level', at: 5 }],
  lastLesson: 'treble-spaces',
}

describe('progress codes', () => {
  it('round-trips everything that counts as progress', () => {
    const r = parseProgress(exportProgress(state))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.data.levels).toEqual(state.levels)
    expect(r.data.mastery).toEqual(state.mastery)
    expect(r.data.days).toEqual(state.days)
    expect(r.data.achievements).toEqual(state.achievements)
    expect(r.data.lastLesson).toBe('treble-spaces')
    expect(summarize(r.data)).toEqual({ lessons: 2, stars: 4 })
  })

  it('is one line and survives line breaks added by email', () => {
    const code = exportProgress(state)
    expect(code).not.toMatch(/\s/)
    const wrapped = code.match(/.{1,40}/g)!.join('\n') + '\n'
    expect(parseProgress(wrapped).ok).toBe(true)
  })

  it('rejects text that is not a progress code', () => {
    for (const bad of ['', 'hello', 'ML1.not-base64!!', 'ML1.' + btoa('{"levels": 5}'), 'ML1.' + btoa('[]')]) {
      expect(parseProgress(bad).ok).toBe(false)
    }
  })

  it('fills in settings and fields an older code is missing', () => {
    const r = parseProgress('ML1.' + btoa(JSON.stringify({ levels: {} })))
    expect(r.ok && r.data.settings).toEqual(initial.settings)
    expect(r.ok && r.data.playground.tempo).toBe(initial.playground.tempo)
  })
})
