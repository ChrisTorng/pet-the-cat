import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:process.env.CAT_BROWSER});
fs.mkdirSync('screenshots',{recursive:true});
async function testCat(browser){
 const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.stack)})
 await page.route('**/app.js*',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:await response.text()+`
  window.eyePoint=sign=>{
   let x=0,y=0,n=0
   for(let i=0;i<eyeMask.length;i++)if(eyeMask[i]===sign&&ids[i]){
    x+=i%raster;y+=Math.floor(i/raster);n++
   }
   return n?{x:ox+(x/n-mid)*scale*settings.size,y:oy+(y/n-mid)*scale*settings.size}:null
  }
  window.inspectCat=()=>({lids:[...lids],touchedEye,avoid,rest,deep,pressure,inputType,retreat,zoom,panX,panY,yaw,pitch,region,feature,active,tailGrab,tailMoved,arch,lash,irritation,recoil,
   combed:Math.min(...ringComb),aligned:Math.max(...ringComb),tip:tail[53],padAcross,fromPad,contactZ,contactY:y,wristRoll,wristPitch,buried,
   length:link*53,root:tail[0],connected:tail.slice(1).every((p,i)=>Math.abs(Math.hypot(p.x-tail[i].x,p.y-tail[i].y)-link)<.001),earDrag,force:force.x,long:settings.long,pinch:!!pinch})
  window.locatePart=part=>{
   for(let i=150;i<710;i+=3)for(let j=65;j<380;j+=3){
    const X=523+(j-ox)/(scale*settings.size),Y=313+(i-oy)/(scale*settings.size)
    const p=pick(X,Y)
    if(p&&(p.ear?'ear':p.part)===part&&!feeler(X,Y)&&[[-5,0],[5,0],[0,5],[0,-5]].every(([dx,dy])=>{
     const q=pick(X+dx,Y+dy)
     return q&&(q.ear?'ear':q.part)===part
    }))return {x:j,y:i}
   }
  }`})
 })
 await page.goto('http://127.0.0.1:8000/')
 if(process.env.CAT_TEST_FONTS){
  for(const font of ['noto-sans-tc','noto-sans-symbols-2'])await page.addStyleTag({url:'/node_modules/@fontsource/'+font+'/400.css'})
  await page.addStyleTag({content:'body,button,input,#hint,.palette-title,.sliders,.credit{font-family:"Noto Sans TC","Noto Sans Symbols 2",sans-serif}'})
  await page.evaluate(async()=>{await document.fonts.load('400 16px "Noto Sans TC"',document.body.innerText+'長毛短毛俯視輕撫深揉');await document.fonts.ready})
 }
 const session=await page.context().newCDPSession(page)
 const send=(type,...points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(({x,y},id)=>({x,y,id}))})
 const state=()=>page.evaluate(()=>inspectCat())
 const point=part=>page.evaluate(part=>locatePart(part),part)
 for(const name of ['top','front','left','right','rear']){
  await page.locator('#'+name).click()
  await page.waitForTimeout(300)
  assert.equal((await state()).active,name)
  await page.screenshot({path:'screenshots/view-'+name+'.jpg',quality:80})
  if(name==='front'){
   const ear=await point('ear')
   assert.ok(ear)
   await send('touchStart',ear)
   await send('touchMove',{x:ear.x+18,y:ear.y+16})
   assert.ok((await state()).earDrag)
   await page.waitForFunction(()=>Math.abs(inspectCat().avoid)>.06,null,{timeout:3000})
   await send('touchEnd')
  }
 }
 for(const name of ['rump','tail']){
  const p=await point(name)
  assert.ok(p,name)
  await send('touchStart',p)
  await page.waitForFunction(()=>inspectCat().region!==null,null,{timeout:1800}).catch(()=>console.log('CONTACT',p,errors))
  assert.equal((await state()).region,name,JSON.stringify([p,await state(),errors]))
  await send('touchEnd')
 }
 const start=await state(),p={x:175,y:355},q={x:245,y:355}
 await send('touchStart',p)
 await send('touchStart',p,q)
 await send('touchMove',{x:125,y:355},{x:295,y:355})
 const z=await state()
 assert.ok(z.zoom>2&&z.pinch&&!z.region&&!z.tailGrab&&z.force===0)
 assert.equal(z.yaw,start.yaw);assert.equal(z.pitch,start.pitch)
 await send('touchEnd')
 // Shrink from a new midpoint, with one finger starting on the rail.
 const a={x:360,y:335},b={x:110,y:335}
 assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y).closest('#pad')?.id,a),'pad')
 await send('touchStart',a)
 await send('touchStart',a,b)
 await send('touchMove',{x:245,y:335},{x:180,y:335})
 const small=await state()
 assert.ok(small.pinch&&small.zoom<1&&!small.fromPad&&!small.region)
 assert.ok(!small.panX&&!small.panY)
 await send('touchEnd')
 await page.locator('#zoom').click()
 assert.equal((await state()).zoom,1)
 await page.locator('#fur').click()
 assert.equal((await state()).long,true)
 await page.locator('#top').click()
 await page.waitForTimeout(250)
 await page.screenshot({path:'screenshots/view-long.jpg',quality:80})
 // A finger that starts inside the narrow rail can sweep all the way across.
 const rail=await page.locator('#pad').boundingBox()
 const forceBox=await page.locator('#force').boundingBox()
 const toggle=async()=>{
  await send('touchStart',{x:forceBox.x+forceBox.width/2,y:forceBox.y+15})
  await send('touchEnd')
 }
 await toggle()
 await page.waitForFunction(()=>inspectCat().deep&&inspectCat().inputType==='touch',null,{timeout:2200})
 await send('touchStart',{x:rail.x+20,y:rail.y+rail.height*.45})
 assert.ok((await state()).pressure>1)
 await send('touchEnd')
 await toggle()
 await page.waitForFunction(()=>!inspectCat().deep)

 const startX=rail.x+rail.width/2,lineY=rail.y+rail.height*.44
 const sweep=async x=>{
  await send('touchMove',{x,y:lineY})
  await page.waitForTimeout(170)
  return state()
 }
 await send('touchStart',{x:startX,y:lineY})
 await page.waitForFunction(()=>inspectCat().fromPad&&inspectCat().contactZ>185&&inspectCat().region==='back')
 const center=await state(),near=await sweep(startX-115)
 assert.equal(near.pressure,.44)
 assert.ok(near.fromPad&&near.padAcross<-.95&&near.contactY>center.contactY+85,JSON.stringify(near))
 assert.equal(near.yaw,center.yaw)
 const far=await sweep(386)
 assert.ok(far.padAcross>.95&&far.contactY<center.contactY-85,JSON.stringify(far))
 assert.ok(near.contactZ<center.contactZ&&far.contactZ<center.contactZ)
 assert.equal(far.pitch,center.pitch)
 assert.equal((await page.locator('#pad').boundingBox()).width,rail.width)
 await send('touchEnd')
 assert.ok(!(await state()).fromPad)
 await send('touchStart',{x:16,y:360})
 await send('touchMove',{x:174,y:253})
 const s=await state()
 assert.ok(s.pitch<1.5&&s.yaw!==start.yaw)
 await send('touchEnd')
 for(const [width,height] of [[355,579],[844,390],[1440,900]]){
  await page.setViewportSize({width,height})
  await page.locator('#front').click()
  await page.waitForTimeout(180)
  const header=await page.locator('header').boundingBox(),nav=await page.locator('nav').boundingBox()
  assert.ok(header.y+header.height<=nav.y||header.x+header.width<=nav.x)
  assert.ok(await point('head')||width>400)
 }
 await page.setViewportSize({width:1200,height:800})
 await page.locator('#top').click()
 await page.mouse.move(600,350)
 await page.locator('#menu').click()
 await page.locator('#panel').hover()
 await page.waitForTimeout(4850)
 assert.ok(await page.locator('#panel').isVisible())
 await page.locator('#night').click()
 const dark=await page.locator('#pad').evaluate(p=>getComputedStyle(p).backgroundColor)
 await page.locator('#night').click()
 assert.notEqual(await page.locator('#pad').evaluate(p=>getComputedStyle(p).backgroundColor),dark)
 await page.locator('#padSide').click()
 assert.ok((await page.locator('#pad').boundingBox()).x<30)
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cat-settings')).padSide),'left')
 await page.locator('#padSide').click()
 await page.locator('.coat').nth(3).click()
 assert.ok(await page.locator('#panel').isVisible())
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('#panel').isVisible(),false)
 await page.locator('#top').click()
 const track=await page.locator('#pad').boundingBox()
 assert.ok(track.x>1100)
 const at=u=>({x:track.x+track.width/2,y:track.y+track.height*u})
 await send('touchStart',at(.89))
 await send('touchMove',at(.83));await send('touchMove',at(.74))
 await page.waitForFunction(()=>inspectCat().combed<-.4)
 const against=await state()
 assert.ok(!against.tailGrab&&against.combed<-.4,JSON.stringify(against))
 await send('touchMove',at(.8));await send('touchMove',at(.89))
 await page.waitForFunction(()=>inspectCat().aligned>.4,null,{timeout:2200}).catch(()=>{})
 const smoothed=await state()
 assert.ok(smoothed.aligned>.4,JSON.stringify(smoothed))
 await send('touchEnd')
 const px=track.x+track.width/2,py=track.y+track.height-18
 await page.mouse.move(px,py);await page.mouse.down()
 await page.mouse.move(px,py-140,{steps:6});await page.waitForTimeout(500)
 const pulled=await state()
 assert.ok(pulled.tailGrab&&pulled.tip.x>943,JSON.stringify(pulled))
 await page.mouse.up()
 assert.ok(pulled.connected&&pulled.length>=475)
 assert.deepEqual(pulled.root,{x:686,y:303})
 await page.waitForFunction(()=>inspectCat().recoil>0)
 await page.mouse.move(458,395)
 const label=()=>page.locator('#force').textContent()
 assert.equal(await label(),'輕撫')
 assert.ok((await state()).pressure<.5)
 await page.mouse.down()
 await page.mouse.move(463,397)
 assert.equal(await label(),'深揉')
 assert.ok((await state()).pressure>1)
 await page.waitForTimeout(360)
 await page.screenshot({path:'screenshots/view-hand.jpg',quality:85})
 await page.mouse.up()
 assert.equal(await label(),'輕撫')
 await page.mouse.move(px,at(.42).y);await page.mouse.down()
 await page.mouse.move(px-91,at(.42).y,{steps:6})
 await page.waitForFunction(()=>inspectCat().buried>5&&Math.abs(inspectCat().wristRoll)>.2,null,{timeout:3500})
 await page.screenshot({path:'screenshots/view-flank.jpg',quality:88})
 await page.mouse.up()
 await page.locator('#front').click()
 await page.waitForTimeout(400)
 await page.screenshot({path:'screenshots/view-silver.jpg',quality:85})
 for(const sign of [-1,1]){
  await page.waitForFunction(()=>Math.abs(inspectCat().avoid)<.03)
  const eye=await page.evaluate(sign=>eyePoint(sign),sign)
  assert.ok(eye)
  await page.mouse.move(eye.x,eye.y);await page.mouse.down()
  const blink=await state()
  assert.equal(blink.touchedEye,sign,JSON.stringify(blink))
  assert.ok(blink.lids.every(v=>v<.15))
  await page.waitForFunction(j=>{
   const {lids}=inspectCat()
   return lids[j]<.02&&lids[1-j]>.16&&lids[1-j]<.42
  },sign===1?1:0,{timeout:4000})
  await page.screenshot({path:'screenshots/eye-'+sign+'.jpg',quality:85})
  await page.waitForFunction(()=>inspectCat().retreat>0&&Math.abs(inspectCat().avoid)>.18,null,{timeout:5000})
  await page.mouse.up()
  await page.waitForFunction(()=>inspectCat().retreat===0&&Math.abs(inspectCat().avoid)<.03)
 }

 await page.locator('#left').click()
 // Deep rubbing can trigger a warning in one stroke. Observe the response
 // while contact is maintained, before release starts the recovery timer.
 await page.waitForFunction(()=>!inspectCat().rest&&inspectCat().irritation<.1)
 await page.mouse.move(px,at(.68).y);await page.mouse.down()
 await page.mouse.move(px,at(.26).y,{steps:12})
 await page.waitForFunction(()=>inspectCat().arch>.23&&inspectCat().lash>.25,null,{timeout:4500})
  .catch(async err=>{console.log('BRISTLE',await state());throw err})
 await page.mouse.up()
 await page.screenshot({path:'screenshots/view-bristle.jpg',quality:85})
 assert.ok((await state()).connected)
 assert.deepEqual(errors,[])
 await page.close()
 console.log('interaction passed')
}
const legacy=await browser.newPage()
await legacy.goto('http://127.0.0.1:8000/preview/?v=41')
await legacy.waitForURL('http://127.0.0.1:8000/')
await legacy.close()
async function testMobileViewport(){
 const page=await browser.newPage({viewport:{width:360,height:720},hasTouch:true,isMobile:true})
 const session=await page.context().newCDPSession(page)
 const fitScreen=async scale=>page.waitForFunction(scale=>{
  const v=visualViewport
  return Math.abs(v.scale-scale)<.01&&['header','nav','#full','#zoom','#pad'].every(selector=>{
   const r=document.querySelector(selector).getBoundingClientRect()
   return r.width>0&&r.height>0&&r.left>=v.offsetLeft-1&&r.top>=v.offsetTop-1&&
    r.right<=v.offsetLeft+v.width+1&&r.bottom<=v.offsetTop+v.height+1
  })
 },scale,{timeout:5000})
 await page.goto('http://127.0.0.1:8000/')
 await page.locator('#size').evaluate(el=>{el.value=1.16;el.dispatchEvent(new Event('input'))})
 await page.reload()
 await page.waitForSelector('#panel[inert]',{state:'attached'})
 assert.equal(await page.locator('#zoom span').textContent(),'116%')
 await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:2.5})
 await fitScreen(2.5)
 await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
 await fitScreen(2.5)
 // Playwright taps in CSS pixels. Check hit testing as well as bounds.
 await page.evaluate(()=>{
  document.addEventListener('pointerdown',e=>window.tapped=e.target.closest('button')?.id||e.target.id,{once:true,capture:true})
 })
 await page.locator('#zoom').tap({timeout:4000})
 assert.equal(await page.evaluate(()=>window.tapped),'zoom')
 await page.waitForFunction(()=>document.querySelector('#zoom span').textContent==='100%',null,{timeout:4000})
 await page.reload()
 await fitScreen(await page.evaluate(()=>visualViewport.scale))
 assert.equal(await page.locator('#size').inputValue(),'1')
 await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:1})
 await fitScreen(1)
 if(await page.evaluate(()=>document.fullscreenEnabled)){
  for(const active of [true,false]){
   await page.locator('header #full').click()
   await page.waitForFunction(active=>!!document.fullscreenElement===active&&document.querySelector('#full').getAttribute('aria-pressed')===String(active),active,{timeout:5000})
   await fitScreen(1)
  }
 }
 await page.close()
 console.log('Mobile viewport, recovery and toolbar checks passed')
}
async function testDesktopFullscreen(){
 // 1920 x 1080 at 150% display scaling, long fur, maximum size and build.
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5})
 await page.addInitScript(()=>localStorage.setItem('cat-settings',JSON.stringify({
  unified:true,long:true,size:1.16,build:1.22,night:true,coat:12
 })))
 await page.route('**/app.js*',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:await response.text()+`
   window.visibleCat=()=>{
    let x0=raster,y0=raster,x1=0,y1=0
    for(let i=0;i<rgba.length;i++)if(rgba[i]){
     const x=i%raster,y=Math.floor(i/raster)
     x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
    }
    const k=scale*settings.size
    return {zoom,panX,panY,size:settings.size,long:settings.long,
     margins:[ox+(x0-mid)*k-left,right-ox-(x1+1-mid)*k,oy+(y0-mid)*k-upper,lower-oy-(y1+1-mid)*k]}
   }
  `})
 })
 await page.goto('http://127.0.0.1:8000/')
 const state=()=>page.evaluate(()=>visibleCat())
 await page.locator('#top').click()
 const check=async()=>{
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const s=await state()
  assert.ok(s.long&&s.size===1.16&&s.zoom===1&&!s.panX&&!s.panY,JSON.stringify(s))
  assert.ok(s.margins.every(v=>v>=0),JSON.stringify(s))
 }
 await check()
 await page.mouse.move(240,330)
 await page.mouse.wheel(0,-180)
 await page.waitForFunction(()=>visibleCat().zoom>1)
 await page.locator('#full').click()
 await page.waitForFunction(()=>!!document.fullscreenElement,null,{timeout:5000})
 await check()
 await page.screenshot({path:'screenshots/fullscreen.jpg',quality:84})
 // Also exercise rotation, the opposite strip placement and manual close-up.
 await page.locator('#menu').click()
 await page.locator('#padSide').click()
 for(const view of ['top','left','right','front','rear']){
  await page.locator('#'+view).click()
  await check()
 }
 await page.mouse.move(450,370);await page.mouse.wheel(0,-200)
 await page.waitForFunction(()=>visibleCat().zoom>1)
 await page.close()
 console.log('Desktop fullscreen framing passed')
}
await testDesktopFullscreen()
await testMobileViewport()
await testCat(browser)

