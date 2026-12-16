import { test, expect } from './auth.fixture.mjs';
test('Enter advances the valid brief and focuses the next heading', async ({ page }) => {
 await page.goto('./#create');
 await page.getByLabel('Event name', { exact: true }).fill('Keyboard celebration');
 await page.getByLabel('Event date', { exact: true }).fill('2027-07-18');
 await page.getByLabel('Estimated guests', { exact: true }).fill('48');
 await page.getByLabel('Estimated guests', { exact: true }).press('Enter');
 await expect(page.getByRole('heading', { name: 'The look and feel', exact: true })).toBeFocused();
 await page.getByRole('button', { name: 'Forest & gold', exact: true }).click();
 await page.getByLabel('Exact colors or motif', { exact: true }).press('Enter');
 await expect(page.getByRole('heading', { name: 'The venue', exact: true })).toBeFocused();
});

test('the embedded room preserves its canvas, table numbers and undo between brief steps', async ({page}) => {
 await page.addInitScript(() => {
   const original = CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
     if (this.canvas.classList.contains('mini-plan')) {
       this.canvas.handaQaNumbers ??= [];
       this.canvas.handaQaNumbers.push(String(text));
     }
     return original.call(this, text, ...args);
   };
 });
 await page.goto('./#create');
 await page.getByLabel('Event name',{exact:true}).fill('An evening together');
 await page.getByLabel('Event date',{exact:true}).fill('2027-07-18');
 await page.getByLabel('Guest count slider',{exact:true}).fill('48');
 await expect(page.getByLabel('Estimated guests',{exact:true})).toHaveValue('48');
 await page.getByRole('button',{name:'Continue to style',exact:true}).click();
 await page.getByRole('button',{name:'Forest & gold',exact:true}).click();
 await page.getByRole('button',{name:'Continue to venue',exact:true}).click();
 await page.getByRole('button',{name:'Design my layout',exact:true}).click();
 await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
 const canvas = await page.locator('.room-canvas canvas').first().elementHandle();
 await page.locator('.work-details summary').filter({hasText:'Placed items & layers'}).click();
 await page.locator('.placement-rows button').filter({hasText:'Table 1 ·'}).click();
 const selection = page.locator('.selection-sheet');
 await selection.getByLabel('Table number',{exact:true}).fill('42');
 await selection.getByLabel('Table number',{exact:true}).press('Enter');
 await selection.getByLabel('Number of chairs',{exact:true}).fill('5');
 await selection.getByLabel('Number of chairs',{exact:true}).press('Enter');
 // Leave immediately. The brief must receive the edit before the one-second editor autosave.
 await page.getByRole('button',{name:'Continue to inspiration',exact:true}).click();
 await page.getByRole('button',{name:'03 Venue',exact:true}).click();
 expect(await page.locator('.room-canvas canvas').first().evaluate((current, previous)=>current===previous,canvas)).toBe(true);
 await expect(page.getByRole('heading',{name:'The venue',exact:true})).toBeVisible();
 await page.reload();
 await expect(page.locator('.room-canvas canvas').first()).toBeVisible();
 await page.getByRole('button',{name:'Continue to inspiration',exact:true}).click();
 await page.getByRole('button',{name:'Continue to contact',exact:true}).click();
 await page.getByLabel('Contact name',{exact:true}).fill('Planner');
 await page.getByLabel('Preferred contact method',{exact:true}).selectOption('Email');
 await page.getByLabel('I understand that this prototype saves my event and contact details in this browser only.').check();
 await page.getByRole('button',{name:'Continue to review',exact:true}).click();
 await expect(page.getByText('Enter an email address for your preferred contact method.',{exact:true}).first()).toBeVisible();
 await page.getByLabel('Email address',{exact:true}).fill('planner@example.com');
 await page.getByLabel('I understand that this prototype saves my event and contact details in this browser only.').check();
 await page.getByRole('button',{name:'Continue to review',exact:true}).click();
 await expect(page.locator('.review-mini-plan')).toContainText('48 guests');
 await expect(page.locator('.review-mini-plan canvas')).toBeVisible();
 expect(await page.locator('.review-mini-plan canvas').evaluate((canvas) => canvas.handaQaNumbers)).toContain('42');
 const table = await page.evaluate(() => {
   const saved = JSON.parse(localStorage.getItem('handa.brief-form.v2.demo.new'));
   return saved.draft.placements.find((item) => item.tableNumber === 42);
 });
 expect(table.chairCount).toBe(5);
});
