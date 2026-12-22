import { test, expect } from '@playwright/test';
import { signIn } from './helpers.js';

test('wrong password is rejected, correct one signs in', async ({ page }) => {
  await page.goto('/');
  await page.fill('#u', 'admin'); await page.fill('#p', 'not-the-password');
  await page.click('button:has-text("Sign in")');
  await expect(page.getByRole('alert')).toContainText('Wrong username or password');
  await signIn(page);
  await expect(page.getByTitle('Account & administration')).toContainText('admin');
});

test('new users must choose their own password first', async ({ page }) => {
  await signIn(page);
  await page.getByTitle('Account & administration').click();
  await page.getByPlaceholder('Username').fill('newbie');
  await page.getByPlaceholder('Password (min 10)').fill('TemporaryPass1');
  await page.getByRole('button', { name: 'Add user' }).click();
  await expect(page.getByText('User created.')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTitle('Sign out').click();

  await page.fill('#u', 'newbie'); await page.fill('#p', 'TemporaryPass1');
  await page.click('button:has-text("Sign in")');
  await expect(page.getByText('Choose a new password')).toBeVisible();
  await page.fill('input[placeholder^="Current"]', 'TemporaryPass1');
  await page.fill('input[placeholder="New password"]', 'MyOwnPassword99');
  await page.fill('input[placeholder="Repeat new password"]', 'MyOwnPassword99');
  await page.click('button:has-text("Save password")');
  await expect(page.getByRole('heading', { name: 'CV Manager' })).toBeVisible();
});
