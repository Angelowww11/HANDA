import { test, expect } from '@playwright/test';

test('pause and resume the automatic orbit with the keyboard', async ({ page }) => {
  await page.goto('./#gallery');
  const pause = page.getByRole('button', { name: 'Pause auto-rotation' });
  const card = page.locator('.constellation-card').first();
  const square = page.locator('.orbit-square').first();
  await expect(card).toHaveCSS('animation-play-state', 'running');
  await pause.focus();
  await page.keyboard.press('Enter');
  await expect(card).toHaveCSS('animation-play-state', 'paused');
  await expect(square).toHaveCSS('animation-play-state', 'paused');
  await page.keyboard.press('Tab');
  await expect(card).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Resume auto-rotation' })).toBeFocused();
  await expect(card).toHaveCSS('animation-play-state', 'paused');
  await page.keyboard.press('Space');
  await expect(card).toHaveCSS('animation-play-state', 'running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(pause).toHaveCount(0);
  await expect(card).toHaveCSS('animation-name', 'none');
});

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [844, 390],
  [1280, 600],
]) {
  test(`thumbnail row clears the viewer and tracks arrow keys at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./#gallery');
    await page.locator('.constellation-card').last().click();
    await page.evaluate(() => document.fonts.ready);
    const viewer = page.getByRole('dialog');
    const active = viewer.locator('[aria-pressed=true]');
    await expect(active).toHaveAttribute('data-photo-index', '7');
    const check = async () => {
      const geometry = await viewer.evaluate((dialog) => {
        const box = (selector) => dialog.querySelector(selector).getBoundingClientRect();
        const strip = box('.constellation-viewer-nav');
        const thumb = box('[aria-pressed=true]');
        return {
          fits: dialog.scrollWidth <= dialog.clientWidth,
          aligned: box('.venue-lightbox-actions').height < 60,
          visible: thumb.left >= strip.left - 1 && thumb.right <= strip.right + 1,
          clear:
            strip.top >
            Math.max(box('.venue-lightbox-actions').bottom, box('.venue-lightbox-image').bottom),
        };
      });
      expect(geometry).toEqual({ fits: true, aligned: true, visible: true, clear: true });
    };
    await check();
    await active.focus();
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('ArrowRight');
      await expect(active).toHaveAttribute('data-photo-index', String(i));
      await expect(active).toBeFocused();
      await check();
    }
    await page.keyboard.press('ArrowLeft');
    await expect(active).toHaveAttribute('data-photo-index', '6');
    await expect(viewer.locator('.constellation-flight')).toHaveCount(0);
    await check();
  });
}
