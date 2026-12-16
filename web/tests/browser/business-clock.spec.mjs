import { test, expect } from '@playwright/test';

test('the large business register ticks each second, rolls through midnight, and stays still with reduced motion', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-16T15:59:58Z') });
  await page.clock.pauseAt(new Date('2026-12-16T15:59:58Z'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#venue');
  await page.evaluate(() => document.fonts.ready);
  await page.clock.runFor(2000);
  await expect
    .poll(() =>
      page
        .locator('[data-section="venue"]')
        .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
    )
    .toBeLessThan(5);
  await page.clock.setSystemTime(new Date('2026-12-16T15:59:58Z'));
  const counter = page.locator('.venue-business-history');
  await counter.scrollIntoViewIfNeeded();
  await expect(counter.getByRole('timer')).toHaveCount(1);
  await expect(counter.locator('[data-clock-unit]')).toHaveCount(6);
  await expect(counter.locator('.venue-clock-live')).toHaveCount(0);
  await expect(counter).toHaveAttribute('data-visible', '');
  await expect(counter.getByRole('timer')).toHaveAttribute(
    'aria-label',
    '15 years, 0 months, 0 days, 23 hours, 59 minutes, 58 seconds of business operation.',
  );
  const year = counter.locator('[data-clock-unit="years"] .venue-register');
  expect(await year.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(
    110,
  );
  await page.clock.runFor(1100);
  await expect(counter.getByRole('timer')).toHaveAttribute(
    'aria-label',
    '15 years, 0 months, 0 days, 23 hours, 59 minutes, 59 seconds of business operation.',
  );
  await page.clock.runFor(1000);
  await expect(counter.getByRole('timer')).toHaveAttribute(
    'aria-label',
    '15 years, 0 months, 1 day, 0 hours, 0 minutes, 0 seconds of business operation.',
  );
  await expect(counter.getByRole('status')).toHaveText(
    '15 years, 0 months, 1 day of business operation.',
  );
  expect(
    await counter
      .locator('.register-stack')
      .evaluateAll((nodes) =>
        nodes.every((el) => !el.getAnimations().some((a) => a.playState === 'running')),
      ),
  ).toBe(true);
});

for (const width of [390, 1440]) {
  test(`the business register has visible rolling frames without horizontal clipping at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#venue');
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() =>
        page
          .locator('[data-section="venue"]')
          .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
      )
      .toBeLessThan(5);
    const counter = page.locator('.venue-business-history');
    await counter.scrollIntoViewIfNeeded();
    await expect(counter).toHaveAttribute('data-visible', '');
    const year = counter.locator('[data-clock-unit="years"] .register-stack').first();
    await expect
      .poll(() => year.evaluate((el) => el.getAnimations().some((a) => a.playState === 'running')))
      .toBe(true);
    const frames = await year.evaluate((el) => {
      const animation = el.getAnimations()[0];
      animation.pause();
      const original = animation.currentTime;
      const samples = [100, 400, 900].map((time) => {
        animation.currentTime = time;
        return new DOMMatrix(getComputedStyle(el).transform).m42;
      });
      animation.currentTime = original;
      animation.play();
      return samples;
    });
    expect(new Set(frames).size).toBe(3);
    const boxes = await counter.locator('.venue-register').evaluateAll((nodes) =>
      nodes.map((el) => {
        const bounds = el.getBoundingClientRect();
        const cell = el.querySelector('.register-cell').getBoundingClientRect();
        return { x: bounds.x, right: bounds.right, cellWidth: cell.width, height: cell.height };
      }),
    );
    expect(boxes.every((box) => box.x >= 0 && box.right <= width && box.height > 45)).toBe(true);
    const rowTops = await counter
      .locator('[data-clock-unit]')
      .evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().top)));
    expect(new Set(rowTops).size).toBe(width > 650 ? 1 : 2);
    await expect
      .poll(() =>
        counter
          .locator('[data-calendar-unit] .register-stack')
          .evaluateAll((nodes) =>
            nodes.every((el) => !el.getAnimations().some((a) => a.playState === 'running')),
          ),
      )
      .toBe(true);
    await page.screenshot({ path: `../qa/business-clock-${width}.png` });
  });
}
