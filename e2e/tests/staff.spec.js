import { test, expect } from '@playwright/test';
import { signIn, save } from './helpers.js';

test('staff directory: add, start a linked CV, filter the library by staff, remove', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: /^Library/ }).click();
  await expect(page.getByText('No staff yet.')).toBeVisible();

  await page.getByRole('button', { name: 'Add staff' }).click();
  await page.getByLabel('Staff name').fill('Engr. Ayesha Khan');
  await page.getByLabel('Designation').fill('Structural Engineer');
  await page.getByLabel('PEC registration').fill('Civil/54892');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.locator('section').getByText('Engr. Ayesha Khan')).toBeVisible();
  await expect(page.getByText('0 CVs')).toBeVisible();

  // Duplicate names are refused.
  await page.getByRole('button', { name: 'Add staff' }).click();
  await page.getByLabel('Staff name').fill('engr. ayesha khan');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('already exists');
  await page.getByRole('button', { name: 'Cancel' }).click();

  // New CV: pre-filled, blank elsewhere (no sample data leaking in), linked to the person.
  await page.getByRole('button', { name: 'New CV', exact: true }).click();
  await expect(page.getByText('Creating a CV for')).toContainText('Engr. Ayesha Khan');
  await page.getByRole('button', { name: 'Use this template' }).first().click();
  await expect(page.locator('input[value="Engr. Ayesha Khan"]')).toBeVisible();
  await expect(page.locator('input[value="Civil/54892"]')).toBeVisible();
  await expect(page.locator('input[value="Sample Engineering Consultants (Pvt.) Ltd."]')).toHaveCount(0);
  await expect(page.getByLabel('Linked staff member')).toHaveValue(/\d+/);
  await save(page);
  await expect(page.getByText('Saved to library')).toBeVisible();

  // Directory shows 1 CV; "View CVs" filters the library to it.
  await page.getByRole('button', { name: /^Library/ }).click();
  await expect(page.getByText('1 CV', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'View CVs' }).click();
  await expect(page.getByLabel('Filter by staff')).not.toHaveValue('');
  await expect(page.getByRole('button', { name: 'Open' })).toHaveCount(1);

  // Removing a person hides them but keeps their CV.
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('No staff yet.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open' })).toHaveCount(1);
});
