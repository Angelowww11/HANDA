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

test('the reduced-motion FAQ keeps all questions readable and disclosures usable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#gallery');
  const faq = page.locator('.venue-faq');
  await faq.scrollIntoViewIfNeeded();
  await expect(faq.locator('.faq-heading-line > span').first()).toHaveCSS('transform', 'none');
  await expect(faq.locator('.faq-question-label').first()).toHaveCSS('opacity', '1');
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
