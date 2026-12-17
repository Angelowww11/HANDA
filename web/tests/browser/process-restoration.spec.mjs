import { test, expect } from '@playwright/test';
for (const width of [390, 1440])
  test(`the planning line follows scrolling and its measured stages at ${width}px`, async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./#venue');
    await page.evaluate(() => document.fonts.ready);
    const section = page.locator('.setting-process');
    await expect(section).toHaveAttribute('data-process-ready', '');
    const move = async (p) => {
      await section.evaluate((e, p) => {
        const pin = e.classList.contains('has-process-pin');
        const start =
          scrollY +
          (pin ? e.parentElement : e).getBoundingClientRect().top -
          (pin ? 0 : innerHeight * 0.72);
        const end = pin
          ? start + innerHeight * 2.2
          : scrollY + e.getBoundingClientRect().bottom - innerHeight * 0.68;
        scrollTo({ top: start + (end - start) * p, behavior: 'instant' });
      }, p);
      await page.waitForTimeout(100);
    };
    const progress = () => section.getAttribute('data-process-progress');
    const offset = () =>
      section
        .locator('.process-path > path')
        .evaluate((e) => parseFloat(getComputedStyle(e).strokeDashoffset));
    await move(-0.05);
    expect(await offset()).toBeGreaterThan(0);
    expect(
      await section.locator('.process-path > path').evaluate((e) => getComputedStyle(e).opacity),
    ).toBe('0');
    await move(0.4);
    expect(Number(await progress())).toBeCloseTo(0.4, 1);
    const middle = await offset();
    const positions = await section
      .locator('.process-stage')
      .evaluateAll((es) => es.map((e) => Number(e.dataset.pathPosition)));
    expect(positions.every((p, i) => i === 0 || p > positions[i - 1])).toBe(true);
    await page.screenshot({ path: `../qa/stage2-process-${width}.png` });
    await move(1.05);
    expect(await offset()).toBeLessThan(1);
    await expect(section.locator('[data-reached="true"]')).toHaveCount(6);
    await move(0.15);
    expect(await offset()).toBeGreaterThan(middle);
    expect(Number(await progress())).toBeCloseTo(0.15, 1);
    await expect(section.locator('.process-icon')).toHaveCount(0);
    await expect(section.locator('a.process-start')).toHaveCount(6);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
    expect(errors).toEqual([]);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(section.locator('[data-reached="true"]')).toHaveCount(6);
    await expect(section.locator('.process-body').last()).toHaveCSS('opacity', '1');
  });
