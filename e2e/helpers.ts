import { expect, type Page } from '@playwright/test'
import { ALL_LEVELS } from '../src/content/worlds'

const SEMIS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** "F♯4" / "B♭3" / "C4" -> MIDI number */
export function midiOf(name: string): number {
  const m = /^([A-G])(♯|♭|𝄪|𝄫)?(-?\d)$/u.exec(name)
  if (!m) throw new Error(`bad pitch ${name}`)
  const acc = { '♯': 1, '♭': -1, '𝄪': 2, '𝄫': -2 }[m[2] ?? ''] ?? 0
  return 12 * (Number(m[3]) + 1) + SEMIS[m[1]] + acc
}

export const key = (page: Page, midi: number) => page.locator(`[data-midi="${midi}"]`)

/** Clicks a piano key the way a person does (pointer down + up). */
export async function pressKey(page: Page, midi: number) {
  await key(page, midi).click()
}

export async function audioLog(page: Page) {
  return page.evaluate(() => window.__audioLog.map((e) => ({ ...e })))
}

/** The note currently being asked about, read from the staff. */
export async function targetPitch(page: Page): Promise<string> {
  const el = page.locator('[data-note-id^="t-"] [data-pitch]').first()
  await expect(el).toBeVisible()
  return (await el.getAttribute('data-pitch'))!
}

export async function freshStart(page: Page, path = '/') {
  await page.goto(path)
  await page.evaluate(() => localStorage.clear())
  await page.goto(path)
  // first click unlocks audio, like a real visitor
  await page.mouse.click(5, 5)
}

declare global {
  interface Window {
    __fakeMidi: { send: (bytes: number[]) => void }
  }
}

/** Pretends an "MPK mini Play mk3" is plugged in and MIDI permission was already granted. */
export async function fakeKeyboard(page: Page) {
  await page.addInitScript(() => {
    const input = {
      id: 'fake-1',
      name: 'MPK mini Play mk3',
      state: 'connected',
      type: 'input',
      onmidimessage: null as null | ((e: { data: Uint8Array }) => void),
    }
    const access = { inputs: new Map([[input.id, input]]), outputs: new Map(), onstatechange: null }
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: () => Promise.resolve(access) })
    const query = navigator.permissions.query.bind(navigator.permissions)
    navigator.permissions.query = ((d: PermissionDescriptor) =>
      d.name === ('midi' as PermissionName) ? Promise.resolve({ state: 'granted' } as PermissionStatus) : query(d)) as typeof query
    window.__fakeMidi = { send: (bytes) => input.onmidimessage?.({ data: new Uint8Array(bytes) }) }
  })
}

/** Note on, short hold, note off: one key press on the real keyboard. */
export async function play(page: Page, note: number, velocity = 100, channel = 0) {
  await page.evaluate(([n, v, c]) => window.__fakeMidi.send([0x90 | c, n, v]), [note, velocity, channel])
  await page.waitForTimeout(40)
  await page.evaluate(([n, c]) => window.__fakeMidi.send([0x80 | c, n, 0]), [note, channel])
}

/** Hit a drum pad: the MPK mini sends pads on MIDI channel 10. */
export const pad = (page: Page, note = 36) => play(page, note, 100, 9)

/** Same random numbers every run, so which questions come up is repeatable. */
export async function seedRandom(page: Page, seed = 7) {
  await page.addInitScript((s) => {
    let a = s
    Math.random = () => {
      a = (a + 0x6d2b79f5) >>> 0
      let t = Math.imul(a ^ (a >>> 15), a | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }, seed)
}

/** Saved progress: these levels completed, optionally resuming a lesson at a step. */
export async function seedProgress(page: Page, completed: (id: string) => boolean, resume?: { id: string; step: number }) {
  const levels = Object.fromEntries(
    ALL_LEVELS.filter((l) => completed(l.id)).map((l) => [l.id, { completed: true, stars: 2, bestAccuracy: 0.9, bestTimeMs: 60000, attempts: 1 }]),
  )
  const lessonPlace = resume ? { [resume.id]: { step: resume.step, clean: 0, total: 0, ms: 0 } } : {}
  await page.evaluate((state) => localStorage.setItem('music-lessons', JSON.stringify({ state, version: 1 })), { levels, lessonPlace, lastLesson: resume?.id })
}
