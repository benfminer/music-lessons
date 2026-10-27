import { expect, test, type Page } from '@playwright/test'
import { chordForNumeral, diatonicTriads, isChordTone, type Numeral } from '../src/theory/harmony'
import { keyLabel } from '../src/theory/keys'
import { parsePitch } from '../src/theory/pitch'
import { fakeKeyboard, freshStart, midiOf, play, seedProgress, seedRandom } from './helpers'

// everything up to and including the Keys world
const throughKeys = (id: string) => /^(treble|scales|keys)/.test(id) || id === 'intervals'
const upTo = (...also: string[]) => (id: string) => throughKeys(id) || also.includes(id)
const fb = (page: Page) => page.getByTestId('feedback')

test.beforeEach(async ({ page }) => {
  await seedRandom(page)
  await fakeKeyboard(page)
})

test('finishing the Keys world unlocks Composing', async ({ page }) => {
  await freshStart(page)
  await seedProgress(page, throughKeys)
  await page.goto('/')
  const world = page.getByRole('region', { name: 'Composing with Melody and Chords' })
  await expect(world.getByRole('link', { name: 'Chords that live in a key', exact: true })).toBeVisible()
})

test('chords in a key: IV in G is C major, and progressions end finished or open', async ({ page }) => {
  await freshStart(page)
  await seedProgress(page, upTo('compose-chords'))
  await page.goto('/lesson/compose-chords')
  await page.getByRole('radio', { name: 'G', exact: true }).click()
  await page.getByTestId('key-chord-IV').click()
  await expect(page.getByText('IV in G major is C major')).toBeVisible()

  await page.goto('/lesson/compose-progressions')
  const readout = page.getByTestId('cadence-readout')
  await expect(readout).toContainText('Sounds finished (V to I)')
  await page.getByRole('combobox', { name: 'Chord 4' }).selectOption('V')
  await expect(readout).toContainText('Sounds like a question (ends on V)')
})

test('name the numeral of a chord shown on the staff', async ({ page }) => {
  await freshStart(page)
  await seedProgress(page, upTo(), { id: 'compose-chords', step: 1 })
  await page.goto('/lesson/compose-chords')
  const prompt = await page.getByTestId('prompt').textContent()
  const key = /in ([A-G]b?) major/.exec(prompt!)![1]
  const bottom = await page.locator('[data-pitch]').first().getAttribute('data-pitch')
  const chord = diatonicTriads(key).find((c) => c.notes[0].letter === bottom![0])!
  await page.getByRole('group', { name: 'Roman numeral' }).getByRole('button', { name: chord.numeral, exact: true }).click()
  await expect(fb(page)).toHaveAttribute('data-correct', 'true')
  await expect(fb(page)).toContainText(`${chord.symbol} is built on`)
})

test('finished or a question: the verdict matches the last chord', async ({ page }) => {
  await freshStart(page)
  await seedProgress(page, upTo('compose-chords'), { id: 'compose-progressions', step: 1 })
  await page.goto('/lesson/compose-progressions')
  await page.getByRole('button', { name: 'Sounds finished' }).click()
  const chips = page.getByLabel('The chords').locator('span.font-display')
  await expect(chips.first()).not.toHaveText('?')
  const last = await chips.last().textContent()
  await expect(fb(page)).toHaveAttribute('data-correct', last === 'I' ? 'true' : 'false')
})

test('pick a chord note for beat 1', async ({ page }) => {
  await freshStart(page)
  await seedProgress(page, upTo('compose-chords', 'compose-progressions'), { id: 'compose-melody', step: 1 })
  await page.goto('/lesson/compose-melody')
  const card = page.getByTestId('fit-chord')
  const chord = chordForNumeral((await card.getAttribute('data-key'))!, (await card.getAttribute('data-numeral')) as Numeral)
  const options = page.getByRole('group', { name: 'Note for beat 1' }).getByRole('button')
  const names = await options.allTextContents()
  const right = names.find((n) => isChordTone(parsePitch(`${n}4`), chord))!
  // exactly one choice belongs to the chord
  expect(names.filter((n) => isChordTone(parsePitch(`${n}4`), chord))).toHaveLength(1)
  await options.filter({ hasText: right }).click()
  await expect(fb(page)).toHaveAttribute('data-correct', 'true')
})

