import { test, expect } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`experience letter turns stay masked during rapid changes at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('./#experience');
    const links = page.locator('.venue-experience-list > a');
    const setting = links.nth(1);
    const track = setting.locator('.experience-label-track');
    const glyph = setting.locator('.experience-caption-char').first();
    await expect(page.getByRole('link', { name: 'Begin your event' })).toBeInViewport();
    await expect
      .poll(() =>
        setting
          .locator('.experience-row-ink')
          .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42),
      )
      .toBe(0);
    await expect
      .poll(() =>
        setting
          .locator('.experience-caption-ink')
          .last()
          .evaluate((el) => Number(getComputedStyle(el).opacity)),
      )
      .toBe(1);
    const before = await setting.boundingBox();
    await setting.focus();
    await expect(setting).toHaveClass('is-current');
    await expect
      .poll(() => glyph.evaluate((el) => el.getAnimations().some((a) => a.playState === 'running')))
      .toBe(true);
    const intermediate = await glyph.evaluate((el) => {
      const animation = el.getAnimations()[0];
      const previous = animation.currentTime;
      animation.pause();
      const samples = [60, 100, 160, 240, 500].map((time) => {
        animation.currentTime = time;
        const matrix = new DOMMatrix(getComputedStyle(el).transform);
        return { rotation: matrix.m22, opacity: Number(getComputedStyle(el).opacity) };
      });
      const result = {
        rotation: Math.min(...samples.map((s) => s.rotation)),
        opacity: Math.min(...samples.map((s) => s.opacity)),
      };
      animation.currentTime = previous;
      animation.play();
      return result;
    });
    expect(intermediate.rotation).toBeLessThan(0.9);
    expect(intermediate.opacity).toBeLessThan(1);
    expect(await track.evaluate((el) => getComputedStyle(el.parentElement).overflowY)).toBe('clip');
    await expect(track.locator(':scope > span')).toHaveCount(1);
    await page.screenshot({ path: `../qa/scene-word-roll-${width}.png` });
    await links.nth(2).focus();
    await links.nth(0).focus();
    await links.nth(1).focus();
    await expect
      .poll(() =>
        setting
          .locator('.experience-caption-char')
          .evaluateAll((nodes) =>
            nodes.every(
              (el) =>
                getComputedStyle(el).transform === 'none' &&
                Number(getComputedStyle(el).opacity) === 1,
            ),
          ),
      )
      .toBe(true);
    const after = await setting.boundingBox();
    expect(after.y).toBeCloseTo(before.y, 1);
    expect(after.height).toBeCloseTo(before.height, 1);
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
  const chapter = page.locator('.venue-detail-columns > div').first();
  const print = () =>
    chapter.evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--process-print')));
  await chapter.evaluate((el) =>
    scrollTo({ top: scrollY + el.getBoundingClientRect().top - 80, behavior: 'instant' }),
  );
  await expect.poll(print).toBeGreaterThan(0.99);
  expect(await first.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42)).toBe(0);
  await page.locator('.venue-manifesto').scrollIntoViewIfNeeded();
  await expect.poll(print).toBeLessThan(0.01);
  await chapter.evaluate((el) =>
    scrollTo({ top: scrollY + el.getBoundingClientRect().top - 80, behavior: 'instant' }),
  );
  await expect.poll(print).toBeGreaterThan(0.99);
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
