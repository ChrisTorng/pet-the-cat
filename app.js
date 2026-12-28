import {clamp,lerp,spring,seeded,coats} from './core.js';
const raster=1256,mid=raster/2,offsetU=mid-523,offsetV=mid-313
const $=id=>document.getElementById(id),canvas=$('cat'),ctx=canvas.getContext('2d'),W=1000,H=620;
const maxSize=Number($('size').max)
const settings={padSide:'right',long:false,coat:0,size:1,build:1,night:false,sound:false};
function preferences(key){
 try{return JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{return {}}
}
const saved=preferences('cat-settings')
Object.assign(settings,saved)
if(!saved.unified){
 Object.assign(settings,preferences('cat-preview-settings'),{unified:true})
 save()
}
settings.coat=clamp(Math.floor(Number(settings.coat)||0),0,coats.length-1);settings.size=clamp(Number(settings.size)||1,.72,maxSize);settings.build=clamp(Number(settings.build)||1,.8,1.22);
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
  for(let pos=tail?20:236;pos<(tail?345:745);pos+=tail?30+rng()*29:34+rng()*31){
   side.push({pos,width:6+rng()*10,start:rng()**4*.39,end:.57+rng()*.52,
    sweep:(rng()-.42)*44,bow:8+rng()*23,phase:rng()*6,split:rng()<.46,shade:.54+rng()*.51})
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
   const q=x-s.pos+s.sweep*f+s.bow*sin(3.5*f)+(s.pos-445)*.16*f*f+4*sin(8*f+s.phase)+1.7*wave+1.1*ripple
   const w=s.width*(1.12-.54*f+.21*sin(s.phase+11*f))
   const fade=clamp((f-s.start+.13)*6,0,1)*clamp((s.end-f)*6,0,1)
   const fork=s.split?.72*bell((q-36*clamp((f-.32)*2,0,1))/(.62*w)):0
   m=Math.max(m,fade*s.shade*Math.max(bell(q/w),fork))
  }
  const spineMark=bell((v+3*wave)/(18+5*sin(.035*x)))
  const forehead=Math.abs(v)-.16*(x-175)
  const crown=.15+.65*bell((forehead-19-4*sin(x*.06))/5)+.54*bell((forehead-44)/7)+.46*bell(v/6)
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
  const long=settings.long,roots=long?longRoots:shortRoots
  for(let i=1;i<=count;i++){
   let A=a,B=d,t=0,m=0
   if(type==='tabby'||type==='long'&&id!==10){t=stripe[i]*(long?.89:1);m=clamp((edge[i]-.61)*1.2,0,.64)}
   else if(type==='calico'){A=ink;B=russet;t=clamp(patch[i]*2+.4,0,1);if(id===4)m=white[i]}
   else if(type==='point'||id===10)t=point[i]
   else if(type==='tux')m=clamp((edge[i]-.79)*9,0,1)
   let packed=0xff000000
   for(let j=0;j<3;j++)packed|=clamp(lerp(lerp(A[j],B[j],t),cream[j],m)*light[i],0,255)<<(8*j)
   colors[i]=packed
  }
  for(let n=0;n<roots.length;n++)out[n]=colors[long&&!tail&&n%b.width<454?shortRoots[n]:roots[n]]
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
    c.moveTo(x,y)
    if(long&&(tail||x>218)){
     const bend=.26*sin(x*.092+y*.17)
     c.bezierCurveTo(x+.33*dx-dy*bend,y+.33*dy+dx*bend,x+.7*dx+dy*bend,y+.7*dy-dx*bend,x+dx,y+dy)
    }else c.quadraticCurveTo(x+.55*dx,y+.4*dy-.45,x+dx,y+dy)
   }
   c.stroke()
  }
  c.restore();return b
 }
}
const back=field(false),tailCoat=field(true)
let body,brush,revision=-1
function rebuild(){
 revision=-1;body=back(settings.coat);brush=tailCoat(settings.coat)
 canvas.dataset.renderedCoat=settings.coat
}
rebuild()


let scale,ox,oy,angle,bg,vw,vh,dpr,upper,lower,left,right
let expanded=true,timer,deep=false,orbit=true,yaw=-.82,pitch=.52,drag=null,fromPad=false
const pad=$('pad'),panel=$('panel')
let vertical=false,active='top',zoom=1,panX=0,panY=0
const originX=612
const views={front:[-PI/2,.24],left:[0,.27],right:[PI,.27],rear:[PI/2,.25],top:[0,PI/2]}
function markView(name){
 active=name
 for(const k in views)$(k).setAttribute('aria-pressed',k===name)
}
function preset(name,hide=true){
 stop();if(hide)show(false)
 markView(name);[yaw,pitch]=views[name]
 zoom=1;panX=panY=0;layout()
}
for(const k in views)$(k).onclick=()=>preset(k)
const zoomButton=$('zoom'),zoomText=zoomButton.querySelector('span')
function resetZoom(){
 cancelGestures()
 zoom=1;panX=panY=0
 if(settings.size!==1){
  settings.size=1;$('size').value=1;save()
 }
 show(false)
 syncViewport()
}
zoomButton.onclick=resetZoom
$('fur').onclick=()=>{settings.long=!settings.long;rebuild();save();layout()}
$('padSide').onclick=()=>{
 settings.padSide=settings.padSide==='left'?'right':'left'
 stop();save();layout()
}
function layout(){
 vertical=vh>vw*1.15;angle=0
 if(active==='top')yaw=vertical?PI/2:0
 const onLeft=settings.padSide==='left'
 document.body.classList.toggle('pad-left',onLeft)
 $('padSide').textContent=onLeft?'撫摸帶 左':'撫摸帶 右'
 $('padSide').title=onLeft?'移到右側':'移到左側'
 const bottom=parseFloat(getComputedStyle(panel).bottom)
 upper=Math.max(...['header','nav'].map(k=>document.querySelector(k).offsetTop+document.querySelector(k).offsetHeight))+(vh>500?27:4)
 lower=vh-bottom-(expanded?panel.offsetHeight+6:0)
 pad.style.top=upper+'px'
 pad.style.height=Math.max(60,lower-upper)+'px'
 left=onLeft?pad.offsetLeft+pad.offsetWidth+5:8;right=onLeft?vw-8:pad.offsetLeft-5
 $('fur').textContent=settings.long?'長毛':'短毛'
 $('fur').setAttribute('aria-pressed',!!settings.long)
 fit()
}
function fit(){
 // Fixed envelopes keep the camera still while paws stretch and the tail swings.
 const c=cos(yaw),s=sin(yaw),p=sin(pitch),q=cos(pitch)
 const coat=settings.long?1:0,build=settings.build
 let x0=1e5,x1=-1e5,y0=1e5,y1=-1e5
 for(const [x,y,z,rx,ry,rz] of [
  [174,303,136,131,151,171],                 // muzzle and ears
  [145,303,40,101+14*coat,121,56],           // outstretched paws
  [370,303,110,200,130*build+14+52*coat,144],
  [584,303,114,166,141*build+19+61*coat,145],
  [932,303,52,265+32*coat,192+44*coat,69]  // full reach plus loose tail hair
 ]){
  const u=(x-originX)*c-(y-313)*s,v=((x-originX)*s+(y-313)*c)*p-(z-104)*q
  const w=hypot(rx*c,ry*s),h=hypot(rx*s*p,ry*c*p,rz*q)
  // At low camera angles the skirt spreads on the floor, outside the ellipsoid.
  const groundEdge=v+z*q+hypot(rx*s,ry*c)*p
  x0=Math.min(x0,u-w);x1=Math.max(x1,u+w)
  y0=Math.min(y0,v-h);y1=Math.max(y1,v+h,groundEdge)
 }
 // Drawing and hit testing both multiply scale by settings.size. Fit the
 // largest slider value first. Only explicit wheel/pinch zoom can crop it.
 const available=Math.min((right-left)/(x1-x0+34),(lower-upper)/(y1-y0+26))
 scale=Math.max(.001,available)*zoom/maxSize
 ox=(left+right)/2+panX-(x0+x1)*.5*scale*settings.size
 oy=(upper+lower)/2+panY-(y0+y1)*.5*scale*settings.size
 const percent=Math.round(zoom*settings.size*100)+'%'
 if(zoomText.textContent!==percent){
  zoomText.textContent=percent
  zoomButton.setAttribute('aria-label','縮放歸位，目前 '+percent)
 }
 zoomButton.toggleAttribute('data-changed',percent!=='100%'||Math.abs(panX)+Math.abs(panY)>1)
}

function show(open){
 expanded=open;panel.inert=!open
 $('menu').setAttribute('aria-expanded',open);clearTimeout(timer);layout()
}
function pinPanel(){clearTimeout(timer)}
$('menu').onclick=()=>show(!expanded)
panel.onpointerenter=panel.onpointerdown=panel.onfocusin=pinPanel

document.addEventListener('keydown',e=>{if(e.key==='Escape'){show(false);$('menu').focus()}})
const forceButton=$('force')
let touchDeep=!!settings.touchDeep
let inputType=matchMedia('(pointer: coarse)').matches?'touch':'mouse'
function showForce(mode,pressed=false){
 const manual=mode!=='mouse'
 const next=manual?touchDeep:pressed
 if(mode===inputType&&deep===next&&forceButton.dataset.input)return
 inputType=mode;deep=next
 forceButton.dataset.input=mode
 forceButton.textContent=deep?'深揉':'輕撫'
 forceButton.title=manual?'點一下切換輕撫和深揉':'滑鼠移過輕撫，按住拖曳深揉'
 forceButton.setAttribute('aria-pressed',String(deep))
 forceButton.setAttribute('aria-disabled',String(!manual))
 forceButton.tabIndex=manual?0:-1
}
showForce(inputType)
document.addEventListener('pointerdown',e=>{
 if(id===null)showForce(e.pointerType)
},true)
forceButton.onclick=e=>{
 if(inputType==='mouse')return
 settings.touchDeep=touchDeep=!touchDeep
 showForce('touch');save()
}
// A restored browser zoom can leave the layout viewport much larger than
// the visible screen. Keep controls and the canvas in the same local space.
const stage=document.querySelector('main'),viewport=window.visualViewport
function syncViewport(){
 const width=viewport?.width||innerWidth,height=viewport?.height||innerHeight
 if(width<=0||height<=0)return
 const ratio=Math.max(1,viewport?.scale||1,320/width)
 const x=viewport?.offsetLeft||0,y=viewport?.offsetTop||0
 stage.style.width=Math.round(width*ratio)+'px'
 stage.style.height=Math.round(height*ratio)+'px'
 stage.style.transform='translate('+x+'px,'+y+'px) scale('+(1/ratio)+')'
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2)
 if(vw!==w||vh!==h||dpr!==d){
  vw=w;vh=h;dpr=d
  canvas.width=vw*dpr;canvas.height=vh*dpr
  panX=0;panY=0
 }
 layout()
}
function localPoint(e){
 const b=canvas.getBoundingClientRect()
 return {clientX:(e.clientX-b.left)*vw/b.width,clientY:(e.clientY-b.top)*vh/b.height,
  pointerId:e.pointerId,pointerType:e.pointerType,pressure:e.pressure}
}
let queued=false
function scheduleViewport(){
 if(queued)return
 queued=true
 requestAnimationFrame(()=>{queued=false;syncViewport()})
}
viewport?.addEventListener('resize',scheduleViewport)
viewport?.addEventListener('scroll',scheduleViewport)
window.addEventListener('resize',scheduleViewport)
window.addEventListener('pageshow',scheduleViewport)
syncViewport()
const hand={x:450,y:300,alpha:0},force={x:0,v:0},bend={x:0,v:0},lift={x:0,v:0},lean={x:0,v:0}
let x=450,y=300,id=null,region=null,last=performance.now(),moved=-1000,mood=0,key=null,pressure=0,tail=[],traces=[]

