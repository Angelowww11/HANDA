import { test, expect } from './auth.fixture.mjs';

const ready = async (page) => {
  await page.goto('./#venue');
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page
        .locator('[data-section="venue"]')
        .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
    )
    .toBeLessThan(5);
};

for (const width of [390, 1440]) {
  test(`the six drawn process icons and numerals follow scroll in both directions at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await ready(page);
    await expect(page.locator('.process-icon')).toHaveCount(6);
    await expect(page.locator('.process-path')).toHaveCount(1);
    await expect(page.locator('.venue-large-number')).toHaveText([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
    ]);
    const section = page.locator('.setting-process');
    const range = await section.evaluate((el) => {
      const pinned = el.parentElement.classList.contains('pin-spacer');
      const top = scrollY + (pinned ? el.parentElement : el).getBoundingClientRect().top;
      return pinned
        ? { start: top, end: top + innerHeight * 1.5 }
        : { start: top - innerHeight * 0.8, end: top + el.clientHeight - innerHeight * 0.7 };
    });
    for (const fraction of [0.2, 0.8, 0.2]) {
      await page.evaluate(
        (y) => scrollTo({ top: y, behavior: 'instant' }),
        range.start + (range.end - range.start) * fraction,
      );
      await expect
        .poll(async () =>
          Math.abs(Number(await section.getAttribute('data-process-progress')) - fraction),
        )
        .toBeLessThan(0.035);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('.pin-spacer')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
  });
}

for (const width of [390, 1440]) {
  test(`the plain line tracks scrolling immediately in both directions at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await ready(page);
    await expect(page.locator('.celebration-thread path')).toHaveCount(1);
    await expect(page.locator('.celebration-thread g, .celebration-thread circle')).toHaveCount(0);
    const samples = await page.locator('.venue-heritage').evaluate(async (el) => {
      const rect = el.getBoundingClientRect();
      const start = scrollY + rect.top - innerHeight * 0.9;
      const end = scrollY + rect.bottom - innerHeight * 0.75;
      const line = el.querySelector('.thread-draw');
      const frames = async (count) => {
        for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
      };
      const samples = [];
      for (const progress of [0, 0.25, 0.5, 0.8, 1, 0.6, 0.2, 0]) {
        scrollTo({ top: start + (end - start) * progress, behavior: 'instant' });
        await frames(3);
        const offset = parseFloat(getComputedStyle(line).strokeDashoffset);
        await frames(12);
        samples.push({
          progress,
          offset,
          idle: parseFloat(getComputedStyle(line).strokeDashoffset),
        });
      }
      return samples;
    });
    for (const sample of samples) {
      expect(Math.abs(sample.offset - (1 - sample.progress))).toBeLessThan(0.02);
      expect(Math.abs(sample.idle - sample.offset)).toBeLessThan(0.005);
    }
    await page.locator('.venue-heritage').evaluate(async (el) => {
      const rect = el.getBoundingClientRect();
      const start = scrollY + rect.top - innerHeight * 0.9;
      const end = scrollY + rect.bottom - innerHeight * 0.75;
      scrollTo({ top: start + (end - start) * 0.55, behavior: 'instant' });
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    });
    await page.screenshot({ path: `../qa/direct-line-${width}.png` });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect
      .poll(() =>
        page
          .locator('.thread-draw')
          .evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)),
      )
      .toBe(0);
  });
}

test('rapid workspace routes keep controls usable without decorative covers', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./#overview');
  const nav = page.getByRole('navigation', { name: 'Main navigation', exact: true });
  await page.getByRole('button', { name: 'Create an event', exact: true }).click();
  await expect(page.locator('.create-event-page')).toBeVisible();
  await page.getByLabel('Event name', { exact: true }).fill('A responsive route');
  await nav.getByRole('button', { name: 'Design studio', exact: true }).click();
  await nav.getByRole('button', { name: 'Quotations', exact: true }).click();
  await nav.getByRole('button', { name: 'My events 3', exact: true }).click();
  await expect(page.locator('.celebration-grid')).toBeVisible();
  await expect(
    page.locator('.handa-shockwave-ink,.handa-shockwave-frame,.handa-shockwave-art'),
  ).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await nav.getByRole('button', { name: 'Design studio', exact: true }).click();
  await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
  expect(errors).toEqual([]);
});
