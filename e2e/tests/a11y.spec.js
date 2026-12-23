import { test, expect } from '@playwright/test';
import { signIn } from './helpers.js';

test('keyboard access: skip link, current page, dialog focus trap and focus return', async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('button', { name: /CV Studio/ })).toHaveAttribute('aria-current', 'page');

  // Skip link is the first tab stop and moves focus into the main area.
  await page.reload(); // a fresh page: the first Tab press lands on the skip link
  await expect(page.getByRole('button', { name: /CV Studio/ })).toBeVisible();
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main').first()).toBeFocused();

  // Dialog: focus moves in, Tab never leaves it, Escape closes and focus returns to the opener.
  const opener = page.getByRole('button', { name: /Check/ }).first();
  await opener.focus();
  await opener.press('Enter');
  const dlg = page.getByRole('dialog', { name: 'Completeness check' });
  await expect(dlg).toBeVisible();
  await expect(dlg).toHaveAttribute('aria-modal', 'true');
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await dlg.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dlg).toHaveCount(0);
  await expect(opener).toBeFocused();
});
