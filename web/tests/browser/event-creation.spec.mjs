import { test, expect } from '@playwright/test';

test('a customer creates an event with a saved reference picture', async ({ page }) => {
  await page.goto('./#create');
  await expect(page.getByRole('heading', { name: 'Tell us what you imagine.' })).toBeVisible();
  await page.getByLabel('Event name').fill('Ariana’s 18th birthday');
  await page.getByLabel('Event date').fill('2027-01-15');
  await page.getByRole('button', { name: 'Rose & mauve' }).click();
  await page
    .getByLabel('What would you like in the setup?')
    .fill('A flower backdrop and a clear dance floor.');
  await page.getByLabel('Contact name').fill('Ariana Santos');
  await page.getByLabel('Email address').fill('ariana@example.com');
  await page.getByLabel('I have permission to use the pictures I add.').check();
  await page.locator('input[type="file"]').setInputFiles({
    name: 'inspiration.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLQAAAAAElFTkSuQmCC',
      'base64',
    ),
  });
  await expect(page.getByAltText('New reference: inspiration.png')).toBeVisible();
  await page
    .getByLabel(
      'I understand that this prototype saves my event and contact details in this browser only.',
    )
    .check();
  await page.getByRole('button', { name: 'Create event and open studio' }).click();
  await expect(page.getByRole('heading', { name: 'Design studio' })).toBeVisible();
  await page.getByRole('tab', { name: 'Event brief' }).click();
  await expect(page.getByAltText('Reference: inspiration.png')).toBeVisible();
  await page.reload();
  await page.getByRole('tab', { name: 'Event brief' }).click();
  await expect(page.getByAltText('Reference: inspiration.png')).toBeVisible();
  await page.getByRole('tab', { name: 'Design board' }).click();
  await expect(page.getByAltText('Reference: inspiration.png')).toBeVisible();
});
