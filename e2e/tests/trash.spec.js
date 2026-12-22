import { test, expect } from '@playwright/test';
import { signIn, save } from './helpers.js';

const nameField = (page) => page.locator('input[type=text]').nth(1);

test('delete goes to the trash: undo, restore, and delete forever', async ({ page }) => {
  await signIn(page);
  await nameField(page).fill('TRASH ME');
  await save(page);
  await expect(page.getByText('Saved to library')).toBeVisible();

  await page.getByRole('button', { name: /Staff CV Bank/ }).click();
  await page.getByLabel('Search CVs').fill('TRASH ME');
  const row = page.getByRole('button', { name: 'Open' });
  await expect(row).toHaveCount(1);

  // Delete -> notice with Undo -> back in the list.
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('Moved "TRASH ME" to the trash.')).toBeVisible();
  await expect(row).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo delete' }).click();
  await expect(row).toHaveCount(1);

  // Delete again -> Trash tab -> Restore.
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('tab', { name: 'Trash' }).click();
  await expect(page.getByText('TRASH ME')).toBeVisible();
  await page.getByRole('button', { name: 'Restore' }).click();
  await expect(page.getByText('The trash is empty.')).toBeVisible();

  // Delete again -> admin deletes forever.
  await page.getByRole('tab', { name: 'Saved CV library' }).click();
  await page.getByLabel('Search CVs').fill('TRASH ME');
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('tab', { name: 'Trash' }).click();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Delete forever' }).click();
  await expect(page.getByText('The trash is empty.')).toBeVisible();
});
