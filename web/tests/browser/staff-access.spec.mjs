import { test, expect } from './auth.fixture.mjs';
test('a demo role cannot open the private staff list', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#staff');
  await expect(page.getByRole('heading', { name: 'Staff review', exact: true })).toBeVisible();
  await expect(page.locator('.staff-message')).toHaveText(
    'Sign in with a staff account to open this page.',
  );
  await expect(page.getByRole('region', { name: 'Submitted briefs', exact: true })).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: 'Sign in with a staff account', exact: true }),
  ).toHaveAttribute('href', '#signin?next=staff');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
