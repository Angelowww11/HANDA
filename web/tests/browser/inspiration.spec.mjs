import { test, expect } from './auth.fixture.mjs';
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLQAAAAAElFTkSuQmCC', 'base64');
async function open(page) {
  await page.goto('./#create');
  await page.getByLabel('Event name', {exact:true}).fill('Picture recovery');
  await page.getByLabel('Event date', {exact:true}).fill('2027-06-10');
  await page.getByRole('button', {name:'Continue to style',exact:true}).click();
  await page.getByRole('button', {name:'Forest & gold',exact:true}).click();
  await page.getByRole('button', {name:'Continue to venue',exact:true}).click();
  await page.getByRole('button', {name:'Continue to inspiration',exact:true}).click();
  await page.getByLabel('I have permission to use the pictures I add.').check();
}
test('pictures persist before submission and their order survives refresh', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:390,height:844});
  await open(page);
  await page.getByLabel('Add reference pictures', {exact:true}).setInputFiles(['first.png','second.png'].map(name=>({name,mimeType:'image/png',buffer:png})));
  await expect(page.getByAltText('New reference: first.png')).toBeVisible();
  await page.getByRole('button',{name:'Move second.png earlier',exact:true}).click();
  await expect(page.locator('.create-reference-card').first()).toContainText('second.png');
  await page.reload();
  await expect(page.getByAltText('Reference: first.png')).toBeVisible();
  await expect(page.locator('.create-reference-card').first()).toContainText('second.png');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
test('the picture picker rejects more than eight files and files above five megabytes', async ({page}) => {
  await open(page);
  await page.getByLabel('Add reference pictures',{exact:true}).setInputFiles(Array.from({length:9},(_,i)=>({name:`file-${i}.png`,mimeType:'image/png',buffer:png})));
  await expect(page.getByText('Add up to eight reference pictures.',{exact:true})).toBeVisible();
  await page.getByLabel('Add reference pictures',{exact:true}).setInputFiles({name:'large.png',mimeType:'image/png',buffer:Buffer.alloc(5_000_001)});
  await expect(page.getByText('Choose JPG, PNG, WebP, or AVIF pictures up to 5 MB each.',{exact:true})).toBeVisible();
  await expect(page.locator('.create-reference-card')).toHaveCount(0);
});
