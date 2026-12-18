import { test, expect } from '@playwright/test';
import { revealExperience } from './experience.helpers.mjs';
for (const width of [390, 1440]) {
  test(`the experience rises into place and crossfades photographs at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('./#experience');
    await revealExperience(page);
    await expect(
      page.getByRole('link', { name: 'Begin your event', exact: true }),
    ).toBeInViewport();
    await expect
      .poll(() =>
        page
          .locator('.experience-letter-window > span')
          .first()
          .evaluate((el) => Math.abs(new DOMMatrix(getComputedStyle(el).transform).m42)),
      )
      .toBeLessThan(0.1);
    await page.getByRole('link', { name: 'SETTING', exact: true }).focus();
    const target = page.locator('[data-experience-layer="Debut"]');
    await expect
      .poll(() => target.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeGreaterThan(0.99);
    await expect(page.locator('[data-experience-layer]')).toHaveCount(3);
    await expect(page.locator('.venue-experience-backing')).toHaveCSS('opacity', '1');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('link', { name: 'STORY', exact: true }).focus();
    await expect
      .poll(() =>
        page
          .locator('[data-experience-layer="Corporate"]')
          .evaluate((el) => Number(getComputedStyle(el).opacity)),
      )
      .toBeGreaterThan(0.99);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
  });
}
