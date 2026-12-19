import { test, expect } from './auth.fixture.mjs';
for (const width of [390, 1440])
  for (const step of [1, 2, 3, 4, 5, 6]) {
    test('the public guide opens brief step ' + step + ' at ' + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('./#venue');
      const chapter = page.locator('.process-stage').nth(step - 1);
      await chapter.locator('a').click();
      await page.getByRole('button', { name: 'Continue with demo account' }).click();
      await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(step));
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight - innerHeight - 80));
      await expect(page.getByRole('progressbar')).toBeInViewport();
    });
  }

for (const width of [390, 1440])
  test(`the planning line follows scrolling and its measured stages at ${width}px`, async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#venue');
    await page.evaluate(() => document.fonts.ready);
    // The initial section placement also waits for two animation frames after fonts.
    await expect
      .poll(() =>
        page
          .locator('[data-section="venue"]')
          .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
      )
      .toBeLessThan(2);
    const section = page.locator('.setting-process');
    await expect(section).toHaveAttribute('data-process-ready', '');
    const move = async (p) => {
      await section.evaluate((e, p) => {
        const pin = e.classList.contains('has-process-pin');
        const start =
          scrollY +
          (pin ? e.parentElement : e).getBoundingClientRect().top -
          (pin ? 0 : innerHeight * 0.72);
        const end = pin
          ? start + innerHeight * 2.2
          : scrollY + e.getBoundingClientRect().bottom - innerHeight * 0.68;
        scrollTo({ top: start + (end - start) * p, behavior: 'instant' });
      }, p);
      // Wait for the scroll-linked update rather than a wall-clock delay.
      // A busy browser can paint the correct frame after the earlier 100ms read.
      await expect
        .poll(async () => Number(await section.getAttribute('data-process-progress')))
        .toBeCloseTo(Math.max(0, Math.min(1, p)), 2);
    };
    const progress = () => section.getAttribute('data-process-progress');
    const offset = () =>
      section
        .locator('.process-path > path')
        .evaluateAll((paths) =>
          paths.reduce((sum, path) => sum + parseFloat(getComputedStyle(path).strokeDashoffset), 0),
        );
    await move(-0.05);
    expect(await offset()).toBeGreaterThan(0);
    expect(
      await section
        .locator('.process-path > path')
        .evaluateAll((paths) => paths.every((path) => getComputedStyle(path).opacity === '0')),
    ).toBe(true);
    await move(0.02);
    await expect(section.locator('.process-number-ink').first()).toHaveCSS('opacity', '0');
    const entering = await section
      .locator('.process-path path')
      .first()
      .evaluate((path) => ({
        length: path.getTotalLength(),
        remaining: Number.parseFloat(getComputedStyle(path).strokeDashoffset),
      }));
    expect(entering.remaining).toBeGreaterThan(0);
    expect(entering.remaining).toBeLessThan(entering.length);
    await move(0.4);
    expect(Number(await progress())).toBeCloseTo(0.4, 1);
    const middle = await offset();
    const positions = await section
      .locator('.process-stage')
      .evaluateAll((es) => es.map((e) => Number(e.dataset.pathPosition)));
    expect(positions.every((p, i) => i === 0 || p > positions[i - 1])).toBe(true);
    const geometry = await section.evaluate((host) => {
      const columns = host.querySelector('.venue-detail-columns').getBoundingClientRect();
      const paths = [...host.querySelectorAll('.process-path > path')];
      const lengths = paths.map((path) => path.getTotalLength());
      const total = lengths.reduce((sum, length) => sum + length, 0);
      const gaps = [...host.querySelectorAll('.process-stage')].map((card) => {
        let at = Number(card.dataset.pathPosition) * total;
        let part = 0;
        while (part < paths.length - 1 && at > lengths[part]) at -= lengths[part++];
        const point = paths[part].getPointAtLength(at);
        const number = card.querySelector('.process-number-wrap').getBoundingClientRect();
        return Math.hypot(
          point.x - (number.left - columns.left + number.width / 2),
          point.y - (number.top - columns.top + number.height / 2),
        );
      });
      const active = paths.filter((_, index) => lengths[index] > 0);
      const fullBleed = active.map((path) => {
        const matrix = path.getScreenCTM();
        const start = path.getPointAtLength(0).matrixTransform(matrix);
        const end = path.getPointAtLength(path.getTotalLength()).matrixTransform(matrix);
        return { start: start.x, end: end.x };
      });
      const rows = lengths[1] > 0;
      const baselineGap = rows
        ? paths[1].getPointAtLength(0).y - paths[0].getPointAtLength(0).y
        : 0;
      const shapeGaps = rows
        ? Array.from({ length: 41 }, (_, index) => {
            const fraction = index / 40;
            const upper = paths[0].getPointAtLength(lengths[0] * fraction);
            const lower = paths[1].getPointAtLength(lengths[1] * fraction);
            return Math.hypot(upper.x - lower.x, lower.y - upper.y - baselineGap);
          })
        : [0];
      return {
        gaps,
        fullBleed,
        shapeGaps,
        crop: {
          left: host.querySelector('.process-path').getBoundingClientRect().left,
          right: host.querySelector('.process-path').getBoundingClientRect().right,
          viewport: document.documentElement.clientWidth,
        },
        moveCounts: paths.map((path) => (path.getAttribute('d').match(/M/g) || []).length),
        backgrounds: [...host.querySelectorAll('.process-number-wrap')].map(
          (number) => getComputedStyle(number).backgroundColor,
        ),
      };
    });
    expect(geometry.gaps.every((gap) => gap < 2)).toBe(true);
    expect(
      geometry.fullBleed.every(
        (path) => path.start < -20 && path.end > geometry.crop.viewport + 20,
      ),
    ).toBe(true);
    expect(Math.abs(geometry.crop.left)).toBeLessThan(1);
    expect(Math.abs(geometry.crop.right - geometry.crop.viewport)).toBeLessThan(1);
    expect(geometry.shapeGaps.every((gap) => gap < 0.5)).toBe(true);
    expect(geometry.moveCounts.every((count) => count <= 1)).toBe(true);
    expect(geometry.backgrounds.every((color) => color === 'rgba(0, 0, 0, 0)')).toBe(true);
    await page.screenshot({ path: `../qa/stage2-process-${width}.png` });
    await move(1.05);
    expect(await offset()).toBeLessThan(1);
    await expect(section.locator('[data-reached="true"]')).toHaveCount(6);
    await move(0.15);
    expect(await offset()).toBeGreaterThan(middle);
    expect(Number(await progress())).toBeCloseTo(0.15, 1);
    await expect(section.locator('.process-icon')).toHaveCount(0);
    await expect(section.locator('a.process-start')).toHaveCount(6);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
    expect(errors).toEqual([]);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(section.locator('[data-reached="true"]')).toHaveCount(6);
    await expect(section.locator('.process-body').last()).toHaveCSS('opacity', '1');
  });