timer=setTimeout(()=>show(false),1700)
new ResizeObserver(layout).observe(panel)
const groom=new Map()
function comb(X,Y,dir,amount){
 const yy=303+(Y-303)/settings.build
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
  const cx=Math.round(X/15)+i,cy=Math.round(yy/15)+j
  const xx=cx*15,py=cy*15
  if(Math.abs(py-spine(xx))>=radius(xx)+24)continue
  const k=cx*100+cy,old=groom.get(k)
  const w=bell(hypot(i,j)/2.2)*amount
  groom.set(k,{xx,py,dir,z:key?203+53*arch*bell((X-465)/119):surfaceZ,strength:Math.min(1,(old?.strength||0)*.77+w)})
 }
}
// Stable roots in mesh coordinates. Draw only fibres on visible surfaces.
const roots=new Float32Array(50000*8),normals=new Float32Array(50000*3),fibreDepth=new Float32Array(50000*3)
let strands=0
function plant(A,B,C,D,n,seed,tail){
 if(strands+n*8>roots.length)return
 const u=B[0]-A[0],v=B[1]-A[1],d=B[2]-A[2],p=C[0]-A[0],q=C[1]-A[1],e=C[2]-A[2]
 if(u*q-v*p>0)return
 const L=1/(hypot(u,v,d)||1),R=1/(hypot(p,q,e)||1)
 for(let i=0;i<n;i++){
  seed=Math.imul(seed,1664525)+1013904223|0
  const a=(seed>>>16)/65536,b=(seed&65535)/65536
  const h=strands;strands+=8
  roots[h]=A[0]+u*a+p*b+(A[0]+D[0]-B[0]-C[0])*a*b
  roots[h+1]=A[1]+v*a+q*b+(A[1]+D[1]-B[1]-C[1])*a*b
  roots[h+2]=A[2]+d*a+e*b+(A[2]+D[2]-B[2]-C[2])*a*b
  roots[h+3]=u*L;roots[h+4]=v*L
  roots[h+5]=p*R;roots[h+6]=q*R
  roots[h+7]=seed>>>8
  const k=h/8*3
  normals[k]=(d*q-v*e)*L*R
  normals[k+1]=(u*e-d*p)*L*R
  normals[k+2]=tail
  fibreDepth[k]=d*L;fibreDepth[k+1]=e*R;fibreDepth[k+2]=(v*p-u*q)*L*R
 }
}
function groomSurface(dt){
 const fade=exp(-dt*(settings.long?.38:1.12))
 for(let i=0;i<54;i++)ringComb[i]*=fade
 for(const [k,g] of groom){
  g.strength*=exp(-dt*((settings.long?1.18:1.95)-.87*(1-cos(g.dir))*.5))
  if(g.strength<.04)groom.delete(k)
 }
 const C=cos(yaw),S=sin(yaw),P=sin(pitch),Q=cos(pitch)
 for(let i=0;i<strands;i+=8){
  const x=roots[i],y=roots[i+1],z=roots[i+2],index=Math.round(y)*raster+Math.round(x)
  if(Math.abs(zbuf[index]-z)>3.5||!rgba[index])continue
  if((ids[index]&2047)<165&&(ids[index]>>>22)===0)continue
  const seed=roots[i+7],k=i/8*3,kind=normals[k+2],ring=Math.max(0,kind),nx=normals[k],ny=normals[k+1]
  const u=x-mid,v=(y-mid)*P+z*Q
  const X=originX+u*C+v*S,Y=313-u*S+v*C
  const g=!ring&&groom.size?groom.get(Math.round(X/15)*100+Math.round((303+(Y-303)/settings.build)/15)):null
  const jitter=((seed&255)/255-.5)*.6
  const drift=kind?0:clamp((Y-303)*.005,-.51,.51)
  let tx=roots[i+3]-roots[i+5]*drift,ty=roots[i+4]-roots[i+6]*drift
  let tz=fibreDepth[k]-fibreDepth[k+1]*drift
  // Blend the direction across the haunch and the first rings, even when bent.
  const height=Math.max(0,104-(y-mid)*Q+z*P)
  const join=ring?clamp((12-ring)/10,0,1):kind===0&&X>604?
    bell((X-702)/57)*bell((Y-303)/58)*clamp(height/86,0,1):0
  if(join){
   const flow=tail[7],angle=atan2(flow.y-rump.y,flow.x-rump.x)
   const across=sin(yaw+angle),down=.58
   tx=lerp(tx,cos(yaw+angle)*.85,join)
   ty=lerp(ty,across*P*.85+down*Q,join)
   tz=lerp(tz,across*Q*.85-down*P,join)
  }
  if(kind===-1){
   // Fur sweeps down the leg toward the toes.
   tx=lerp(tx,-C*.75,.7);ty=lerp(ty,-S*P*.75+Q*.62,.7);tz=lerp(tz,-S*Q*.75-P*.62,.7)
  }
  let against=0
  if(ring){
   against=Math.max(0,-ringComb[ring])
   tx*=1-1.92*against;ty*=1-1.92*against;tz*=1-1.92*against
  }else if(g&&Math.abs(g.z-(104-(y-mid)*Q+z*P))<58){
   const a=g.strength
   against=(1-cos(g.dir))*.5*a
   tx=lerp(tx,cos(g.dir+yaw),a);ty=lerp(ty,sin(g.dir+yaw)*P,a);tz=lerp(tz,sin(g.dir+yaw)*Q,a)
  }
  // Tufts share an envelope in model space, with finer variation within each tuft.
  const along=ring?ring*link:X
  const wave=.62*sin(along*.17+1.8*sin(along*.093)+(ring?0:Y*.071))+.38*sin(along*.33+(ring?ring*.43:Y*.031))
  const tuft=.5+.5*wave
  const guard=((seed>>8&255)/255)**3
  const face=kind===-1?.48+.28*clamp(height/80,0,1):kind<0?.38:ring?1:clamp((X-190)/102,settings.long?.18:.43,1)
  const length=(settings.long?(ring?26:22):8)*(1+.56*join)*(.55+.74*guard+.32*tuft)*face*(1+against*.55)
  const lift=(settings.long?.28+.42*tuft+.24*guard:.2)*(1-.48*join)+against*(.78+.33*tuft)+.25*arch
  // At the mat the coat bends out along the floor rather than penetrating it.
  const drape=clamp(1-height/(ring?32:56),0,1)*(settings.long?1:.35)
  const down=.07+.96*drape
  const dx=tx+jitter*roots[i+5]+(lift+.63*drape)*nx
  const dy=ty+jitter*roots[i+6]+(lift+.63*drape)*ny+down*Q
  const dz=tz+jitter*fibreDepth[k+1]+(lift+.63*drape)*fibreDepth[k+2]-down*P
  const verticalSpeed=dz*P-dy*Q
  const col=rgba[index],shade=(seed>>16&31)-14
  const color=(clamp((col&255)+shade,0,255)|clamp((col>>8&255)+shade,0,255)<<8|clamp((col>>16&255)+shade,0,255)<<16)
  const curl=settings.long?face*(.7+.3*guard)*(1+.24*against):.035
  const bend=curl*(.92*wave+1.18*jitter)
  const hook=curl*(.52-.95*tuft+.32*jitter)
  const bx=bend*roots[i+5]+hook*nx,by=bend*roots[i+6]+hook*ny
  const bz=bend*fibreDepth[k+1]+hook*fibreDepth[k+2]
  const spacing=1/(Math.max(1,Math.abs(dx),Math.abs(dy))+.54*Math.max(Math.abs(bx),Math.abs(by)))
  for(let j=spacing;j<length;j+=spacing){
   const f=j/length
   const waveOffset=j*f*(2.75-3.28*f)
   const below=Math.max(0,-height-j*verticalSpeed-waveOffset*(bz*P-by*Q))
   const px=Math.round(x+dx*j+bx*waveOffset),py=Math.round(y+dy*j+by*waveOffset-below*Q)
   if(px<0||px>=raster||py<0||py>=raster)break
   const k=py*raster+px,hairDepth=z+j*dz+bz*waveOffset+below*P
   if(zbuf[k]>hairDepth+3)continue
   if(hand.alpha>.01&&f>.45&&hairDepth>zbuf[k]+.5)furZ[k]=Math.max(furZ[k],hairDepth)
   const old=rgba[k]
   rgba[k]=old?0xff000000|((old&0xfefefe)+(color&0xfefefe))>>1:0xb8000000|color
  }
 }
}

