import { test, expect } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`experience word rolls stay masked during rapid changes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('./#experience');
    const links = page.locator('.venue-experience-list > a');
    const setting = links.nth(1);
    const track = setting.locator('.experience-label-track');
    await expect(page.getByRole('link', { name: 'Begin your event' })).toBeInViewport();
    await expect
      .poll(() =>
        setting
          .locator('.experience-row-ink')
          .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42),
      )
      .toBe(0);
    await setting.focus();
    await expect(setting).toHaveClass('is-current');
    await expect
      .poll(() => track.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42))
      .toBeLessThan(-1);
    const intermediate = await track.evaluate((el) => ({
      y: new DOMMatrix(getComputedStyle(el).transform).m42,
      height: el.getBoundingClientRect().height,
      overflow: getComputedStyle(el.parentElement).overflowY,
    }));
    expect(intermediate.y).toBeGreaterThan(-intermediate.height / 2);
    expect(intermediate.overflow).toBe('clip');
    await page.screenshot({ path: `../qa/scene-word-roll-${width}.png` });
    await links.nth(2).focus();
    await links.nth(0).focus();
    await links.nth(1).focus();
    await expect
      .poll(() =>
        track.evaluate((el) =>
          Math.abs(
            new DOMMatrix(getComputedStyle(el).transform).m42 +
              el.getBoundingClientRect().height / 2,
          ),
        ),
      )
      .toBeLessThan(0.1);
    await expect
      .poll(() =>
        page
          .locator('[data-experience-layer="Debut"]')
          .evaluate((el) => Number(getComputedStyle(el).opacity)),
      )
      .toBe(1);
    await expect(page.locator('[data-experience-layer]')).toHaveCount(3);
    expect(
      await page
        .locator('.venue-experience-backing')
        .evaluate((el) => getComputedStyle(el).opacity),
    ).toBe('1');
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect
      .poll(() =>
        page
          .locator('.venue-experience')
          .evaluate(
            (el) =>
              el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
          ),
      )
      .toBe(0);
  });
}

test('six process chapters and contact rules replay without moving the form', async ({ page }) => {
  await page.goto('./#venue');
  const first = page.locator('.process-number-ink').first();
  await expect(page.locator('.venue-large-number')).toHaveText([
    '01',
    '02',
    '03',
    '04',
    '05',
    '06',
  ]);
  await first.scrollIntoViewIfNeeded();
  await expect
    .poll(() => first.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42))
    .toBe(0);
  await page.locator('.venue-manifesto').scrollIntoViewIfNeeded();
  await expect
    .poll(() => first.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42))
    .toBeGreaterThan(50);
  await first.scrollIntoViewIfNeeded();
  await expect
    .poll(() => first.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42))
    .toBe(0);
  await page.screenshot({ path: '../qa/scene-six-chapters.png' });
  const name = page.locator('.venue-enquiry input[name="name"]');
  await name.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      name
        .locator('..')
        .evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--field-rule'))),
    )
    .toBe(1);
  await name.fill('Scene check');
  expect(await name.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
  await expect(name).toHaveValue('Scene check');
  await page.screenshot({ path: '../qa/scene-contact-writing.png' });
});
