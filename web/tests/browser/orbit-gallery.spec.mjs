import { pointAtPhoto } from './orbit-pointer.mjs';
import { test, expect } from '@playwright/test';
for (const [width, height] of [
  [1837, 720],
  [1440, 1000],
  [1024, 768],
  [768, 1024],
  [390, 844],
])
  test(`the orbit stays circular and clear through a full revolution at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./#gallery');
    await page.evaluate(() => document.fonts.ready);
    const stage = page.locator('.constellation-stage');
    await expect(page.locator('.orbit-square')).toHaveCount(6);
    await expect(page.locator('.photo-constellation')).toHaveAttribute('data-orbit-active', '');
    const stats = await stage.evaluate((el) => {
      const cards = [...el.querySelectorAll('.constellation-card')],
        centre = el.querySelector('.constellation-centre').getBoundingClientRect(),
        s = el.getBoundingClientRect();
      const overlap = (a, b) =>
        Math.min(a.right, b.right) > Math.max(a.left, b.left) + 0.5 &&
        Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 0.5;
      const radii = [],
        collisions = [],
        rotations = [];
      for (let phase = 0; phase < 48; phase++) {
        cards.forEach((c) =>
          c.getAnimations().forEach((a) => {
            a.pause();
            a.currentTime = phase * 2500;
          }),
        );
        const boxes = cards.map((c) => c.getBoundingClientRect());
        boxes.forEach((b, i) => {
          radii.push(
            Math.hypot(
              b.x + b.width / 2 - (s.x + s.width / 2),
              b.y + b.height / 2 - (s.y + s.height / 2),
            ),
          );
          const m = new DOMMatrix(getComputedStyle(cards[i]).transform);
          rotations.push(Math.abs(m.b));
        });
        collisions.push(
          boxes.some((b) => overlap(b, centre)) ||
            boxes.some((b, i) => boxes.slice(i + 1).some((c) => overlap(b, c))),
        );
      }
      cards.forEach((c) =>
        c.getAnimations().forEach((a) => {
          a.currentTime = 0;
          a.play();
        }),
      );
      return {
        ratio: s.width / s.height,
        radialSpread: Math.max(...radii) - Math.min(...radii),
        collisions,
        rotation: Math.max(...rotations),
      };
    });
    expect(stats.ratio).toBeCloseTo(1, 3);
    expect(stats.radialSpread).toBeLessThan(1);
    expect(stats.collisions.every((c) => !c)).toBe(true);
    expect(stats.rotation).toBeLessThan(0.001);
    await stage.hover({ position: { x: 1, y: 1 } });
    await expect(page.locator('.constellation-card').first()).toHaveCSS(
      'animation-play-state',
      'running',
    );
    await page.screenshot({ path: `../qa/gallery-page-fit/orbit-${width}.png` });
    await page.mouse.move(0, 0);
    await expect(page.locator('.constellation-card').first()).toHaveCSS(
      'animation-play-state',
      'running',
    );
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('.constellation-card').first()).toHaveCSS('animation-name', 'none');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(page.locator('.photo-constellation')).toHaveAttribute('data-orbit-active', '');
    await expect(page.locator('.constellation-card').first()).toHaveCSS(
      'animation-play-state',
      'running',
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
  });
test('the orbit continues on hover and during photo selection', async ({ page }) => {
  await page.goto('./#gallery');
  const card = page.locator('.constellation-card').first();
  await expect(page.locator('.photo-constellation')).toHaveAttribute('data-orbit-active', '');
  const before = await card.boundingBox();
  await page.waitForTimeout(900);
  const after = await card.boundingBox();
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeGreaterThan(2);
  await page.locator('.constellation-stage').hover({ position: { x: 1, y: 1 } });
  const held = await card.boundingBox();
  await page.waitForTimeout(250);
  const heldAfter = await card.boundingBox();
  expect(Math.hypot(heldAfter.x - held.x, heldAfter.y - held.y)).toBeGreaterThan(.2);
  await pointAtPhoto(page,card);
  await expect(page.locator('.constellation-viewer')).toBeVisible();
  await expect(card).toHaveCSS('animation-play-state', 'running');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('heading', { name: 'Debuts', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toBeFocused();
});