let padOrigin=0,padAcross=0,padAngle=0,contactZ=205
let direct3D=null,touch=false,tailGrab=false,swish=0
function hit(X,Y){
 if(X<232&&X>120&&Math.abs(Y-303)<121*settings.build)return 'head'
 if(Math.abs(Y-spine(X))<radius(X)*settings.build+5&&X>97&&X<734)return X<285?'head':'back'
 if(tail.some(p=>hypot(p.x-X,p.y-Y)<35))return 'tail'
 return null
}
// Tail combing is stored along the centreline, so it moves with each bend.
const ringComb=new Float32Array(54)
let lastRing=-1,irritation=0,arch=0,lash=0
function stroke(distance){
 if(rest||!distance)return
 const effort=clamp(distance,-105,105)*pressure
 irritation=clamp(irritation-effort*(effort<0?.0022:.00062),0,1)
}
function brushTail(i){
 if(lastRing>=0&&i!==lastRing){
  const step=Math.sign(i-lastRing)
  stroke((i-lastRing)*link)
  for(let j=lastRing;j!==i;j+=step){
   for(let k=Math.max(0,j-3);k<=Math.min(53,j+3);k++)
    ringComb[k]=lerp(ringComb[k],step,Math.min(.96,pressure*(step>0?1.18:.9))*bell((k-j)/2))
  }
 }
 lastRing=i
}
function target(X,Y,down,pen=.5,part=null,ring=-1){
 const dist=hypot(X-x,Y-y),now=performance.now()
 const z=part||hit(X,Y)
 if(region===z&&z==="tail"&&dist>.4)swish=Math.min(1,swish+dist*.018)
 pressure=deep?1.12:!down?.33:inputType==='pen'?clamp(.34+pen*.36,.34,.7):.44
 if(z==='tail'&&ring>=0)brushTail(ring)
 else lastRing=-1
 if(z){
  if(!notice)$('hint').classList.add('used')
  if(region&&dist>.4&&z!=='tail'&&region!=='tail'){
   if(z!=='head'&&region!=='head'&&dist<205&&(down||now-moved<140))stroke(X-x)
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
// Contact state is in cat coordinates, even when the screen is vertical.
let surfaceZ=205,whiskers=[],feature='',side=1,closed=0,stress=0,warning=0,snap=0,rest=0,turnHead=0,aimSide=1,notice=0
let nuzzle=0,flinch=0,breathPhase=0
let idleTime=0,glance=0,stretch=0
const flick=[0,0],fan=[0,0]
function message(label,duration){
 $('hint').textContent=label;$('hint').classList.remove('used');notice=duration
}
// Lid opening is independent of the colour buffer, even when an eye is shut.
const lids=[1,1]
let touchedEye=0,blinkAge=0,earKick=0,headLoad=0,avoid=0,avoidSide=1,retreat=0
function blinkAt(j){
 touchedEye=j;blinkAge=0
 lids[0]=lids[1]=0
}
function earReflex(j){earKick=j*.33}
function faceResponse(dt,head,weight){
 const eye=head&&feature==='eye'
 if(eye&&touchedEye!==side)blinkAt(side)
 blinkAge+=dt
 if(!eye&&blinkAge>.24)touchedEye=0
 for(let i=0;i<2;i++){
  const other=touchedEye!==(i?1:-1)
  const target=touchedEye?(other&&blinkAge>.23?.34:0):1-closed
  lids[i]=lerp(lids[i],target,1-exp(-dt*(target<lids[i]?25:8)))
 }
 const ear=head&&feature==='ear'
 const effort=(.27+.34*weight+.24*swish)*(ear||eye?1.4:1)
 headLoad=clamp(headLoad+dt*(head?effort:-.45),0,1)
 if(head&&headLoad<.55)avoidSide=side
 if(head&&headLoad>.71&&retreat<=0){retreat=1.15;avoidSide=side}
 retreat=Math.max(0,retreat-dt)
 const away=retreat?avoidSide*(.47+.15*headLoad)*clamp(retreat*3,0,1):0
 const response=clamp(away+earKick+(ear?.19*side:0),-.85,.85)
 avoid=lerp(avoid,response,1-exp(-dt*(response?10:4)))
 earKick*=exp(-dt*4)
 if(!retreat&&headLoad>.71)headLoad=.38
}
function react(dt,contact,weight){
 idleTime=contact||drag||pinch||id!==null?0:idleTime+dt
 const phase=idleTime%17
 const look=bell((phase-6.5)/1.15)-.75*bell((phase-12)/1.45)
 glance=lerp(glance,.27*look,1-exp(-dt*5))
 stretch=lerp(stretch,18*bell((phase-9.5)/1.8),1-exp(-dt*4))
 const head=contact&&region==='head'
 const relaxed=1-Math.max(lash,stress)
 const cheek=head&&!feature&&!retreat?clamp((y-303)/70,-1,1):0
 nuzzle=lerp(nuzzle,cheek*.19*relaxed,1-exp(-dt*(head?5:3)))
 flinch=lerp(flinch,contact&&region==='back'?clamp((y-303)/98,-1,1)*lash:0,1-exp(-dt*7))
 breathPhase+=dt*(1.85+1.13*lash)

 closed=lerp(closed,head&&!feature&&!retreat&&stress<.68?1:0,1-exp(-dt*(head?9:4)))
 faceResponse(dt,head,weight)
 for(let j=0;j<2;j++){
  if(!earDrag){ears[j].x*=exp(-dt*14);ears[j].y*=exp(-dt*14)}
  flick[j]=Math.max(0,flick[j]-dt)
  fan[j]*=exp(-dt*(feature==='whisker'&&contact?.5:1.55))
 }
 const tug=tailGrab&&tailMoved
 const rubbing=contact&&!key&&id!==null&&(swish>.075||tug)
 irritation=clamp(irritation+dt*(tug&&!rest?.36:rest?-.62:contact?-.075:-.23),0,1)
 const bristle=clamp((irritation-.27)/.55,0,1)
 arch=lerp(arch,bristle,1-exp(-dt*(bristle>arch?6:2.8)))
 const angry=Math.max(clamp((irritation-.18)*1.4,0,1),warning||snap?1:0)
 lash=lerp(lash,angry,1-exp(-dt*(angry>lash?9:2.4)))
 rest=Math.max(0,rest-dt)
 stress=clamp(stress+dt*(rubbing&&!rest?(deep?.49:region==='tail'?.35:.105)*(.42+swish)*(head?.7:1):-.42),0,1)
 if(notice>0&&(notice-=dt)<=0)$('hint').classList.add('used')
 if(!warning&&!rest&&rubbing&&(stress>.74||irritation>.8)){
  warning=1.12;aimSide=y<303?-1:1;message(irritation>.8&&!tug?'逆毛太多了，讓牠休息一下':'耳朵往後了，快鬆手！',1.2)
 }
 if(warning){
  if(!contact||id===null||(!rubbing&&stress<.58)){
   message('躲過了，讓牠休息一下',1.25);warning=stress=0;rest=3
  }else if((warning-=dt)<=0){
   warning=stress=0;snap=.52;rest=4
   message('牠回頭輕咬了！',1.25)
  }
 }
 snap=Math.max(0,snap-dt)
 turnHead=lerp(turnHead,-aimSide*(snap?1.44:warning?.78:0),1-exp(-dt*(snap?19:6)))
}
function twitch(j){
 const t=.45-flick[j>0?1:0]
 return (flick[j>0?1:0]?sin(t*31)*exp(-t*7):0)+(warning||snap?.72:.46*lash)
}
function spread(j,t,tilt){
 return clamp(.43+.11*sin(t*1.65)+3*tilt+.16*mood+fan[j>0?1:0]-.32*stress-.18*lash,0,1)
}
function feeler(X,Y){
 const reach=clamp(15/(scale*settings.size),14,26)
 return whiskers.find(w=>hypot(w.X-X,w.Y-Y)<reach)
}
function nearTail(X,Y){
 const margin=clamp(18/(scale*settings.size),14,39)
 let nearest=null,best=Infinity
 for(let i=13;i<tail.length;i++){
  const p=tail[i],q=orbit?project(p.x,p.y,tailHeight(i/53)):null
  const dist=hypot((q?q[0]-offsetU:p.x)-X,(q?q[1]-offsetV:p.y)-Y)
  if(dist>=best||dist>30+margin)continue
  // Disallow grabbing through the middle of the torso.
  const edge=orbit?!pick(X,Y)||!pick(X,Y+margin)||!pick(X,Y-margin)||!pick(X+margin,Y)||!pick(X-margin,Y):
   X>725-margin||Math.abs(Y-spine(X))>radius(X)*settings.build-margin
  if(edge&&(!pick(X,Y)||dist<margin+18)){nearest=p;best=dist}
 }
 return nearest
}
const whiskerSet=[113,987].map(seed=>{
 const random=seeded(seed)
 return Array.from({length:10},(_,i)=>({
  base:random()*6,root:14+random()*13,h:94+i*1.64+random()*3,
  rise:i*4.1-10+random()*8,drop:8+random()*19,bend:random()*21-11,
  length:.48+random()*.42+.24*sin(i*PI/10),weight:.7+random()*.58
 }))
})
function whisker(A,B,E,j,width){
 let last=false,prevX=0,prevY=0
 for(let n=0;n<=48;n++){
  const t=n/48,s=1-t
  const x=s*s*A[0]+2*s*t*B[0]+t*t*E[0],y=s*s*A[1]+2*s*t*B[1]+t*t*E[1]
  const z=s*s*A[2]+2*s*t*B[2]+t*t*E[2]
  const visible=z+1.5>=zbuf[Math.round(y)*raster+Math.round(x)]
  if(visible&&n>6&&n%3===0)whiskers.push({X:x-offsetU,Y:y-offsetV,j})
  if(n%12===0||!visible){
   if(last)ctx.stroke()
   ctx.beginPath()
   ctx.lineWidth=width*(1.25-.8*t)
   ctx.strokeStyle='rgba(255,249,233,'+(.93-.48*t)+')'
  }
  if(visible){
   if(!last)ctx.moveTo(x-offsetU,y-offsetV)
   else if(n%12===0){ctx.moveTo(prevX,prevY);ctx.lineTo(x-offsetU,y-offsetV)}
   else ctx.lineTo(x-offsetU,y-offsetV)
  }
  last=visible;prevX=x-offsetU;prevY=y-offsetV
 }
 if(last)ctx.stroke()
}

function pose(X,Y,Z){
 const neck=clamp((321-X)/106,0,1)
 const a=(turnHead+glance-nuzzle+(warning||snap?0:avoid))*neck,u=X-222,v=Y-303
 return [222+u*cos(a)-v*sin(a)+neck*22*Math.abs(avoid),303+u*sin(a)+v*cos(a),Z+Math.abs(a)*12-neck*15*Math.abs(avoid)]
}
function turn(e){
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(hypot(dx,dy)<4)return
 markView('')
 yaw=drag.yaw-dx*PI/Math.max(180,vw*.67)
 pitch=clamp(drag.pitch+dy*PI/Math.max(400,vh),.1,PI/2)
 fit()
}
let earDrag=null
const ears=[{x:0,y:0},{x:0,y:0}]

function point(e,start=false,initial=null){
 if(id!==null&&id!==e.pointerId)return
 if(drag){turn(e);return}
 touch=e.pointerType==='touch'
 showForce(e.pointerType,id!==null)
 let [X,Y]=coords(e),part
 const keep=feature==='whisker'&&hypot(X-lastU,Y-lastV)<52&&hypot(X-whiskerX,Y-whiskerY)<151
 const p=initial||(orbit?pick(X,Y):null)
 const w=p?.eye?null:keep?{j:side}:feeler(X,Y)
 const edge=start&&!w&&project&&(!p||p.part==='rump')?nearTail(X,Y):null
 if(orbit)direct3D=[X,Y]
 if(p)surfaceZ=p.z
 if(tailGrab||edge||start&&p?.part==='tail'){
  if(orbit){
   const d=(Y-313-72*cos(pitch))/Math.max(.32,sin(pitch)),u=X-523
   X=originX+u*cos(yaw)+d*sin(yaw);Y=313-u*sin(yaw)+d*cos(yaw)
  }
  part='tail'
 }else if(w){
  part='head';X=114;Y=303+w.j*43
 }else if(p){X=p.x;Y=p.y;part=p.part;surfaceZ=p.z}
 else if(!orbit)part=hit(X,Y)
 if(start&&!part){
  showForce(e.pointerType)
  drag={x:e.clientX,y:e.clientY,yaw,pitch}
  region=null;feature='';return
 }
 const j=earDrag?(earDrag.idx?1:-1):p?.eye||w?.j||(Y<303?-1:1),idx=j>0?1:0
 const next=earDrag?'ear':part!=='head'?'':p?.eye?'eye':w?'whisker':p?.ear?'ear':''
 if(start&&next==='ear')earDrag={idx,x:e.clientX,y:e.clientY}
 if(earDrag&&id!==null){
  const dx=(e.clientX-earDrag.x)/(scale*settings.size),dy=(e.clientY-earDrag.y)/(scale*settings.size)
  const b=ears[earDrag.idx]
  b.x=clamp(dx,-51,51);b.y=clamp(dy,-48,48)
  part='head';X=187;Y=303+(earDrag.idx?66:-66)
 }
 if(next==='ear'&&(feature!=='ear'||j!==side||start)&&flick[idx]<.18)flick[idx]=.45
 if(next==='whisker'){
  const [U,V]=coords(e)
  if(feature==='whisker'&&j===side&&!start){
   const brush=(U-lastU)*(orbit?cos(yaw):1)-(V-lastV)*j*.65
   fan[idx]=clamp(fan[idx]-brush*.039,-1.05,.88)
  }else{fan[idx]=.25;whiskerX=U;whiskerY=V}
  lastU=U;lastV=V
 }
 if(next==='eye'&&(feature!=='eye'||side!==j||start))blinkAt(j)
 if(next==='eye')moved=performance.now()
 if(next==='ear'&&(feature!=='ear'||side!==j||start))earReflex(j)
 if(start&&part==='head')headLoad=Math.min(1,headLoad+(deep?.19:.11))
 feature=next;side=j
 let ring=-1
 if(start&&part==='tail'){
  tailMoved=false;tailStartX=e.clientX;tailStartY=e.clientY
  takeTail(X,Y,edge||p)
  ring=grasp
 }else if(tailGrab&&!tailMoved){
  const delta=hypot(e.clientX-tailStartX,e.clientY-tailStartY)
  // Moving along visible rings grooms them. Crossing the contour pulls the last one.
  if(p?.part==='tail'){
   const next=closestRing(p.x,p.y)
   if(delta>4&&next!==grasp){
    takeTail(X,Y,p);tailStartX=e.clientX;tailStartY=e.clientY
   }
   ring=grasp
  }else if(delta>5)tailMoved=true
 }else if(!tailGrab&&part==='tail'&&p)ring=closestRing(p.x,p.y)
 if(orbit&&!part){region=null;return}
 target(X,Y,id!==null,e.pressure,part,ring)
}
let lastU=0,lastV=0,whiskerX=0,whiskerY=0
function begin(e){
 if(id!==null)return false
 id=e.pointerId;touch=e.pointerType==='touch'
 showForce(e.pointerType)
 e.currentTarget.setPointerCapture(id)
 if(settings.sound)initAudio()
 clearTimeout(timer);return true
}
const touches=new Map()
let pinch=null,touchDelay=null
function pair(){
 const [a,b]=touches.values()
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,hypot(a.x-b.x,a.y-b.y))}
}
function magnify(start,factor){
 zoom=clamp(start.zoom*factor,.55,3.6)
 const r=zoom/start.zoom
 panX=start.panX+(start.x-(left+right)/2-start.panX)*(1-r)
 panY=start.panY+(start.y-(upper+lower)/2-start.panY)*(1-r)
 // Shrinking from a different focal point must not leave the cat off screen.
 const limit=Math.max(0,zoom-1)
 panX=clamp(panX,-(right-left)*limit/2,(right-left)*limit/2)
 panY=clamp(panY,-(lower-upper)*limit/2,(lower-upper)*limit/2)
 fit()
}
canvas.onwheel=e=>{
 e.preventDefault()
 const {clientX:x,clientY:y}=localPoint(e)
 magnify({zoom,panX,panY,x,y},exp(-e.deltaY*.0017))
}
// Track both fingers across the canvas, strip and toolbar. A pinch owns
// the gesture until all fingers lift; it never starts an accidental drag.
function cancelGestures(){
 touches.clear();pinch=null;stop()
 hand.alpha=force.x=force.v=0
}
function trackFinger(e){
 const p=localPoint(e)
 touches.set(e.pointerId,{x:p.clientX,y:p.clientY})
}
const pinchedIds=new Set()
document.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch')return
 if(!touches.size)pinchedIds.clear()
 else pinchedIds.delete(e.pointerId)
 trackFinger(e)
 if(touches.size<2&&!pinch)return
 for(const pointer of touches.keys())pinchedIds.add(pointer)
 if(touches.size===2){
  stop();clearTimeout(timer);hand.alpha=force.x=force.v=0
  if(expanded)show(false)
  pinch={...pair(),zoom,panX,panY}
 }
 e.preventDefault();e.stopPropagation()
},true)
document.addEventListener('pointermove',e=>{
 if(!touches.has(e.pointerId))return
 trackFinger(e)
 if(!pinch)return
 if(touches.size===2)magnify(pinch,pair().d/pinch.d)
 e.stopPropagation()
},true)
function finishFinger(e){
 if(!touches.delete(e.pointerId)||!pinch)return
 if(!touches.size){pinch=null;stop()}
 else if(touches.size===2)pinch={...pair(),zoom,panX,panY}
 e.stopPropagation()
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])
 document.addEventListener(type,finishFinger,true)
