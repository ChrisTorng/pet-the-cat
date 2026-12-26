import {clamp,lerp,spring,seeded,coats} from './core.js';
const $=id=>document.getElementById(id),canvas=$('cat'),ctx=canvas.getContext('2d'),W=1000,H=620;
const settings={coat:0,size:1,build:1,night:false,sound:false};
try{Object.assign(settings,JSON.parse(localStorage.getItem('cat-settings')||'{}'))}catch{}
settings.coat=clamp(Math.floor(Number(settings.coat)||0),0,coats.length-1);settings.size=clamp(Number(settings.size)||1,.72,1.16);settings.build=clamp(Number(settings.build)||1,.8,1.22);
function save(){try{localStorage.setItem('cat-settings',JSON.stringify(settings))}catch{}}
const {sin,cos,exp,hypot,atan2,PI,sqrt}=Math

const bell=x=>exp(-x*x)
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function fill(c,path,color){c.fillStyle=color;c.fill(new Path2D(path))}
function line(c,path,color,w){c.lineCap='round';c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(path))}
function gradient(c,x,y,X,Y,...colors){
 const g=c.createLinearGradient(x,y,X,Y);colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g
}
function spot(c,x,y,w,h,color,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h)
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function radius(x){
 if(x<204)return 96*sqrt(Math.max(0,1-((x-204)/105)**2))
 return (96+32*bell((x-376)/107)+37*bell((x-585)/108)-8*bell((x-267)/44))*sqrt(Math.max(0,1-(Math.max(0,x-605)/128)**2))
}
const spine=x=>303+8*sin((x-100)*.011)-9*bell((x-200)/94)
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
const cream=rgb('#fff1da'),ink=rgb('#231f22'),russet=rgb('#d67c32')
// Each visible fibre inherits the colour of its root. Cache the fibre field across coats.
function field(tail){
 const w=tail?380:760,h=tail?112:340,cy=tail?56:170
 const b=surface(w*2,h*2),c=b.getContext('2d'),pixels=c.createImageData(b.width,b.height)
 const shortRoots=new Uint32Array(b.width*b.height),longRoots=new Uint32Array(shortRoots.length),N=w*h*2+1
 const light=new Float32Array(N),stripe=new Float32Array(N),patch=new Float32Array(N),edge=new Float32Array(N),point=new Float32Array(N),white=new Float32Array(N)
 const r=seeded(138)
 const rng=seeded(tail?937:281)
 const markings=[[],[]]
 for(const side of markings){
  for(let pos=tail?20:236;pos<(tail?345:745);pos+=tail?30+rng()*29:36+rng()*45){
   side.push({pos,width:6+rng()*14,start:rng()**3*.54,end:.49+rng()*.63,
    sweep:(rng()-.63)*98,bow:13+rng()*31,phase:rng()*6,split:rng()<.46,shade:.54+rng()*.51})
  }
 }
 function marking(x,v,u,f,head,ripple,wave){
  if(tail){
   let m=0
   for(const s of markings[0])m=Math.max(m,bell((x-s.pos+u*6*sin(s.phase)+2*wave)/(s.width*.76))*s.shade)
   return clamp(.1+m+.42*bell((x-337)/21)+.07*ripple,0,1)
  }
  let m=0
  for(const s of markings[u<0?0:1]){
   if(Math.abs(x-s.pos)>130)continue
   const q=x-s.pos+s.sweep*f+s.bow*sin(3.5*f)+6*sin(10*f+s.phase)+3*wave+2*ripple
   const w=s.width*(1.12-.54*f+.21*sin(s.phase+11*f))
   const fade=clamp((f-s.start+.13)*6,0,1)*clamp((s.end-f)*6,0,1)
   const fork=s.split?.72*bell((q-36*clamp((f-.32)*2,0,1))/(.62*w)):0
   m=Math.max(m,fade*s.shade*Math.max(bell(q/w),fork))
  }
  const spineMark=bell((v+6*wave)/(14+5*sin(.035*x)))
  const crown=.5+.44*cos(v/(.65+.004*(x-100))*.25+.75*wave+.23*ripple)
  return clamp(.09+.07*ripple+.065*wave+lerp(.86*m+.54*spineMark,crown*.81,head),0,1)
 }
 let count=0
 for(let col=0;col<(tail?336:634);col++){
  const x=(tail?8:99)+col,y0=tail?cy:spine(x)-133
  const rad=tail?34*(1-.21*x/340)*sqrt(Math.max(0,1-(Math.max(0,x-319)/25)**2)):radius(x)
  for(let v=-rad;v<rad;v+=.5){
   const y=y0+v,u=v/rad,f=Math.abs(u),head=tail?0:bell((x-181)/85),i=++count
   const ripple=sin(x*.11+y*.13)+.6*sin(x*.25-y*.08)+.3*sin(x*.5+y*.39)
   const wave=sin(x*.04+y*.07)+sin(x*.07-y*.04)
   const theta=tail?.23*u:atan2(v,x-128)*head+u*(.33+.22*cos((x-340)*.025))-.10*cos(x*.021)
   const angle=theta+.081*ripple+.06*wave+(r()-.5)*.32
   const length=7*(1+r())*(1-head*.42)
   stripe[i]=marking(x,v,u,f,head,ripple,wave)
   patch[i]=sin(x*.031+y*.023)+cos(y*.052-x*.008)+.45*sin(y*.054+x*.075)+ripple*.15
   white[i]=clamp(2*(sin(x*.019-y*.019)+cos(y*.031)+.18*ripple),0,1)
   point[i]=tail?1:clamp(head*.96+.35*bell((x-682)/96)+.06*wave,0,1)
   edge[i]=tail?0:f+.13*sin(x*.026)+.035*ripple
   light[i]=.96-.245*f**3-.10*u+.023*wave+.028*ripple+.145*bell((u+.4+.13*sin(x*.044))/.27)
    -.09*bell((x-274+v*.15)/23)-.065*bell((x-501-35*u*u)/29)+(r()-.5)*.32+r()**6*.12
   const dx=cos(angle),dy=sin(angle),X=x*2+r()*2,Y=y*2+r()
   for(let k=0;k<length*4;k++){
    const n=Math.round(Y+k*dy)*b.width+Math.round(X+k*dx)
    if(k<length*2&&(k<length*1.8||!shortRoots[n]))shortRoots[n]=i
    if(k<length*3.6||!longRoots[n])longRoots[n]=i
    if(k<length*1.6)shortRoots[n+b.width]=i
    if(k<length*3.2)longRoots[n+b.width]=i
   }
  }
 }
 for(const roots of [shortRoots,longRoots])for(let n=b.width;n<roots.length-b.width;n++)if(!roots[n]&&roots[n-2]&&roots[n+2])roots[n]=roots[n-2]
 const colors=new Uint32Array(count+1),out=new Uint32Array(pixels.data.buffer)
 return id=>{
  const [,base,,dark,type]=coats[id],a=id===0?rgb('#dc914b'):rgb(base),d=id===0?rgb('#a55420'):rgb(dark)
  const long=type==='long',roots=long?longRoots:shortRoots
  for(let i=1;i<=count;i++){
   let A=a,B=d,t=0,m=0
   if(type==='tabby'||long&&id!==10){t=stripe[i]*(long?.72:1);m=clamp((edge[i]-.82)*.7,0,.53)}
   else if(type==='calico'){A=ink;B=russet;t=clamp(patch[i]*2+.4,0,1);if(id===4)m=white[i]}
   else if(type==='point'||id===10)t=point[i]
   else if(type==='tux')m=clamp((edge[i]-.79)*9,0,1)
   let packed=0xff000000
   for(let j=0;j<3;j++)packed|=clamp(lerp(lerp(A[j],B[j],t),cream[j],m)*light[i],0,255)<<(8*j)
   colors[i]=packed
  }
  for(let n=0;n<roots.length;n++)out[n]=colors[roots[n]]
  c.putImageData(pixels,0,0)
  // Fine guard hairs follow the local coat, including the whorl behind the ears.
  const noise=seeded(431)
  c.save();c.scale(2,2);c.lineCap='round'
  for(let group=0;group<6;group++){
   c.beginPath();c.lineWidth=.35+.1*(group%3)
   c.strokeStyle=group<3?'#fff2cf32':'#160c082c'
   for(let j=0;j<(tail?900:4400);j++){
    const x=tail?16+noise()*305:105+noise()*624
    const u=noise()*2-1,y=(tail?56:spine(x)-133)+u*(tail?30-x*.02:radius(x))
    const a=(tail?.18*u:atan2(y-170,x-130)*bell((x-181)/85)+u*(.35+.22*cos((x-340)*.025))-.10*cos(x*.021))+.12*sin(y*.16+x*.09)+(noise()-.5)*.32
    const L=(long?15:7)*(1+noise()),dx=L*cos(a),dy=L*sin(a)
    c.moveTo(x,y);c.quadraticCurveTo(x+.55*dx,y+.4*dy-1,x+dx,y+dy)
   }
   c.stroke()
  }
  c.restore();return b
 }
}
const back=field(false),tailCoat=field(true)
let body,brush
function rebuild(){
 body=back(settings.coat);brush=tailCoat(settings.coat)
 canvas.dataset.renderedCoat=settings.coat
}
rebuild()


