import { test, expect } from './auth.fixture.mjs';

for (const [width, height] of [
  [1440, 1000],
  [1366, 768],
  [1280, 600],
  [1024, 640],
  [768, 1000],
  [390, 844],
]) {
  test(`process numbers retain 24px clearance and draw in sequence at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const pinned = width >= 768;
    await page.goto('./#venue');
    const section = page.locator('.setting-process');
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    if (pinned) await expect(section).toHaveClass(/has-process-pin/);
    else await expect(section).not.toHaveClass(/has-process-pin/);
    await page.waitForTimeout(900);
    await section.evaluate((el) =>
      scrollTo({ top: el.getBoundingClientRect().top + scrollY - 180, behavior: 'instant' }),
    );
    await page.waitForTimeout(100);
    await expect(section.locator('.process-icon')).toHaveCount(0);
    const values = await section.locator('.process-stage').evaluateAll((cards) =>
      cards.map((card) => {
        const number = card.querySelector('.process-number-ink');
        return {
          gap:
            card.querySelector('h3').getBoundingClientRect().top -
            card.querySelector('.venue-large-number').getBoundingClientRect().bottom,
          figures: getComputedStyle(number).fontVariantNumeric,
        };
      }),
    );
    for (const value of values) {
      expect(value.gap).toBeGreaterThanOrEqual(24);
      expect(value.figures).toContain('lining-nums');
    }
    if (pinned) await expect(section).toHaveClass(/has-process-pin/);
    else await expect(section).not.toHaveClass(/has-process-pin/);
    const before = await section
      .locator('.process-path path')
      .evaluateAll((paths) =>
        paths.map((path) => getComputedStyle(path).strokeDashoffset).join(','),
      );
    await page.evaluate(
      (distance) => scrollBy({ top: distance, behavior: 'instant' }),
      pinned ? 650 : 350,
    );
    await expect
      .poll(() =>
        section
          .locator('.process-path path')
          .evaluateAll((paths) =>
            paths.map((path) => getComputedStyle(path).strokeDashoffset).join(','),
          ),
      )
      .not.toBe(before);
    if (pinned) {
      await section.evaluate((el) => {
        const top = scrollY + el.parentElement.getBoundingClientRect().top;
        scrollTo({ top: top + innerHeight * 2.2 * 0.94, behavior: 'instant' });
      });
      await expect(section.locator('[data-reached="true"]')).toHaveCount(6);
      const layout = await section.evaluate((el) => {
        const links = [...el.querySelectorAll('.process-start')];
        return {
          top: el.getBoundingClientRect().top,
          bottom: Math.max(...links.map((link) => link.getBoundingClientRect().bottom)),
          height: innerHeight,
        };
      });
      expect(Math.abs(layout.top)).toBeLessThan(2);
      expect(layout.bottom).toBeLessThan(layout.height);
    }
    await page.screenshot({ path: `../qa/process-steps-${width}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
  });
}

test('reduced motion removes the process pin and direct links open their step', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#venue');
  await expect(page.locator('.setting-process')).not.toHaveClass(/has-process-pin/);
  const start = page.getByRole('link', { name: 'Add inspiration' });
  await start.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Continue with demo account' }).click();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '4');
  await expect(page.getByRole('heading', { name: 'Your inspiration', exact: true })).toBeVisible();
});
