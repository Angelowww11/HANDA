import { test, expect } from './auth.fixture.mjs';

for (const width of [320, 768, 1366]) {
  test(`overview keeps the checklist, date and event selection together at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: width === 320 ? 'reduce' : 'no-preference' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('./#overview');
    const checklist = page.getByLabel('Planning checklist');
    const current = checklist.locator('[aria-current="step"]');
    await expect(current).toContainText('Plan the room');
    await expect(checklist).toContainText('80 seats in the layout');
    await expect(checklist.getByText('1 of 5 steps complete')).toBeVisible();
    await page.getByRole('button', { name: 'Next celebration' }).click();
    await expect(current).toContainText('Confirm the event brief');
    await expect(page.locator('.calendar-heading h3')).toHaveText('February 2027');
    await expect(page.locator('.calendar-grid [aria-pressed=true]')).toHaveText('6');
    await expect(page.locator('.calendar-note')).toContainText('Gabrielle');
    await expect(checklist).toContainText('0 seats in the layout');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await current.click();
    await expect(page.getByLabel('Selected event')).toHaveValue('gabrielle');
    await expect(page.getByRole('tab', { name: 'Event brief' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(errors).toEqual([]);
  });
}

test('My events supports dates, clear filters, and named actions on small screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#events');
  const query = page.getByRole('searchbox', { name: 'Search celebrations' });
  await query.fill('  2027-03-21 ');
  await expect(page.locator('.celebration')).toHaveCount(1);
  await expect(page.locator('.celebration h2')).toContainText('Cruz');
  await page.getByRole('button', { name: 'Confirmed', exact: true }).click();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(query).toHaveValue('');
  await expect(page.locator('.celebration')).toHaveCount(3);
  await query.fill(' DEBUT ');
  await page.getByRole('button', { name: /Review brief for Gabrielle/ }).click();
  await expect(page.getByLabel('Selected event')).toHaveValue('gabrielle');
});

test('long event names stay inside their frame and leave the action visible', async ({ page }) => {
  await page.goto('./#overview');
  await expect(page.locator('.hero')).toBeVisible();
  await page.evaluate(() => {
    const key = 'handa.prototype.v1';
    const saved = JSON.parse(localStorage.getItem(key));
    saved.events[0].name = 'A'.repeat(80);
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  await expect(page.locator('.hero h2')).toContainText('A'.repeat(80));
  for (const width of [1440, 1121, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 820 });
    await page.evaluate(() => document.fonts.ready);
    const fitted = await page.locator('.hero').evaluate((hero) => {
      const action = hero.querySelector('.hero-content button');
      return (
        action.getBoundingClientRect().bottom <= hero.getBoundingClientRect().bottom &&
        hero.scrollWidth <= hero.clientWidth &&
        document.documentElement.scrollWidth <= innerWidth
      );
    });
    expect(fitted, `Event at ${width}px`).toBe(true);
  }
});
