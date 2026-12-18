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

for(const width of [390,1440]) test('each chapter frames the selected setting at '+width,async({page})=>{
  await page.setViewportSize({width,height:900})
  await ready(page)
  const guide=page.locator('.brief-guide')
  for(const button of await guide.locator('button').all()){
    if(await button.getAttribute('aria-expanded')!=='true')await button.click()
    await expect(guide.locator('a:visible')).toHaveCount(1)
    await expect(guide.locator('.guide-photo img')).toBeVisible()
    expect((await guide.locator('.guide-photo').boundingBox()).height).toBeGreaterThan(150)
  }
})

for (const width of [390, 1440]) {
  test(`the plain line tracks scrolling immediately in both directions at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await ready(page);
    await expect(page.locator('.celebration-thread path')).toHaveCount(1);
    await expect(page.locator('.celebration-thread g, .celebration-thread circle')).toHaveCount(0);
    const samples = await page.locator('.venue-heritage').evaluate(async (el) => {
      const rect = el.getBoundingClientRect();
      const start = scrollY + rect.top - innerHeight * 0.9;
      const end = scrollY + rect.bottom - innerHeight * 0.75;
      const line = el.querySelector('.thread-draw');
      const frames = async (count) => {
        for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
      };
      const samples = [];
      for (const progress of [0, 0.25, 0.5, 0.8, 1, 0.6, 0.2, 0]) {
        scrollTo({ top: start + (end - start) * progress, behavior: 'instant' });
        await frames(3);
        const offset = parseFloat(getComputedStyle(line).strokeDashoffset);
        await frames(12);
        samples.push({
          progress,
          offset,
          idle: parseFloat(getComputedStyle(line).strokeDashoffset),
        });
      }
      return samples;
    });
    for (const sample of samples) {
      expect(Math.abs(sample.offset - (1 - sample.progress))).toBeLessThan(0.02);
      expect(Math.abs(sample.idle - sample.offset)).toBeLessThan(0.005);
    }
    await page.locator('.venue-heritage').evaluate(async (el) => {
      const rect = el.getBoundingClientRect();
      const start = scrollY + rect.top - innerHeight * 0.9;
      const end = scrollY + rect.bottom - innerHeight * 0.75;
      scrollTo({ top: start + (end - start) * 0.55, behavior: 'instant' });
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    });
    await page.screenshot({ path: `../qa/direct-line-${width}.png` });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect
      .poll(() =>
        page
          .locator('.thread-draw')
          .evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset)),
      )
      .toBe(0);
  });
}

test('rapid workspace routes keep controls usable without decorative covers', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./#overview');
  const nav = page.getByRole('navigation', { name: 'Main navigation', exact: true });
  await page.getByRole('button', { name: 'Create an event', exact: true }).click();
  await expect(page.locator('.create-event-page')).toBeVisible();
  await page.getByLabel('Event name', { exact: true }).fill('A responsive route');
  await nav.getByRole('button', { name: 'Design studio', exact: true }).click();
  await nav.getByRole('button', { name: 'Quotations', exact: true }).click();
  await nav.getByRole('button', { name: 'My events 3', exact: true }).click();
  await expect(page.locator('.celebration-grid')).toBeVisible();
  await expect(
    page.locator('.handa-shockwave-ink,.handa-shockwave-frame,.handa-shockwave-art'),
  ).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await nav.getByRole('button', { name: 'Design studio', exact: true }).click();
  await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
  expect(errors).toEqual([]);
});