test('finish the answer phrase on the home note', async ({ page }) => {
  await freshStart(page)
  await seedProgress(page, upTo('compose-chords', 'compose-progressions', 'compose-melody'), { id: 'compose-phrases', step: 1 })
  await page.goto('/lesson/compose-phrases')
  await expect(page.locator('[data-note-id="gap"]')).toBeVisible()
  const home = keyLabel((await page.getByTestId('end-phrase').getAttribute('data-key'))!)
  const options = page.getByRole('group', { name: 'Last note' }).getByRole('button')
  await expect(options).toHaveCount(4)
  await options.filter({ hasText: new RegExp(`^${home}$`) }).click()
  await expect(fb(page)).toHaveAttribute('data-correct', 'true')
  await expect(fb(page)).toContainText(`Yes, ${home}.`)
  await expect(page.locator('[data-note-id="gap"]')).toHaveCount(0)
})

test('write 8 bars with the keyboard, get feedback, and open it in the Playground', async ({ page }) => {
  await freshStart(page)
  await seedProgress(page, upTo('compose-chords', 'compose-progressions', 'compose-melody', 'compose-phrases'))
  await page.goto('/lesson/compose-write')
  const status = page.getByTestId('compose-status')
  await expect(status).toContainText('Bar 1 of 8: the chord is C (I)')
  await expect(page.getByRole('button', { name: 'Finish', exact: true })).toBeDisabled()

  await page.getByRole('radio', { name: 'whole note' }).click()
  // Simple frame in C: C C F G | C F G C. One whole note per bar, each a chord note; bar 4 on D (in G), bar 8 on C
  const tune = ['C4', 'E4', 'F4', 'D4', 'E4', 'F4', 'D4', 'C4']
  for (const [i, n] of tune.entries()) {
    await play(page, midiOf(n))
    if (i === 2) await expect(status).toContainText('Bar 4 of 8: the chord is G (V)')
  }
  await expect(status).toContainText('All bars filled')
  await expect(page.getByTestId('staff-chord')).toHaveCount(8)

  await page.getByRole('button', { name: 'Get feedback' }).click()
  const notes = page.getByTestId('compose-feedback')
  await expect(notes.locator('[data-check="length"]')).toContainText('Fills all 8 bars exactly')
  await expect(notes.locator('[data-check="ending"]')).toContainText('Ends on C, the home note')
  await expect(notes.locator('[data-check="question"]')).toContainText('sounds like a question')
  await expect(notes.locator('[data-check="strongBeats"]')).toContainText('Every bar starts on a note from its chord')

  // feedback follows edits: undo the last note and the ending check moves on
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(notes.locator('[data-check="length"]')).toContainText('4 beats to go')
  await play(page, midiOf('C4'))

  await page.getByRole('button', { name: 'Finish and open in Playground' }).click()
  await expect(page).toHaveURL(/\/playground$/)
  await expect(page.getByRole('tab', { name: 'Melody' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('8 notes')).toBeVisible()

  await page.goto('/')
  const world = page.getByRole('region', { name: 'Composing with Melody and Chords' })
  await expect(world.getByRole('link', { name: /Write your own/ })).toBeVisible()
})

test('changing key moves the melody with it', async ({ page }) => {
  await freshStart(page)
  await seedProgress(page, upTo('compose-chords', 'compose-progressions', 'compose-melody', 'compose-phrases'))
  await page.goto('/lesson/compose-write')
  await play(page, midiOf('C4'))
  await play(page, midiOf('E4'))
  await page.getByRole('radio', { name: 'G', exact: true }).click()
  await expect(page.locator('[data-pitch]')).toHaveCount(2)
  expect(await page.locator('[data-pitch]').evaluateAll((els) => els.map((e) => e.getAttribute('data-pitch')))).toEqual(['G3', 'B3'])
  await expect(page.getByTestId('compose-status')).toContainText('the chord is G (I)')
})
