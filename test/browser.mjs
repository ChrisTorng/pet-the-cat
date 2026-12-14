import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const browser=await chromium.launch({headless:true});
fs.mkdirSync('screenshots',{recursive:true});
for(const [name,width,height,touch] of [['desktop',1440,900,false],['mobile',390,844,true],['landscape',844,390,true]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8000/');await page.locator('.coat').last().waitFor();await page.waitForTimeout(400);
 const bounds=await page.locator('canvas').boundingBox();assert.deepEqual(bounds,{x:0,y:0,width,height});assert.equal(await page.locator('.coat').count(),13);
 await page.screenshot({path:'screenshots/'+name+'.jpg',type:'jpeg',quality:78});
 if(name==='mobile'){await page.touchscreen.tap(width*.50,height*.42);await page.waitForTimeout(150);assert.equal(await page.locator('#hint').evaluate(e=>e.classList.contains('used')),true)}
 await page.locator('canvas').focus();await page.keyboard.down('Space');await page.waitForTimeout(950);await page.keyboard.up('Space');assert.equal(await page.locator('#hint').evaluate(e=>e.classList.contains('used')),true);
 if(name==='desktop'){await page.keyboard.down('Space');await page.waitForTimeout(700);await page.screenshot({path:'screenshots/petting.jpg',type:'jpeg',quality:78});await page.keyboard.up('Space');}
 await page.locator('#night').click();await page.locator('.coat').nth(5).click();await page.waitForTimeout(300);assert.equal(await page.locator('.coat').nth(5).getAttribute('aria-pressed'),'true');assert.equal(await page.locator('body').evaluate(e=>e.classList.contains('night')),true);
 await page.screenshot({path:'screenshots/'+name+'-night.jpg',type:'jpeg',quality:78});assert.deepEqual(errors,[]);await page.close();console.log(name+' passed');
}
await browser.close();
for(const name of ['desktop','mobile','petting','desktop-night']){const data=fs.readFileSync('screenshots/'+name+'.jpg').toString('base64');for(let i=0;i<data.length;i+=1200)console.log('CATSHOT:'+name+':'+data.slice(i,i+1200))}
