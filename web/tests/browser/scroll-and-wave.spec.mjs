import { test, expect } from './auth.fixture.mjs';

const scroll = async (page, selector, fraction) => {
  await page
    .locator(selector)
    .first()
    .evaluate(
      (el, f) =>
        scrollTo({
          top: scrollY + el.getBoundingClientRect().top - innerHeight * f,
          behavior: 'instant',
        }),
      fraction,
    );
  await page.waitForTimeout(1000);
};
const pose = (el) => {
  const m = new DOMMatrix(getComputedStyle(el).transform);
  return { x: m.m41, y: m.m42, a: m.m11, b: m.m12, c: m.m21, d: m.m22 };
};
for (const width of [390, 1440]) {
  test(`scroll controls the thread, process rules, straight invitation and moodboard at ${width}px`, async ({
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
    const thread = page.locator('.thread-draw');
    await scroll(page, '.venue-heritage', 0.8);
    const pathA = await thread.getAttribute('d');
    const offsetA = await thread.evaluate((el) =>
      parseFloat(getComputedStyle(el).strokeDashoffset),
    );
    await page.locator('.venue-heritage').evaluate((el) =>
      scrollTo({
        top: scrollY + el.getBoundingClientRect().top + el.clientHeight * 0.45,
        behavior: 'instant',
      }),
    );
    await page.waitForTimeout(1200);
    const pathB = await thread.getAttribute('d');
    const offsetB = await thread.evaluate((el) =>
      parseFloat(getComputedStyle(el).strokeDashoffset),
    );
    expect(pathA).not.toBe(pathB);
    expect(offsetB).toBeLessThan(offsetA);
    await page.waitForTimeout(400);
    expect(await thread.getAttribute('d')).toBe(pathB);
    await scroll(page, '.venue-heritage', 0.8);
    expect(
      await thread.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)),
    ).toBeCloseTo(offsetA, 2);
    const card = page.locator('.venue-detail-columns > div').first();
    await scroll(page, '.venue-detail-columns > div', 0.8);
    const first = await card.locator('.process-number-ink').evaluate(pose);
    const ruleA = await card.evaluate((el) =>
      Number(getComputedStyle(el).getPropertyValue('--line-progress')),
    );
    expect(first.y).toBeGreaterThan(0);
    expect(first.x).toBe(0);
    expect(first.b + first.c).toBe(0);
    await scroll(page, '.venue-detail-columns > div', 0.25);
    const last = await card.locator('.process-number-ink').evaluate(pose);
    expect(last.y).toBeCloseTo(0, 0);
    expect(last.a).toBe(1);
    const ruleB = await card.evaluate((el) =>
      Number(getComputedStyle(el).getPropertyValue('--line-progress')),
    );
    expect(ruleB).toBeGreaterThan(ruleA);
    expect(
      await card
        .locator('.venue-large-number')
        .evaluate((el) => getComputedStyle(el, '::after').transform),
    ).toBe('matrix(1, 0, 0, 1, 0, 0)');
    await page.screenshot({ path: `../qa/v4-process-${width}.png` });
    await scroll(page, '.venue-statement', 0.55);
    const lines = await page.locator('.invitation-line > span').evaluateAll((nodes) =>
      nodes.map((el) => {
        const m = new DOMMatrix(getComputedStyle(el).transform);
        return { x: m.m41, y: m.m42, b: m.m12, c: m.m21 };
      }),
    );
    expect(lines[0].x).toBeLessThan(0);
    expect(lines[1].x).toBeGreaterThan(0);
    expect(lines.every((p) => p.y === 0 && p.b === 0 && p.c === 0)).toBe(true);
    await page.screenshot({ path: `../qa/v4-invitation-middle-${width}.png` });
    const frame = page.locator('.venue-journal-frame').first();
    await scroll(page, '.venue-journal-grid > button', 0.8);
    const clipA = await frame.evaluate((el) => getComputedStyle(el).clipPath);
    const imageA = await frame.locator('img').evaluate(pose);
    expect(clipA).toMatch(/^inset\(0(?:px|%)? /);
    expect(imageA.x).toBeLessThan(0);
    expect(imageA.y).toBe(0);
    await scroll(page, '.venue-journal-grid > button', 0.28);
    expect(await frame.evaluate((el) => getComputedStyle(el).clipPath)).toMatch(
      /^inset\(0(?:px|%)?\)/,
    );
    await page.screenshot({ path: `../qa/v4-moodboard-${width}.png` });
    await scroll(page, '.venue-journal-grid > button', 0.8);
    expect(await frame.evaluate((el) => getComputedStyle(el).clipPath)).toBe(clipA);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
  });
}

test('workspace waves originate at the pressed point, vary, and survive interruption', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    window.waveFrames = [];
    Element.prototype.animate = function (frames, options) {
      const a = animate.call(this, frames, options);
      if (options.pseudoElement?.includes('handa-')) {
        window.waveFrames.push({
          pseudo: options.pseudoElement,
          frames,
          duration: options.duration,
        });
        a.pause();
        a.currentTime = options.duration * 0.4;
      }
      return a;
    };
  });
  await page.goto('./#overview');
  const create = page.getByRole('button', { name: 'Create an event', exact: true });
  const box = await create.boundingBox();
  await create.click({ position: { x: 15, y: 12 } });
  await expect(page.locator('html')).toHaveAttribute('data-wave-variant', 'bloom');
  const first = await page.evaluate(() =>
    window.waveFrames.find((f) => f.pseudo === '::view-transition-new(handa-scene)'),
  );
  const point = first.frames[0].clipPath.match(/at ([\d.]+)px ([\d.]+)px/);
  expect(Number(point[1])).toBeCloseTo(box.x + 15, 0);
  expect(Number(point[2])).toBeCloseTo(box.y + 12, 0);
  await page.screenshot({ path: '../qa/v4-bloom-middle.png' });
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await nav.getByRole('button', { name: 'Design studio', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-wave-variant', 'orbit');
  await expect(page.locator('.handa-shockwave-ink')).toHaveCount(1);
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  expect(await page.locator('.room-canvas').evaluate((el) => getComputedStyle(el).transform)).toBe(
    'none',
  );
  await page.screenshot({ path: '../qa/v4-orbit-middle.png' });
  await nav.getByRole('button', { name: 'Quotations', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-wave-variant', 'seal');
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          getComputedStyle(document.documentElement, '::view-transition-new(handa-wave)').clipPath,
      ),
    )
    .toMatch(/^path\(/);
  await page.screenshot({ path: '../qa/v4-seal-middle.png' });
  await page.evaluate(() =>
    document.getAnimations().forEach((a) => {
      if (a.effect?.pseudoElement?.includes('handa-')) a.finish();
    }),
  );
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expect(page.locator('.handa-shockwave-ink')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await nav.getByRole('button', { name: 'Design studio', exact: true }).click();
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  await expect(page.locator('.handa-shockwave-ink')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  expect(errors).toEqual([]);
});

test('bottom lettering remains visible long enough to read its transformation', async ({
  page,
}) => {
  await page.goto('./#contact');
  const mark = page.locator('.venue-signature');
  await mark.scrollIntoViewIfNeeded();
  await expect(mark).toHaveAttribute('data-decoding', '');
  await page.waitForTimeout(900);
  await expect(mark).toHaveAttribute('data-decoding', '');
  await expect(mark).not.toHaveAttribute('data-decoding', '');
  expect(await mark.locator('[data-letter]').allTextContents()).toEqual(Array.from('ALBERTO’S'));
});
