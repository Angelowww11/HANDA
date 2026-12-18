import { expect } from '@playwright/test';

/** Reach the final scroll pose before checking the scene's interactive controls. */
export async function revealExperience(page) {
  await page.evaluate(() => document.fonts.ready);
  const scene = page.locator('.venue-experience');
  await expect(scene).toHaveClass(/has-experience-motion/);
  const desktop = await page.evaluate(() => matchMedia('(min-width:768px)').matches);
  await expect(scene).toHaveAttribute('data-experience-mode', desktop ? 'split' : 'stack');
  // ScrollTrigger debounces its resize refresh. Let upstream pin spacing settle
  // before issuing another scroll, which otherwise interrupts that refresh.
  await page.waitForTimeout(350);
  await expect.poll(async () => {
    await scene.evaluate((el) => {
      const stage = el.querySelector('.venue-experience-stage');
      const start = scrollY + el.getBoundingClientRect().top;
      scrollTo({
        top: start + Math.max(0, el.offsetHeight - stage.offsetHeight),
        behavior: 'instant',
      });
    });
    return scene.evaluate((el) => Number(el.dataset.experienceReveal));
  }).toBe(1);
}