let scale,ox,oy,angle,bg,vw,vh,dpr,upper,lower,left,right
let expanded=true,timer,deep=false,orbit=false,yaw=-.82,pitch=.52,drag=null,fromPad=false
const pad=$('pad'),panel=$('panel')
function layout(){
 angle=vh>vw*1.15?PI/2:0
 document.body.classList.toggle('vertical',!!angle)
 pad.setAttribute('aria-orientation',angle?'vertical':'horizontal')
 const bottom=parseFloat(getComputedStyle(panel).bottom)
 upper=document.querySelector('header').getBoundingClientRect().bottom+(vh>500?28:5)
 lower=vh-bottom-(expanded?panel.offsetHeight+6:0)
 pad.style.top=(angle?upper:lower-40)+'px'
 pad.style.height=angle?Math.max(60,lower-upper)+'px':'40px'
 if(!angle)lower-=46
 left=angle?pad.getBoundingClientRect().right+5:8;right=vw-8
 ox=(left+right)/2;oy=(upper+lower)/2
 scale=fitScale(yaw,pitch)
}
function fitScale(yaw,pitch){
 const length=angle?lower-upper:right-left,width=angle?right-left:lower-upper
 const factor=orbit?Math.abs(cos(yaw)):1
 const along=orbit?960*factor+335*Math.abs(sin(yaw)):959
 const across=orbit?330+850*Math.abs(sin(yaw)*sin(pitch)):Math.max(371,settings.build*290)
 const fit=Math.min(length/along,width/across)
 return Math.max(.045,fit*(settings.size<=1?.92*settings.size:.92+(settings.size-1)*.5)/settings.size)
}
function show(open){
 expanded=open;panel.inert=!open
 $('menu').setAttribute('aria-expanded',open);clearTimeout(timer);layout()
}
function later(ms=2600){clearTimeout(timer);timer=setTimeout(()=>{if(!panel.matches(':focus-within')||!panel.matches(':focus-visible')&&!panel.querySelector(':focus-visible'))show(false)},ms)}
$('menu').onclick=()=>{show(!expanded);if(expanded)later(4500)}
panel.onpointerdown=()=>clearTimeout(timer)
panel.onpointerup=panel.onpointercancel=panel.oninput=()=>later(3800)
panel.onfocusout=()=>later()
document.addEventListener('keydown',e=>{if(e.key==='Escape'){show(false);$('menu').focus()}})
$('force').onclick=()=>{deep=!deep;$('force').setAttribute('aria-pressed',deep);$('force').textContent=deep?'深揉':'輕撫'}
function setView(on){
 orbit=on;$('orbit').setAttribute('aria-pressed',on);$('orbit').textContent=on?'俯視':'3D'
 $('hint').textContent=on?'拖曳空白處旋轉 · 點俯視復原':'直接摸貓，或滑動撫摸帶'
 $('hint').classList.remove('used');layout()
}
$('orbit').onclick=()=>{stop();show(false);setView(!orbit)}
function resize(){
 vw=canvas.clientWidth;vh=canvas.clientHeight;dpr=Math.min(devicePixelRatio,2)
 canvas.width=vw*dpr;canvas.height=vh*dpr
 layout()
 bg=surface(canvas.width,canvas.height)
 const c=bg.getContext('2d');c.scale(dpr,dpr)
 c.fillStyle=gradient(c,0,0,vw*.6,vh,'#fff3dc','#e8d5b9','#c6a88c');c.fillRect(0,0,vw,vh)
 const r=seeded(32),tile=surface(198,198),g=tile.getContext('2d')
 for(let i=0;i<18000;i++){
  g.fillStyle=r()<.5?'#fffcf019':'#4423110c';g.fillRect(r()*198,r()*198,i%2?4:.8,i%2?.8:4)
 }
 c.fillStyle=c.createPattern(tile,'repeat');c.fillRect(0,0,vw,vh)
 c.rotate(-.53)
 for(let i=0;i<3;i++){
  const y=vh*(.07+i*.17)
  c.fillStyle=gradient(c,0,y,0,y+vh*.13,'#fffbe500','#fffce686','#fffbe566','#fffbe500')
  c.fillRect(-vh,y,vw+vh,vh*.13)
 }
}
new ResizeObserver(resize).observe(canvas);resize()
const hand={x:450,y:300,alpha:0},force={x:0,v:0},bend={x:0,v:0},lift={x:0,v:0},lean={x:0,v:0}
let x=450,y=300,id=null,region=null,last=performance.now(),moved=-1000,mood=0,key=null,pressure=0,tail=[],traces=[]

