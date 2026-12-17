import {test,expect} from '@playwright/test';
test.setTimeout(30000);

test('the public header changes at 80px and returns when scrolling upward',async({page})=>{
  await page.goto('./#home');
  if(await page.locator('.venue-intro').count())await page.getByRole('button',{name:'Skip introduction'}).click();
  await expect(page.locator('.venue-intro')).toHaveCount(0);
  await page.mouse.move(700,500);
  await page.mouse.wheel(0,120);
  await expect(page.locator('.venue-header')).toHaveAttribute('data-solid','');
  await page.mouse.wheel(0,650);
  await expect(page.locator('.venue-header')).toHaveAttribute('data-hidden','');
  await page.mouse.wheel(0,-250);
  await expect(page.locator('.venue-header')).not.toHaveAttribute('data-hidden');
});

for(const width of [768,390])test(`the menu works from a direct contact link at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:844});
  await page.goto('./#contact');
  await expect.poll(()=>page.locator('.venue-contact').evaluate(element=>Math.abs(element.getBoundingClientRect().top))).toBeLessThan(5);
  await expect(page.locator('.venue-header')).toHaveAttribute('data-solid','');
  await page.getByRole('button',{name:'Open website menu'}).click();
  await expect(page.locator('.venue-mobile-nav')).toHaveClass(/is-open/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button',{name:'Open website menu'})).toBeFocused();
  await page.getByRole('button',{name:'Open website menu'}).click();
  await page.getByRole('navigation',{name:'Mobile website navigation'}).getByRole('link',{name:'Occasions',exact:true}).click();
  await expect(page.locator('.venue-mobile-nav')).not.toHaveClass(/is-open/);
  await expect(page).toHaveURL(/#occasions$/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
});

test('an unknown hash displays the empty-chair page and keeps the way home',async({page})=>{
  await page.goto('./#a-seat-that-does-not-exist');
  await expect(page.getByRole('heading',{name:'This seat is not here.'})).toBeVisible();
  await page.getByRole('link',{name:'Back to home',exact:true}).click();
  await expect(page.getByRole('heading',{level:1})).toContainText('A PLACE TO');
});

for (const width of [1440, 390]) test(`the menu remains visible and clickable after scrolling down at ${width}px`, async ({page}) => {
  await page.setViewportSize({width, height:844});
  await page.goto('./#home');
  if (await page.locator('.venue-intro').count()) await page.getByRole('button',{name:'Skip introduction'}).click();
  await expect(page.locator('.venue-intro')).toHaveCount(0);
  await page.mouse.move(width / 2, 500);
  await page.mouse.wheel(0, 1300);
  await expect(page.locator('.venue-header')).toHaveAttribute('data-hidden','');
  const menu = page.getByRole('button', {name: width > 1000 ? 'Show website navigation' : 'Open website menu', exact:true});
  await expect(menu).toBeInViewport();
  const box=await menu.boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y+box.height).toBeLessThan(110);
  await menu.click();
  await expect(page.locator('.venue-mobile-nav')).toHaveClass(/is-open/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.venue-mobile-nav')).not.toHaveClass(/is-open/);
});
