import { expect, test } from '@playwright/test'
import { fakeKeyboard, freshStart, key, midiOf, play, seedProgress, seedRandom, targetPitch } from './helpers'

// everything before the Keys world (it needs Scales and Intervals, which needs Treble Clef)
const beforeKeys = (id: string) => /^(treble|scales)/.test(id) || id === 'intervals'

test.beforeEach(async ({ page }) => {
  await seedRandom(page)
  await fakeKeyboard(page)
})

test('finishing Scales and Intervals unlocks the Keys world', async ({ page }) => {
  await freshStart(page)
  await seedProgress(page, beforeKeys)
  await page.goto('/')
  const world = page.getByRole('region', { name: 'Keys and the Circle of Fifths' })
  await expect(world.getByRole('link', { name: 'Why keys exist', exact: true })).toBeVisible()
})

test('the circle adds one sharp per step clockwise', async ({ page }) => {
  await freshStart(page)
  await seedProgress(page, (id) => beforeKeys(id) || id === 'keys-why' || id === 'keys-signature')
  await page.goto('/lesson/keys-sharps')
  const circle = page.getByRole('radiogroup', { name: 'Circle of fifths' })
  await circle.getByRole('radio', { name: 'G major, 1 sharp' }).click()
  await expect(page.getByTestId('circle-sig')).toHaveText('1 sharp: F♯')
  await expect(page.getByTestId('key-sig')).toHaveAttribute('data-count', '1')
  await circle.getByRole('radio', { name: 'D major, 2 sharps' }).click()
  await expect(page.getByTestId('circle-sig')).toHaveText('2 sharps: F♯ C♯')
  await expect(page.getByTestId('key-sig')).toHaveAttribute('data-count', '2')
  // arrow keys walk the circle too
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('circle-center')).toHaveText('A')
})

test('in G major an F means F♯: the plain white key gets a key-signature explanation', async ({ page }) => {
  await freshStart(page)
  await seedProgress(page, (id) => beforeKeys(id) || id === 'keys-why', { id: 'keys-signature', step: 1 })
  await page.goto('/lesson/keys-signature')
  await expect(page.getByTestId('prompt')).toHaveText('Play this note on the piano.')
  await expect(page.getByTestId('key-sig')).toHaveAttribute('data-count', '1')
  const fb = page.getByTestId('feedback')

  // answer correctly (with the MIDI keyboard) until an F comes up, then fall for the trap
  let sawF = false
  for (let i = 0; i < 5 && !sawF; i++) {
    const target = await targetPitch(page)
    if (target.startsWith('F')) {
      expect(target).toMatch(/^F♯/)
      await play(page, midiOf(target) - 1)
      await expect(fb).toHaveAttribute('data-correct', 'false')
      await expect(fb).toContainText('key signature')
      await expect(fb).toContainText('black key just to the right')
      await expect(key(page, midiOf(target))).toHaveAttribute('data-state', 'correct')
      sawF = true
    } else {
      await play(page, midiOf(target))
      await expect(fb).toHaveAttribute('data-correct', 'true')
      await page.getByRole('button', { name: 'Continue' }).click()
    }
  }
  expect(sawF).toBe(true)
})

test('name the key from its signature', async ({ page }) => {
  await freshStart(page)
  await seedProgress(page, (id) => beforeKeys(id) || id === 'keys-why' || id === 'keys-signature', { id: 'keys-sharps', step: 3 })
  await page.goto('/lesson/keys-sharps')
  await expect(page.getByTestId('prompt')).toHaveText('Which major key is this?')
  const sig = page.getByTestId('key-sig')
  const n = (await sig.count()) ? Number(await sig.getAttribute('data-count')) : 0
  const answer = ['C', 'G', 'D', 'A', 'E'][n]
  await page.getByRole('group', { name: 'Key choices' }).getByRole('button', { name: `${answer} major`, exact: true }).click()
  await expect(page.getByTestId('feedback')).toHaveAttribute('data-correct', 'true')
})
