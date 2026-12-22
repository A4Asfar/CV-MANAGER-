import { test, expect } from '@playwright/test';
import { signIn, firstField, save } from './helpers.js';

test.beforeEach(async ({ page }) => { await signIn(page); });

test('edit marks unsaved, undo/redo work, save clears it', async ({ page }) => {
  const f = firstField(page);
  const original = await f.inputValue();
  await f.fill(original + ' EDITED');
  await expect(page.getByText(/Unsaved changes/)).toBeVisible();
  await page.waitForTimeout(800); // let the typing burst commit to history
  await page.getByTitle(/Undo/).click();
  await expect(f).toHaveValue(original);
  await page.getByTitle(/Redo/).click();
  await expect(f).toHaveValue(original + ' EDITED');
  await save(page);
  await expect(page.getByText('Saved to library')).toBeVisible();
  await expect(page.getByText('All changes saved')).toBeVisible();
});

test('Ctrl+S saves from inside a field', async ({ page }) => {
  const f = firstField(page);
  await f.fill('CTRL S TEST');
  await f.press('Control+s');
  await expect(page.getByText('Saved to library')).toBeVisible();
});

test('completeness check lists blank fields and closes with Escape', async ({ page }) => {
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.getByRole('button', { name: /Check/ }).click();
  await expect(page.getByRole('dialog', { name: 'Completeness check' })).toContainText('still blank');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('docx export warns about blank fields before downloading', async ({ page }) => {
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.getByRole('button', { name: 'Download .docx' }).click();
  await expect(page.getByRole('dialog', { name: 'Completeness check' })).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export anyway' }).click()]);
  expect(download.suggestedFilename()).toMatch(/\.docx$/);
});

test('dark mode toggles and persists across reload', async ({ page }) => {
  await page.getByTitle('Switch to dark mode').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByTitle('Switch to light mode').click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
});
