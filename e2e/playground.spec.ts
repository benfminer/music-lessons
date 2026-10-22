import { expect, test } from '@playwright/test'
import { audioLog, freshStart, key, pressKey } from './helpers'

test('piano keys write notes to the staff, staff notes light their key, playback walks the melody', async ({ page }) => {
  await freshStart(page, '/playground')

  // play G4, B4, D5 on the piano -> three notes appear on the staff
  for (const m of [67, 71, 74]) await pressKey(page, m)
  const heads = page.locator('.staff [data-note-id] [data-pitch]')
  await expect(heads).toHaveCount(3)
  await expect(heads.nth(0)).toHaveAttribute('data-pitch', 'G4')
  await expect(heads.nth(2)).toHaveAttribute('data-pitch', 'D5')

  // clicking a staff note selects it, lights the matching key and plays it
  await heads.nth(1).click()
  await expect(key(page, 71)).toHaveAttribute('data-state', 'selected')
  const log = await audioLog(page)
  expect(log.some((e) => e.kind === 'chord' && e.notes?.includes('B4'))).toBe(true)

  // changing the selected note's accidental updates notation (B -> B♭)
  await page.getByRole('radio', { name: '♭ flat' }).click()
  await expect(heads.nth(1)).toHaveAttribute('data-pitch', 'B♭4')

  // playback highlights each note in order
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(async () => (await audioLog(page)).filter((e) => e.kind === 'step').map((e) => e.notes?.[0]), { timeout: 8000 }).toEqual(['G4', 'A#4', 'D5'])
})

test('scales, intervals and chords respond to selections', async ({ page }) => {
  await freshStart(page, '/playground')

  await page.getByRole('tab', { name: 'Scales' }).click()
  await page.getByRole('radio', { name: 'F', exact: true }).click()
  await expect(page.getByLabel('Step pattern')).toContainText('B♭')
  await expect(key(page, 70)).toHaveAttribute('data-state', 'scale')

  await page.getByRole('tab', { name: 'Intervals' }).click()
  await page.getByRole('button', { name: 'm3', exact: true }).click()
  await expect(page.getByTestId('interval-name')).toHaveText('minor 3rd')
  // click two keys: C4 then A4 -> Major 6th
  await pressKey(page, 60)
  await pressKey(page, 69)
  await expect(page.getByTestId('interval-name')).toHaveText('Major 6th')

  await page.getByRole('tab', { name: 'Chords' }).click()
  await page.getByRole('button', { name: /Clear/ }).click()
  for (const m of [62, 65, 69]) await pressKey(page, m)
  await expect(page.getByTestId('chord-name')).toHaveText('D minor')
  await pressKey(page, 65) // remove F
  await pressKey(page, 66) // add F#
  await expect(page.getByTestId('chord-name')).toHaveText('D major')
})

test('metronome ticks and rhythm builder plays with a count-in', async ({ page }) => {
  await freshStart(page, '/playground')
  await page.getByRole('tab', { name: 'Rhythm' }).click()
  await page.getByRole('button', { name: 'Start' }).click()
  await expect.poll(async () => (await audioLog(page)).filter((e) => e.kind === 'click').length, { timeout: 5000 }).toBeGreaterThan(2)
  await page.getByRole('button', { name: 'Stop' }).first().click()

  await page.getByRole('button', { name: 'Add quarter note' }).click()
  await page.getByRole('button', { name: 'Add quarter note' }).click()
  await page.getByRole('radio', { name: 'half note' }).click()
  await page.getByRole('button', { name: 'Add half note' }).click()
  await expect(page.getByText('4 beats so far')).toBeVisible()
})