later(1700)
new ResizeObserver(layout).observe(panel)
const groom=new Map()
function comb(X,Y,dir,amount){
 const yy=303+(Y-303)/settings.build
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
  const cx=Math.round(X/15)+i,cy=Math.round(yy/15)+j
  const xx=cx*15,py=cy*15
  if(Math.abs(py-spine(xx))>=radius(xx)-10)continue
  const k=cx*100+cy,old=groom.get(k)
  const w=bell(hypot(i,j)/2.2)*amount
  groom.set(k,{xx,py,dir,strength:Math.min(1,(old?.strength||0)*.77+w)})
 }
}
function drawComb(dt,mesh=false){
 for(const [k,g] of groom){
  const {xx,py,dir}=g,normal=(py-spine(xx))*.004,against=(1-cos(dir-normal))*.5
  g.strength*=exp(-dt*(1.7-1.05*against))
  if(g.strength<.045){groom.delete(k);continue}
  if(mesh){
   const yy=303+(py-303)*settings.build,r=radius(xx),z=105+Math.min(1,r/98)*110*sqrt(Math.max(0,1-((py-spine(xx))/r)**2))
   const p=project(xx,yy,z),q=pick(p[0]-17,p[1]-227)
   if(!q||hypot(q.x-xx,q.y-yy)>44)continue
   ctx.save();ctx.translate(p[0]-17,p[1]-227);ctx.scale(1,sin(pitch));ctx.rotate(yaw);ctx.translate(-xx,-py)
  }
  const r=seeded(k),a=g.strength
  ctx.globalAlpha=a*(.22+against*.36)
  const dx=cos(dir),dy=sin(dir)
  for(let j=0;j<16;j++){
   const X=xx+r()*17-8,Y=py+r()*17-8,L=(7+8*r())*(1+.4*against)
   ctx.beginPath();ctx.moveTo(X,Y)
   ctx.quadraticCurveTo(X+6,Y+normal*6,X+L*lerp(1,dx,a),Y+L*lerp(normal,dy,a)+r()*3-1.5)
   ctx.strokeStyle=j%2?'#fff3db':'#40220e';ctx.lineWidth=.55+r()*.5;ctx.stroke()
  }
  if(mesh)ctx.restore()
 }
 ctx.globalAlpha=1
}

