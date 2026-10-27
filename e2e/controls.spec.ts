import { expect, test, type Page } from '@playwright/test'
import { freshStart, seedProgress } from './helpers'

/**
 * Every visible button must do something. React attaches handlers as props on the DOM node,
 * so we can check each enabled button has a click/pointer handler (or is a link/submit).
 */
async function deadButtons(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const dead: string[] = []
    document.querySelectorAll('button, [role="button"], [role="radio"], [role="tab"], [role="switch"], select, input').forEach((el) => {
      const h = el as HTMLElement
      if (h.offsetParent === null || (h as HTMLButtonElement).disabled) return
      if (h.closest('a')) return
      const propsKey = Object.keys(h).find((k) => k.startsWith('__reactProps'))
      const props = propsKey ? (h as unknown as Record<string, Record<string, unknown>>)[propsKey] : {}
      const live = ['onClick', 'onPointerDown', 'onChange', 'onKeyDown'].some((k) => typeof props[k] === 'function')
      if (!live) dead.push(h.getAttribute('aria-label') || h.textContent?.trim() || h.outerHTML.slice(0, 80))
    })
    return dead
  })
}

const PAGES: [string, (p: Page) => Promise<void>][] = [
  ['/', async () => {}],
  ['/progress', async () => {}],
  ...['Melody', 'Scales', 'Intervals', 'Chords', 'Rhythm'].map((t) => ['/playground', async (p: Page) => p.getByRole('tab', { name: t }).click()] as [string, (p: Page) => Promise<void>]),
  ['/lesson/treble-lines', async () => {}],
  ['/lesson/rhythm-beat', async () => {}],
  ['/daily', async () => {}],
  // the Keys world, with everything unlocked
  ...['keys-why', 'keys-signature', 'keys-sharps', 'keys-flats', 'keys-check'].map((id) => [`/lesson/${id}`, async () => {}] as [string, (p: Page) => Promise<void>]),
  // the Composing world: four demos and the write-your-own screen
  ...['compose-chords', 'compose-progressions', 'compose-melody', 'compose-phrases', 'compose-write'].map((id) => [`/lesson/${id}`, async () => {}] as [string, (p: Page) => Promise<void>]),
]

test('no decorative controls: every visible control has a working handler, and no console errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await freshStart(page)
  await seedProgress(page, () => true)
  for (const [path, setup] of PAGES) {
    await page.goto(path)
    await setup(page)
    await page.waitForTimeout(200)
    expect(await deadButtons(page), `dead controls on ${path}`).toEqual([])
  }
  expect(errors).toEqual([])
})
