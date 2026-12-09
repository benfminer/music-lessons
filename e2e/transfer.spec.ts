import { expect, test } from '@playwright/test'
import { freshStart, seedProgress } from './helpers'

test('progress copied on one computer loads on another', async ({ browser }) => {
  // computer A: two lessons done
  const a = await browser.newPage()
  await freshStart(a)
  await seedProgress(a, (id) => id === 'treble-lines' || id === 'treble-spaces')
  await a.goto('/progress')
  await a.getByRole('button', { name: 'Copy my progress' }).click()
  const code = await a.getByTestId('progress-code').inputValue()
  expect(code).toMatch(/^ML1\./)

  // computer B: a separate browser context, so nothing is shared
  const ctx = await browser.newContext()
  const b = await ctx.newPage()
  await freshStart(b, '/progress')
  await b.getByLabel('Paste a progress code').fill('not a code')
  await b.getByRole('button', { name: 'Load progress' }).click()
  await expect(b.getByRole('alert')).toContainText("doesn't look like a progress code")

  await b.getByLabel('Paste a progress code').fill(code)
  await b.getByRole('button', { name: 'Load progress' }).click()
  await expect(b.getByText('This code has 2 lessons done and 4 stars.')).toBeVisible()
  await b.getByRole('button', { name: 'Yes, load it' }).click()
  await expect(b.getByText('Progress loaded.')).toBeVisible()
  await expect(b.getByText('4 / ')).toBeVisible()

  // survives a reload, and the third treble lesson is now open
  await b.goto('/')
  await expect(b.getByText(/4\s*\/\s*\d+ stars/)).toBeVisible()
  await ctx.close()
})

test('the unlock switch opens a locked lesson without faking progress', async ({ page }) => {
  await freshStart(page)
  await page.goto('/lesson/keys-sharps')
  await expect(page).toHaveURL(/\/$/) // locked: sent home

  await page.goto('/progress')
  await page.getByRole('switch', { name: 'Unlock all lessons' }).click()
  await page.goto('/lesson/keys-sharps')
  await expect(page).toHaveURL(/\/lesson\/keys-sharps$/)

  // the "Continue" button still points at the real next lesson
  await page.goto('/')
  await expect(page.getByRole('button', { name: /Start the first lesson/ })).toBeVisible()

  await page.goto('/progress')
  await page.getByRole('switch', { name: 'Unlock all lessons' }).click()
  await page.goto('/lesson/keys-sharps')
  await expect(page).toHaveURL(/\/$/)
})