let direct3D=null,touch=false,tailGrab=false,swish=0,holdStart=0
function hit(X,Y){
 if(X<232&&X>120&&Math.abs(Y-303)<121*settings.build)return 'head'
 if(Math.abs(Y-spine(X))<radius(X)*settings.build+5&&X>97&&X<734)return X<285?'head':'back'
 if(tail.some(p=>hypot(p.x-X,p.y-Y)<35))return 'tail'
 return null
}
function target(X,Y,down,pen=.5,part=null){
 const dist=hypot(X-x,Y-y),now=performance.now()
 const z=part||hit(X,Y)
 pressure=deep?1.12:!down?.37:touch?.62:clamp(.69+pen*.31,.7,1)
 if(z){
  $('hint').classList.add('used')
  if(region&&dist>.4&&z!=='tail'&&region!=='tail'){
   const amount=Math.min(45,dist)
   mood=clamp(mood+amount*(z==='head'?.003:.002)*pressure,0,1)
   swish=Math.min(1,swish+amount*.025)
   const steps=Math.min(9,Math.ceil(dist/12))
   for(let i=1;i<=steps;i++)comb(lerp(x,X,i/steps),lerp(y,Y,i/steps),atan2(Y-y,X-x),pressure)
  }
  if(!region||dist>.4)moved=now
  x=X;y=Y
 }
 region=z
}
function coords(e){
 const dx=(e.clientX-ox)/scale/settings.size,dy=(e.clientY-oy)/scale/settings.size
 return [523+dx*cos(angle)+dy*sin(angle),313-dx*sin(angle)+dy*cos(angle)]
}
// Invert the local screen motion of the picked point, including auto-fit and portrait rotation.
function turn(e){
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!orbit&&hypot(dx,dy)<7)return
 if(!orbit){yaw=0;pitch=1.51;setView(true)}
 const px=drag.x-ox,py=drag.y-oy
 const u=angle?py:px,v=angle?-px:py
 const du=angle?dy:dx,dv=angle?-dx:dy
 const k=scale*settings.size,D=(v-104*k*cos(pitch))/sin(pitch)
 function screen(a,b){
  const ratio=fitScale(yaw+a,pitch+b)/scale
  return [(u*cos(a)-D*sin(a))*ratio,((D*cos(a)+u*sin(a))*sin(pitch+b)+104*k*cos(pitch+b))*ratio]
 }
 const h=.001,A=screen(h,0),B=screen(-h,0),C=screen(0,h),E=screen(0,-h)
 const ax=(A[0]-B[0])/(2*h),ay=(A[1]-B[1])/(2*h)
 const bx=(C[0]-E[0])/(2*h),by=(C[1]-E[1])/(2*h)
 const damp=(95*k)**2,aa=ax*ax+ay*ay+damp,bb=bx*bx+by*by+damp,ab=ax*bx+ay*by
 const dotA=du*ax+dv*ay,dotB=du*bx+dv*by,det=aa*bb-ab*ab
 const dp=clamp((aa*dotB-ab*dotA)/det,Math.max(-.26,.14-pitch),Math.min(.26,1.51-pitch))
 yaw+=clamp((dotA-ab*dp)/aa,-.35,.35);pitch+=dp
 drag.x=e.clientX;drag.y=e.clientY;layout()
}
function point(e,start=false){
 if(id!==null&&id!==e.pointerId)return
 if(drag){turn(e);return}
 let [X,Y]=coords(e),part
 if(orbit){
  const p=pick(X,Y)
  direct3D=[X,Y]
  if(tailGrab||start&&p?.part==='tail'){
   const d=(Y-313-67*cos(pitch))/sin(pitch),u=X-523
   X=523+u*cos(yaw)+d*sin(yaw);Y=313-u*sin(yaw)+d*cos(yaw);part='tail'
  }else if(p){X=p.x;Y=p.y;part=p.part}
  else part=null
 }else part=hit(X,Y)
 if(start&&!part){
  drag={x:e.clientX,y:e.clientY};region=null;return
 }
 if(start&&part==='tail')takeTail(X,Y)
 if(tailGrab)part='tail'
 if(orbit&&!part){region=null;return}
 target(X,Y,id!==null,e.pressure,part)
}
function begin(e){
 if(id!==null)return false
 id=e.pointerId;touch=e.pointerType==='touch';holdStart=performance.now()
 e.currentTarget.setPointerCapture(id)
 if(settings.sound)initAudio()
 clearTimeout(timer);return true
}
canvas.onpointerdown=e=>{if(begin(e))point(e,true)}
canvas.onpointermove=e=>{if(!fromPad&&(e.pointerType==='mouse'||id===e.pointerId))point(e)}
function stop(){
 if(fromPad||key)direct3D=null
 region=null;id=null;key=null;drag=null;fromPad=false;tailGrab=false;swish=0
 pad.classList.remove('active')
 if(expanded)later(600)
}
function slide(u,v=.5){
 const spot=pad.querySelector('i')
 spot.style.left=(angle?v:u)*100+'%';spot.style.top=(angle?u:v)*100+'%'
 pad.setAttribute('aria-valuenow',Math.round(u*100));pad.classList.add('active')
 if(u<.76)target(139+u*720,303+(v-.5)*108*(angle?-1:1),true)
 else{
  const p=tail[Math.min(53,Math.round(6+(u-.76)*195))]
  if(p)target(p.x,p.y,true,.5,'tail')
 }
}
function padMove(e){
 if(!fromPad||id!==e.pointerId)return
 const b=pad.getBoundingClientRect(),u=clamp((e.clientX-b.left)/b.width,0,1),v=clamp((e.clientY-b.top)/b.height,0,1)
 slide(angle?v:u,angle?u:v)
}
pad.onpointerdown=e=>{if(begin(e)){fromPad=true;padMove(e)}}
pad.onpointermove=padMove
pad.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault();fromPad=true;slide(clamp(+pad.getAttribute('aria-valuenow')/100+(['ArrowDown','ArrowRight'].includes(e.key)?.05:-.05),0,1))
}
pad.onkeyup=pad.onblur=()=>{if(fromPad&&id===null)stop()}
for(const el of [pad,canvas])el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(id===e.pointerId)stop()}
canvas.onpointerleave=()=>{if(id===null&&!key)stop()}
window.addEventListener('blur',stop)
window.onkeydown=e=>{
 if(!['Space','KeyT'].includes(e.code)||e.target.closest('input,button,a')||id!==null)return
 e.preventDefault();key=e.code;touch=false;if(settings.sound)initAudio()
}
window.onkeyup=e=>{if(key===e.code)stop()}
const rump={x:686,y:303},link=5.8
let grasp=53,offsetX=0,offsetY=0,sideSign=1
const arcs=Array.from({length:53},(_,i)=>-.28+2.99*(i/53)**2)
const deltaAngle=a=>atan2(sin(a),cos(a))
function takeTail(X,Y){
 tailGrab=true
 let best=Infinity
 for(const [i,p] of tail.entries()){
  const d=hypot(X-p.x,Y-p.y)
  if(d<best){grasp=Math.max(1,i);best=d}
 }
 offsetX=tail[grasp].x-X;offsetY=tail[grasp].y-Y
}
function drawTail(t,dt){
 const held=tailGrab||key==='KeyT',n=tailGrab?grasp:53
 const dx=x+(tailGrab?offsetX:0)-rump.x,dy=y+(tailGrab?offsetY:0)-rump.y
 const reach=hypot(dx,dy)
 const straight=spring(bend,held?clamp(reach/(n*link),0,1):0,dt,108,17)
 if(held&&Math.abs(dy)>32)sideSign=Math.sign(dy)
 // Route the tail along the haunch as the finger moves inward.
 const wrap=clamp((67-dx)/155,0,1)*clamp((202-Math.abs(dy))/98,0,1)
 const heading=atan2(dy,dx)
 let X=rump.x,Y=rump.y
 tail=[{...rump}]
 for(let i=0;i<53;i++){
  const u=i/53
  if(held){
   const tuck=sideSign*(.14+2.98*clamp((i-3)/35,0,1))
   const aim=heading+sideSign*(1-straight)*(i/n-.5)*2.6
   const a=aim+deltaAngle(tuck-aim)*wrap
   arcs[i]+=deltaAngle(a-arcs[i])*(1-exp(-dt*(i<n?23:10)))
  }
  const a=arcs[i]+(held?0:.21*sin(t*1.85-3*u)*u+.14*sin(t*3)*u**4)
  X+=link*cos(a);Y+=link*sin(a);tail.push({x:X,y:Y})
 }
 if(held&&wrap<1){
  const pin=(a,b)=>{const dir=atan2(a.y-b.y,a.x-b.x);a.x=b.x+link*cos(dir);a.y=b.y+link*sin(dir)}
  const goal={x:lerp(rump.x+dx,tail[n].x,wrap),y:lerp(rump.y+dy,tail[n].y,wrap)}
  for(let pass=0;pass<5;pass++){
   tail[n]={...goal}
   for(let i=n-1;i>=0;i--)pin(tail[i],tail[i+1])
   tail[0]={...rump}
   for(let i=1;i<=n;i++)pin(tail[i],tail[i-1])
  }
  for(let i=1;i<=53;i++){
   const p=tail[i-1],q=tail[i]
   if(i<=n)arcs[i-1]=atan2(q.y-p.y,q.x-p.x)
   else{q.x=p.x+link*cos(arcs[i-1]);q.y=p.y+link*sin(arcs[i-1])}
  }
 }
 if(orbit)return
 for(let i=0;i<54;i+=3)spot(ctx,tail[i].x+5,tail[i].y+13,56,45,'#351c1228')
 for(let i=0;i<54;i++){
  const p=tail[i],a=tail[Math.max(0,i-1)],b=tail[Math.min(53,i+1)]
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(atan2(b.y-a.y,b.x-a.x))
  const width=i===53?58:14
  ctx.drawImage(brush,i*12,0,width*2,224,-4,-56,width,112);ctx.restore()
 }
}

