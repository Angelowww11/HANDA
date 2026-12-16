import {test,expect} from './auth.fixture.mjs';
test.setTimeout(30000);

test('the room photograph becomes the measured plan without moving its frame',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('./#studio');
  const arrival=page.locator('.drawing-workspace .room-arrival');
  await expect(arrival).toHaveAttribute('data-arrival-state','playing');
  const frame=await page.locator('.room-canvas-frame').boundingBox();
  await page.waitForTimeout(350);
  const photograph=await arrival.locator('.room-arrival-photo').evaluate(node=>({opacity:Number(getComputedStyle(node).opacity),transform:getComputedStyle(node).transform}));
  expect(photograph.opacity).toBeGreaterThan(0);expect(photograph.opacity).toBeLessThan(1);
  expect(photograph.transform).toContain('matrix3d');
  await page.locator('.room-canvas-frame').screenshot({path:`${process.env.HANDA_CAPTURE_STAGE?'../design/dec17':'../qa'}/stage5-room-to-plan.png`});
  await expect(arrival).toHaveAttribute('data-arrival-state','ready');
  const after=await page.locator('.room-canvas-frame').boundingBox();
  expect(Math.abs(after.width-frame.width)).toBeLessThan(1);
  expect(Math.abs(after.height-frame.height)).toBeLessThan(1);
  expect(await page.locator('.room-canvas').evaluate(node=>getComputedStyle(node).transform)).toBe('none');
  await page.screenshot({path:`${process.env.HANDA_CAPTURE_STAGE?'../design/dec17':'../qa'}/stage5-measured-plan.png`});
  expect(errors).toEqual([]);
});

test('clicking during entry completes it within 300ms and keeps the canvas mounted between tabs',async({page})=>{
  await page.goto('./#studio');
  const arrival=page.locator('.drawing-workspace .room-arrival');
  await expect(arrival).toHaveAttribute('data-arrival-state','playing');
  await page.getByRole('button',{name:'Skip to the floor plan'}).click();
  await expect(arrival).toHaveAttribute('data-arrival-state','ready',{timeout:550});
  await page.locator('.room-canvas canvas').first().evaluate(node=>node.dataset.instance='original');
  await page.getByRole('tab',{name:'Event brief',exact:true}).click();
  await expect(page.getByRole('tab',{name:'Event brief',exact:true})).toHaveAttribute('aria-selected','true');
  await page.getByRole('tab',{name:'Floor plan',exact:true}).click();
  await expect(arrival).toHaveAttribute('data-arrival-state','ready',{timeout:900});
  await expect(page.locator('.room-canvas canvas').first()).toHaveAttribute('data-instance','original');
});

test('a route exit reverses the room photograph and newer navigation keeps priority',async({page})=>{
  await page.goto('./#studio');
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state','ready');
  const nav=page.getByRole('navigation',{name:'Main navigation'});
  await nav.getByRole('button',{name:'My events 3',exact:true}).click();
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state','leaving');
  await nav.getByRole('button',{name:'Quotations',exact:true}).click();
  await expect(page.locator('.page-quotes')).toBeVisible();
  await expect(page).toHaveURL(/#quotes$/);
  await expect(page.locator('html')).not.toHaveAttribute('data-slide-state','running');
});

test('reduced motion skips room tilt and item travel',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('./#studio');
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state','ready');
  expect(await page.locator('.room-arrival-photo').evaluate(node=>getComputedStyle(node).transform)).toBe('none');
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
});

test('a failed room photograph releases the measured editor',async({page})=>{
  await page.route('**/images/wedding-*.webp',route=>route.abort());
  await page.goto('./#studio');
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state','ready',{timeout:2500});
  await expect(page.locator('.room-canvas .konvajs-content')).toBeVisible();
  await expect(page.getByRole('button',{name:'Measure',exact:true})).toBeEnabled();
});
