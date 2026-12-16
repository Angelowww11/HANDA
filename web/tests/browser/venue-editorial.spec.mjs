import { test, expect } from '@playwright/test';

test('the business counter measures elapsed operation and ignores old customer dates', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-16T04:00:00Z'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('handa.countdown.date', '2029-03-02'));
  await page.goto('./');
  const counter = page.locator('.venue-business-history');
  await expect(counter.locator('input')).toHaveCount(0);
  await expect(counter.getByRole('status')).toHaveText(
    '15 years, 0 months, 0 days of business operation.',
  );
  await expect(counter).toHaveAttribute('data-precision', 'second');
  await expect(
    counter.getByText('Provisional opening date · midnight, Manila time.'),
  ).toBeVisible();
  await expect(counter.locator('.venue-countdown-values > div')).toHaveCount(3);
  await expect(counter.locator('.venue-countdown-values .register-stack i:last-child')).toHaveText([
    '1',
    '5',
    '0',
    '0',
    '0',
    '0',
  ]);
  await counter.screenshot({ path: test.info().outputPath('business-history.png') });
  await page.clock.setFixedTime(new Date('2027-01-17T04:00:00Z'));
  await page.reload();
  await expect(counter.getByRole('status')).toHaveText(
    '15 years, 1 month, 1 day of business operation.',
  );
  await expect(page.locator('.venue-detail-columns h3')).toHaveText([
    'YOUR OCCASION',
    'YOUR STYLE',
    'YOUR VENUE',
    'YOUR INSPIRATION',
    'YOUR CONTACT',
    'YOUR REVIEW',
  ]);
});

test('business digits replay on return and isolate each rolling row', async ({ page }) => {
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
  await expect
    .poll(() => counter.evaluate((el) => el.getAnimations({ subtree: true }).length))
    .toBeGreaterThan(0);
  await expect
    .poll(() =>
      counter
        .locator('.venue-countdown-values .register-stack')
        .evaluateAll((nodes) =>
          nodes.every((el) => !el.getAnimations().some((a) => a.playState === 'running')),
        ),
    )
    .toBe(true);
  const clipping = await counter.locator('.register-stack i').evaluateAll((rows) =>
    rows.map((row) => {
      const style = getComputedStyle(row);
      return {
        clip: style.overflow,
        size: row.getBoundingClientRect().height,
        line: parseFloat(style.lineHeight),
      };
    }),
  );
  expect(clipping.every((row) => row.clip === 'clip' && Math.abs(row.size - row.line) < 1)).toBe(
    true,
  );
  const stack = counter.locator('.register-stack').first();
  const finalTransform = await stack.evaluate((el) => getComputedStyle(el).transform);
  await page.locator('.venue-footer').scrollIntoViewIfNeeded();
  await expect(counter).not.toHaveAttribute('data-visible', '');
  await counter.scrollIntoViewIfNeeded();
  await expect(counter).toHaveAttribute('data-visible', '');
  const playing = await stack.evaluate((el) =>
    el.getAnimations().some((a) => a.playState === 'running'),
  );
  expect(playing).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect
    .poll(() => stack.evaluate((el) => getComputedStyle(el).transform))
    .toBe(finalTransform);
});

test('the footer decodes on return and hover with stationary letter slots', async ({ page }) => {
  await page.goto('./');
  const mark = page.getByRole('link', { name: 'Alberto’s — back to top' });
  await mark.scrollIntoViewIfNeeded();
  await expect(mark).not.toHaveAttribute('data-decoding', '');
  const positions = () =>
    mark
      .locator('.signature-slot')
      .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().x));
  const before = await positions();
  await mark.evaluate((el) => {
    window.footerFrames = [];
    window.footerWatch = new MutationObserver(() => {
      const letters = [...el.querySelectorAll('[data-letter]')];
      const overflow = letters.map((letter) => {
        const range = document.createRange();
        range.selectNodeContents(letter);
        return (
          range.getBoundingClientRect().width - letter.parentElement.getBoundingClientRect().width
        );
      });
      window.footerFrames.push({
        text: letters.map((letter) => letter.textContent).join(''),
        overflow: Math.max(...overflow),
        positions: letters.map((letter) => letter.parentElement.getBoundingClientRect().x),
      });
    });
    window.footerWatch.observe(el, { subtree: true, childList: true, characterData: true });
  });
  await mark.hover();
  await expect.poll(() => page.evaluate(() => window.footerFrames.length)).toBeGreaterThan(0);
  await expect(mark).not.toHaveAttribute('data-decoding', '');
  const frames = await page.evaluate(() => {
    window.footerWatch.disconnect();
    return window.footerFrames;
  });
  expect(frames.some((frame) => frame.text !== 'ALBERTO’S')).toBe(true);
  expect(Math.max(...frames.map((frame) => frame.overflow))).toBeLessThan(1.5);
  expect(frames.every((frame) => frame.positions.every((x, i) => x === before[i]))).toBe(true);
  expect(await positions()).toEqual(before);
  expect(await mark.locator('[data-letter]').allTextContents()).toEqual(Array.from('ALBERTO’S'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.mouse.move(0, 0);
  await mark.hover();
  await expect(mark).not.toHaveAttribute('data-decoding', '');
});