test('the lower process stroke waits for the upper stroke and retracts before it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('./#venue');
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page
        .locator('[data-section="venue"]')
        .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
    )
    .toBeLessThan(2);
  const section = page.locator('.setting-process');
  await expect(section).toHaveAttribute('data-process-ready', '');
  const move = async (fraction) => {
    await section.evaluate((element, fraction) => {
      const start = scrollY + element.parentElement.getBoundingClientRect().top;
      scrollTo({ top: start + innerHeight * 2.2 * fraction, behavior: 'instant' });
    }, fraction);
    await expect
      .poll(async () =>
        Math.abs(Number(await section.getAttribute('data-process-progress')) - fraction),
      )
      .toBeLessThan(0.005);
  };
  const strokes = () =>
    section.locator('.process-path > path').evaluateAll((paths) =>
      paths.map((path) => ({
        opacity: Number(getComputedStyle(path).opacity),
        remaining: parseFloat(getComputedStyle(path).strokeDashoffset),
        length: path.getTotalLength(),
      })),
    );
  await move(0.23);
  let [upper, lower] = await strokes();
  expect(upper.remaining).toBeGreaterThan(1);
  expect(upper.remaining).toBeLessThan(upper.length);
  expect(upper.opacity).toBe(1);
  expect(lower.opacity).toBe(0);
  expect(lower.remaining).toBeCloseTo(lower.length, 1);
  await expect(section.locator('.process-body').nth(3)).toHaveCSS('opacity', '0');
  await page.screenshot({ path: '../qa/process-upper-only.png' });
  await move(0.58);
  [upper, lower] = await strokes();
  expect(upper.remaining).toBeLessThan(0.01);
  expect(lower.opacity).toBe(1);
  expect(lower.remaining).toBeGreaterThan(1);
  expect(lower.remaining).toBeLessThan(lower.length);
  await page.screenshot({ path: '../qa/process-lower-after-upper.png' });
  await move(0.23);
  [upper, lower] = await strokes();
  expect(upper.remaining).toBeGreaterThan(1);
  expect(lower.opacity).toBe(0);
  expect(lower.remaining).toBeCloseTo(lower.length, 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(section).not.toHaveClass(/has-process-pin/);
  await expect(section.locator('[data-reached="true"]')).toHaveCount(6);
  expect((await strokes()).every((stroke) => stroke.remaining === 0 && stroke.opacity === 1)).toBe(
    true,
  );
});
