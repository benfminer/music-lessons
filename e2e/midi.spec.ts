import { expect, test } from '@playwright/test'
import { fakeKeyboard, freshStart, key, midiOf, pad, play, pressKey, seedProgress, targetPitch } from './helpers'

test.beforeEach(async ({ page }) => fakeKeyboard(page))

test('header shows the keyboard as connected and opens setup tips on click', async ({ page }) => {
  await freshStart(page)
  const chip = page.getByTestId('midi-chip')
  await expect(chip).toHaveAttribute('data-status', 'connected')
  await expect(chip).toContainText('MPK mini Play mk3')
  // reconnecting on load stays quiet; the setup tips open on click
  await expect(page.getByRole('dialog', { name: 'Keyboard setup' })).toHaveCount(0)
  await chip.click()
  await expect(page.getByRole('dialog', { name: 'Keyboard setup' })).toContainText('volume knob')
})

test('playing the keyboard writes notes into the Playground melody', async ({ page }) => {
  await freshStart(page, '/playground')
  for (const n of [60, 64, 67]) await play(page, n)
  const heads = page.locator('.staff [data-note-id] [data-pitch]')
  await expect(heads).toHaveCount(3)
  await expect(heads.nth(0)).toHaveAttribute('data-pitch', 'C4')
  await expect(heads.nth(2)).toHaveAttribute('data-pitch', 'G4')
  // and they sound through the app's piano
  const log = await page.evaluate(() => window.__audioLog.map((e) => ({ ...e })))
  expect(log.some((e) => e.kind === 'note' && e.notes?.includes('E4'))).toBe(true)
})

test('the keyboard answers a find-the-key question', async ({ page }) => {
  await freshStart(page)
  // resume the first lesson at its "find them on the piano" step
  await page.evaluate(() =>
    localStorage.setItem('music-lessons', JSON.stringify({ state: { lastLesson: 'treble-lines', lessonPlace: { 'treble-lines': { step: 2, clean: 0, total: 0, ms: 0 } } }, version: 1 })),
  )
  await page.goto('/lesson/treble-lines')
  await expect(page.getByTestId('prompt')).toHaveText('Play this note on the piano.')
  const target = midiOf(await targetPitch(page))
  await play(page, target)
  await expect(page.getByTestId('feedback')).toHaveAttribute('data-correct', 'true')
  await expect(key(page, target)).toHaveAttribute('data-state', 'correct')
})

test('keys and pads count as taps in rhythm practice', async ({ page }) => {
  await freshStart(page, '/playground')
  await page.getByRole('tab', { name: 'Rhythm' }).click()
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Add quarter note' }).click()
  await page.getByRole('button', { name: /Play and tap along/ }).click()
  // hit a pad a few times while it plays: each one shows up on the tap counter
  await page.waitForTimeout(500)
  for (const hit of [pad, pad, (p: typeof page) => play(p, 60)]) {
    await hit(page)
    await page.waitForTimeout(250)
  }
  await expect(page.getByRole('button', { name: /Tap here or press Space \(3\)/ })).toBeVisible()
  await expect(page.getByTestId('tap-feedback')).toBeVisible({ timeout: 15000 })
})

test('pads never play or write piano notes', async ({ page }) => {
  await freshStart(page, '/playground')
  await pad(page)
  await pad(page, 38)
  await play(page, 64)
  await expect(page.locator('.staff [data-note-id] [data-pitch]')).toHaveCount(1)
})

test('a whole lesson without the mouse: keys answer, pads and Enter move on', async ({ page }) => {
  await freshStart(page)
  const fb = page.getByTestId('feedback')

  // a demo step: Enter continues
  await page.goto('/lesson/rhythm-beat')
  await expect(page.getByRole('heading', { name: 'The beat' })).toBeVisible()
  await page.waitForTimeout(700)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Tap along' })).toBeVisible()

  // the note reveal: play the lit key, a pad goes to the next note
  await page.goto('/lesson/treble-lines')
  await expect(page.getByTestId('reveal-say')).toContainText('E sits on the bottom line')
  await expect(page.getByTestId('next-hint')).toHaveCount(0)
  await play(page, 64)
  await expect(page.getByTestId('next-hint')).toContainText('pad')
  await page.waitForTimeout(700)
  await pad(page)
  await expect(page.getByTestId('reveal-say')).toContainText('G')

  // practice: a pad before answering does nothing, after answering it continues
  await seedProgress(page, () => false, { id: 'treble-lines', step: 2 })
  await page.goto('/lesson/treble-lines')
  for (let i = 0; i < 4; i++) {
    const target = await targetPitch(page)
    await pad(page)
    await expect(fb).toHaveCount(0)
    await play(page, midiOf(target))
    await expect(fb).toHaveAttribute('data-correct', 'true')
    // straight after answering, a stray hit is ignored so you can read the feedback
    await pad(page)
    await expect(fb).toBeVisible()
    await page.waitForTimeout(700)
    await pad(page)
    if (i < 3) await expect(fb).toHaveCount(0)
  }

  // level complete: a pad goes to the next level
  await expect(page.getByTestId('level-complete')).toBeVisible()
  await page.waitForTimeout(700)
  await pad(page)
  await expect(page).toHaveURL(/\/lesson\/treble-spaces$/)
})

test('the reach band follows the keyboard octave, and a wrong-octave key on it still counts', async ({ page }) => {
  await freshStart(page)
  await page.evaluate(() =>
    localStorage.setItem('music-lessons', JSON.stringify({ state: { lastLesson: 'treble-lines', lessonPlace: { 'treble-lines': { step: 2, clean: 0, total: 0, ms: 0 } } }, version: 1 })),
  )
  await page.goto('/lesson/treble-lines')
  const band = page.getByTestId('midi-reach')
  // no octave shift: the C below middle C up to the C above it
  await expect(band).toHaveAttribute('data-low', '48')
  await expect(band).toHaveAttribute('data-high', '72')

  // the same note an octave away: accepted, with a word about the octave.
  // An octave down keeps every treble-line target (E4 to F5) inside the starting band, so the band doesn't move yet
  const target = midiOf(await targetPitch(page))
  await play(page, target - 12)
  const fb = page.getByTestId('feedback')
  await expect(fb).toHaveAttribute('data-correct', 'true')
  await expect(fb).toContainText('one octave lower')
  await expect(band).toHaveAttribute('data-low', '48')
  await expect(key(page, target)).toHaveAttribute('data-state', 'correct')

  // a note above the top key means OCT + was pressed: the band moves up an octave
  await play(page, 79)
  await expect(band).toHaveAttribute('data-low', '60')
  await expect(band).toHaveAttribute('data-high', '84')
})

test('clicking the screen piano in the wrong octave is still wrong', async ({ page }) => {
  await freshStart(page)
  await page.evaluate(() =>
    localStorage.setItem('music-lessons', JSON.stringify({ state: { lastLesson: 'treble-lines', lessonPlace: { 'treble-lines': { step: 2, clean: 0, total: 0, ms: 0 } } }, version: 1 })),
  )
  await page.goto('/lesson/treble-lines')
  const target = midiOf(await targetPitch(page))
  await pressKey(page, target > 70 ? target - 12 : target + 12)
  await expect(page.getByTestId('feedback')).toHaveAttribute('data-correct', 'false')
})
