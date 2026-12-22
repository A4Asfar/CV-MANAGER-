import { test, expect } from '@playwright/test';
import { signIn, firstField, save } from './helpers.js';

test('library: search, history, and conflict protection', async ({ browser }) => {
  const mk = async () => { const page = await (await browser.newContext()).newPage(); await signIn(page); return page; };
  const A = await mk();
  await firstField(A).fill('LIBRARY UNIQUE MARKER');
  await save(A);
  await expect(A.getByText('Saved to library')).toBeVisible();

  const B = await mk();
  await B.getByRole('button', { name: /Staff CV Bank/ }).click();
  await B.getByLabel('Search CVs').fill('LIBRARY UNIQUE MARKER');
  await expect(B.getByRole('button', { name: 'Open' })).toHaveCount(1);
  await B.getByLabel('Search CVs').fill('zzz-no-such-cv');
  await expect(B.getByText('No CVs match your search.')).toBeVisible();
  await B.getByLabel('Search CVs').fill('LIBRARY UNIQUE MARKER');
  await B.getByRole('button', { name: 'Open' }).click();
  await expect(B.getByText(/Opened/)).toBeVisible();

  // A saves a newer revision; B's save must be refused with a conflict dialog.
  await firstField(A).fill('CHANGED BY A');
  await save(A);
  await expect(A.getByText('Saved to library')).toBeVisible();
  await firstField(B).fill('CHANGED BY B');
  await save(B);
  const dialog = B.getByRole('alertdialog', { name: 'Save conflict' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Save as copy' }).click();
  await expect(B.getByText('Saved as a new copy.')).toBeVisible();

  await B.getByRole('button', { name: /Staff CV Bank/ }).click();
  await B.getByLabel('Search CVs').fill('');
  await B.getByRole('button', { name: 'History' }).first().click();
  await expect(B.getByRole('dialog', { name: 'Version history' })).toContainText('Latest');
  await B.keyboard.press('Escape');
});

test('dashboard shows library totals', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: /Dashboard/ }).click();
  await expect(page.getByText('CVs in library')).toBeVisible();
  await expect(page.getByText('Recently updated')).toBeVisible();
});
