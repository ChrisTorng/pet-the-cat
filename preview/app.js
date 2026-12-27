import {clamp,lerp,spring,seeded,coats} from '../core.js';
const $=id=>document.getElementById(id),canvas=$('cat'),ctx=canvas.getContext('2d'),W=1000,H=620;
const settings={long:false,coat:0,size:1,build:1,night:false,sound:false};
try{Object.assign(settings,JSON.parse(localStorage.getItem('cat-preview-settings')||'{}'))}catch{}
settings.coat=clamp(Math.floor(Number(settings.coat)||0),0,coats.length-1);settings.size=clamp(Number(settings.size)||1,.72,1.16);settings.build=clamp(Number(settings.build)||1,.8,1.22);
function save(){try{localStorage.setItem('cat-preview-settings',JSON.stringify(settings))}catch{}}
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
   if(type==='tabby'||type==='long'&&id!==10){t=stripe[i]*(long?.72:1);m=clamp((edge[i]-.61)*1.2,0,.64)}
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
$('zoom').onclick=()=>{zoom=1;panX=panY=0;layout()}
$('fur').onclick=()=>{settings.long=!settings.long;rebuild();save();layout()}
function layout(){
 vertical=vh>vw*1.15;angle=0
 if(active==='top')yaw=vertical?PI/2:0
 document.body.classList.toggle('vertical',vertical)
 pad.setAttribute('aria-orientation',vertical?'vertical':'horizontal')
 const bottom=parseFloat(getComputedStyle(panel).bottom)
 upper=Math.max(...['header','nav'].map(k=>document.querySelector(k).getBoundingClientRect().bottom))+(vh>500?27:4)
 lower=vh-bottom-(expanded?panel.offsetHeight+6:0)
 pad.style.top=(vertical?upper:lower-40)+'px'
 pad.style.height=vertical?Math.max(60,lower-upper)+'px':'40px'
 if(!vertical)lower-=46
 left=vertical?pad.getBoundingClientRect().right+5:8;right=vw-8
 $('fur').textContent=settings.long?'長毛':'短毛'
 $('fur').setAttribute('aria-pressed',!!settings.long)
 fit()
}
function fit(){
 // Bound the projected head, shoulders, pelvis and resting tail independently.
 const c=cos(yaw),s=sin(yaw),p=sin(pitch),q=cos(pitch)
 let x0=1e5,x1=-1e5,y0=1e5,y1=-1e5
 for(const [x,y,z,rx,ry,rz] of [[174,303,136,117,120,158],[145,303,40,93,114,50],[370,303,110,192,125,122],[584,303,114,162,141,135],[842,319,44,151,130,48]]){
  const u=(x-523)*c-(y-313)*s,v=((x-523)*s+(y-313)*c)*p-(z-104)*q
  const w=hypot(rx*c,ry*s*settings.build),h=hypot(rx*s*p,ry*c*p*settings.build,rz*q)
  x0=Math.min(x0,u-w);x1=Math.max(x1,u+w);y0=Math.min(y0,v-h);y1=Math.max(y1,v+h)
 }
 scale=Math.max(.05,Math.min((right-left)/(x1-x0+34),(lower-upper)/(y1-y0+26)))*zoom
 ox=(left+right)/2+panX-(x0+x1)*.5*scale*settings.size
 oy=(upper+lower)/2+panY-(y0+y1)*.5*scale*settings.size
 $('zoom').textContent=Math.round(zoom*100)+'%'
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
function resize(){
 vw=canvas.clientWidth;vh=canvas.clientHeight;dpr=Math.min(devicePixelRatio,2)
 canvas.width=vw*dpr;canvas.height=vh*dpr
 layout()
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
  groom.set(k,{xx,py,dir,z:fromPad||key?210:surfaceZ,strength:Math.min(1,(old?.strength||0)*.77+w)})
 }
}
// Stable roots in mesh coordinates. Draw only fibres on visible surfaces.
const roots=new Float32Array(50000*8)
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
  roots[h+7]=tail?-1:seed>>>8
 }
}
function groomSurface(dt){
 for(const [k,g] of groom){
  g.strength*=exp(-dt*((settings.long?1.18:1.95)-.87*(1-cos(g.dir))*.5))
  if(g.strength<.04)groom.delete(k)
 }
 const C=cos(yaw),S=sin(yaw),P=sin(pitch),Q=cos(pitch)
 for(let i=0;i<strands;i+=8){
  const x=roots[i],y=roots[i+1],z=roots[i+2],index=Math.round(y)*1080+Math.round(x)
  if(Math.abs(zbuf[index]-z)>3.5||!rgba[index])continue
  const seed=roots[i+7]<0?i*31337:roots[i+7]
  const u=x-540,v=(y-540)*P+z*Q
  const X=523+u*C+v*S,Y=313-u*S+v*C
  const g=groom.size?groom.get(Math.round(X/15)*100+Math.round((303+(Y-303)/settings.build)/15)):null
  const jitter=((seed&255)/255-.5)*.6
  const drift=clamp((Y-303)*.005,-.51,.51)
  let tx=roots[i+3]-roots[i+5]*drift,ty=roots[i+4]-roots[i+6]*drift
  let lift=.15,against=0
  if(g&&Math.abs(g.z-(104-(y-540)*Q+z*P))<58){
   const a=g.strength
   against=(1-cos(g.dir))*.5*a
   tx=lerp(tx,cos(g.dir+yaw),a);ty=lerp(ty,sin(g.dir+yaw)*P,a)
   lift+=against*.66
  }
  const length=(settings.long?20:7)*(.5+(seed>>8&255)/420)*(X<232?.43:1)*(1+against*.6)
  const dx=tx+jitter*roots[i+5]+lift*(roots[i+4]*roots[i+5]-roots[i+3]*roots[i+6])*(x-540)/600
  const dy=ty+jitter*roots[i+6]-lift*Q
  const col=rgba[index],shade=(seed>>16&31)-14
  const color=(clamp((col&255)+shade,0,255)|clamp((col>>8&255)+shade,0,255)<<8|clamp((col>>16&255)+shade,0,255)<<16)
  for(let j=1;j<length;j++){
   const k=Math.round(y+dy*j)*1080+Math.round(x+dx*j)
   if(zbuf[k]>z+j+2)continue
   const old=rgba[k]
   rgba[k]=old?0xff000000|((old&0xfefefe)+(color&0xfefefe))>>1:0xb8000000|color
  }
 }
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
 if(region===z&&z==="tail"&&dist>.4)swish=Math.min(1,swish+dist*.018)
 pressure=deep?1.12:!down?.33:touch?.44:clamp(.69+pen*.31,.7,1)
 if(z){
  if(!notice)$('hint').classList.add('used')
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
// Contact state is in cat coordinates, even when the screen is vertical.
let surfaceZ=205,whiskers=[],feature='',side=1,closed=0,stress=0,warning=0,snap=0,rest=0,turnHead=0,aimSide=1,notice=0
const flick=[0,0],fan=[0,0]
function message(label,duration){
 $('hint').textContent=label;$('hint').classList.remove('used');notice=duration
}
function react(dt,contact,weight){
 const head=contact&&region==='head'
 closed=lerp(closed,head&&stress<.68?1:0,1-exp(-dt*(head?9:4)))
 for(let j=0;j<2;j++){
  if(!earDrag){ears[j].x*=exp(-dt*14);ears[j].y*=exp(-dt*14)}
  flick[j]=Math.max(0,flick[j]-dt)
  fan[j]*=exp(-dt*(feature==='whisker'&&contact?.5:1.55))
 }
 const rubbing=contact&&!key&&id!==null&&swish>.075
 rest=Math.max(0,rest-dt)
 stress=clamp(stress+dt*(rubbing&&!rest?(deep?.49:region==='tail'?.35:.105)*(.42+swish)*(head?.7:1):-.42),0,1)
 if(notice>0&&(notice-=dt)<=0)$('hint').classList.add('used')
 if(!warning&&stress>.74){
  warning=1.12;aimSide=y<303?-1:1;message('耳朵往後了，快鬆手！',1.2)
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
 return (flick[j>0?1:0]?sin(t*31)*exp(-t*7):0)+(warning||snap?.72:0)
}
function spread(j,t,tilt){
 return clamp(.43+.11*sin(t*1.65)+3*tilt+.16*mood+fan[j>0?1:0]-.32*stress,0,1)
}
function feeler(X,Y){
 const reach=clamp(15/(scale*settings.size),14,26)
 return whiskers.find(w=>hypot(w.X-X,w.Y-Y)<reach)
}
function nearTail(X,Y){
 const margin=clamp(13/(scale*settings.size),10,32)
 let nearest=null,best=Infinity
 for(let i=13;i<tail.length;i++){
  const p=tail[i],q=orbit?project(p.x,p.y,tailHeight(i/53)):null
  const dist=hypot((q?q[0]-17:p.x)-X,(q?q[1]-227:p.y)-Y)
  if(dist>=best||dist>30+margin)continue
  // Disallow grabbing through the middle of the torso.
  const edge=orbit?!pick(X,Y)||!pick(X,Y+margin)||!pick(X,Y-margin)||!pick(X+margin,Y)||!pick(X-margin,Y):
   X>725-margin||Math.abs(Y-spine(X))>radius(X)*settings.build-margin
  if(edge){nearest=p;best=dist}
 }
 return nearest
}
function whisker(A,B,E,j){
 ctx.beginPath();ctx.moveTo(...A);ctx.quadraticCurveTo(...B,...E)
 ctx.strokeStyle='#56331b63';ctx.lineWidth=2;ctx.stroke();ctx.strokeStyle='#fff9e9ed';ctx.lineWidth=1.2;ctx.stroke()
 for(let n=3;n<=16;n++){
  const t=n/16,s=1-t
  whiskers.push({X:s*s*A[0]+2*s*t*B[0]+t*t*E[0],Y:s*s*A[1]+2*s*t*B[1]+t*t*E[1],j})
 }
}
function pose(X,Y,Z){
 const a=turnHead*clamp((321-X)/106,0,1),u=X-222,v=Y-303
 return [222+u*cos(a)-v*sin(a),303+u*sin(a)+v*cos(a),Z+Math.abs(a)*12]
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

function point(e,start=false){
 if(id!==null&&id!==e.pointerId)return
 if(drag){turn(e);return}
 let [X,Y]=coords(e),part
 const keep=feature==='whisker'&&hypot(X-lastU,Y-lastV)<52&&hypot(X-whiskerX,Y-whiskerY)<151
 const w=keep?{j:side}:feeler(X,Y),p=orbit?pick(X,Y):null
 const edge=start&&!w&&!p&&project?nearTail(X,Y):null
 if(orbit)direct3D=[X,Y]
 if(tailGrab||edge||start&&p?.part==='tail'){
  if(orbit){
   const d=(Y-313-72*cos(pitch))/Math.max(.32,sin(pitch)),u=X-523
   X=523+u*cos(yaw)+d*sin(yaw);Y=313-u*sin(yaw)+d*cos(yaw)
  }
  part='tail'
 }else if(w){
  part='head';X=114;Y=303+w.j*43
 }else if(p){X=p.x;Y=p.y;part=p.part;surfaceZ=p.z}
 else if(!orbit)part=hit(X,Y)
 if(start&&!part){
  drag={x:e.clientX,y:e.clientY,yaw,pitch}
  region=null;feature='';return
 }
 const j=w?.j??(Y<303?-1:1),idx=j>0?1:0
 const next=part!=='head'?'':w?'whisker':(orbit?p?.ear:X>119&&X<211&&Math.abs(Y-303)>51*settings.build)?'ear':''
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
 feature=next;side=j
 if(start&&part==='tail'){
  tailMoved=false;tailStartX=e.clientX;tailStartY=e.clientY
  takeTail(X,Y,edge||p)
 }else if(tailGrab&&hypot(e.clientX-tailStartX,e.clientY-tailStartY)>5)tailMoved=true
 if(orbit&&!part){region=null;return}
 target(X,Y,id!==null,e.pressure,part)
}
let lastU=0,lastV=0,whiskerX=0,whiskerY=0
function begin(e){
 if(id!==null)return false
 id=e.pointerId;touch=e.pointerType==='touch';holdStart=performance.now()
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
 fit()
}
canvas.onwheel=e=>{
 e.preventDefault()
 magnify({zoom,panX,panY,x:e.clientX,y:e.clientY},exp(-e.deltaY*.0017))
}
canvas.onpointerdown=e=>{
 if(e.pointerType==='touch'){
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  canvas.setPointerCapture(e.pointerId)
  if(touches.size>=2){
   if(touches.size===2){
    stop();clearTimeout(timer);hand.alpha=force.x=force.v=0
    pinch={...pair(),zoom,panX,panY}
   }
   return
  }
 }
 if(!pinch&&begin(e)){
  if(touch)touchDelay={e,timer:setTimeout(()=>activateTouch(),80)}
  else point(e,true)
 }
}
function activateTouch(){
 if(!touchDelay)return
 const pending=touchDelay
 clearTimeout(pending.timer);touchDelay=null
 if(!pinch&&id===pending.e.pointerId)point(pending.e,true)
}
canvas.onpointermove=e=>{
 if(touches.has(e.pointerId))touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(pinch){if(touches.size===2)magnify(pinch,pair().d/pinch.d);return}
 if(touchDelay&&id===e.pointerId){
  if(hypot(e.clientX-touchDelay.e.clientX,e.clientY-touchDelay.e.clientY)<4)return
  activateTouch()
 }
 if(!fromPad&&(e.pointerType==='mouse'||id===e.pointerId))point(e)
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(e.type==='pointerup'&&id===e.pointerId)activateTouch()
 touches.delete(e.pointerId)
 if(pinch){
  if(!touches.size){pinch=null;stop()}
  else if(touches.size===2)pinch={...pair(),zoom,panX,panY}
 }else if(id===e.pointerId)stop()
}

function stop(){
 if(touchDelay){clearTimeout(touchDelay.timer);touchDelay=null}
 feature=""
 direct3D=null;earDrag=null
 region=null;id=null;key=null;drag=null;fromPad=false;tailGrab=false;swish=0
 pad.classList.remove('active')
 if(expanded)later(600)
}
function slide(u,v=.5){
 const spot=pad.querySelector('i')
 spot.style.left=(vertical?v:u)*100+'%';spot.style.top=(vertical?u:v)*100+'%'
 pad.setAttribute('aria-valuenow',Math.round(u*100));pad.classList.add('active')
 if(u<.76)target(139+u*744,303+(v-.5)*108*(vertical?-1:1),true,.5,u<.2?'head':u>.64?'rump':'back')
 else{
  const p=tail[Math.min(53,Math.round(6+(u-.76)*195))]
  if(p)target(p.x,p.y,true,.5,'tail')
 }
}
function padMove(e){
 if(!fromPad||id!==e.pointerId)return
 const b=pad.getBoundingClientRect(),u=clamp((e.clientX-b.left)/b.width,0,1),v=clamp((e.clientY-b.top)/b.height,0,1)
 slide(vertical?v:u,vertical?u:v)
}
pad.onpointerdown=e=>{if(begin(e)){fromPad=true;padMove(e)}}
pad.onpointermove=padMove
pad.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault();fromPad=true;slide(clamp(+pad.getAttribute('aria-valuenow')/100+(['ArrowDown','ArrowRight'].includes(e.key)?.05:-.05),0,1))
}
pad.onkeyup=pad.onblur=()=>{if(fromPad&&id===null)stop()}
for(const el of [pad])el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(id===e.pointerId)stop()}
canvas.onpointerleave=()=>{if(id===null&&!key)stop()}
window.addEventListener('blur',()=>{touches.clear();pinch=null;stop()})
window.onkeydown=e=>{
 if(!['Space','KeyT'].includes(e.code)||e.target.closest('input,button,a')||id!==null)return
 e.preventDefault();key=e.code;touch=false;if(settings.sound)initAudio()
}
window.onkeyup=e=>{if(key===e.code)stop()}
const rump={x:686,y:303},link=5.8
let tailMoved=false,tailStartX=0,tailStartY=0
let grasp=53,offsetX=0,offsetY=0,sideSign=1
const arcs=Array.from({length:53},(_,i)=>-.28+2.99*(i/53)**2)
const deltaAngle=a=>atan2(sin(a),cos(a))
function takeTail(X,Y,edge){
 tailGrab=true
 let best=Infinity
 for(const [i,p] of tail.entries()){
  const d=hypot((edge?.x??X)-p.x,(edge?.y??Y)-p.y)
  if(d<best){grasp=Math.max(1,i);best=d}
 }
 offsetX=tail[grasp].x-X;offsetY=tail[grasp].y-Y
}
function drawTail(t,dt){
 const held=(tailGrab&&tailMoved)||key==='KeyT',n=tailGrab?grasp:53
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
  const a=arcs[i]+(held?0:(warning||snap?.6*sin(t*14)*u:0)+.21*sin(t*1.85-3*u)*u+.14*sin(t*3)*u**4)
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
  const wanted=arcs[i-1]+(held?0:(warning||snap?.6*sin(t*14)*u:0)+.18*sin(t*1.85-3*u)*u+.13*sin(t*3)*u**4)
  dir+=clamp(deltaAngle(wanted-dir),-.135,.135)
  tail[i]={x:p.x+link*cos(dir),y:p.y+link*sin(dir)}
 }
}
function tailHeight(u){return 31-8*u+(settings.long?8:0)+88*bell(u/.23)}

function drawHand(X,Y,alpha,depth){
 const c=ctx;c.save();c.translate(X,Y);c.rotate(-angle);c.globalAlpha=alpha
 const mobile=vertical||touch||vh<510
 const side=vertical||X<523
 const s=Math.min(mobile?.80:1,1.12/(scale*settings.size))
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
let textures=[],project,projectHand
function pick(X,Y){
 const px=Math.round(X+17),py=Math.round(Y+227)
 if(px<0||px>=1080||py<0||py>=1080)return null
 const id=ids[py*1080+px],z=zbuf[py*1080+px]
 const d=(Y-313)*sin(pitch)+z*cos(pitch),u=X-523
 if(id&&(id>>>22)!==2&&(id>>>22)!==3){
  const x=523+u*cos(yaw)+d*sin(yaw),y=313-u*sin(yaw)+d*cos(yaw)
  return {x,y,z:104-(Y-313)*cos(pitch)+z*sin(pitch),part:(id>>>22)===0?'head':x>=572?'rump':'back'}
 }
 return id?{x:id&2047,y:(id>>11)&2047,part:['head','back','tail','head'][id>>>22],ear:(id>>>22)===3,z:104-(Y-313)*cos(pitch)+zbuf[py*1080+px]*sin(pitch)}:null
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
   if(!(color>>>24))color=baseColor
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
   if(j===cols&&tex<2&&rows!==12&&rows!==20)row[j]=row[0]
   if(i&&j&&tex<2&&rows>=53)plant(prev[j-1],row[j-1],prev[j],row[j],tex?4:6,(i*73856093)^(j*19349663),tex)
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
 const reach=1400+(hypot(vw,vh)+hypot(panX,panY))/(scale*settings.size*P)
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
function indent(X,Y,Z,depth){
 if(region==='tail'||feature==='ear'||depth<=0)return 0
 const hz=fromPad||key?212:surfaceZ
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
 strands=0;zbuf.fill(-9999);rgba.fill(0);ids.fill(0)
 const C=cos(yaw),S=sin(yaw),P=sin(pitch),Q=cos(pitch)
 project=(X,Y,Z)=>{
  const u=X-523,v=Y-313,d=u*S+v*C
  return [540+u*C-v*S,540+d*P-(Z-104)*Q,d*Q+(Z-104)*P]
 }
 const code=(X,Y,part)=>Math.round(X)|(clamp(Math.round(Y),0,2047)<<11)|(part<<22)
 const partIsHead=id=>(id>>>22)===0||(id>>>22)===3
 const vertex=(X,Y,Z,u,v,l,id)=>{const p=X<321&&partIsHead(id)?project(...pose(X,Y,Z)):project(X,Y,Z);p.push(u,v,l,id);return p}
 const lamp=(a,b,c)=>.74+.32*c-.19*a-.11*b+.13*(b*C+a*S)
 const build=settings.build
 function ball(X,Y,Z,rx,ry,rz,color,part=0){
  grid(16,28,(u,v)=>{
   const a=cos(u*PI),b=sin(u*PI)*cos(v*2*PI),c=sin(u*PI)*sin(v*2*PI)
   const press=part===1?indent(X+rx*a,Y+ry*b,Z+rz*c,depth)*.6:0
   return vertex(X+(rx-press)*a,Y+(ry-press)*b,Z+(rz-press)*c,2*(X<140?402:525)+a*116,336+b*80+c*60,lamp(a,b,c),code(X,Y,part))
  },color===base?0:paint(color))
 }
 const [,base,light,dark]=coats[settings.coat]
 // Closed rings at the nose and rump; the same vertices feed every view.
 const loft=(X,a)=>{
  const top=sin(a),side=cos(a),head=bell((X-173)/87)
  const shoulder=bell((X-339)/65),waist=bell((X-462)/89),hip=bell((X-602)/93)
  const end=sqrt(Math.max(0,1-(Math.max(0,X-596)/137)**2))
  const start=sqrt(Math.max(0,1-(Math.min(0,X-204)/105)**2))
  const taper=start*end
  const width=(94+17*shoulder-6*waist+43*hip-12*bell((X-262)/34)+8*bell((X-195)/43))*taper
  const coat=settings.long?12*(1-.7*head)*taper:0
  const height=(91+16*shoulder-7*waist+27*hip+4*head)*taper
  const center=97+24*head+12*shoulder+16*hip+3*waist+tilt*65*head
  const Y=spine(X)+side*(width*(1+(build-1)*(1-head*.81))+coat)*(1-.1*top*(1-head))
  const Z=center+top*(height+coat+sin(t*1.93)*2*shoulder)
  return [Y,Math.max(5,Z)]
 }
 grid(106,64,(u,v)=>{
  const X=416-317*cos(u*PI),a=2*PI*v,[Y,Z]=loft(X,a)
  const [y1,z1]=loft(X-1,a),[y2,z2]=loft(X+1,a)
  const side=cos(a),top=sin(a)
  const endNormal=clamp(((y1-y2)*side+(z1-z2)*top)/2,-4,4)
  const norm=hypot(1,endNormal),nx=endNormal/norm,ny=side/norm,nz=top/norm
  const press=indent(X,Y,Z,depth)*(X<286?.35:1)
  const s=clamp(X,113,718)-bell((X-731)/42)*(31+.45*(Z-110))
  // Spread the flank texture along the arc instead of stretching the last row.
  const arc=Math.asin(clamp(side,-1,1))*.575*clamp((733-X)/66,0,1)**.5
  const U=clamp(s+(.24*(Z-120)+5*side)*bell((X-101)/39),112,718)
  const V=spine(s)-133+radius(s)*arc
  const shade=lamp(nx,ny,nz)*(1-.007*press)*(1+.06*bell((X-610)/92))
  return vertex(X-nx*press,Y-ny*press,Z-nz*press,2*U,2*V,shade,code(X,Y,X<321?0:X>=572?4:1))
 },0)
 grid(53,22,(u,v,i)=>{
  const a=v*PI*2,p=tail[i],q=tail[Math.max(0,i-1)],s=tail[Math.min(53,i+1)],dir=atan2(s.y-q.y,s.x-q.x)
  const slope=atan2(tailHeight(u+.009)-tailHeight(u-.009),5.54)
  const nx=-sin(dir)*cos(a)-cos(dir)*sin(slope)*sin(a)
  const ny=cos(dir)*cos(a)-sin(dir)*sin(slope)*sin(a),nz=cos(slope)*sin(a)
  const r=(30+17*bell(u/.18)-8*u+(settings.long?8:0))*sqrt(Math.max(0,1-(Math.max(0,u-.91)/.09)**2))
  return vertex(p.x+r*nx,p.y+r*ny,tailHeight(u)+r*nz,32+u*617,112+cos(a)*42,lamp(nx,ny,nz),code(p.x,p.y,2))
 },1)

 const dz=tilt*55
 for(const j of [-1,1]){
  ball(191,303+j*66,40,87,34,36,base,1)
  ball(123,303+j*66,31,36,32,27,light,1)
  for(let n=-1;n<=1;n++)ball(98,303+j*66+n*15,25,14,10,15,light,1)
  ball(573,303+j*91*build,78,102,54,77,base,1)
  ball(516,303+j*97*build,31,74,40,29,base,1)
  ball(109,303+j*18,99+dz,28,25,20,light)
  for(let k=0;k<4;k++)ball(81+k%2*2,303+j*(15+6*(k%2)),98+dz+Math.floor(k/2)*6,1.1,1.3,1.2,dark)
  // Follow the curvature of the forehead with layers of almond-shaped lids and iris.
  const open=clamp(1-closed*1.2-.97*bell((t%5.6-3.1)/.09),.035,1)
  function eye(width,height,offset,color,up=0,shift=0){
   grid(20,8,(u,v)=>{
    const a=2*u-1,b=2*v-1
    const dy=shift+a*width,Y=301+j*(39+dy),Z=144+up+dz+dy*-.095+height*b*(1-a*a)**.68
    const X=204-105*sqrt(Math.max(0,1-((Y-301)/(96*build))**2-((Z-120-dz)/97)**2))-offset
    return vertex(X,Y,Z,0,0,.9+.14*(1-b),code(140,Y,0))
   },paint(color))
  }
  eye(18,1.7+12*open,4,'#321d18')
  if(open>.1)eye(15,11*open,5,'#a9a553')
  if(open>.1)eye(7+stress*4,10.8*open,6,'#171810')
  if(open>.35)eye(3,2.8,7,'#fff8ed',4*open,j*3)
  // Inner ear follows the same flexible pinna surface.
  const flickAngle=twitch(j)
  function pinna(u,a,inner){
   const r=(1-u)**.74,lip=inner?2:0,b=ears[j>0?1:0],w=u*u
   const X=195-25*u+34*r*cos(a)+47*flickAngle*u-lip+w*(C*b.x+S*P*b.y)
   const Y=303+j*(56+42*u+38*r*sin(a)+15*flickAngle*u)+w*(-S*b.x+C*P*b.y)
   const Z=174+88*u+dz+tilt*110*u-35*flickAngle*u-w*Q*b.y
   return vertex(X,Y,Z,410+55*cos(a),310+u*115,lamp(cos(a)*.55,j*sin(a),.46),code(187,303+j*66,3))
  }
  grid(14,26,(u,v)=>pinna(u,2*PI*v,false),0)
  grid(12,14,(u,v)=>pinna(.22+.64*u,PI+(v-.5)*1.75*sin(PI*u)**.36,true),paint('#ce8773'))
 }
 const jaw=snap?sin(PI*snap/.52):0
 if(jaw>.02)ball(106,303,79+dz-jaw*10,18+jaw*4,24,2+jaw*19,'#492120')
 ball(109,303,85+dz-jaw*32,23,26,12,light)
 ball(82,303,112+dz,8,12,7,'#ad625a')
 ground(P,Q)
 groomSurface(dt)
 vc.putImageData(pixels,0,0);ctx.drawImage(view,-17,-227)
 for(const j of [-1,1])for(let i=0;i<7;i++){
  const f=spread(j,t,tilt)
  const A=project(...pose(81,303+j*(17+i*1.5),97+dz+i*1.8))
  const B=project(...pose(67,303+j*76,108+dz+i*3))
  const E=project(...pose(lerp(190,48,f)+7*i,303+j*(85+f*85),72+dz+10*i+f*20))
  const xy=p=>[p[0]-17,p[1]-227]
  const [ax,ay]=A
  if(A[2]+9>=zbuf[Math.round(ay)*1080+Math.round(ax)])whisker(xy(A),xy(B),xy(E),j)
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
 react(dt,contact,weight);whiskers=[]
 const depth=spring(force,contact?weight:0,dt,185,22)
 const tilt=spring(lean,contact&&region==='head'?.09*weight:0,dt)
 mood=clamp(mood+dt*(contact?.19*weight:-.115),0,1)
 if(hand.alpha<.04){hand.x=x;hand.y=y}
 hand.alpha=lerp(hand.alpha,region?1:0,dt*14)
 const follow=1-exp(-32*dt)
 hand.x=lerp(hand.x,x,follow);hand.y=lerp(hand.y,y,follow)
 ctx.resetTransform()
 ctx.scale(dpr,dpr);ctx.translate(ox,oy)
 ctx.scale(scale*settings.size,scale*settings.size);ctx.translate(-523,-313)
 drawTail(t,dt)
 render3D(t,depth,tilt,dt)
 
 if(hand.alpha>.01){
  const [hx,hy]=feature==='whisker'?[lastU,lastV]:orbit?(direct3D&&!key&&!fromPad?direct3D:projectHand):[hand.x,hand.y]
  drawHand(hx,hy+depth*5,hand.alpha,depth)
 }
 if(settings.night){
  ctx.resetTransform();ctx.fillStyle='#0b1b3a88';ctx.fillRect(0,0,canvas.width,canvas.height)
 }
 swish*=exp(-dt*7)
 if(audio){
  const gain=settings.sound?(.05+.40*mood+.22*depth+.12*swish)*(.91+.09*sin(t*1.97)):0
  audio.out.gain.setTargetAtTime(gain*(1-.9*stress)*(rest?.2:1),audio.ac.currentTime,.09)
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
for(const field of ['size','build'])$(field).addEventListener('input',e=>{settings[field]=Number(e.target.value);layout();save()});$('night').addEventListener('click',()=>{settings.night=!settings.night;sync();save()});$('sound').addEventListener('click',()=>{settings.sound=!settings.sound;if(settings.sound)initAudio();sync();save()});$('full').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else return}catch{}});sync();preset('top',false);requestAnimationFrame(frame);

