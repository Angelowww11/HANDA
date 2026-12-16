import { test, expect } from './auth.fixture.mjs';
test.setTimeout(30000);
async function open(page) {
  await page.goto('./#studio');
  await expect(page.locator('.room-arrival')).toHaveAttribute('data-arrival-state','ready');
  await page.locator('.work-details summary').filter({hasText:'Placed items & layers'}).click();
}
const row = (page,n) => page.locator('.placement-rows button').filter({hasText:`Table ${n} ·`});
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('handa.prototype.v1')).events[0].placements);
async function select(page,n,modifiers=[]) { await row(page,n).click({modifiers}); }
async function canvasFocus(page) { await page.locator('.room-canvas').focus(); }
test('multiple selection nudges by pixels, duplicates atomically, and supports keyboard undo and delete', async ({page}) => {
  await open(page);
  const initial = await saved(page);
  await select(page,1); await select(page,2,['Shift']);
  await expect(page.locator('.selection-sheet')).toContainText('2 items selected');
  const b = await page.locator('.room-canvas .konvajs-content').boundingBox();
  const scale = Math.min((b.width-56)/22,(b.height-56)/15);
  await canvasFocus(page); await page.keyboard.press('Shift+ArrowRight');
  await expect(page.locator('.plan-save-status')).toHaveText('Saved');
  const moved = await saved(page);
  for (const i of [0,1]) expect((moved[i].x-initial[i].x)*scale).toBeCloseTo(10,2);
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await saved(page))[0].x).toBe(initial[0].x);
  await page.keyboard.press('Control+Shift+z');
  await expect.poll(async () => (await saved(page))[0].x).toBe(moved[0].x);
  await page.keyboard.press('Control+d');
  await expect.poll(async () => (await saved(page)).length).toBe(initial.length+2);
  const copies = (await saved(page)).slice(initial.length);
  expect(copies.map(p=>p.chairCount)).toEqual([10,10]);
  expect(new Set((await saved(page)).map(p=>p.tableNumber).filter(Boolean)).size).toBe(10);
  await page.keyboard.press('Delete');
  await expect.poll(async () => (await saved(page)).length).toBe(initial.length);
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await saved(page)).length).toBe(initial.length+2);
});
test('item locks prevent edits and survive refresh; unlocking restores editing', async ({page}) => {
  await open(page); await select(page,1);
  const sheet = page.locator('.selection-sheet');
  await sheet.getByRole('button',{name:'Lock item',exact:true}).click();
  await expect(sheet.getByLabel('Number of chairs',{exact:true})).toBeDisabled();
  await canvasFocus(page); await page.keyboard.press('Shift+ArrowLeft');
  await expect.poll(async () => (await saved(page))[0].locked).toBe(true);
  expect((await saved(page))[0].x).toBe(3);
  await page.reload(); await page.locator('.work-details summary').filter({hasText:'Placed items & layers'}).click();
  await select(page,1);
  await expect(sheet.getByRole('button',{name:'Unlock item',exact:true})).toBeVisible();
  await sheet.getByRole('button',{name:'Unlock item',exact:true}).click();
  await canvasFocus(page); await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await saved(page))[0].x).toBeGreaterThan(3);
});
test('invalid layouts recover after refresh and the offline state keeps the device draft', async ({page,context}) => {
  await open(page); await select(page,1);
  await page.getByRole('button',{name:'Advanced tools',exact:true}).click();
  const x = page.getByLabel('X position (m)',{exact:true});
  await x.fill('-1'); await x.press('Enter');
  await expect(page.locator('.plan-status')).toContainText('outside');
  await expect(page.locator('.plan-save-status')).toHaveText('Saved');
  expect((await saved(page))[0].x).toBe(3);
  await page.reload();
  await page.locator('.work-details summary').filter({hasText:'Placed items & layers'}).click();
  await select(page,1); await page.getByRole('button',{name:'Advanced tools',exact:true}).click();
  await expect(x).toHaveValue('-1');
  await context.setOffline(true);
  await expect(page.locator('.plan-save-status')).toHaveText('Offline, kept on this device');
  await x.fill('3'); await x.press('Enter');
  await context.setOffline(false);
  await expect(page.locator('.plan-save-status')).toHaveText('Saved');
  await expect(page.locator('.plan-status')).not.toContainText('outside');
});
test('undo retains fifty edits across automatic saves', async ({page}) => {
  await open(page); await select(page,1); await canvasFocus(page);
  for (let i=0;i<55;i++) await page.keyboard.press('ArrowUp');
  await expect(page.locator('.plan-save-status')).toHaveText('Saved');
  const end = (await saved(page))[0].y;
  for (let i=0;i<50;i++) await page.keyboard.press('Control+z');
  await expect(page.getByRole('button',{name:'Undo placement'})).toBeDisabled();
  await expect.poll(async () => (await saved(page))[0].y).toBeGreaterThan(end);
  const b=await page.locator('.room-canvas .konvajs-content').boundingBox();
  const scale=Math.min((b.width-56)/22,(b.height-56)/15);
  expect((5-(await saved(page))[0].y)*scale).toBeCloseTo(5,2);
});
test('dragging aligns to the room centre with grid snap disabled', async ({page}) => {
  await open(page); await select(page,1);
  await page.getByRole('button',{name:'Advanced tools',exact:true}).click();
  await page.getByLabel('Snap to grid',{exact:true}).uncheck();
  const canvas=page.locator('.room-canvas'); await canvas.scrollIntoViewIfNeeded();
  const b=await canvas.locator('.konvajs-content').boundingBox();
  const scale=Math.min((b.width-56)/22,(b.height-56)/15);
  const ox=b.x+(b.width-22*scale)/2, oy=b.y+(b.height-15*scale)/2;
  await page.mouse.move(ox+3*scale,oy+5*scale);
  await page.mouse.down();
  await page.mouse.move(ox+11*scale+3,oy+5*scale+2,{steps:20});
  await page.screenshot({path:'../qa/stage6-alignment-guide.png'});
  await page.mouse.up();
  const draft=()=>page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem('handa.prototype.v1'));
    return JSON.parse(localStorage.getItem(`handa.plan-draft.v1.${state.events[0].id}`)).placements[0];
  });
  await expect.poll(async()=>(await draft()).x).toBe(11);
  expect((await draft()).y).toBe(5);
});
