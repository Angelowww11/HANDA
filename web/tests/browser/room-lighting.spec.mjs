import { test, expect } from './auth.fixture.mjs';
import path from 'node:path';
test('evening dims the measured room, staggers its table lights and follows canvas panning', async ({
  page,
}) => {
  await page.goto('./#studio');
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('handa.prototype.v1'));
    state.events.find((event) => event.id === state.selectedId).zones = [
      { id: 'qa-dance', name: 'Dance floor', x: 9, y: 11, width: 4, height: 2 },
    ];
    localStorage.setItem('handa.prototype.v1', JSON.stringify(state));
  });
  await page.reload();
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
  await page
    .locator('.room-canvas canvas')
    .first()
    .evaluate((el) => (el.dataset.instance = 'day-canvas'));
  await page.getByRole('button', { name: 'Evening', exact: true }).click();
  const lighting = page.locator('.room-lighting');
  await expect(lighting).toHaveAttribute('data-lighting', 'evening');
  await expect
    .poll(() =>
      lighting
        .locator('.room-lighting-veil')
        .evaluate((el) => Number(getComputedStyle(el).opacity)),
    )
    .toBeGreaterThan(0.75);
  await expect(lighting.locator('.table-candle-glow')).toHaveCount(8);
  expect(await lighting.locator('.table-candle-glow').nth(1).getAttribute('data-light-delay')).toBe(
    '40',
  );
  await expect
    .poll(() =>
      lighting
        .locator('.table-candle-glow')
        .last()
        .evaluate((el) => Number(getComputedStyle(el).opacity)),
    )
    .toBeGreaterThan(0.99);
  await expect(lighting.locator('.dance-floor-glow')).toHaveCount(1);
  const before = await lighting.locator('.table-candle-glow').first().getAttribute('transform');
  await page.locator('.room-canvas').hover();
  await page.mouse.wheel(0, 60);
  await expect(lighting.locator('.table-candle-glow').first()).not.toHaveAttribute(
    'transform',
    before,
  );
  await expect(page.locator('.room-canvas canvas').first()).toHaveAttribute(
    'data-instance',
    'day-canvas',
  );
  if (process.env.HANDA_CAPTURE === '1')
    await page
      .locator('.room-canvas-frame')
      .screenshot({ path: path.resolve('../design/dec17/signature-c-evening.png') });
  await page.getByRole('button', { name: 'Day', exact: true }).click();
  await expect
    .poll(() =>
      lighting
        .locator('.room-lighting-veil')
        .evaluate((el) => Number(getComputedStyle(el).opacity)),
    )
    .toBeLessThan(0.01);
});
test('reduced motion keeps lighting usable at 390px and restores the selected view after refresh', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#studio');
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state', 'ready');
  await page.getByRole('button', { name: 'Evening', exact: true }).click();
  await expect
    .poll(
      () =>
        page.locator('.room-lighting-veil').evaluate((el) => Number(getComputedStyle(el).opacity)),
      { timeout: 500 },
    )
    .toBeGreaterThan(0.75);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Evening', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect
    .poll(() =>
      page.locator('.room-lighting-veil').evaluate((el) => Number(getComputedStyle(el).opacity)),
    )
    .toBeGreaterThan(0.75);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