function ear(sign,t,tilt){
 ctx.save();ctx.translate(193,302+sign*63+tilt*45);ctx.scale(1,sign)
 ctx.rotate(.15+tilt*3.6+.16*bell((sin(.9*t+sign)-.97)*46))
 const [,base,light,dark]=coats[settings.coat]
 const path='M-42 -16 Q-75 39 -63 60 Q-54 73 10 22 Q19 9 16 3 Q-13 3 -42 -16'
 spot(ctx,-12,-2,69,50,'#30191390')
 fill(ctx,path,gradient(ctx,-48,52,-3,-14,dark,base,dark))
 fill(ctx,'M-41 -7 Q-68 43 -58 54 Q-48 59 -2 15 Q-29 24 -41 -7',gradient(ctx,-58,52,-23,5,'#e59a7a99','#904946b0','#3f201ccd'))
 const r=seeded(2)
 for(let i=0;i<500;i++){
  const a=r()*PI*2,R=sqrt(r()),X=-13+R*38*cos(a),Y=R*22*sin(a)+8
  line(ctx,'M'+X+' '+Y+'l'+(7+r()*16)+' '+(-3+r()*9),r()<.5?light+'3c':dark+'49',.7)
 }
 ctx.restore()
}
function drawHand(X,Y,alpha,depth){
 const c=ctx;c.save();c.translate(X,Y);c.rotate(-angle);c.globalAlpha=alpha
 const mobile=angle||touch||vh<510
 const side=angle||X<523
 const s=mobile?.88:1.02
 c.scale(s,s)
 c.rotate(mobile?(side?-1.36:1.36):-.34+clamp((X-510)/1800,-.19,.2))
 c.translate(0,deep?48:61)
 spot(c,4,27,89,126,'#38191170')
 const skin=gradient(c,-59,0,56,0,'#b67555','#e5a986','#f5c7a6','#eab597','#bf8062')
 fill(c,'M-29 86 Q-53 57 -52 -2 Q-52 -24 -22 -27 L36 -15 Q59 -8 45 57 L42 93 Q47 133 50 175 L-31 175 Q-20 110 -29 86',skin)
 for(const [X,Y,len,w,a] of [[-37,-4,62,11,-.21],[-12,-10,70,11,-.06],[12,-6,63,10,.06],[34,3,49,9,.18],[-34,48,62,12,-.9]]){
  c.save();c.translate(X,Y);c.rotate(a*(1.13-depth*.38))
  const L=len-(deep?19:8)*depth
  spot(c,5,-L*.5,w*1.8,L*.73,'#3d1d1680')
  const curl=3+depth*(deep?13:7)
  const digit=gradient(c,-w-4,0,w,0,'#c4876a','#f4c6a4','#edb795','#bd8063')
  line(c,'M0 4 Q3 '+(-L*.57)+' '+(-curl)+' '+(-L),digit,w*1.85)
  spot(c,-1,4,w*1.4,22,'#efba96ec')
  line(c,'M-6 '+(-L*.53)+' q5 2 11 -1','#a1684e49',.9)
  c.translate(-curl,0)
  spot(c,-1,-L*.46,w,10,'#b96f5450')
  line(c,'M0 '+(-L+5)+'l0 -6','#f6d2bfce',w*1.26)
  line(c,'M-4 '+(-L-4)+'q4 -2 8 0','#fff2e5bf',1.5)
  c.restore()
 }
 spot(c,-4,19,60,63,'#f4c09eff')
 for(let i=-1;i<3;i++)spot(c,i*19-8,28,7,48,'#ffdfbb7c',i*.18)
 fill(c,'M-42 137 Q4 118 57 132 Q80 237 112 456 L272 2550 H-180 L-52 380Z',gradient(c,-43,0,70,0,'#637479','#819293','#9baaa6','#7d9091','#637479'))
 line(c,'M-39 138 Q4 121 55 133','#c3cfca',5)
 line(c,'M-39 156 Q-3 138 56 150','#34474680',3)
 c.restore()
}


