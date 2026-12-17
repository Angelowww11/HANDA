import {test,expect} from './auth.fixture.mjs';
for(const [width,height] of [[1837,720],[1440,900],[1024,768],[768,1024],[390,844]])test(`photographs leave the heading clear at ${width}x${height}`,async({page})=>{
 await page.setViewportSize({width,height});
 await page.goto('./#gallery');
 await page.evaluate(()=>document.fonts.ready);
 await expect(page.locator('.constellation-card')).toHaveCount(8);
 const overlap=await page.locator('.constellation-stage').evaluate(stage=>{
  const centre=stage.querySelector('.constellation-centre').getBoundingClientRect();
  const rects=[...stage.querySelectorAll('.constellation-card')].map(el=>el.getBoundingClientRect());
  const intersects=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
  return {text:rects.some(r=>intersects(r,centre)),cards:rects.some((a,i)=>rects.slice(i+1).some(b=>intersects(a,b)))};
 });
 expect(overlap).toEqual({text:false,cards:false});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
 if(width===1837 || width===390)await page.locator('.photo-constellation').screenshot({path:`../design/spacing-symmetry/gallery-${width}.png`});
});
test('the intro uses a flat overlay and palette choices contain only their colors',async({page})=>{
 await page.goto('./');
 await expect(page.locator('.venue-hero-veil')).toHaveCSS('background-image','none');
 await page.getByRole('button',{name:'Skip introduction'}).click();
 await page.goto('./#create');
 await page.getByLabel('Event name',{exact:true}).fill('Palette review');
 await page.getByLabel('Event date',{exact:true}).fill('2027-08-12');
 await page.getByRole('button',{name:'Continue to style',exact:true}).click();
 await expect(page.locator('.create-palette-option')).toHaveCount(8);
 await expect(page.locator('.theme-choice-ring')).toHaveCount(0);
 const colors=await page.locator('.create-palette-option').evaluateAll(nodes=>nodes.every(n=>n.querySelectorAll('.create-palette-swatches i').length===2));
 expect(colors).toBe(true);
 await page.locator('.create-palette').screenshot({path:'../design/spacing-symmetry/palette.png'});
});
test('experience words rise together without a diagonal letter stagger',async({page})=>{
 await page.goto('./#experience');
 await page.getByRole('link',{name:'SETTING',exact:true}).focus();
 const poses=await page.getByRole('link',{name:'SETTING',exact:true}).locator('.experience-caption-char').evaluateAll(nodes=>{
  return nodes.map(n=>{const a=n.getAnimations()[0];if(a){a.pause();a.currentTime=180;}const m=new DOMMatrix(getComputedStyle(n).transform);return {y:m.m42,x:m.m41,b:m.b,delay:a?.effect.getTiming().delay};});
 });
 expect(poses.length).toBeGreaterThan(0);
 expect(Math.max(...poses.map(p=>p.y))-Math.min(...poses.map(p=>p.y))).toBeLessThan(.5);
 expect(poses.every(p=>Math.abs(p.x)<.1 && Math.abs(p.b)<.001 && p.delay===0)).toBe(true);
});
