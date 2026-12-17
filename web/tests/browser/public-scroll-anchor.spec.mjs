import { test, expect } from '@playwright/test';

for (const section of ['gallery', 'occasions']) {
  test(`the ${section} deep link stays aligned while public photographs settle`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`./#${section}`);
    await page.evaluate(() => document.fonts.ready);
    const target = page.locator(`[data-section="${section}"]`);
    await expect.poll(() => target.evaluate(el => Math.abs(el.getBoundingClientRect().top)))
      .toBeLessThan(2);
    // Observe the following animation frames, not only the first correct landing.
    // Native anchoring previously moved the page by 201px after that landing.
    const positions = await target.evaluate(async el => {
      const result = [];
      for (let frame = 0; frame < 60; frame++) {
        await new Promise(resolve => requestAnimationFrame(resolve));
        result.push(Math.abs(el.getBoundingClientRect().top));
      }
      return result;
    });
    expect(Math.max(...positions)).toBeLessThan(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  });
}