// Orthographic mesh renderer with a depth and contact buffer for each visible pixel.
const view=surface(1080,1080),vc=view.getContext('2d'),pixels=vc.createImageData(1080,1080)
const rgba=new Uint32Array(pixels.data.buffer),zbuf=new Float32Array(rgba.length),ids=new Uint32Array(rgba.length)
let textures=[],project,projectHand,revision=-1
function pick(X,Y){
 const px=Math.round(X+17),py=Math.round(Y+227)
 if(px<0||px>=1080||py<0||py>=1080)return null
 const id=ids[py*1080+px]
 return id?{x:id&2047,y:(id>>11)&2047,part:['head','back','tail'][id>>>22]}:null
}
function triangle(A,B,C,tex){
 const [ax,ay]=A,bx=B[0]-ax,by=B[1]-ay,cx=C[0]-ax,cy=C[1]-ay,D=bx*cy-by*cx
 if(Math.abs(D)<.001)return
 const x0=Math.max(0,Math.ceil(Math.min(ax,B[0],C[0]))),x1=Math.min(1079,Math.max(ax,B[0],C[0]))
 const y0=Math.max(0,Math.ceil(Math.min(ay,B[1],C[1]))),y1=Math.min(1079,Math.max(ay,B[1],C[1]))
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
  const b=((i-ax)*cy-(j-ay)*cx)/D,c=((j-ay)*bx-(i-ax)*by)/D,a=1-b-c
  if(a<-.001||b<-.001||c<-.001)continue
  const n=j*1080+i,z=a*A[2]+b*B[2]+c*C[2]
  if(z<=zbuf[n])continue
  zbuf[n]=z;ids[n]=A[6]
  let color=tex
  if(tex<2){
   const u=Math.round(a*A[3]+b*B[3]+c*C[3]),v=Math.round(a*A[4]+b*B[4]+c*C[4])
   color=textures[tex][v*(tex?760:1520)+u]
   if(!color)color=baseColor
  }
  const gain=a*A[5]+b*B[5]+c*C[5]
  rgba[n]=0xff000000|Math.min(255,(color&255)*gain)|(Math.min(255,((color>>8)&255)*gain)<<8)|(Math.min(255,((color>>16)&255)*gain)<<16)
 }
}
function grid(rows,cols,vertex,tex){
 let prev
 for(let i=0;i<=rows;i++){
  const row=[]
  for(let j=0;j<=cols;j++){
   row.push(vertex(i/rows,j/cols,i))
   if(i&&j){triangle(prev[j-1],row[j-1],row[j],tex);triangle(prev[j-1],prev[j],row[j],tex)}
  }
  prev=row
 }
}
function paint(hex){const [r,g,b]=rgb(hex);return r|(g<<8)|(b<<16)}
let baseColor
// Project a woven mat and every contact shadow in the same ground plane (Z=0).
function makeMat(){
 const mat=surface(768,768),c=mat.getContext('2d'),r=seeded(247)
 c.fillStyle='#ebd7b8';c.fillRect(0,0,768,768)
 for(let i=0;i<768;i++){
  c.fillStyle=i%3?'#fff7df26':'#89624315';c.fillRect(i,0,1,768)
  c.fillStyle=i%4?'#fff7df16':'#8962431a';c.fillRect(0,i,768,1)
 }
 for(let i=0;i<24000;i++){
  c.fillStyle=r()<.5?'#fff8e63e':'#6e4e3020';c.fillRect(r()*768,r()*768,2+r()*9,1.5)
 }
 for(let i=0;i<768;i+=192){
  for(const k of [0,7,14]){
   c.fillStyle=k===7?'#fff9df55':'#91654325'
   c.fillRect(i+k,0,k===7?5:2,768);c.fillRect(0,i+k,768,k===7?5:2)
  }
 }
 return ctx.createPattern(mat,'repeat')
}
let matPattern
function ground(P,Q){
 ctx.save();ctx.translate(523,313+104*Q);ctx.scale(1,P);ctx.rotate(yaw);ctx.translate(-523,-313)
 ctx.fillStyle=matPattern??=makeMat()
 const reach=1100+hypot(vw,vh)/(scale*settings.size*P)
 ctx.fillRect(523-reach,313-reach,2*reach,2*reach)
 spot(ctx,440,336,465,231,'#45291485')
 for(let X=142;X<730;X+=43)spot(ctx,X,spine(X),130,radius(X)*settings.build+43,'#34180781')
 for(const j of [-1,1]){
  spot(ctx,163,303+j*66,128,52,'#32180bd9')
  spot(ctx,580,303+j*82*settings.build,138,67,'#32180bde')
 }
 for(let i=0;i<54;i+=3)spot(ctx,tail[i].x+3,tail[i].y+5,57,50,'#34180770')
 ctx.restore()
}
function render3D(t,depth,tilt){
 if(revision!==settings.coat){
  revision=settings.coat;baseColor=paint(coats[revision][1])
  textures=[body,brush].map(b=>new Uint32Array(b.getContext('2d').getImageData(0,0,b.width,b.height).data.buffer))
 }
 zbuf.fill(-9999);rgba.fill(0);ids.fill(0)
 const C=cos(yaw),S=sin(yaw),P=sin(pitch),Q=cos(pitch)
 project=(X,Y,Z)=>{
  const u=X-523,v=Y-313,d=u*S+v*C
  return [540+u*C-v*S,540+d*P-(Z-104)*Q,d*Q+(Z-104)*P]
 }
 const code=(X,Y,part)=>Math.round(X)|(clamp(Math.round(Y),0,2047)<<11)|(part<<22)
 const vertex=(X,Y,Z,u,v,l,id)=>{const p=project(X,Y,Z);p.push(u,v,l,id);return p}
 const lamp=(a,b,c)=>.74+.32*c-.19*a-.11*b+.13*(b*C+a*S)
 const build=settings.build
 function ball(X,Y,Z,rx,ry,rz,color,part=0){
  grid(16,28,(u,v)=>{
   const a=cos(u*PI),b=sin(u*PI)*cos(v*2*PI),c=sin(u*PI)*sin(v*2*PI)
   return vertex(X+rx*a,Y+ry*b,Z+rz*c,2*(X<140?402:525)+a*116,336+b*80+c*60,lamp(a,b,c),code(X,Y,part))
  },color===base?0:paint(color))
 }
 const [,base,light,dark]=coats[settings.coat]
 grid(84,52,(u,v)=>{
  const X=416-317*cos(u*PI),a=v*2*PI,r=radius(X),Y=spine(X)+r*build*cos(a)
  const head=X<276,neck=clamp((301-X)/77,0,1),h=112-13*neck+sin(t*1.93)*2*bell((X-370)/116)
  const press=depth*bell((X-hand.x)/72)*bell((Y-hand.y)/75)*(head?9:24)
  const Z=105+15*neck+sin(a)*h*Math.min(1,r/98)-press*Math.max(0,sin(a))+tilt*70*bell((X-176)/78)
  return vertex(X,Y,Math.max(9,Z),2*(clamp(X,101,720)+14*bell((X-101)/27)+.26*(Z-120)*bell((X-100)/30)),2*(spine(X)-133+(.87-.35*bell((X-100)/30))*r*cos(a)),lamp(-cos(u*PI)*.48,cos(a),sin(a)),code(X,Y,head?0:1))
 },0)
 grid(53,18,(u,v,i)=>{
  const a=v*PI*2,p=tail[i],q=tail[Math.max(0,i-1)],s=tail[Math.min(53,i+1)],dir=atan2(s.y-q.y,s.x-q.x)
  const r=(34-8*u)*Math.min(1,sqrt((1-u)*14))
  return vertex(p.x-r*sin(dir)*cos(a),p.y+r*cos(dir)*cos(a),37+45*bell(u/.22)+r*sin(a),32+u*604,112+cos(a)*r*1.5,lamp(-sin(dir)*cos(a),cos(dir)*cos(a),sin(a)),code(p.x,p.y,2))
 },1)
 const dz=tilt*55
 for(const j of [-1,1]){
  ball(191,303+j*66,40,87,34,36,base)
  ball(123,303+j*66,31,36,32,27,light)
  for(let n=-1;n<=1;n++)ball(98,303+j*66+n*15,25,14,10,15,light)
  ball(573,303+j*82*build,65,96,47,61,base,1)
  ball(113,303+j*19,97+dz,32,27,24,light)
  // Follow the curvature of the forehead with layers of almond-shaped lids and iris.
  const open=clamp(1-tilt*10-.97*bell((t%5.6-3.1)/.09),.035,1)
  function eye(width,height,offset,color,up=0,shift=0){
   grid(20,8,(u,v)=>{
    const a=2*u-1,b=2*v-1
    const dy=shift+a*width,Y=301+j*(39+dy),Z=144+up+dz+dy*-.095+height*b*(1-a*a)**.68
    const X=204-105*sqrt(Math.max(0,1-((Y-301)/(96*build))**2-((Z-120-dz)/97)**2))-offset
    return vertex(X,Y,Z,0,0,.9+.14*(1-b),code(140,Y,0))
   },paint(color))
  }
  eye(18,1.7+12*open,4,'#321d18')
  eye(15,11*open,5,'#afb65d')
  eye(7,10.8*open,6,'#171810')
  if(open>.35)eye(3,2.8,7,'#fff8ed',4*open,j*3)
  grid(10,24,(u,v)=>{
   const a=v*PI*2,r=1-u
   return vertex(194-22*u+32*r*cos(a),303+j*(58+39*u+37*r*sin(a)),176+85*u+dz+tilt*120*u,410+55*cos(a),310+u*115,lamp(cos(a),j*sin(a),.32),code(187,303+j*66,0))
  },0)
  const points=[[163,46,194],[165,85,193],[168,95,246+tilt*120]].map(([X,Y,Z])=>vertex(X,303+j*Y,Z+dz,0,0,1,code(180,303,0)))
  triangle(...points,paint('#b87667'))
 }
 ball(82,303,112+dz,9,12,7,'#ab645e')
 ground(P,Q)
 vc.putImageData(pixels,0,0);ctx.drawImage(view,-17,-227)
 if(S<-.15)for(const j of [-1,1])for(let i=0;i<5;i++){
  const A=project(83,303+j*21,99+i*2),B=project(88,303+j*85,110+i*4),E=project(122+10*i,303+j*(128+tilt*240),83+11*i)
  ctx.beginPath();ctx.moveTo(A[0]-17,A[1]-227);ctx.quadraticCurveTo(B[0]-17,B[1]-227,E[0]-17,E[1]-227)
  ctx.strokeStyle='#fff5dbbb';ctx.lineWidth=1;ctx.stroke()
 }
 const h=project(hand.x,hand.y,region==='tail'?56:203-depth*14)
 projectHand=[h[0]-17,h[1]-227]
}