document.addEventListener('click',e=>{
 if(pinchedIds.delete(e.pointerId)){e.preventDefault();e.stopPropagation()}
},true)
canvas.onpointerdown=e=>{
 if(expanded){show(false);stop();return}
 if(!pinch&&begin(e)){
  const p=localPoint(e)
  if(touch)touchDelay={e:p,hit:pick(...coords(p)),timer:setTimeout(()=>activateTouch(),80)}
  else point(p,true)
 }
}
function activateTouch(){
 if(!touchDelay)return
 const pending=touchDelay
 clearTimeout(pending.timer);touchDelay=null
 if(!pinch&&id===pending.e.pointerId)point(pending.e,true,pending.hit)
}
canvas.onpointermove=e=>{
 if(id===null&&e.pointerType==='mouse')showForce('mouse')
 if(expanded&&id===null)return
 if(pinch)return
 const p=localPoint(e)
 if(touchDelay&&id===e.pointerId){
  if(hypot(p.clientX-touchDelay.e.clientX,p.clientY-touchDelay.e.clientY)<4)return
  activateTouch()
 }
 if(!fromPad&&(e.pointerType==='mouse'||id===e.pointerId))point(p)
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(e.type==='pointerup'&&id===e.pointerId)activateTouch()
 if(id===e.pointerId)stop()
}

function stop(){
 showForce(inputType)
 if(touchDelay){clearTimeout(touchDelay.timer);touchDelay=null}
 feature="";pull=null
 direct3D=null;earDrag=null
 padAcross=padAngle=0;lastRing=-1;tailMoved=false;region=null;id=null;key=null;drag=null;fromPad=false;tailGrab=false;swish=0
 pad.classList.remove('active')

}
function profile(X,a,tilt){
  const build=settings.build
  const top=sin(a),side=cos(a),head=bell((X-173)/87)
  const shoulder=bell((X-339)/65),waist=bell((X-462)/89),hip=bell((X-602)/93)
  const end=sqrt(Math.max(0,1-(Math.max(0,X-596)/137)**2))
  const start=sqrt(Math.max(0,1-(Math.min(0,X-204)/105)**2))
  const taper=start*end
  const width=(99+13*shoulder+4*waist+24*hip-13*bell((X-262)/46)+8*bell((X-195)/43))*taper
  const coat=settings.long?12*clamp((X-192)/102,0,1)*taper:0
  const height=(94+8*shoulder+4*waist+11*hip+2*head)*taper
  const center=97+25*head+6*shoulder+6*hip+3*waist+tilt*65*head
  // Raise the lumbar spine, tapering to fixed shoulder and pelvis anchors.
  const rise=arch*bell((X-465)/119)
  const weight=clamp((X-202)/108,0,1)*taper*(1-.82*rise)
  const lower=clamp(-top*1.8,0,1)
  const skirt=weight*lower*(settings.long?29:13)
  const Y=spine(X)-flinch*10*waist+side*(1-.062*rise)*(width*(1+(build-1)*(1-head*.81))+coat+skirt)*(1-.08*top*(1-head))
  const Z=center+rise*(35+18*top)+top*(height+coat+sin(breathPhase)*(2.7*shoulder+1.9*waist))
  const settle=weight*(9+lower*(settings.long?33:26))+head*9
  return [Y,Math.max(.6,Z-settle)]
 }
