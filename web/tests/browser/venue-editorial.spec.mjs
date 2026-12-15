import { test, expect } from '@playwright/test';

test('an event date gives calendar years, months and days and survives a return visit', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2028, 0, 31, 12));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const countdown = page.locator('.venue-countdown');
  const date = countdown.getByLabel('Your celebration date');
  await expect(date).toHaveValue('');
  await date.fill('2029-03-02');
  await expect(countdown.getByRole('status')).toHaveText(
    '1 year, 1 month, 2 days until your event.',
  );
  await date.fill('2028-02-29');
  await expect(countdown.getByRole('status')).toHaveText(
    '0 years, 1 month, 0 days until your event.',
  );
  await page.reload();
  await expect(date).toHaveValue('2028-02-29');
  await date.fill('');
  await expect(countdown.getByRole('status')).toHaveText('Choose a date to see your countdown.');
  await expect(page.locator('.venue-detail-columns h3')).toHaveText([
    'YOUR OCCASION',
    'YOUR STYLE',
    'YOUR VENUE',
    'YOUR INSPIRATION',
    'YOUR CONTACT',
    'YOUR REVIEW',
  ]);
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
