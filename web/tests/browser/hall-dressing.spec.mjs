import { test, expect } from '@playwright/test';
import path from 'node:path';
async function ready(page, width=1440) {
  await page.setViewportSize({width,height:1000});
  await page.addInitScript(()=>sessionStorage.setItem('handa.intro-seen.v2','true'));
  await page.goto('./#home');
  await expect(page.locator('.hall-dressing')).toHaveAttribute('data-hall-end', /\d/);
}
test('the hall scene follows a 300 percent pin and reverses through its five stages', async ({page}) => {
  await ready(page);
  const scene=page.locator('.hall-dressing');
  const range=await scene.evaluate(el=>({start:Number(el.dataset.hallStart),end:Number(el.dataset.hallEnd)}));
  expect(range.end-range.start).toBeCloseTo(3000,0);
  for(const [fraction,stage] of [[.1,'0'],[.3,'1'],[.5,'2'],[.7,'3'],[.95,'4'],[.3,'1']]) {
    await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),range.start+(range.end-range.start)*fraction);
    await expect(scene).toHaveAttribute('data-hall-stage',stage);
    await expect(page.getByRole('link',{name:'Skip this scene',exact:false})).toBeVisible();
    const photo=await scene.locator('.hall-table-place').first().evaluate(el=>Number(getComputedStyle(el).opacity));
    if(stage==='0') expect(photo).toBeLessThan(.1);
    if(stage==='4') expect(photo).toBeGreaterThan(.95);
  }
  await page.getByRole('link',{name:'Skip this scene',exact:false}).click();
  await expect(page).toHaveURL(/#gallery$/);
  await expect.poll(async()=>page.locator('[data-section="gallery"]').evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThan(6);
});
test('the scene keeps its skip link and final action within a 390px screen',async({page})=>{
  await ready(page,390);
  const scene=page.locator('.hall-dressing');
  const end=await scene.evaluate(el=>Number(el.dataset.hallEnd)-20);
  await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),end);
  await expect(scene).toHaveAttribute('data-hall-stage','4');
  await expect(scene.getByRole('link',{name:'Plan your celebration',exact:false})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
  if(process.env.HANDA_CAPTURE==='1') await scene.screenshot({path:path.resolve('../design/dec17/signature-a-390.png')});
});
test('reduced motion shows the dressed room without a pin',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('./#home');
  const scene=page.locator('.hall-dressing');
  await expect(scene).toHaveAttribute('data-hall-stage','4');
  await expect(scene).not.toHaveAttribute('data-hall-end',/\d/);
  expect(await scene.evaluate(el=>el.parentElement.classList.contains('pin-spacer'))).toBe(false);
  await expect(scene.getByRole('link',{name:'Plan your celebration',exact:false})).toHaveAttribute('tabindex','0');
});