function tailRadius(u){
 return (1-.57*bell(u/.046))*(30+26*bell(u/.13)-8*u+(settings.long?10+6*bell((u-.57)/.36):0))*sqrt(Math.max(0,1-(Math.max(0,u-.91)/.09)**2))
}
function tailContact(i,angle){
 const p=tail[i],a=tail[Math.max(0,i-1)],b=tail[Math.min(53,i+1)]
 const dir=atan2(b.y-a.y,b.x-a.x),u=i/53,r=tailRadius(u)
 const slope=atan2(tailHeight(u+.009)-tailHeight(u-.009),link*.954)
 const side=sin(angle),up=cos(angle)
 const nx=-sin(dir)*side-cos(dir)*sin(slope)*up
 const ny=cos(dir)*side-sin(dir)*sin(slope)*up,nz=cos(slope)*up
 return [p.x+r*nx,p.y+r*ny,tailHeight(u)+r*nz,nx,ny,nz]
}
function slide(u,v=.5){
 padAcross=clamp(v*2-1,-1,1)
 padAngle=-padAcross*1.49

 const spot=pad.querySelector('i')
 spot.style.left=v*100+'%';spot.style.top=u*100+'%'
 pad.setAttribute('aria-valuenow',Math.round(u*100));pad.classList.add('active')
 if(u<.7){
  const X=139+u*800
  const [Y,Z]=profile(X,PI/2-padAngle,lean.x)
  surfaceZ=Z
  const atEar=X>160&&X<220&&Math.abs(padAcross)>.33&&Math.abs(padAcross)<.83
  const j=Y>303?1:-1
  if(atEar&&(feature!=='ear'||side!==j)){flick[j>0?1:0]=.45;earReflex(j)}
  feature=atEar?'ear':'';side=j
  target(X,Y,true,.5,u<.22?'head':u>.54?'rump':'back')
 }else{
  feature=''
  const i=clamp(Math.round(6+(u-.7)*235),6,53),p=tail[i]
  if(p){
   const [X,Y,Z]=tailContact(i,padAngle)
   surfaceZ=Z;target(X,Y,true,.5,'tail',i)
  }
 }
}
function padMove(e,start=false){
 if(!fromPad||id!==e.pointerId)return
 const b={top:pad.offsetTop,height:pad.offsetHeight},v=clamp((e.clientY-b.top)/b.height,0,1)
 if(start===true&&v>=1-Math.max(.07,34/b.height)&&tail.length){
  const tip=tail[53]
  pull={x:e.clientX,y:e.clientY,tx:tip.x,ty:tip.y}
  takeTail(tip.x,tip.y,tip);tailMoved=false
 }
 if(pull){
  const dx=e.clientX-pull.x,dy=e.clientY-pull.y
  const progress=clamp(hypot(dx,dy)/95,0,1)
  tailMoved=progress>.03
  const a=clamp(-dx*.009,-1.2,1.2)
  target(lerp(pull.tx,rump.x+link*53*cos(a),progress),lerp(pull.ty,rump.y+link*53*sin(a),progress),true,.5,'tail')
  pad.classList.add('active')
  const spot=pad.querySelector('i')
  spot.style.left='50%';spot.style.top=v*100+'%'
  return
 }
 // Keep the visible strip narrow. Pointer capture allows an entire body-width stroke.
 if(start===true)padOrigin=e.clientX
 const half=clamp(126*settings.build*scale*settings.size,54,vw*.33)
 const dx=e.clientX-padOrigin
 const available=dx<0?padOrigin:vw-padOrigin
 const extent=Math.min(half,Math.max(8,available-4))
 if(Math.abs(dx)>half)padOrigin=e.clientX-Math.sign(dx)*half
 slide(v,.5+.5*clamp(dx/extent,-1,1))
}
pad.onpointerdown=e=>{
 if(begin(e)){
  region=null;feature='';lastRing=-1;direct3D=null
  showForce(e.pointerType,true);fromPad=true;padMove(localPoint(e),true)
 }
}
pad.onpointermove=e=>{if(fromPad)padMove(localPoint(e))}
pad.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault();fromPad=true;slide(clamp(+pad.getAttribute('aria-valuenow')/100+(['ArrowDown','ArrowRight'].includes(e.key)?.05:-.05),0,1))
}
pad.onkeyup=pad.onblur=()=>{if(fromPad&&id===null)stop()}
for(const el of [pad])el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(id===e.pointerId)stop()}
canvas.onpointerleave=()=>{if(id===null&&!key)stop()}
window.addEventListener('blur',cancelGestures)
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelGestures();else scheduleViewport()})
window.onkeydown=e=>{
 if(!['Space','KeyT'].includes(e.code)||e.target.closest('input,button,a')||id!==null)return
 e.preventDefault();key=e.code;touch=false;showForce('keyboard');if(settings.sound)initAudio()
}
window.onkeyup=e=>{if(key===e.code)stop()}
const rump={x:686,y:303},link=9
let pull=null,tailMoved=false,tailStartX=0,tailStartY=0
let grasp=53,offsetX=0,offsetY=0,sideSign=1
const arcs=Array.from({length:53},(_,i)=>-.29+2.59*(i/53)**2)
const deltaAngle=a=>atan2(sin(a),cos(a))
function closestRing(X,Y){
 let nearest=1,best=Infinity
 for(const [i,p] of tail.entries()){
  const d=hypot(X-p.x,Y-p.y)
  if(d<best){nearest=Math.max(1,i);best=d}
 }
 return nearest
}
let heldTime=0,recoil=0
const home=arcs.slice()
let homeX=0,homeY=0
function takeTail(X,Y,edge){
 tailGrab=true
 grasp=closestRing(edge?.x??X,edge?.y??Y)
 offsetX=tail[grasp].x-X;offsetY=tail[grasp].y-Y
}
function drawTail(t,dt){
 const held=(tailGrab&&tailMoved)||key==='KeyT',n=tailGrab?grasp:53
 if(held){
  if(!heldTime){
   homeX=rump.x;homeY=rump.y
   for(let i=0;i<53;i++){
    home[i]=arcs[i]
    if(i<n){homeX+=link*cos(home[i]);homeY+=link*sin(home[i])}
   }
  }
  heldTime+=dt;recoil=0
 }else if(heldTime){
  heldTime=0;recoil=1.22
 }
 // A brief yield, then a tug back toward the posture at the start of the pull.
 const resist=clamp((heldTime-.27)*1.34,0,1)*(.39+.18*sin(heldTime*8)+.25*lash)
 recoil=Math.max(0,recoil-dt)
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
  if(recoil){
   const age=1.22-recoil
   const rate=age>.12*u?8.2-3*u:0
   arcs[i]+=deltaAngle(home[i]-arcs[i])*(1-exp(-dt*rate))
  }
  if(!held&&idleTime>3.8&&region!=='tail'&&!drag&&!pinch){
   const phase=idleTime-3.8
   const sweep=.32*sin(phase*.49)+.045*sin(phase*.83)
   const curl=1.95*sin(phase*.38+1.1)*u*u
   const desired=sweep+curl-.45*sin(phase*.38+1.1)+.15*sin(phase*1.17-3*u)
   arcs[i]+=deltaAngle(desired-arcs[i])*(1-exp(-dt*(1.28-.4*u)))
  }
  if(held){
   const tuck=sideSign*(.13+3.14*clamp((i-1)/25,0,1))
   const aim=heading+sideSign*(1-straight)*(i/n-.5)*2.6
   let a=aim+deltaAngle(tuck-aim)*wrap
   a+=resist*deltaAngle(home[i]-a)
   arcs[i]+=deltaAngle(a-arcs[i])*(1-exp(-dt*(i<n?23:10)))
  }
  const a=arcs[i]
  X+=link*cos(a);Y+=link*sin(a);tail.push({x:X,y:Y})
 }
 if(held&&wrap<1){
  const pin=(a,b)=>{const dir=atan2(a.y-b.y,a.x-b.x);a.x=b.x+link*cos(dir);a.y=b.y+link*sin(dir)}
  const goal={x:lerp(lerp(rump.x+dx,tail[n].x,wrap),homeX,resist),
              y:lerp(lerp(rump.y+dy,tail[n].y,wrap),homeY,resist)}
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
 // Limit joint angles below the curvature at which adjacent rings fold.
 for(let pass=0;pass<3;pass++){
  for(let i=1;i<53;i++){
   const d=deltaAngle(arcs[i]-arcs[i-1]),excess=d-clamp(d,-.12,.12)
   arcs[i]-=excess*.58;arcs[i-1]+=excess*.42
  }
 }
 let dir=arcs[0]
 for(let i=1;i<=53;i++){
  const u=i/53,p=tail[i-1]
  // Fast sweeps separated by pauses. The tip trails the base and follows through.
  const phase=((t-.21*u)%1.81+1.81)%1.81
  const sweep=bell((phase-.44)/.175)-.88*bell((phase-.86)/.145)+.55*bell((phase-1.24)/.113)
  const whip=lash*(.26*u**3*sin(17*t-4*u)+lash*(.19+.98*u)*sweep)
  const flick=.18*sin(t*1.85-3*u)*u+.13*sin(t*3)*u**4
  // Uncoil before a full sweep so the tail can cross to the opposite flank.
  const unwind=held?0:lash*lash*.83
  const relaxed=arcs[i-1]+unwind*clamp(deltaAngle(.23*u-arcs[i-1]),-1.7,1.7)
  const wanted=relaxed+whip*(held?.52:1)+(held?0:flick+recoil*.16*sin((1.22-recoil)*13-3*u)*u)
  dir+=clamp(deltaAngle(wanted-dir),-.135,.135)
  tail[i]={x:p.x+link*cos(dir),y:p.y+link*sin(dir)}
 }
}
function tailHeight(u){return 24-8*u+(settings.long?6:0)+92*bell(u/.204)}

