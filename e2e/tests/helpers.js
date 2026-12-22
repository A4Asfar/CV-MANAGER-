import { expect } from '@playwright/test';
import { ADMIN } from '../global-setup.js';

export async function signIn(page, creds = ADMIN) {
  await page.goto('/');
  await page.fill('#u', creds.username);
  await page.fill('#p', creds.password);
  await page.click('button:has-text("Sign in")');
  await expect(page.getByRole('heading', { name: 'CV Manager' })).toBeVisible();
}
export const firstField = (page) => page.locator('input[type=text]').first();
export const save = async (page) => { await page.getByRole('button', { name: 'Save to library' }).click(); };
