import { test, expect } from '@playwright/test';
import { PDFParse } from 'pdf-parse';
import { signIn, loadSample } from './helpers.js';

// Printing is the point of the app: a long CV must come out complete, across several A4 pages.
async function printedPdf(page) {
  await page.locator('#printable-cv-document').waitFor();
  await page.emulateMedia({ media: 'print' });
  const buf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  const parser = new PDFParse({ data: new Uint8Array(buf) });
  try { return await parser.getText(); } finally { await parser.destroy?.(); }
}

test('World Bank CV prints completely on several A4 pages', async ({ page }) => {
  await signIn(page);
  await loadSample(page);
  const pdf = await printedPdf(page);
  expect(pdf.total).toBeGreaterThanOrEqual(3);
  expect(pdf.pages[0].text).toContain('CURRICULUM VITAE');
  expect(pdf.pages.at(-1).text).toContain('Signature of Staff Member'); // the end of the CV is not cut off
  expect(pdf.text).not.toContain('Save to library'); // app chrome never reaches the paper
});

test('ADB template prints completely too', async ({ page }) => {
  await signIn(page);
  await page.locator('#template-select').selectOption('adb_short');
  await page.getByRole('button', { name: 'Reload sample' }).click();
  const pdf = await printedPdf(page);
  expect(pdf.total).toBeGreaterThanOrEqual(2);
  expect(pdf.pages.at(-1).text).toContain('Signature');
});

// Every template in the gallery must print what the user typed (guards against layouts that clip content on paper).
const GALLERY = ['World Bank (NESPAK Master)', 'ADB / Donor FORM TECH-6', 'NESPAK Standard Proposal CV', 'Modern Two-Column Executive', 'Clean Minimalist White & Green', 'Compact Executive Summary'];
for (const name of GALLERY) {
  test(`gallery template prints typed details: ${name}`, async ({ page }) => {
    await signIn(page);
    await page.getByRole('button', { name: /^New CV/ }).click();
    await page.getByText(name, { exact: true }).locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]').getByRole('button', { name: 'Use this template' }).click();
    // Candidate/expert/person name is one of the first text inputs in every form.
    const inputs = page.locator('input[type=text]');
    const marker = 'ZQX Marker Person';
    for (let i = 0; i < 3; i++) await inputs.nth(i).fill(`${marker} ${i}`);
    const pdf = await printedPdf(page);
    expect(pdf.text).toContain(marker);
  });
}
