import { test, expect } from '@playwright/test';

for (const [width, height] of [
  [1903, 910],
  [1440, 900],
  [1366, 768],
  [1280, 600],
  [1073, 782],
  [768, 1024],
  [390, 844],
  [390, 568],
  [844, 390],
]) {
  test(`the complete orbit fits the screen throughout its rotation at ${width}x${height}`, async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width, height });
    await page.goto('./#gallery');
    await page.evaluate(() => document.fonts.ready);
    const gallery = page.locator('.photo-constellation');
    await expect
      .poll(() => gallery.evaluate((el) => Math.abs(el.getBoundingClientRect().top)))
      .toBeLessThan(2);
    await expect(gallery).toHaveAttribute('data-orbit-active', '');
    const sample = () =>
      gallery.evaluate((host) => {
        const panel = host.querySelector('.constellation-panel').getBoundingClientRect();
        const top = host.querySelector('.constellation-topline').getBoundingClientRect().bottom;
        const bottom = host.querySelector('.constellation-bottom').getBoundingClientRect().top;
        const cards = [...host.querySelectorAll('.constellation-card')];
        const squares = [...host.querySelectorAll('.orbit-square')];
        const failures = [];
        const centre = host.querySelector('.constellation-centre').getBoundingClientRect();
        const overlaps = (a, b) =>
          Math.min(a.right, b.right) > Math.max(a.left, b.left) + 0.5 &&
          Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 0.5;
        for (let phase = 0; phase < 48; phase++) {
          [...cards, ...squares].forEach((node) =>
            node.getAnimations().forEach((animation) => {
              animation.pause();
              animation.currentTime = phase * 2500;
            }),
          );
          const boxes = cards.map((card) => card.getBoundingClientRect());
          [...boxes, ...squares.map((square) => square.getBoundingClientRect())].forEach(
            (box, index) => {
              if (
                box.left < 0 ||
                box.right > innerWidth ||
                box.top < top + 4 ||
                box.bottom > bottom - 4
              )
                failures.push({ phase, index, box: box.toJSON(), top, bottom });
            },
          );
          if (
            boxes.some((box) => overlaps(box, centre)) ||
            boxes.some((box, index) => boxes.slice(index + 1).some((other) => overlaps(box, other)))
          )
            failures.push({ phase, overlap: true });
        }
        const widths = cards.map((card) => card.getBoundingClientRect().width);
        return {
          panel: panel.toJSON(),
          failures,
          ratio: Math.max(...widths) / Math.min(...widths),
          squareWidths: squares.map((square) => square.getBoundingClientRect().width),
        };
      });
    let result = await sample();
    expect(result.panel.top).toBeCloseTo(0, 0);
    expect(result.panel.bottom).toBeLessThanOrEqual(height + 1);
    expect(result.failures).toEqual([]);
    expect(result.ratio).toBeGreaterThan(1.5);
    expect(Math.max(...result.squareWidths) / Math.min(...result.squareWidths)).toBeGreaterThan(
      1.5,
    );
    // The complete panel stays available during ordinary scrolling, without snapping.
    await gallery.evaluate((el) =>
      scrollTo({
        top: scrollY + el.getBoundingClientRect().top + innerHeight * 0.5,
        behavior: 'instant',
      }),
    );
    await page.waitForTimeout(100);
    result = await sample();
    expect(result.panel.top).toBeCloseTo(0, 0);
    expect(result.failures).toEqual([]);
    await page.screenshot({ path: `../qa/gallery-page-fit/screen-${width}-${height}.png` });
    expect(errors).toEqual([]);
  });
}
