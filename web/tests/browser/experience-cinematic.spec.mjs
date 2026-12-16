import { test, expect } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`the experience composes its letters and reveals the next photograph horizontally at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.addInitScript(() => {
      window.experienceEntranceFrames = [];
      const sample = () => {
        const letter = document.querySelector('.experience-letter-window > span');
        const caption = document.querySelector('.experience-caption-ink');
        if (letter && caption)
          window.experienceEntranceFrames.push({
            x: new DOMMatrix(getComputedStyle(letter).transform).m41,
            y: new DOMMatrix(getComputedStyle(caption).transform).m42,
            opacity: Number(getComputedStyle(letter).opacity),
          });
        if (window.experienceEntranceFrames.length < 240) requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await page.goto('./#experience');
    await expect(page.getByRole('link', { name: 'Begin your event' })).toBeInViewport();
    await expect
      .poll(() =>
        page
          .locator('.experience-caption-ink')
          .last()
          .evaluate((el) => Number(getComputedStyle(el).opacity)),
      )
      .toBe(1);
    const frames = await page.evaluate(() => window.experienceEntranceFrames);
    expect(frames.some((frame) => Math.abs(frame.x) > 10 && frame.opacity < 0.99)).toBe(true);
    expect(frames.some((frame) => frame.y > 5)).toBe(true);
    expect(frames.some((frame) => Math.abs(frame.x) < 0.1 && frame.opacity > 0.99)).toBe(true);
    const target = page.locator('[data-experience-layer="Debut"]');
    await page.getByRole('link', { name: 'SETTING', exact: true }).focus();
    const aperture = target.locator('.experience-photo-aperture');
    await expect
      .poll(() => aperture.evaluate((el) => el.getAnimations().length))
      .toBeGreaterThan(0);
    const masks = await aperture.evaluate((el) => {
      const animation = el.getAnimations()[0];
      document
        .querySelector('.venue-experience')
        .getAnimations({ subtree: true })
        .forEach((a) => a.pause());
      const values = [120, 550, 1000].map((time) => {
        animation.currentTime = time;
        return getComputedStyle(el).clipPath;
      });
      animation.currentTime = 550;
      return values;
    });
    expect(new Set(masks).size).toBe(3);
    expect(masks.every((mask) => mask.startsWith('inset(0% '))).toBe(true);
    await page.screenshot({ path: `../qa/experience-v3-middle-${width}.png` });
    await page
      .locator('.venue-experience')
      .evaluate((el) => el.getAnimations({ subtree: true }).forEach((a) => a.finish()));
    await expect(target).toHaveCSS('opacity', '1');
    await expect(aperture).toHaveCSS('clip-path', 'inset(0%)');
    await expect(page.locator('[data-experience-layer]')).toHaveCount(3);
    await expect(page.locator('.venue-experience-backing')).toHaveCSS('opacity', '1');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('link', { name: 'STORY', exact: true }).focus();
    await expect(page.locator('[data-experience-layer="Corporate"]')).toHaveCSS('opacity', '1');
    expect(
      await page
        .locator('.venue-experience')
        .evaluate(
          (el) =>
            el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
        ),
    ).toBe(0);
    await page.screenshot({ path: `../qa/experience-v3-reduced-${width}.png` });
  });
}