for(const [name,width,height,touch] of [['desktop',1440,900,false],['mobile',390,844,true],['landscape',844,390,true],['small-mobile',320,640,true],['compact',355,579,true]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.stack)});
 await page.route('**/app.js*',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:(await response.text()).replace('ctx.fillStyle=matPattern','window.floorMatrix=ctx.getTransform();ctx.fillStyle=matPattern')+'\nwindow.readCat=()=>({region,pitch,feature,closed,fan,whiskers,flick,depth:force.x,bend:bend.x,tail:tail[34],originX,ox,oy,scale,angle,expanded,orbit,deep,yaw,fromPad,root:tail[0],segments:tail.slice(1).every((p,i)=>Math.abs(Math.hypot(p.x-tail[i].x,p.y-tail[i].y)-link)<.001),tip:tail[53],groom:groom.size,upper,lower,left,right,head:lean.x,sample:orbit&&project?project(185,303,210):null})'})
 })
 await page.goto('http://127.0.0.1:8000/');await page.locator('.coat').last().waitFor();if(process.env.CAT_TEST_FONTS){
  for(const font of ['noto-sans-tc','noto-sans-symbols-2'])await page.addStyleTag({url:'/node_modules/@fontsource/'+font+'/400.css'})
  await page.addStyleTag({content:'body,button,input,#hint,.palette-title,.sliders,.credit{font-family:"Noto Sans TC","Noto Sans Symbols 2",sans-serif}'})
  await page.evaluate(async()=>{await document.fonts.load('400 16px "Noto Sans TC"',document.body.innerText+'俯視輕撫深揉');await document.fonts.ready})
 }
 await page.waitForTimeout(400);
 const bounds=await page.locator('canvas').boundingBox();assert.deepEqual(bounds,{x:0,y:0,width,height});assert.equal(await page.locator('.coat').count(),13);
 const scene=()=>page.evaluate(()=>readCat())
 const floor=()=>page.evaluate(()=>window.floorMatrix.toString())
 const checkLayout=async()=>{
  const full=await page.locator('header #full').boundingBox()
  assert.ok(full&&full.x>0&&full.x+full.width<=width&&full.y>=0&&full.y+full.height<=height)
  const s=await scene()
  const len=s.yaw?s.lower-s.upper:s.right-s.left
  assert.ok(s.scale*950<=len+2,JSON.stringify(s))
  if(s.expanded)assert.ok((await page.locator('#panel').boundingBox()).y>=s.lower-2)
 }
 await checkLayout()
 await page.waitForFunction(()=>!readCat().expanded)
 await checkLayout()
 if(name==='compact'){
  await page.locator('#menu').click()
  await page.locator('#size').press('End')
  await page.waitForTimeout(330);await checkLayout();await page.screenshot({path:'screenshots/panel.jpg'})
  await page.locator('#size').press('Home')
  await page.locator('#size').evaluate(e=>{e.value=1;e.dispatchEvent(new Event('input'))})
  await page.locator('#menu').click()
 }
 if(name==='desktop'){
  const {ox,oy,scale,originX}=await scene()
  const move=(x,y)=>page.mouse.move(ox+(x-523)*scale,oy+(y-313)*scale)
  const w=(await scene()).whiskers.at(-1)
  assert.ok(w)
  await move(w.X,w.Y);await page.mouse.down()
  assert.equal((await scene()).feature,'whisker')
  await move(w.X+34,w.Y)
  assert.ok((await scene()).fan[1]<0)
  await move(w.X-8,w.Y)
  assert.ok((await scene()).fan[1]>0)
  await page.mouse.up()
  await page.mouse.move(ox-140*scale,oy);await page.mouse.down()
  await page.waitForFunction(()=>readCat().region==='back'&&readCat().depth>.85)
  await page.mouse.up()
  await page.waitForFunction(()=>readCat().depth<.1)
  const tail=(await scene()).tail
  await move(523+tail.x-originX,tail.y);await page.mouse.down()
  await move(1080,305);await page.waitForTimeout(450)
  for(const [X,Y] of [[721,118],[735,496],[615,300]]){
   await move(X,Y);await page.waitForTimeout(200)
   const s=await scene()
   assert.equal(s.region,'tail');assert.deepEqual(s.root,{x:686,y:303});assert.ok(s.segments)
  }
  await page.mouse.up()
 }
 // Actual coat compositing timings, rather than the duration of the Playwright click.
 const times=await page.evaluate(async()=>{const out=[];for(const i of [1,3,10,5,0]){const before=performance.now();document.querySelectorAll('.coat')[i].click();if(document.querySelector('canvas').dataset.renderedCoat!==String(i))throw Error('coat did not render');const elapsed=performance.now()-before;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));out.push({coat:i,handlerMs:Math.round(elapsed),paintMs:Math.round(performance.now()-before)})}return out});
 console.log('COAT_TIMINGS '+name+' '+JSON.stringify(times));assert.ok(times.every(t=>t.handlerMs<250),JSON.stringify(times));
 await page.screenshot({path:'screenshots/'+name+'.jpg',type:'jpeg',quality:78});
 if(name==='mobile'){
  const session=await page.context().newCDPSession(page)
  const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,force:.6}]:[]})
  const {ox,oy,scale}=await page.evaluate(()=>readCat())
  await touch('touchStart',ox,oy-400*scale)
  await page.waitForFunction(()=>readCat().region==='head')
  await touch('touchMove',ox,oy-140*scale)
  await page.waitForFunction(()=>readCat().region==='back'&&readCat().depth>.34)
  await touch('touchEnd')
  await page.waitForFunction(()=>!readCat().region&&readCat().depth<.1)
  const before=await floor()
  await touch('touchStart',18,oy)
  await touch('touchMove',ox+100,oy-148)
  await touch('touchEnd')
  await page.waitForTimeout(350)
  assert.ok((await scene()).pitch<1.5)
  assert.notEqual(await floor(),before)
  await page.screenshot({path:'screenshots/side-view.jpg',quality:80})
  await page.locator('#top').click()
 }
 await page.locator('canvas').focus();await page.keyboard.down('Space');await page.waitForTimeout(950);await page.keyboard.up('Space');assert.equal(await page.locator('#hint').evaluate(e=>e.classList.contains('used')),true);
 if(name==='desktop'){await page.keyboard.down('Space');await page.waitForTimeout(700);await page.screenshot({path:'screenshots/petting.jpg',type:'jpeg',quality:78});await page.keyboard.up('Space');}
 if(name==='mobile'||name==='compact'){
  const b=await page.locator('#pad').boundingBox()
  await page.mouse.move(b.x+20,b.y+20);await page.mouse.down()
  await page.waitForFunction(()=>readCat().head>.05)
  await page.mouse.move(b.x+20,b.y+b.height*.48,{steps:8})
  await page.waitForFunction(()=>readCat().fromPad&&readCat().depth>1&&readCat().groom>0)
  await page.screenshot({path:'screenshots/side-'+name+'.jpg',quality:80})
  await page.mouse.up()
 }
 if(name==='desktop'){
  assert.equal(await page.locator('#curl').count(),0)
  const before=await floor(),yaw=(await scene()).yaw
  await page.mouse.move(85,185);await page.mouse.down();await page.mouse.move(229,148,{steps:6});await page.mouse.up()
  await page.waitForTimeout(300)
  assert.notEqual((await scene()).yaw,yaw);assert.notEqual(await floor(),before)
  await page.screenshot({path:'screenshots/orbit.jpg',quality:80})
  await page.locator('#top').click()
 }
 await page.locator('#menu').click()
 const repo=page.locator('#panel #github')
 assert.equal(await repo.getAttribute('href'),'https://github.com/ChrisTorng/pet-the-cat')
 assert.equal(await repo.getAttribute('target'),'_blank')
 await repo.click({trial:true,timeout:3500})
 await page.locator('#night').click();await page.locator('.coat').nth(5).click();await page.waitForTimeout(300);assert.equal(await page.locator('.coat').nth(5).getAttribute('aria-pressed'),'true');assert.equal(await page.locator('body').evaluate(e=>e.classList.contains('night')),true);
 await page.screenshot({path:'screenshots/'+name+'-night.jpg',type:'jpeg',quality:78});assert.deepEqual(errors,[]);await page.close();console.log(name+' passed');
}
await browser.close();
for(const name of ['fullscreen','eye-1','view-flank','view-bristle','view-hand','view-silver','view-top','view-front','view-rear','view-long','view-left','side-view','panel','side-compact','orbit','desktop','landscape','mobile','petting','desktop-night']){const data=fs.readFileSync('screenshots/'+name+'.jpg').toString('base64');for(let i=0;i<data.length;i+=1200)console.log('CATSHOT:'+name+':'+data.slice(i,i+1200))}
