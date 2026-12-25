import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:process.env.CAT_BROWSER});
fs.mkdirSync('screenshots',{recursive:true});
for(const [name,width,height,touch] of [['desktop',1440,900,false],['mobile',390,844,true],['landscape',844,390,true],['small-mobile',320,640,true]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/app.js*',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:await response.text()+'\nwindow.readCat=()=>({region,depth:force.x,bend:bend.x,tail:tail[34],ox,oy,scale,angle})'})
 })
 await page.goto('http://127.0.0.1:8000/');await page.locator('.coat').last().waitFor();if(process.env.CAT_TEST_FONTS){
  for(const font of ['noto-sans-tc','noto-sans-symbols-2'])await page.addStyleTag({url:'/node_modules/@fontsource/'+font+'/400.css'})
  await page.addStyleTag({content:'body{font-family:system-ui,"Noto Sans TC","Noto Sans Symbols 2",sans-serif}'})
  await page.evaluate(async()=>{await document.fonts.load('400 16px "Noto Sans TC"',document.body.innerText);await document.fonts.ready})
 }
 await page.waitForTimeout(400);
 const bounds=await page.locator('canvas').boundingBox();assert.deepEqual(bounds,{x:0,y:0,width,height});assert.equal(await page.locator('.coat').count(),13);
 const palette=await page.locator('.palette').boundingBox(), sliders=await page.locator('.sliders').boundingBox();
 if(width>=760&&height<=width*.95){assert.ok(palette.x+palette.width<width*.25);assert.ok(sliders.x>width*.75)}else if(name==='mobile'){assert.ok(palette.y>height*.65);assert.ok(sliders.y>palette.y+palette.height)}
 if(name==='desktop'){
  const {ox,oy,scale}=await page.evaluate(()=>readCat())
  const move=(x,y)=>page.mouse.move(ox+(x-523)*scale,oy+(y-313)*scale)
  await move(510,300);await page.mouse.down();await page.waitForTimeout(750)
  assert.equal(await page.evaluate(()=>readCat().region),'back')
  assert.ok(await page.evaluate(()=>readCat().depth>.55))
  await page.mouse.up();await page.waitForTimeout(500)
  assert.ok(await page.evaluate(()=>readCat().depth<.1))
  const tail=await page.evaluate(()=>readCat().tail)
  await move(tail.x,tail.y);await page.mouse.down();await move(962,310);await page.waitForTimeout(470)
  assert.ok(await page.evaluate(()=>readCat().bend>.7))
  await move(615,300);assert.equal(await page.evaluate(()=>readCat().region),'back')
  await page.mouse.up();await page.waitForTimeout(500)
 }
 // Actual coat compositing timings, rather than the duration of the Playwright click.
 const times=await page.evaluate(async()=>{const out=[];for(const i of [1,3,10,5,0]){const before=performance.now();document.querySelectorAll('.coat')[i].click();if(document.querySelector('canvas').dataset.renderedCoat!==String(i))throw Error('coat did not render');const elapsed=performance.now()-before;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));out.push({coat:i,handlerMs:Math.round(elapsed),paintMs:Math.round(performance.now()-before)})}return out});
 console.log('COAT_TIMINGS '+name+' '+JSON.stringify(times));assert.ok(times.every(t=>t.handlerMs<250),JSON.stringify(times));
 await page.screenshot({path:'screenshots/'+name+'.jpg',type:'jpeg',quality:78});
 if(name==='mobile'){
  const session=await page.context().newCDPSession(page)
  const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,force:.6}]:[]})
  const {ox,oy,scale}=await page.evaluate(()=>readCat())
  await touch('touchStart',ox,oy-330*scale)
  assert.equal(await page.evaluate(()=>readCat().region),'head')
  await touch('touchMove',ox,oy)
  await page.waitForFunction(()=>readCat().region==='back'&&readCat().depth>.55)
  await touch('touchEnd')
  await page.waitForFunction(()=>!readCat().region&&readCat().depth<.1)
  assert.equal(await page.locator('#hint').evaluate(e=>e.classList.contains('used')),true)
 }
 await page.locator('canvas').focus();await page.keyboard.down('Space');await page.waitForTimeout(950);await page.keyboard.up('Space');assert.equal(await page.locator('#hint').evaluate(e=>e.classList.contains('used')),true);
 if(name==='desktop'){await page.keyboard.down('Space');await page.waitForTimeout(700);await page.screenshot({path:'screenshots/petting.jpg',type:'jpeg',quality:78});await page.keyboard.up('Space');}
 await page.locator('#night').click();await page.locator('.coat').nth(5).click();await page.waitForTimeout(300);assert.equal(await page.locator('.coat').nth(5).getAttribute('aria-pressed'),'true');assert.equal(await page.locator('body').evaluate(e=>e.classList.contains('night')),true);
 await page.screenshot({path:'screenshots/'+name+'-night.jpg',type:'jpeg',quality:78});assert.deepEqual(errors,[]);await page.close();console.log(name+' passed');
}
await browser.close();
for(const name of ['mobile','petting','small-mobile','landscape','desktop','desktop-night']){const data=fs.readFileSync('screenshots/'+name+'.jpg').toString('base64');for(let i=0;i<data.length;i+=1200)console.log('CATSHOT:'+name+':'+data.slice(i,i+1200))}
