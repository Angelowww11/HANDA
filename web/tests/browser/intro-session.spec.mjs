import { test, expect } from '@playwright/test';

test('the intro plays once per browser session and stays dismissed after refresh', async ({
  page,
  browser,
}) => {
  await page.goto('./');
  await expect(page.locator('.venue-intro')).toBeVisible();
  await page.getByRole('button', { name: 'Skip introduction' }).click();
  await expect(page.locator('.venue-intro')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.venue-hero')).toBeVisible();
  await expect(page.locator('.venue-intro')).toHaveCount(0);
  const fresh = await browser.newContext();
  const next = await fresh.newPage();
  await next.goto(page.url());
  await expect(next.locator('.venue-intro')).toBeVisible();
  await fresh.close();
});
