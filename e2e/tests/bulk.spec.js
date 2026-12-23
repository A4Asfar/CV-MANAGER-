import { test, expect } from '@playwright/test';
import { signIn } from './helpers.js';

test('library bulk actions: sort, set status of several CVs, move several to the trash', async ({ page }) => {
  await signIn(page);
  // Create two CVs through the API (same session cookie) so the test does not depend on the editor.
  for (const name of ['BULK ALPHA', 'BULK BETA']) {
    const r = await page.request.post('/api/cvs', { data: { name, templateId: 'world_bank', data: { nameOfPerson: name } } });
    expect(r.ok()).toBeTruthy();
  }
  await page.getByRole('button', { name: /^Library/ }).click();
  await page.getByLabel('Search CVs').fill('BULK ');
  await expect(page.getByRole('button', { name: 'Open' })).toHaveCount(2);

  // New sort options exist and work.
  await page.getByLabel('Sort').selectOption('name');
  await expect(page.getByLabel(/^Select BULK/).first()).toHaveAccessibleName('Select BULK ALPHA');
  await page.getByLabel('Sort').selectOption('oldest');
  await expect(page.getByLabel(/^Select BULK/).first()).toHaveAccessibleName('Select BULK ALPHA');
  await page.getByLabel('Sort').selectOption('status');

  // Select all -> set status for both.
  await page.getByLabel(/Select all/).check();
  await page.getByLabel('Set status for selected').selectOption('review');
  await page.getByLabel('Filter by status').selectOption('review');
  await expect(page.getByRole('button', { name: 'Open' })).toHaveCount(2);

  // Select all -> delete both -> they land in the trash.
  await page.getByLabel(/Select all/).check();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Delete 2' }).click();
  await expect(page.getByRole('button', { name: 'Open' })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Trash' }).click();
  await expect(page.getByText('BULK ALPHA')).toBeVisible();
  await expect(page.getByText('BULK BETA')).toBeVisible();

  // Leave the shared test database clean for the other specs.
  page.on('dialog', (d) => d.accept());
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Delete forever' }).first().click();
  await expect(page.getByText('The trash is empty.')).toBeVisible();
});
