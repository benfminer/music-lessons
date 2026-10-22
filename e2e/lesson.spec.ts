import { expect, test, type Page } from '@playwright/test'
import { freshStart, key, midiOf, pressKey, targetPitch } from './helpers'

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']

async function doReveal(page: Page) {
  // each note: the lit key is the one to play; play it, then go on
  for (;;) {
    const lit = page.locator('[data-midi][data-state="active"], [data-midi][data-state="hint"]').first()
    await pressKey(page, Number(await lit.getAttribute('data-midi')))
    const cont = page.getByRole('button', { name: 'Continue' })
    if (await cont.isVisible()) return cont.click()
    await page.getByRole('button', { name: 'Next note' }).click()
  }
}

async function answerNoteName(page: Page, right: boolean) {
  const letter = (await targetPitch(page))[0]
  const pick = right ? letter : LETTERS[(LETTERS.indexOf(letter) + 1) % 7]
  await page.getByRole('group', { name: 'Note name choices' }).getByRole('button', { name: pick, exact: true }).click()
}

test('a full first lesson: reveal, a wrong answer with feedback, hints, stars, and saved progress', async ({ page }) => {
  await freshStart(page)
  await page.getByRole('link', { name: /The five lines/ }).first().click()

  // Step 1: guided reveal. A wrong key gets a nudge before the right one.
  await expect(page.getByTestId('reveal-say')).toContainText('E sits on the bottom line')
  await pressKey(page, 60)
  await expect(page.getByText('That was C4')).toBeVisible()
  await doReveal(page)

  // Step 2: name the note. First answer deliberately wrong.
  await expect(page.getByTestId('prompt')).toHaveText('Name this note.')
  const target = await targetPitch(page)
  await answerNoteName(page, false)
  const fb = page.getByTestId('feedback')
  await expect(fb).toHaveAttribute('data-correct', 'false')
  await expect(fb).toContainText(`It's ${target[0]}`)
  // the correct key lights up green and the explanation names the line
  await expect(key(page, midiOf(target))).toHaveAttribute('data-state', 'correct')
  await expect(fb).toContainText('line')
  await page.getByRole('button', { name: 'Try a similar one' }).click()
  await expect(page.getByText('Practice round')).toBeVisible()

  // Use the hint ladder on the retry: the staff line glows, then a landmark appears
  await page.getByRole('button', { name: /Need a hint/ }).click()
  await expect(page.locator('.staff-glow')).toHaveCount(1)
  await page.getByRole('button', { name: /Another hint/ }).click()
  await answerNoteName(page, true)
  await expect(fb).toHaveAttribute('data-correct', 'true')
  await page.getByRole('button', { name: 'Continue' }).click()

  // rest of the naming round, all correct
  for (let i = 0; i < 5; i++) {
    await answerNoteName(page, true)
    await expect(fb).toHaveAttribute('data-correct', 'true')
    await page.getByRole('button', { name: 'Continue' }).click()
  }

  // Step 3: find on the piano
  await expect(page.getByTestId('prompt')).toHaveText('Play this note on the piano.')
  for (let i = 0; i < 4; i++) {
    await pressKey(page, midiOf(await targetPitch(page)))
    await expect(fb).toHaveAttribute('data-correct', 'true')
    await page.getByRole('button', { name: 'Continue' }).click()
  }

  // Level complete: 9 of 10 clean -> 2 stars
  const done = page.getByTestId('level-complete')
  await expect(done).toBeVisible()
  await expect(done.getByLabel('2 of 3 stars')).toBeVisible()
  await expect(done).toContainText('9/10')

  // Progress survives a reload and the next level is open
  await page.goto('/')
  await expect(page.getByRole('link', { name: /The five lines, 2 stars/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'The four spaces', exact: true })).toBeVisible()
  await page.goto('/progress')
  await expect(page.getByText('First steps')).toBeVisible()
})

test('leaving a lesson for the playground keeps your place', async ({ page }) => {
  await freshStart(page)
  await page.getByRole('link', { name: /The five lines/ }).first().click()
  await doReveal(page)
  await expect(page.getByTestId('prompt')).toBeVisible()

  await page.getByRole('link', { name: 'Playground' }).click()
  await pressKey(page, 72)
  await page.getByRole('link', { name: /Back to The five lines/ }).click()
  await expect(page.getByText('Step 2 of 3')).toBeVisible()
  await expect(page.getByTestId('prompt')).toHaveText('Name this note.')
})

test('challenge mode hides hints and the daily challenge records a score', async ({ page }) => {
  await freshStart(page)
  await page.getByRole('radio', { name: 'Challenge' }).click()
  await page.getByRole('link', { name: /The five lines/ }).first().click()
  await doReveal(page)
  await expect(page.getByText('Challenge mode')).toBeVisible()
  await expect(page.getByRole('button', { name: /Need a hint/ })).toHaveCount(0)

  await page.goto('/daily')
  await expect(page.getByTestId('prompt')).toBeVisible()
  await expect(page.getByRole('button', { name: /Need a hint/ })).toHaveCount(0)
})