// Independent depth target so the fingers cannot occlude the cat's picking buffer.
const glove=surface(448,800),gc=glove.getContext('2d'),handPixels=gc.createImageData(448,800)
const handColors=new Uint32Array(handPixels.data.buffer),handDepth=new Float32Array(handColors.length)
let wristAngle=-.4,wristRoll=0,wristPitch=0,handEdge=null,buried=0
const palm={x:0,y:0,z:1,depth:0}
function contactFrame(X,Y){
 const x=Math.round(X+offsetU),y=Math.round(Y+offsetV),i=x+raster*y
 const onCat=x>12&&y>12&&x<raster-12&&y<raster-12&&ids[i]
 let nx=0,ny=-cos(pitch),nz=sin(pitch),height=onCat?zbuf[i]:projectHand[2]
 if(fromPad||key){
  nx=projectHand[3];ny=projectHand[4];nz=projectHand[5]
  height=projectHand[2]
  if(onCat&&Math.abs(height-zbuf[i])<34)height=zbuf[i]
 }else if(onCat){
  // Estimate both tangents at the visible contact, without crossing a silhouette.
  function slope(step){
   const a=zbuf[i-step],b=zbuf[i+step]
   const front=Math.abs(a-height)<44,back=Math.abs(b-height)<44
   if(front&&back)return (a-b)/2
   return front?a-height:back?height-b:0
  }
  nx=slope(11)/11;ny=slope(11*raster)/11;nz=1
 }
 const size=hypot(nx,ny,nz)||1
 palm.x=nx/size;palm.y=ny/size;palm.z=nz/size;palm.depth=height
}
function drawHand(X,Y,alpha,depth){
 const mobile=vertical||touch||vh<510
 const curl=clamp(depth,0,1.12)
 if(region){
  handEdge=fromPad?settings.padSide:null
  contactFrame(X,Y)
 }
 const mirror=handEdge==='left'?-1:1
 const aim=(handEdge?-1.24*mirror:mobile?-1.26:-.57)+.36*palm.x+.22*palm.y
 const approach=alpha<.24?1:.32
 wristAngle+=approach*deltaAngle(aim-wristAngle)
 const c=cos(wristAngle),sine=sin(wristAngle)
 const across=mirror*(c*palm.x+sine*palm.y),along=-sine*palm.x+c*palm.y
 const roll=clamp(-Math.asin(clamp(across,-1,1)),-1.11,1.11)
 const tilt=clamp(atan2(along,Math.max(.08,palm.z)),-.93,.92)
 wristRoll=lerp(wristRoll,roll,approach)
 wristPitch=lerp(wristPitch,tilt,approach)
 const s=Math.min(mobile?.88:1.02,1.24/(scale*settings.size))
 const narrow=region==='tail'?1:region==='head'?.55:.18
 const skin=paint('#e4ad90'),nail=paint('#e89e92'),tip=paint('#ffe7d3'),cuff=paint('#849d9e')
 handColors.fill(0);handDepth.fill(-9999)
 function vert(x,y,z,nx,ny,nz,tone=1){
  // Fingers hug the surface; the wrist bends back toward the forearm.
  const joint=clamp((y-38)/110,0,1),bend=joint*joint*(3-2*joint)
  const roll=wristRoll*(1-.83*bend),tilt=wristPitch*(1-bend)
  const ca=cos(roll),sa=sin(roll),cp=cos(tilt),sp=sin(tilt)
  const h=z*ca+x*sa
  const px=x*ca-z*sa,py=y*cp+h*sp
  const pz=h*cp-y*sp+16*bend
  const normalZ=nz*ca+nx*sa,lx=nx*ca-nz*sa,ly=ny*cp+normalZ*sp
  const ridge=.033*cos((x+8)*.31)*bell((y-78)/30)*Math.max(0,nz)
  const light=clamp(.79+ridge+.23*(normalZ*cp-ny*sp)-.13*(c*lx*mirror-sine*ly)-.13*(sine*lx*mirror+c*ly),.46,1.11)
  return [224+2*px,136+2*py,pz,0,0,tone*light,-1]
 }
 function loft(rows,color){
  grid(rows.length-1,32,(u,v,i)=>{
   const [y,w,h,z,shift,tone]=rows[i],a=2*PI*v
   const ridge=color===skin?bell((y-73)/19)*Math.max(0,sin(a))*(2+.95*cos((shift+w*cos(a)+7)*.31)):0
   return vert(shift+w*cos(a),y,z+h*sin(a)+ridge,cos(a),0,sin(a),tone)
  },color)
 }
 const base=68-6*curl
 loft([[base-10,19,4,8,-2,.89],[base-3,37,11,8,-1,.98],[base+10,43,15,7,-1,1],
  [base+29,44,17,5,-2,1],[base+53,40,18,4,-2,1],[base+73,33,14,5,0,.98],
  [base+98,33,16,6,1,.94],[base+138,39,21,6,1,.92],[base+160,40,20,5,0,.8]],skin)
 loft([[base+106,36,20,5,1,.6],[base+108,41,24,5,1,1.22],[base+113,41,24,5,1,1.05],[base+121,41,23,5,1,.82],[base+124,42,24,5,1,1.1],[base+173,51,31,4,1,1],[base+375,66,40,4,2,1]],cuff)
 // Three phalanges per digit. The nail shares the distal joint frame.
 function digit(x,y,z,len,r,fan,bias,thumb=false){
  const dx=sin(fan),dy=-cos(fan),fx=cos(fan),fy=sin(fan)
  const reach=clamp(Math.abs(x)*.029,0,1)
  const wrap=narrow*reach*(.6+.4*curl)
  const poses=[-.19-.19*curl+bias,.09+.24*curl+bias+.15*wrap,.23+.42*curl+bias+.31*wrap]
  const sink=reach*reach*(2+4*narrow)

  function location(t){
   const L=[.44,.32,.24]
   let a=poses[0],s=0,h=z
   for(let k=0;k<3&&t>0;k++){
    a=poses[k]
    const part=Math.min(t,L[k])*len
    s+=part*cos(a);h-=part*sin(a);t-=L[k]
   }
   return [x+dx*s,y+dy*s,h-sink*clamp(s/len,0,1)**2,a]
  }
  function point(t,a,n,light){
   const [px,py,pz,f]=location(Math.max(0,t))
   const nx=fx*cos(a)+dx*sin(a)*sin(f),ny=fy*cos(a)+dy*sin(a)*sin(f),nz=sin(a)*cos(f)
   return vert(px+n*nx,py+n*ny,pz+n*nz,nx,ny,nz,light)
  }
  function width(t){
   return r*(1.03-.23*t+.046*bell((t-.44)/.05)+.03*bell((t-.76)/.04))*sqrt(Math.max(0,1-(Math.max(0,t-.88)/.12)**2))
  }
  grid(32,18,(u,v)=>{
   const crease=.19*bell((u-.47)/.024)+.13*bell((u-.76)/.018)
   const knuckle=.045*bell((u-.23)/.11)
   return point(u,v*PI*2,width(u),1-crease*.75+knuckle-.03*bell(u/.12))
  },skin)
  const angle=PI/2+(thumb?-.62:.05)
  function nailPoint(u,v){
   const t=.764+.209*u,a=angle+(v-.5)*1.57*(1-Math.abs(2*u-1)**4)**.38
   return point(t,a,width(t)+.73,1.03+.1*bell((v-.39)/.13)-.08*bell(u/.1))
  }
  grid(10,10,(u,v)=>nailPoint(.84*u,v),nail)
  grid(3,10,(u,v)=>nailPoint(.84+.16*u,v),tip)
 }
 digit(-28,base+4,11,70,10.4,-.096-.04*curl,.015)
 digit(-8,base+2,10,77,10.6,-.022,0)
 digit(12,base+4,10,71,9.8,.053,.035)
 digit(30,base+10,9,56,8.6,.146,.056)
 digit(-29,base+46,4,60,11.6,-.74+.13*curl,.015,true)
 // Query the untouched hand depth tile so masking cannot spread to adjacent pixels.
 const outline=(i,r)=>handDepth[i-r]<-9000||handDepth[i+r]<-9000||
  handDepth[i-r*448]<-9000||handDepth[i+r*448]<-9000
 const reach=settings.long?15:4
 buried=0
 for(let v=10;v<340;v++){
  const localY=(v-136)*s*.5
  const X0=X+offsetU-sine*localY,Y0=Y+offsetV+c*localY
  for(let u=50;u<398;u++){
   const h=v*448+u
   if(!handColors[h])continue
   const localX=(u-224)*s*.5*mirror
   const px=Math.round(X0+c*localX),py=Math.round(Y0+sine*localX)
   if(px<0||px>=raster||py<0||py>=raster)continue
   const k=py*raster+px
   const d=palm.depth+s*(handDepth[h]+7-3*curl)+Math.max(0,localY-9)*.7+7*(1-Math.max(0,palm.z))
   if(furZ[k]<=d||localY>78||!outline(h,reach))continue
   const edge=outline(h,2)?1:outline(h,Math.ceil(reach*.55))?.68:.34
   const veil=edge*clamp((furZ[k]-d)*.075,.1,settings.long?.68:.26)
   buried++
   handColors[h]=(handColors[h]&0xffffff)|((255*(1-veil))<<24)
  }
 }
 gc.putImageData(handPixels,0,0)
 ctx.save();ctx.translate(X,Y);ctx.rotate(wristAngle);ctx.scale(mirror*s,s);ctx.globalAlpha=alpha
 spot(ctx,2,21,63,67,'#38191154')

 ctx.drawImage(glove,0,0,448,778,-112,-68,224,389)
 // Continue the exact sleeve cross-section below the depth tile.
 ctx.drawImage(glove,0,776,448,2,-112,320,224,1800)
 ctx.restore()
}