function frame(now){
 const dt=clamp((now-last)/1000,.001,.033),t=now/1000;last=now
 if(key){
  const u=.5+.5*sin(t*2.7)
  if(key==='Space')target(305+344*u,294+18*sin(t*2),true)
  else {region='tail';target(743+207*u,339+48*sin(t*2),true)}
 }
 const contact=region&&(key||id!==null||now-moved<340)
 const weight=pressure+(touch&&id!==null&&!deep?.24*clamp((now-holdStart-250)/450,0,1):0)
 const depth=spring(force,contact?weight:0,dt,185,22)
 const tilt=spring(lean,contact&&region==='head'?.09*weight:0,dt)
 mood=clamp(mood+dt*(contact?.19*weight:-.115),0,1)
 if(hand.alpha<.04){hand.x=x;hand.y=y}
 hand.alpha=lerp(hand.alpha,region?1:0,dt*14)
 const follow=1-exp(-32*dt)
 hand.x=lerp(hand.x,x,follow);hand.y=lerp(hand.y,y,follow)
 ctx.resetTransform();if(!orbit)ctx.drawImage(bg,0,0)
 ctx.scale(dpr,dpr);ctx.translate(ox,oy);ctx.rotate(angle)
 ctx.scale(scale*settings.size,scale*settings.size);ctx.translate(-523,-313)
 drawTail(t,dt)
 if(orbit){render3D(t,depth,tilt);drawComb(dt,true)}
 else {
 ctx.save();ctx.translate(0,303);ctx.scale(1,settings.build);ctx.translate(0,-303)
 spot(ctx,435,328,402,169,'#482b1be0')
 for(let i=140;i<710;i+=35)spot(ctx,i,spine(i)+radius(i)*.75+10,94,59,'#42221364')
 const X=hand.x,Y=(hand.y-303)/settings.build+303
 for(let i=70;i<760;i+=5){
  const breath=sin(t*1.93)*.015*bell((i-372)/109)
  const p=depth*bell((i-X)/61)*(i<280?.044:.136)
  const s=1+breath-p
  ctx.drawImage(body,i*2,0,10,680,i,303-170*s+tilt*54*bell((i-180)/88),5.7,340*s)
 }
 for(let j of [-1,1]){
  const spread=clamp(.46+.15*sin(t*1.65)+5*tilt+.18*mood,0,1)
  for(let i=0;i<6;i++){
   const X=107+i*1.3,Y=303+j*(21+i*2.6)+tilt*40
   const reach=lerp(110-i*3,22+i*10,spread),fan=lerp(64,108+i*4,spread)
   ctx.beginPath();ctx.moveTo(X,Y);ctx.quadraticCurveTo(X-20+19*i/6,Y+j*56,X+reach,Y+j*fan)
   ctx.strokeStyle='#56331b63';ctx.lineWidth=2;ctx.stroke();ctx.strokeStyle='#fff9e9ed';ctx.lineWidth=1.2;ctx.stroke()
  }
  ear(j,t,tilt)
 }
 drawComb(dt)
 ctx.globalAlpha=clamp(depth,0,1)
 spot(ctx,X+6,Y+9,72,63,'#2c140f9a')
 spot(ctx,X-39,Y-27,52,21,'#fff0d536',-.65)
 ctx.restore()
 }
 if(hand.alpha>.01){
  const [hx,hy]=orbit?(direct3D&&!key&&!fromPad?direct3D:projectHand):[hand.x,hand.y]
  drawHand(hx,hy+depth*5,hand.alpha,depth)
 }
 if(settings.night){
  ctx.resetTransform();ctx.fillStyle='#0b1b3a88';ctx.fillRect(0,0,canvas.width,canvas.height)
 }
 swish*=exp(-dt*7)
 if(audio){
  const gain=settings.sound?(.05+.40*mood+.22*depth+.12*swish)*(.91+.09*sin(t*1.97)):0
  audio.out.gain.setTargetAtTime(gain,audio.ac.currentTime,.09)
 }
 requestAnimationFrame(frame)
}


