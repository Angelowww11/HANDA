import { test, expect } from '@playwright/test';

test('the countdown uses calendar months and saves the chosen date', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2028, 0, 31, 12));
  await page.goto('./#venue');
  const date = page.getByLabel('Your celebration date');
  await expect(date).toHaveValue('2029-01-01');
  await date.fill('2029-03-02');
  await expect(page.locator('.countdown-digits b')).toHaveText(['01', '01', '02']);
  await page.reload();
  await expect(date).toHaveValue('2029-03-02');
  await expect(page.locator('.venue-planning-index h3')).toHaveText([
    'Occasion',
    'Style',
    'Venue',
    'Inspiration',
    'Contact',
    'Review',
  ]);
});

test('the footer signature replays on return without changing its hover geometry', async ({
  page,
}) => {
  await page.goto('./#contact');
  const mark = page.locator('.signature-lettering');
  await mark.scrollIntoViewIfNeeded();
  await expect(mark).toHaveAttribute('data-visible', '');
  const spacing = await mark.evaluate((el) => getComputedStyle(el).letterSpacing);
  await mark.hover();
  expect(await mark.evaluate((el) => getComputedStyle(el).letterSpacing)).toBe(spacing);
  await page.locator('.venue-faq').scrollIntoViewIfNeeded();
  await expect(mark).not.toHaveAttribute('data-visible', '');
  await mark.scrollIntoViewIfNeeded();
  await expect(mark).toHaveAttribute('data-visible', '');
});
