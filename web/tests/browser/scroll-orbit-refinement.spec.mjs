import { test, expect } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`scroll turns the larger orbit in both directions while photographs stay upright at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('./#gallery');
    const stage = page.locator('.constellation-stage');
    await expect(page.locator('.photo-constellation')).toHaveAttribute('data-orbit-active', '');
    // Hold the time-based orbit to isolate the customer's scroll input.
    await stage.evaluate((el) =>
      el
        .querySelectorAll('.constellation-card, .orbit-square')
        .forEach((node) => node.getAnimations().forEach((animation) => animation.pause())),
    );
    const align = (top) =>
      page
        .locator('.photo-constellation')
        .evaluate(
          (el, target) =>
            scrollTo({
              top: scrollY + el.getBoundingClientRect().top - target,
              behavior: 'instant',
            }),
          top,
        );
    const angle = () =>
      stage.evaluate(
        (el) => parseFloat(getComputedStyle(el.querySelector('.orbit-square:last-child')).getPropertyValue('--orbit-scroll')) || 0,
      );
    const radii = () =>
      stage.evaluate((el) => {
        const frame = el.getBoundingClientRect();
        return [...el.querySelectorAll('.constellation-card, .orbit-square')].map((item) => {
          const box = item.getBoundingClientRect();
          return Math.hypot(
            box.x + box.width / 2 - frame.x - frame.width / 2,
            box.y + box.height / 2 - frame.y - frame.height / 2,
          );
        });
      });
    await align(610);
    await expect.poll(angle).toBeLessThan(-20);
    await page.waitForTimeout(450);
    const start = await angle();
    const originY=(await stage.boundingBox()).y;
    const first = await page.locator('.constellation-card').first().boundingBox();
    const outside = await radii();
    expect(outside).toHaveLength(14);
    await align(365);
    await expect.poll(angle).toBeGreaterThan(start + 8);
    const halfway = await radii();
    await align(50);
    await expect.poll(angle).toBeGreaterThan(start + 20);
    await page.waitForTimeout(450);
    const last = await page.locator('.constellation-card').first().boundingBox();
    const settled = await radii();
    for (const [index, distance] of settled.entries()) {
      expect(outside[index]).toBeGreaterThan(halfway[index] + 10);
      expect(halfway[index]).toBeGreaterThan(distance + 10);
    }
    const startCentreX = first.x + first.width / 2;
    expect(Math.hypot(last.x + last.width / 2 - startCentreX,last.y-first.y+originY-(await stage.boundingBox()).y)).toBeGreaterThan(12);
    await align(610);
    await expect.poll(angle).toBeCloseTo(start, 0);
    const rewound = await radii();
    rewound.forEach((radius, i) => expect(Math.abs(radius - outside[i])).toBeLessThan(1));
    const pose = await page
      .locator('.constellation-card')
      .first()
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).b);
    expect(Math.abs(pose)).toBeLessThan(0.001);
    const size = await stage.boundingBox();
    if (width === 1440) {
      expect(size.width).toBeLessThan(700);
      expect(first.width).toBeGreaterThan(150);
    } else expect(first.width).toBeGreaterThan(60);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('.constellation-card').first()).toHaveCSS('animation-name', 'none');
    const still = await angle();
    await align(50);
    await page.waitForTimeout(150);
    expect(await angle()).toBe(still);
  });
}