let audio=null;function initAudio(){if(audio){audio.ac.resume().catch(()=>{});return}try{const ac=new (window.AudioContext||window.webkitAudioContext)(),osc=ac.createOscillator(),pulse=ac.createOscillator(),gain=ac.createGain(),mod=ac.createGain(),out=ac.createGain();osc.type='triangle';osc.frequency.value=51;pulse.frequency.value=24;mod.gain.value=.34;gain.gain.value=.44;out.gain.value=0;pulse.connect(mod);mod.connect(gain.gain);osc.connect(gain);gain.connect(out);const buffer=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),data=buffer.getChannelData(0);let v=0,r=seeded(12);for(let i=0;i<data.length;i++){v=.95*v+(r()*2-1)*.05;data[i]=v}const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),ng=ac.createGain();noise.buffer=buffer;noise.loop=true;filter.type='lowpass';filter.frequency.value=420;ng.gain.value=.82;noise.connect(filter);filter.connect(ng);ng.connect(gain);out.connect(ac.destination);
 // Keep some pulsed texture audible through small phone speakers.
 const resonance=ac.createBiquadFilter(),air=ac.createGain()
 resonance.type='bandpass';resonance.frequency.value=278;resonance.Q.value=1.6
 air.gain.value=.72;noise.connect(resonance);resonance.connect(air);air.connect(gain)
 const breath=ac.createOscillator(),variation=ac.createGain()
 breath.frequency.value=.31;variation.gain.value=1.8
 breath.connect(variation);variation.connect(pulse.frequency);breath.start()
 osc.start();pulse.start();noise.start();audio={ac,out};ac.resume().catch(()=>{})}catch{}}
function sync(){document.body.classList.toggle('night',settings.night);$('night').setAttribute('aria-pressed',String(settings.night));$('night').querySelector('.icon').textContent=settings.night?'☀':'☾';$('night').querySelector('.action-label').textContent=settings.night?'日間':'夜間';$('coat-name').textContent=coats[settings.coat][0];$('sound').setAttribute('aria-pressed',String(settings.sound));$('size').value=settings.size;$('build').value=settings.build;[...$('coats').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===settings.coat)))}
coats.forEach(([name,base,light,dark,pattern],i)=>{const b=document.createElement('button');b.className='coat';b.title=name;b.setAttribute('aria-label',name);const swatch=document.createElement('span');swatch.className='swatch';b.append(swatch);swatch.style.background=pattern==='plain'?'radial-gradient(circle at 30% 25%,'+light+','+base+','+dark+')':'repeating-linear-gradient(115deg,'+base+' 0 7px,'+dark+' 8px 12px,'+light+' 13px 18px)';b.addEventListener('click',()=>{if(settings.coat===i)return;settings.coat=i;sync();rebuild();save()});$('coats').append(b)});
for(const field of ['size','build'])$(field).addEventListener('input',e=>{settings[field]=Number(e.target.value);layout();save()});$('night').addEventListener('click',()=>{settings.night=!settings.night;sync();save()});$('sound').addEventListener('click',()=>{settings.sound=!settings.sound;if(settings.sound)initAudio();sync();save()});$('full').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else return}catch{}});sync();layout();requestAnimationFrame(frame);
