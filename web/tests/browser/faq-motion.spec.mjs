import { test, expect } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`the FAQ prints its heading and questions, replays, and keeps native keyboard actions at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('./#gallery');
    await expect(page.locator('.constellation-stage')).toBeInViewport();
    const faq = page.locator('.venue-faq');
    const heading = faq.locator('.faq-heading-line > span').first();
    const row = faq.locator('details').first();
    const label = row.locator('.faq-question-label');
    const position = async (offset) =>
      faq.evaluate((el, top) => {
        scrollTo({ top: scrollY + el.getBoundingClientRect().top - top, behavior: 'instant' });
      }, offset);
    const translated = (locator) =>
      locator.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);

    await position(1120);
    await expect.poll(() => translated(heading)).toBeGreaterThan(35);
    await position(100);
    await expect
      .poll(() =>
        heading.evaluate((el) => {
          const style = getComputedStyle(el);
          const y = new DOMMatrix(style.transform).m42;
          return y > 1 && Number(style.opacity) > 0.2 && Number(style.opacity) < 1;
        }),
      )
      .toBe(true);
    await expect.poll(() => translated(heading)).toBeLessThan(1);

    // Phone questions enter after the introduction. Their scroll entrances remain independent.
    await row.evaluate((el) =>
      scrollTo({ top: scrollY + el.getBoundingClientRect().top - 150, behavior: 'instant' }),
    );
    await expect.poll(() => translated(label)).toBeLessThan(1);
    await expect(row).toHaveCSS('--question-rule', '1');
    const summary = row.locator('summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(row).toHaveAttribute('open', '');
    await expect(row.locator('p')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(row).not.toHaveAttribute('open');
    await summary.evaluate((el) => el.blur());

    await position(1120);
    await expect.poll(() => translated(heading)).toBeGreaterThan(35);
    await position(100);
    await expect.poll(() => translated(heading)).toBeLessThan(1);
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
  });
}

for (const width of [1440, 390]) {
  test(`the final FAQ question and closing rule enter together and replay at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#gallery');
    await page.evaluate(() => document.fonts.ready);
    const row = page.locator('.venue-faq details').last();
    const move = (top) =>
      row.evaluate((el, target) => {
        scrollTo({ top: scrollY + el.getBoundingClientRect().top - target, behavior: 'instant' });
      }, top);
    const pose = () =>
      row.evaluate((el) => {
        const question = el.querySelector('.faq-question-label');
        const printed = getComputedStyle(question);
        return {
          rule: new DOMMatrix(getComputedStyle(el, '::after').transform).a,
          y: new DOMMatrix(printed.transform).m42,
          opacity: Number(printed.opacity),
        };
      });

    await move(1120);
    await expect.poll(async () => (await pose()).rule).toBe(0);
    await expect.poll(async () => (await pose()).y).toBeGreaterThan(10);
    await move(500);
    await expect
      .poll(async () => {
        const state = await pose();
        return state.rule > 0.01 && state.rule < 0.98 && state.y > 0.5 && state.opacity > 0;
      })
      .toBe(true);
    await expect.poll(async () => (await pose()).rule).toBe(1);
    await expect.poll(async () => (await pose()).y).toBeLessThan(0.1);
    await expect(row).toHaveCSS('border-bottom-color', 'rgba(0, 0, 0, 0)');

    // Leave below the question, then return upward through its entrance.
    await move(-180);
    await expect.poll(async () => (await pose()).rule).toBe(0);
    await move(150);
    await expect
      .poll(async () => {
        const state = await pose();
        return state.rule > 0.01 && state.rule < 0.98 && state.y > 0.5;
      })
      .toBe(true);
    await expect.poll(async () => (await pose()).rule).toBe(1);

    // Moving back above the entrance reverses both the question and its rule.
    await move(1120);
    await expect.poll(async () => (await pose()).rule).toBe(0);
    await expect.poll(async () => (await pose()).y).toBeGreaterThan(10);
    await row.locator('summary').focus();
    await expect.poll(async () => (await pose()).rule).toBe(1);
    await page.keyboard.press('Enter');
    await expect(row).toHaveAttribute('open', '');
    await expect(row.locator('p')).toBeVisible();
  });
}

test('the reduced-motion FAQ keeps all questions readable and disclosures usable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#gallery');
  const faq = page.locator('.venue-faq');
  await faq.scrollIntoViewIfNeeded();
  await expect(faq.locator('.faq-heading-line > span').first()).toHaveCSS('transform', 'none');
  await expect(faq.locator('.faq-question-label').first()).toHaveCSS('opacity', '1');
  expect(
    await faq
      .locator('details')
      .last()
      .evaluate((el) => new DOMMatrix(getComputedStyle(el, '::after').transform).a),
  ).toBe(1);
  const summary = faq.locator('summary').first();
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(faq.locator('details').first()).toHaveAttribute('open', '');
  await expect(faq.locator('details p').first()).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(faq.locator('details p').first()).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(faq.locator('details').first()).not.toHaveAttribute('open');
});
