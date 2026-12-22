import { test, expect } from '@playwright/test';
import { signIn, save } from './helpers.js';

// The CV's library name comes from the "Name of Person" field (second text input of the World Bank form).
const nameField = (page) => page.locator('input[type=text]').nth(1);

test('tags and status: set, filter, approve, and editing an approved CV sends it back to review', async ({ page }) => {
  await signIn(page);
  await nameField(page).fill('STATUS FLOW CV');

  // Tags are typed before the first save and travel with it.
  await page.getByLabel('Add tag').fill('Bridge-Design');
  await page.getByLabel('Add tag').press('Enter');
  await expect(page.getByText('bridge-design', { exact: true })).toBeVisible(); // lowercased chip
  await save(page);
  await expect(page.getByText('Saved to library')).toBeVisible();

  // Approve (admin) applies immediately to a saved CV.
  await page.getByLabel('CV status').selectOption('approved');
  await expect(page.getByLabel('CV status')).toHaveValue('approved');

  // Library filters.
  await page.getByRole('button', { name: /Staff CV Bank/ }).click();
  await page.getByLabel('Filter by status').selectOption('approved');
  await expect(page.getByText('STATUS FLOW CV', { exact: false }).first()).toBeVisible();
  await page.getByLabel('Filter by tag').selectOption({ label: 'bridge-design (1)' });
  await expect(page.getByRole('button', { name: 'Open' })).toHaveCount(1);
  await page.getByLabel('Filter by status').selectOption('draft');
  await expect(page.getByText('No CVs match your search.')).toBeVisible();
  await page.getByLabel('Filter by status').selectOption('approved');

  // Edit the approved CV and save -> back to review.
  await page.getByRole('button', { name: 'Open' }).click();
  await expect(page.getByLabel('CV status')).toHaveValue('approved');
  await nameField(page).fill('STATUS FLOW CV');
  await page.locator('input[type=text]').first().fill('CHANGED CONTENT');
  await save(page);
  await expect(page.getByText(/went back to "In review"/)).toBeVisible();
  await expect(page.getByLabel('CV status')).toHaveValue('review');
});
