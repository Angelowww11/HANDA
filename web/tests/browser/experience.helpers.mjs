import { expect } from '@playwright/test';

/** Reach the final scroll pose before checking the scene's interactive controls. */
export async function revealExperience(page) {
  await page.evaluate(() => document.fonts.ready);
  const scene = page.locator('.venue-experience');
  await expect(scene).toHaveClass(/has-experience-motion/);
  await scene.evaluate((el) => {
    const stage = el.querySelector('.venue-experience-stage');
    const start = scrollY + el.getBoundingClientRect().top;
    scrollTo({
      top: start + Math.max(0, el.offsetHeight - stage.offsetHeight),
      behavior: 'instant',
    });
  });
  await expect.poll(() => scene.evaluate((el) => Number(el.dataset.experienceReveal))).toBe(1);
}
