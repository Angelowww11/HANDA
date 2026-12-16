import { test, expect } from './auth.fixture.mjs';

const ready = async (page) => {
  await page.goto('./#venue');
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page
        .locator('[data-section="venue"]')
        .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
    )
    .toBeLessThan(5);
};

for (const width of [390, 1440]) {
  test(`the chapter drawing stays observable and uses one rule at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await ready(page);
    await expect(page.locator('.process-sketch')).toHaveCount(6);
    expect(
      await page
        .locator('.venue-detail-columns > div')
        .evaluateAll((cards) =>
          cards.every(
            (card) =>
              getComputedStyle(card, '::before').content === 'none' &&
              getComputedStyle(card.querySelector('.venue-large-number'), '::after').content ===
                'none',
          ),
        ),
    ).toBe(true);
    const chapter = page.locator('.venue-detail-columns > div').first();
    await chapter.evaluate((el) =>
      scrollTo({ top: scrollY + el.getBoundingClientRect().top - 90, behavior: 'instant' }),
    );
    const frames = await chapter.evaluate(
      (el) =>
        new Promise((resolve) => {
          const frames = [],
            start = performance.now(),
            ink = el.querySelector('.process-number-ink'),
            sketch = el.querySelector('.process-sketch path');
          const sample = () => {
            const m = new DOMMatrix(getComputedStyle(ink).transform);
            frames.push({
              time: performance.now() - start,
              draw: parseFloat(getComputedStyle(sketch).strokeDashoffset),
              print: Number(getComputedStyle(el).getPropertyValue('--process-print')),
              y: m.m42,
              clip: getComputedStyle(ink).clipPath,
            });
            if (performance.now() - start < 2300) requestAnimationFrame(sample);
            else resolve(frames);
          };
          requestAnimationFrame(sample);
        }),
    );
    expect(
      frames.some((f) => f.time > 450 && f.time < 1000 && f.draw > 0.08 && f.draw < 0.98),
    ).toBe(true);
    expect(frames.every((f) => Math.abs(f.y) < 0.01)).toBe(true);
    expect(new Set(frames.map((f) => f.clip)).size).toBeGreaterThan(10);
    expect(frames.at(-1).print).toBeGreaterThan(0.98);
    await expect(chapter.locator('h3')).toHaveText('YOUR OCCASION');
    await expect(chapter.locator('p')).toBeVisible();
    await page.screenshot({ path: `../qa/v5-chapter-proof-${width}.png` });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(
      await page
        .locator('.process-sketch path')
        .evaluateAll((paths) =>
          paths.every((p) => parseFloat(getComputedStyle(p).strokeDashoffset || '0') === 0),
        ),
    ).toBe(true);
  });
}

test('the full heritage drawing takes a visible catch-up and retains a continuous base', async ({
  page,
}) => {
  await ready(page);
  const line = page.locator('.thread-draw');
  const heritage = page.locator('.venue-heritage');
  // Complete one visit and return before measuring replay. Startup geometry
  // refreshes can finish an immediate test jump while the document settles.
  await heritage.evaluate((el) =>
    scrollTo({
      top: scrollY + el.getBoundingClientRect().bottom - innerHeight * 0.1,
      behavior: 'instant',
    }),
  );
  await expect
    .poll(() => line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)))
    .toBeLessThan(0.01);
  await heritage.evaluate((el) =>
    scrollTo({
      top: scrollY + el.getBoundingClientRect().top - innerHeight * 1.15,
      behavior: 'instant',
    }),
  );
  await expect
    .poll(() => line.evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)))
    .toBeGreaterThan(0.99);
  await page
    .locator('.venue-heritage')
    .evaluate((el) =>
      scrollTo({
        top: scrollY + el.getBoundingClientRect().bottom - innerHeight * 0.1,
        behavior: 'instant',
      }),
    );
  const frames = await line.evaluate(
    (el) =>
      new Promise((resolve) => {
        const frames = [],
          start = performance.now();
        const sample = () => {
          frames.push({
            t: performance.now() - start,
            offset: parseFloat(getComputedStyle(el).strokeDashoffset),
            pen: getComputedStyle(document.querySelector('.heritage-pen')).opacity,
          });
          if (performance.now() - start < 2800) requestAnimationFrame(sample);
          else resolve(frames);
        };
        requestAnimationFrame(sample);
      }),
  );
  expect(frames.some((f) => f.t > 700 && f.t < 1300 && f.offset > 0.12 && f.offset < 0.92)).toBe(
    true,
  );
  expect(frames.at(-1).offset).toBeLessThan(0.01);
  expect(frames.some((f) => Number(f.pen) > 0.8)).toBe(true);
  expect(
    await page.locator('.thread-track').evaluate((el) => Number(getComputedStyle(el).opacity)),
  ).toBeGreaterThan(0.5);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(
    await page.locator('.heritage-pen').evaluate((el) => Number(getComputedStyle(el).opacity)),
  ).toBe(0);
});

test('four illustrated transition shapes open without recovering old pixels or blocking controls', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.craftFrames = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const a = animate.call(this, frames, options);
      if (options?.pseudoElement?.includes('handa-')) {
        window.craftFrames.push({
          frames,
          pseudo: options.pseudoElement,
          duration: options.duration,
        });
        a.pause();
        a.currentTime = options.duration * 0.42;
      }
      return a;
    };
  });
  await page.goto('./#overview');
  const nav = page.getByRole('navigation', { name: 'Main navigation' }),
    art = [],
    profiles = [];
  for (const [variant, label] of [
    ['bloom', 'Create an event'],
    ['orbit', 'Design studio'],
    ['seal', 'Quotations'],
    ['ripple', 'My events 3'],
  ]) {
    await page.evaluate(() => (window.craftFrames = []));
    await (
      variant === 'bloom'
        ? page.getByRole('button', { name: label, exact: true })
        : nav.getByRole('button', { name: label, exact: true })
    ).click();
    await expect(page.locator('html')).toHaveAttribute('data-wave-variant', variant);
    await expect.poll(() => page.evaluate(() => window.craftFrames.length)).toBe(4);
    art.push(await page.locator('.handa-shockwave-art').innerHTML());
    const result = await page.evaluate(() => {
      const opening = window.craftFrames.find(
        (f) => f.pseudo === '::view-transition-new(handa-scene)',
      ).frames;
      const d = (f) => f.clipPath.match(/path\(['"]([\s\S]+)['"]\)/)[1];
      const ctx = document.createElement('canvas').getContext('2d');
      const points = [];
      for (let y = 12; y < innerHeight; y += 42)
        for (let x = 12; x < innerWidth; x += 42) points.push({ x, y, seen: false });
      let recoveries = 0;
      for (const frame of opening) {
        const p = new Path2D(d(frame));
        for (const point of points) {
          const inside = ctx.isPointInPath(p, point.x, point.y);
          if (point.seen && !inside) recoveries++;
          point.seen = inside;
        }
      }
      return {
        recoveries,
        covered: points.every((p) => p.seen),
        segments: (d(opening[16]).match(/C/g) || []).length,
        profile: d(opening[16]).slice(0, 250),
      };
    });
    expect(result.recoveries).toBe(0);
    expect(result.covered).toBe(true);
    expect(result.segments).toBeGreaterThanOrEqual(24);
    profiles.push(result.profile);
    await page.screenshot({ path: `../qa/v5-${variant}-proof.png` });
    // The next loop presses a real navigation control while this reveal remains paused.
  }
  expect(new Set(art).size).toBe(4);
  expect(new Set(profiles).size).toBe(4);
  await page.evaluate(() =>
    document.getAnimations().forEach((a) => {
      if (a.effect?.pseudoElement?.includes('handa-')) a.finish();
    }),
  );
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state', 'running');
  await expect(
    page.locator('.handa-shockwave-ink,.handa-shockwave-frame,.handa-shockwave-art'),
  ).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await nav.getByRole('button', { name: 'Design studio', exact: true }).click();
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  expect(errors).toEqual([]);
});