// Orthographic mesh renderer with a depth and contact buffer for each visible pixel.
const view=surface(raster,raster),vc=view.getContext('2d'),pixels=vc.createImageData(raster,raster)
const rgba=new Uint32Array(pixels.data.buffer),zbuf=new Float32Array(rgba.length),ids=new Uint32Array(rgba.length)
const furZ=new Float32Array(rgba.length),eyeMask=new Int8Array(rgba.length)
let textures=[],project,projectHand
function pick(X,Y){
 const px=Math.round(X+offsetU),py=Math.round(Y+offsetV)
 if(px<0||px>=raster||py<0||py>=raster)return null
 const id=ids[py*raster+px],z=zbuf[py*raster+px]
 const d=(Y-313)*sin(pitch)+z*cos(pitch),u=X-523
 if(id&&(id>>>22)!==2&&(id>>>22)!==3){
  const x=originX+u*cos(yaw)+d*sin(yaw),y=313-u*sin(yaw)+d*cos(yaw)
  return {x,y,eye:eyeMask[py*raster+px],z:104-(Y-313)*cos(pitch)+z*sin(pitch),part:(id>>>22)===0?'head':x>=572?'rump':'back'}
 }
 return id?{x:id&2047,y:(id>>11)&2047,part:['head','back','tail','head'][id>>>22],ear:(id>>>22)===3,z:104-(Y-313)*cos(pitch)+zbuf[py*raster+px]*sin(pitch)}:null
}
function mixRGB(a,b,k){
 return (lerp(a&255,b&255,k)|0)|(lerp(a>>8&255,b>>8&255,k)<<8)|(lerp(a>>16&255,b>>16&255,k)<<16)
}
function triangle(A,B,C,tex){
 const isHand=A[6]===-1
 const target=isHand?handColors:rgba,depths=isHand?handDepth:zbuf
 const width=isHand?448:raster,height=isHand?800:raster
 const [ax,ay]=A,bx=B[0]-ax,by=B[1]-ay,cx=C[0]-ax,cy=C[1]-ay,D=bx*cy-by*cx
 if(Math.abs(D)<.001)return
 const x0=Math.max(0,Math.ceil(Math.min(ax,B[0],C[0]))),x1=Math.min(width-1,Math.max(ax,B[0],C[0]))
 const y0=Math.max(0,Math.ceil(Math.min(ay,B[1],C[1]))),y1=Math.min(height-1,Math.max(ay,B[1],C[1]))
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
  const b=((i-ax)*cy-(j-ay)*cx)/D,c=((j-ay)*bx-(i-ax)*by)/D,a=1-b-c
  if(a<-.001||b<-.001||c<-.001)continue
  const n=j*width+i,z=a*A[2]+b*B[2]+c*C[2]
  const gap=z-depths[n]
  if(gap<=0)continue
  const blend=!isHand&&tex<2&&gap<18&&ids[n]&&ids[n]!==A[6]&&
   (tex===1&&A[3]<168||tex===0&&((A[6]>>>22)===3||A[8]<92&&A[8]>3))
  depths[n]=z;if(!isHand){ids[n]=A[6];eyeMask[n]=0}
  let color=tex
  if(tex<2){
   const u=Math.round(a*A[3]+b*B[3]+c*C[3]),v=Math.round(a*A[4]+b*B[4]+c*C[4])
   color=textures[tex][v*(tex?760:1520)+u]
   if(!(color>>>24))color=baseColor
   if(tex===1&&u<164){
    const match=textures[0][(337+Math.round((v-112)*1.46))*1520+1290+Math.round(u*.74)]
    if(match>>>24)color=mixRGB(color,match,clamp((164-u)/103,0,1))
   }
  }
  let gain=a*A[5]+b*B[5]+c*C[5]
  if(tex===0&&(A[6]>>>22)===0&&(A[6]&2047)<166){
   const y=a*A[7]+b*B[7]+c*C[7]-299
   const dy=Math.abs(y)-38
   if(Math.abs(dy)<22){
    const eyeHeight=a*A[8]+b*B[8]+c*C[8]-eyeZ-.005*dy
    const arc=Math.max(0,1-(dy/19)**2)**.69
    if((dy/22)**2+(eyeHeight/17)**2<1)eyeMask[n]=y<0?-1:1
    const open=eyeOpen[y<0?0:1]
    const h=eyeHeight+(1-open)*(3.25*arc-1.45)
    const border=arc*(1.35+open*13.6)
    if(Math.abs(h)<border){
     color=0x12151c;gain=1
     if(open>.055&&Math.abs(h)<border-1.6&&Math.abs(dy)<16){
      const iris=1-.28*h/15-.22*bell((Math.abs(dy)-14)/2.4)
      color=0x629eab;gain=iris
      if((dy/(6.7+stress*4))**2+(h/15)**2<1){color=0x151815;gain=1}
      if((Math.sign(y)*dy+4)**2+(h-5)**2<7){color=0xe6f8ff;gain=1}
     }
    }else gain*=1-.18*bell((h-border-1)/3)*arc
   }
  }
  const shaded=0xff000000|Math.min(255,(color&255)*gain)|(Math.min(255,((color>>8)&255)*gain)<<8)|(Math.min(255,((color>>16)&255)*gain)<<16)
  target[n]=blend?0xff000000|mixRGB(shaded,target[n],.49*(1-gap/18)):shaded
 }
}
function grid(rows,cols,vertex,tex,coat=0){
 let prev
 for(let i=0;i<=rows;i++){
  const row=[]
  for(let j=0;j<=cols;j++){
   row.push(vertex(i/rows,j/cols,i))
   if(j===cols&&tex<2&&rows!==12&&rows!==20)row[j]=row[0]
   if(i&&j&&tex<2&&(rows>=53||coat)){
    const reverse=coat===-1||coat===-3
    const a=reverse?j:j-1,b=reverse?j-1:j
    plant(prev[a],row[a],prev[b],row[b],coat?4:tex?11:6,(i*73856093)^(j*19349663),coat||(tex?i:0))
   }
   if(i&&j){triangle(prev[j-1],row[j-1],row[j],tex);triangle(prev[j-1],prev[j],row[j],tex)}
  }
  prev=row
 }
}
function paint(hex){const [r,g,b]=rgb(hex);return r|(g<<8)|(b<<16)}
let eyeZ=144
const eyeOpen=[1,1]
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
 ctx.save();ctx.translate(523,313+104*Q);ctx.scale(1,P);ctx.rotate(yaw);ctx.translate(-originX,-313)
 ctx.fillStyle=matPattern??=makeMat()
 const reach=1400+(hypot(vw,vh)+hypot(panX,panY))/(scale*settings.size*P)
 ctx.fillRect(523-reach,313-reach,2*reach,2*reach)
 spot(ctx,432,320,441,201,'#45291475')
 const tuft=settings.long?23:0
 for(let X=238;X<705;X+=27){
  const width=(radius(X)-12)*settings.build+tuft*.65
  const alpha=.76-.49*arch*bell((X-465)/119)
  ctx.globalAlpha=alpha
  spot(ctx,X,spine(X),63,width+32,'#2b130acc')
  for(const j of [-1,1])spot(ctx,X,spine(X)+j*(width-26),58,46,'#371904ac')
 }
 ctx.globalAlpha=1
 for(let X=142;X<730;X+=43)spot(ctx,X,spine(X),130,radius(X)*settings.build+43,'#34180781')
 for(const j of [-1,1]){
  const reach=j>0?stretch:-.36*stretch
  spot(ctx,158-reach,303+j*66,123,58,'#32180bdd')
  spot(ctx,122-reach,303+j*66,56,45,'#1e0e06ff')
  spot(ctx,580,303+j*82*settings.build,138,67,'#32180bde')
 }
 for(let i=5;i<54;i+=2){
  const p=tail[i],radius=(48+tuft*1.4)*(1-.35*(i/53)**7)
  spot(ctx,p.x+2,p.y+2,radius,radius,'#30170bb5')
 }
 ctx.restore()
}
function indent(X,Y,Z,depth){
 if(region==='tail'||feature==='ear'||depth<=0)return 0
 const hz=key?204+53*arch*bell((X-465)/119):contactZ
 const d=((X-hand.x)/52)**2+((Y-hand.y)/52)**2+((Z-hz)/54)**2
 if(d>7)return 0
 const fluff=(settings.long?15:5)*clamp(depth/.55,0,1)
 const skin=23*clamp((depth-.48)/.65,0,1)
 return fluff*exp(-d*.77)+skin*exp(-d*1.26)
}
function render3D(t,depth,tilt,dt){
 if(revision!==settings.coat){
  revision=settings.coat;baseColor=paint(coats[revision][1])
  textures=[body,brush].map(b=>new Uint32Array(b.getContext('2d').getImageData(0,0,b.width,b.height).data.buffer))
 }
 eyeZ=131+tilt*50
 const spontaneous=1-.99*bell((t%5.6-3.1)/.09)
 for(let i=0;i<2;i++)eyeOpen[i]=lids[i]*spontaneous
 if(hand.alpha>.01)furZ.fill(-9999)
 strands=0;zbuf.fill(-9999);rgba.fill(0);ids.fill(0)
 const C=cos(yaw),S=sin(yaw),P=sin(pitch),Q=cos(pitch)
 project=(X,Y,Z)=>{
  const u=X-originX,v=Y-313,d=u*S+v*C
  return [mid+u*C-v*S,mid+d*P-(Z-104)*Q,d*Q+(Z-104)*P]
 }
 const code=(X,Y,part)=>Math.round(X)|(clamp(Math.round(Y),0,2047)<<11)|(part<<22)
 const partIsHead=id=>(id>>>22)===0||(id>>>22)===3
 const vertex=(X,Y,Z,u,v,l,id)=>{const p=X<321&&partIsHead(id)?project(...pose(X,Y,Z)):project(X,Y,Z);p.push(u,v,l,id,Y,Z);return p}
 const lamp=(a,b,c)=>{
  const light=-.43*a-.35*b+.83*c
  const rim=1-clamp((b*C+a*S)*Q+c*P,0,1)
  return .65+.35*clamp(light+.22,0,1)+.14*c+.095*rim**3
 }
 const build=settings.build
 function ball(X,Y,Z,rx,ry,rz,color,part=0){
  grid(16,28,(u,v)=>{
   const a=cos(u*PI),b=sin(u*PI)*cos(v*2*PI),c=sin(u*PI)*sin(v*2*PI)
   const press=part===1?indent(X+rx*a,Y+ry*b,Z+rz*c,depth)*.6:0
   const h=Z+(rz-press)*c-(part===1?12:9)
   const spread=part===1?1+.13*clamp(1-h/28,0,1):1
   return vertex(X+(rx-press)*a*spread,Y+(ry-press)*b*spread,Math.max(.5,h),2*(X<240?360+(X-150)*.4:530)+a*rx*1.3,328+b*ry+c*rz,lamp(a,b,c)*(.6+.4*clamp(h/27,0,1)),code(X,Y,part))
  },color===base?0:paint(color),part===1?-1:0)
 }
 const [,base,light,dark]=coats[settings.coat]
 // Closed rings at the nose and rump; the same vertices feed every view.
 const loft=(X,a)=>profile(X,a,tilt)
 grid(106,64,(u,v)=>{
  const X=416-317*cos(u*PI),a=2*PI*v,[Y,Z]=loft(X,a)
  const [y1,z1]=loft(X-1,a),[y2,z2]=loft(X+1,a)
  const side=cos(a),top=sin(a)
  const endNormal=clamp(((y1-y2)*side+(z1-z2)*top)/2,-4,4)
  const norm=hypot(1,endNormal),nx=endNormal/norm,ny=side/norm,nz=top/norm
  const mark=groom.size&&groom.get(Math.round(X/15)*100+Math.round((303+(Y-303)/build)/15))
  const raised=mark&&Math.abs(mark.z-Z)<57?mark.strength*(1-cos(mark.dir))*.5:0
  const press=indent(X,Y,Z,depth)*clamp((X-154)/136,0,1)-raised*(settings.long?12:3)*(.78+.22*sin(X*.4+a*4))
  const s=clamp(X,113,718)-bell((X-731)/42)*(31+.45*(Z-110))
  // Spread the flank texture along the arc instead of stretching the last row.
  const arc=Math.asin(clamp(side,-1,1))*.575*clamp((733-X)/66,0,1)**.5
  const U=clamp(s+(.24*(Z-120)+5*side)*bell((X-101)/39),112,718)
  const V=spine(s)-133+radius(s)*arc
  const shade=lamp(nx,ny,nz)*(1-.007*press)*(1-.16*bell((X-224)/42)*bell((Math.abs(Y-303)-66)/38)*Math.max(0,top))
  return vertex(X-nx*press,Y-ny*press,Math.max(.5,Z-nz*press),2*U,2*V,shade*(.64+.36*clamp(Z/45,0,1)),code(X,Y,X<321?0:X>=572?4:1))
 },0)
 grid(53,22,(u,v,i)=>{
  const a=v*PI*2,p=tail[i],q=tail[Math.max(0,i-1)],s=tail[Math.min(53,i+1)],dir=atan2(s.y-q.y,s.x-q.x)
  const slope=atan2(tailHeight(u+.009)-tailHeight(u-.009),link*.954)
  const nx=-sin(dir)*cos(a)-cos(dir)*sin(slope)*sin(a)
  const ny=cos(dir)*cos(a)-sin(dir)*sin(slope)*sin(a),nz=cos(slope)*sin(a)
  const touched=region==='tail'&&!tailMoved&&lastRing>=0
  const facing=fromPad?cos(a-PI/2+padAngle):(nx*S+ny*C)*Q+nz*P
  const press=touched?depth*(settings.long?12:6)*bell((i-lastRing)/4.8)*Math.max(0,facing):0
  const r=Math.max(0,tailRadius(u)-press)
  const h=tailHeight(u)+r*nz
  const spread=r*(1+clamp(1-h/30,0,1)*(settings.long?.32:.13))
  return vertex(p.x+spread*nx,p.y+spread*ny,Math.max(.5,h),32+u*617,112+cos(a)*42,lamp(nx,ny,nz)*(.63+.37*clamp(h/22,0,1)),code(p.x,p.y,2))
 },1)

 const dz=tilt*55
 for(const j of [-1,1]){
  const reach=j>0?stretch:-.36*stretch
  ball(191-reach*.55,303+j*66,40,87,34,36,base,1)
  ball(123-reach,303+j*66,31,36,32,27,base,1)
  for(let n=-1;n<=1;n++)ball(98-reach,303+j*66+n*15,25,14,10,15,base,1)
  ball(574,303+j*(83*build+(settings.long?13:0)),68,100,49,67,base,1)
  ball(519,303+j*(88*build+(settings.long?14:0)),29,74,36,27,base,1)
  ball(109,303+j*18,99+dz,28,25,20,light)
  for(let k=0;k<4;k++)ball(81+k%2*2,303+j*(15+6*(k%2)),98+dz+Math.floor(k/2)*6,1.1,1.3,1.2,dark)

  // Inner ear follows the same flexible pinna surface.
  const flickAngle=twitch(j)+j*glance*.52
  function pinna(u,a,inner){
   const r=(1-u)**.74,lip=inner?2:0,b=ears[j>0?1:0],w=u*u
   const opening=sin(PI*clamp((u-.17)/.77,0,1))**.8
   const hollow=opening*bell((a-PI)/.63)
   const X=195-25*u+34*r*cos(a)+47*flickAngle*u-lip+w*(C*b.x+S*P*b.y)+19*hollow
   const Y=303+j*(56+42*u+38*r*sin(a)+15*flickAngle*u)+w*(-S*b.x+C*P*b.y)
   const Z=165+88*u+dz+tilt*110*u-35*flickAngle*u-w*Q*b.y
   return vertex(X,Y,Z,410+55*cos(a),310+u*115,(inner?1.19-.64*hollow-.26*(1-u)+.1*j*sin(a):lamp(cos(a)*.55,j*sin(a),.46)*(1-.34*hollow)),code(187,303+j*66,3))
  }
  grid(22,44,(u,v)=>pinna(u,2*PI*v,false),0,j>0?-2:-3)
  grid(12,14,(u,v)=>pinna(.22+.64*u,PI+(v-.5)*1.66*sin(PI*u)**.38,true),paint('#cd8b7c'))
 }
 const jaw=snap?sin(PI*snap/.52):0
 if(jaw>.02)ball(106,303,79+dz-jaw*10,18+jaw*4,24,2+jaw*19,'#492120')
 ball(109,303,85+dz-jaw*32,23,26,12,light)
 ball(82,303,112+dz,8,12,7,'#ad625a')
 ground(P,Q)
 groomSurface(dt)
 vc.putImageData(pixels,0,0);ctx.drawImage(view,-offsetU,-offsetV)
 for(const j of [-1,1])for(const w of whiskerSet[j>0?1:0]){
  const f=spread(j,t,tilt),l=w.length
  const A=project(...pose(80+w.base,303+j*w.root,w.h+dz-9))
  const B=project(...pose(63+w.bend,303+j*(47+25*l),w.h+w.rise+dz-9))
  const E=project(...pose(83+lerp(112,-35,f)*l+w.bend,303+j*(26+(65+f*65)*l),w.h+w.rise*1.45-w.drop+dz-9+f*10))
  whisker(A,B,E,j,w.weight)
 }
 let X=hand.x,Y=hand.y,Z=contactZ,nx=0,ny=0,nz=1
 if(region==='tail'&&tail.length){
  const i=pull?53:lastRing>=0?lastRing:closestRing(X,Y)
  ;[X,Y,Z,nx,ny,nz]=tailContact(i,fromPad?padAngle:0)
 }else if(fromPad||key){
  const a=PI/2-padAngle
  const [y0,z0]=loft(X-1,a),[y1,z1]=loft(X+1,a)
  ;[Y,Z]=loft(X,a)
  ny=cos(a);nz=sin(a);nx=((y0-y1)*ny+(z0-z1)*nz)*.5
  const inv=1/(hypot(nx,ny,nz)||1)
  nx*=inv;ny*=inv;nz*=inv
  const press=indent(X,Y,Z,depth)*clamp((X-154)/136,0,1)
  X-=nx*press;Y-=ny*press;Z-=nz*press
  if(X<321)[X,Y,Z]=pose(X,Y,Z)
 }
 const h=project(X,Y,Z),side=nx*S+ny*C
 projectHand=[h[0]-offsetU,h[1]-offsetV,h[2],nx*C-ny*S,side*P-nz*Q,side*Q+nz*P]
}

