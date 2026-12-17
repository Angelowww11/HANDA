import { test, expect } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`the doors reveal the live hero with one photographic tone at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      window.handoverSamples = [];
      let found = false;
      const sample = () => {
        const intro = document.querySelector('.venue-intro');
        if (intro) found = true;
        if (!intro && found) return;
        if (intro?.dataset.phase === 'handover') {
          const style = element => getComputedStyle(element);
          const title = document.querySelector('.venue-hero .venue-line > span');
          window.handoverSamples.push({
            introVeil: style(intro.querySelector('.venue-intro-photo-veil')).backgroundColor,
            heroVeil: style(document.querySelector('.venue-hero-veil')).backgroundColor,
            background: style(intro).backgroundColor,
            photo: Number(style(intro.querySelector('.venue-intro-photo')).opacity),
            underlay: Number(style(intro.querySelector('.venue-intro-underlay')).opacity),
            titleOpacity: Number(style(title).opacity),
            titleY: new DOMMatrix(style(title).transform).m42,
          });
        }
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await page.goto('./');
    await expect(page.locator('.venue-intro')).toHaveCount(0, { timeout: 7500 });
    const samples = await page.evaluate(() => window.handoverSamples);
    expect(samples.length).toBeGreaterThan(8);
    expect(samples.every(s => s.introVeil === s.heroVeil)).toBe(true);
    expect(samples.every(s => s.background === 'rgba(0, 0, 0, 0)')).toBe(true);
    expect(samples.some(s => s.titleOpacity > 0.1 && s.titleOpacity < 0.95 && s.titleY > 1)).toBe(true);
    expect(samples.some(s => s.underlay < 0.01 && s.photo < 0.01 && s.titleOpacity > 0.99)).toBe(true);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test(`the invitation reveals its lines visibly and replays at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#experience');
    const statement = page.locator('.venue-statement');
    const lines = statement.locator('.invitation-line > span');
    const above = () => statement.evaluate(el =>
      scrollTo({ top: scrollY + el.getBoundingClientRect().top - innerHeight - 100, behavior: 'instant' }),
    );
    const enter = () => statement.evaluate(el =>
      scrollTo({ top: scrollY + el.getBoundingClientRect().top - 100, behavior: 'instant' }),
    );
    await above();
    await expect(statement).toHaveAttribute('data-invitation-state', 'waiting');
    expect(await lines.evaluateAll(es => es.every(e => Number(getComputedStyle(e).opacity) === 0))).toBe(true);
    await enter();
    await expect(statement).toHaveAttribute('data-invitation-state', 'entering');
    await expect.poll(() => lines.evaluateAll(es => es.some(e => {
      const opacity = Number(getComputedStyle(e).opacity);
      return opacity > 0.05 && opacity < 0.95 && new DOMMatrix(getComputedStyle(e).transform).m42 > 1;
    }))).toBe(true);
    await expect(statement).toHaveAttribute('data-invitation-state', 'ready');
    expect(await lines.evaluateAll(es => es.every(e => Number(getComputedStyle(e).opacity) === 1))).toBe(true);
    await above();
    await expect(statement).toHaveAttribute('data-invitation-state', 'waiting');
    await enter();
    await expect(statement).toHaveAttribute('data-invitation-state', 'entering');
    await expect(statement).toHaveAttribute('data-invitation-state', 'ready');
  });
}
