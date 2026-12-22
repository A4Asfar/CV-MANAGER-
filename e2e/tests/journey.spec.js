import { test, expect } from '@playwright/test';
import { PDFParse } from 'pdf-parse';
import { signIn } from './helpers.js';

const pdfText = async (page) => {
  await page.locator('#printable-cv-document').waitFor();
  await page.emulateMedia({ media: 'print' });
  const buf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  const p = new PDFParse({ data: new Uint8Array(buf) });
  try { return await p.getText(); } finally { await p.destroy?.(); }
};

test('the core journey: choose a template, fill in details, print them', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: /^New CV/ }).click();
  await expect(page.getByRole('heading', { name: 'Start a new CV' })).toBeVisible();

  // A modern layout: the blank form opens, typed values show in the preview and on paper.
  await page.getByText('Modern Two-Column Executive').locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]').getByRole('button', { name: 'Use this template' }).click();
  await expect(page.getByRole('status').filter({ hasText: /^New .* CV/ })).toBeVisible();
  const name = page.getByLabel('Candidate Name').or(page.locator('input[type=text]').first());
  await name.first().fill('Engr. Journey Tester');
  await expect(page.locator('#printable-cv-document')).toContainText('Engr. Journey Tester');
  const pdf = await pdfText(page);
  expect(pdf.text).toContain('Engr. Journey Tester');
  expect(pdf.text).not.toContain('SAMPLE PERSON'); // a new CV never carries sample data
});

test('switching template keeps the details already entered', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: /^New CV/ }).click();
  await page.getByRole('button', { name: 'Use this template' }).first().click(); // World Bank
  await page.locator('input[type=text]').nth(1).fill('Carry Over Person'); // Name of Person
  await page.locator('#template-select').selectOption('adb_short');
  await expect(page.locator('#printable-cv-document')).toContainText('Carry Over Person');
});

test('upload an existing CV, pick a template: details are extracted into it', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: /^New CV/ }).click();
  const cv = [
    'Proposed Position: Senior Engineer', 'Name of Person: Engr. Upload Tester',
    'Date of Birth: 01 January 1980', 'Country of Citizenship/Residence: Pakistan',
    '', 'Key Qualification:', 'A civil engineer with long experience in invented projects.',
  ].join('\n');
  await page.getByLabel('Upload an existing CV').setInputFiles({ name: 'someone.txt', mimeType: 'text/plain', buffer: Buffer.from(cv) });
  await page.getByRole('button', { name: 'Use this template & fill it' }).first().click();
  // The review screen shows what was found; a missing one-line field can be typed right there.
  const review = page.getByRole('dialog', { name: 'Review extracted details' });
  await expect(review.getByLabel('Name of Person')).toHaveValue('Engr. Upload Tester');
  await expect(review.getByLabel('Nationality')).toHaveValue('');
  await review.getByLabel('Nationality').fill('Pakistani');
  await review.getByRole('button', { name: /open the editor/ }).click();
  await expect(page.locator('#printable-cv-document')).toContainText('Pakistani');
  await expect(page.locator('#printable-cv-document')).toContainText('Engr. Upload Tester');
  await expect(page.locator('#printable-cv-document')).toContainText('Senior Engineer');
});