function frame(now){
 const dt=clamp((now-last)/1000,.001,.033),t=now/1000;last=now

 if(key){
  const u=.5+.5*sin(t*2.7)
  if(key==='Space')target(305+344*u,294+18*sin(t*2),true)
  else {region='tail';target(743+207*u,339+48*sin(t*2),true)}
 }
 const contact=region&&(key||id!==null||now-moved<340||feature==='eye'&&now-moved<1050)
 const weight=pressure
 react(dt,contact,weight);whiskers=[]
 const depth=spring(force,contact?weight:0,dt,185,22)
 const tilt=spring(lean,contact&&region==='head'?.12*weight*(1-lash):0,dt)
 mood=clamp(mood+dt*(contact?.19*weight:-.115),0,1)
 if(hand.alpha<.04){hand.x=x;hand.y=y;contactZ=surfaceZ}
 hand.alpha=lerp(hand.alpha,region?1:0,dt*14)
 const follow=1-exp(-32*dt)
 contactZ=lerp(contactZ,surfaceZ,follow)
 hand.x=lerp(hand.x,x,follow);hand.y=lerp(hand.y,y,follow)
 ctx.resetTransform()
 ctx.scale(dpr,dpr);ctx.translate(ox,oy)
 ctx.scale(scale*settings.size,scale*settings.size);ctx.translate(-523,-313)
 drawTail(t,dt)
 render3D(t,depth,tilt,dt)
 
 if(hand.alpha>.01){
  const [hx,hy]=feature==='whisker'?[lastU,lastV]:orbit?(direct3D&&!key&&!fromPad?direct3D:projectHand):[hand.x,hand.y]
  drawHand(hx,hy,hand.alpha,depth)
 }
 if(settings.night){
  ctx.resetTransform();ctx.fillStyle='#0b1b3a88';ctx.fillRect(0,0,canvas.width,canvas.height)
 }
 swish*=exp(-dt*7)
 if(audio){
  const gain=settings.sound?(.05+.40*mood+.22*depth+.12*swish)*(.91+.09*sin(t*1.97)):0
  audio.out.gain.setTargetAtTime(gain*(1-.9*Math.max(stress,lash))*(rest?.2:1),audio.ac.currentTime,.09)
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
for(const field of ['size','build'])$(field).addEventListener('input',e=>{settings[field]=Number(e.target.value);layout();save()});$('night').addEventListener('click',()=>{settings.night=!settings.night;sync();save()});$('sound').addEventListener('click',()=>{settings.sound=!settings.sound;if(settings.sound)initAudio();sync();save()});
const fullButton=$('full')
let wasFullscreen=false
function fullState(){
 const active=!!(document.fullscreenElement||document.webkitFullscreenElement)
 if(active&&!wasFullscreen){
  zoom=1;panX=panY=0
  syncViewport()
 }
 wasFullscreen=active
 const label=active?'退出全螢幕':'全螢幕'
 fullButton.setAttribute('aria-pressed',String(active))
 fullButton.setAttribute('aria-label',label)
 fullButton.title=label
 scheduleViewport()
}
document.addEventListener('fullscreenchange',fullState)
document.addEventListener('webkitfullscreenchange',fullState)
fullButton.onclick=async()=>{
 cancelGestures()
 show(false)
 const entering=!(document.fullscreenElement||document.webkitFullscreenElement)
 const node=entering?document.documentElement:document
 const toggle=entering?node.requestFullscreen||node.webkitRequestFullscreen:node.exitFullscreen||node.webkitExitFullscreen
 if(!toggle){message('此瀏覽器不支援全螢幕',3);return}
 try{await toggle.call(node);fullState()}
 catch{message(entering?'瀏覽器未允許全螢幕':'請用系統返回鍵退出全螢幕',3)}
}
fullState()
sync();preset('top',false);requestAnimationFrame(frame);
