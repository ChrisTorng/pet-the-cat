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
   const t=tail?x*.145+u*.6:(x+9*sin(x*.03+f*2)+24*f*f+3*wave)*.123
   const bands=tail?sin(t):lerp(sin(t)+.43*sin(t*2.2)+.23*sin(x*.23+v*.08),cos(v/(.65+.004*(x-100))*.25+.75*wave+.23*ripple),head)
   stripe[i]=clamp(.39*bands+.32+.12*ripple+.26*bell(v/19),0,1)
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

let scale,ox,oy,angle,bg,vw,vh,dpr
function resize(){
 vw=canvas.clientWidth;vh=canvas.clientHeight;dpr=Math.min(devicePixelRatio,2)
 canvas.width=vw*dpr;canvas.height=vh*dpr
 const wide=vw>=760&&vh<=vw*.95
 angle=vh>vw*1.35?PI/2:0
 const room=wide?vw-(vh<=500?184:306):vw-12
 scale=Math.min((angle?vh-338:room)/912,(angle?vw-12:wide?vh*.82:vh-(vw>vh?110:296))/450)
 scale=Math.max(.12,scale)
 ox=vw/2;oy=vh/2-(angle||(!wide&&vh>=vw)?60:0)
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
function hit(X,Y){
 if(X<232&&X>120&&Math.abs(Y-303)<121*settings.build)return 'head'
 if(Math.abs(Y-spine(X))<radius(X)*settings.build+5&&X>97&&X<734)return X<285?'head':'back'
 if(tail.some(p=>hypot(p.x-X,p.y-Y)<35))return 'tail'
 return null
}
function target(X,Y,down,pen=.5){
 const dist=hypot(X-x,Y-y),now=performance.now()
 const z=region==='tail'&&down&&X>710?'tail':hit(X,Y)
 if(z){
  $('hint').classList.add('used')
  if(region&&dist>.4){
   mood=clamp(mood+Math.min(40,dist)*.0018,0,1)
   if(z!=='tail'){
    const steps=Math.min(7,Math.ceil(dist/13))
    for(let i=1;i<=steps;i++)traces.push({x:lerp(x,X,i/steps),y:lerp(y,Y,i/steps),t:now,dir:atan2(Y-y,X-x)})
    if(traces.length>26)traces.splice(0,traces.length-26)
   }
  }
  if(!region||dist>.4)moved=now
  x=X;y=Y
 }
 region=z;pressure=down?.55+pen*.55:.45
}
function point(e){
 if(id!==null&&id!==e.pointerId)return
 const dx=(e.clientX-ox)/scale/settings.size,dy=(e.clientY-oy)/scale/settings.size
 target(523+dx*cos(angle)+dy*sin(angle),313-dx*sin(angle)+dy*cos(angle),id!==null,e.pressure)
}
canvas.onpointerdown=e=>{
 if(id!==null)return
 id=e.pointerId;canvas.setPointerCapture(id);point(e)
 if(settings.sound)initAudio()
}
canvas.onpointermove=e=>{if(e.pointerType==='mouse'||id===e.pointerId)point(e)}
function stop(){region=null;id=null;key=null}
canvas.onpointerup=canvas.onpointercancel=e=>{if(id===e.pointerId)stop()}
canvas.onpointerleave=()=>{if(id===null)stop()}
window.addEventListener('blur',stop)
window.onkeydown=e=>{
 if(!['Space','KeyT'].includes(e.code)||e.target.closest('input,button,a'))return
 e.preventDefault();key=e.code;if(settings.sound)initAudio()
}
window.onkeyup=e=>{if(key===e.code)stop()}
function drawTail(t,dt){
 const held=region==='tail'&&(id!==null||key)
 const straight=spring(bend,held?clamp((hypot(x-662,y-302)-72)/230,0,1):0,dt,108,17)
 const tilt=spring(lift,held?clamp(atan2(y-302,Math.max(70,x-662)),-.56,.68):0,dt,112,18)
 let X=662,Y=302
 tail=[]
 for(let i=0;i<54;i++){
  const u=i/53,a=(-.28+2.99*u*u+.29*sin(t*1.85-3*u)*u+.15*sin(t*3)*u**4)*(1-straight)+tilt
  tail.push({x:X,y:Y,a});X+=cos(a)*6;Y+=sin(a)*6
 }
 for(let i=0;i<54;i+=3)spot(ctx,tail[i].x+5,tail[i].y+13,56,45,'#351c1228')
 for(let i=0;i<54;i++){
  const p=tail[i];ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a)
  const w=i===53?58:12
  ctx.drawImage(brush,i*12,0,w*2,224,-4,-56,w,112);ctx.restore()
 }
}
function ear(sign,t,tilt){
 ctx.save();ctx.translate(193,302+sign*63+tilt*45);ctx.scale(1,sign)
 ctx.rotate(.15+tilt*2+.16*bell((sin(.9*t+sign)-.97)*46))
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
 c.scale(1.02,1.02);c.rotate(-.34+clamp((X-510)/1800,-.19,.2))
 c.translate(0,34)
 spot(c,4,27,89,126,'#38191170')
 const skin=gradient(c,-59,0,56,0,'#b67555','#e5a986','#f5c7a6','#eab597','#bf8062')
 fill(c,'M-29 86 Q-53 57 -52 -2 Q-52 -24 -22 -27 L36 -15 Q59 -8 45 57 L42 93 Q47 133 50 175 L-31 175 Q-20 110 -29 86',skin)
 for(const [X,Y,len,w,a] of [[-37,-4,62,11,-.21],[-12,-10,70,11,-.06],[12,-6,63,10,.06],[34,3,49,9,.18],[-34,48,62,12,-.9]]){
  c.save();c.translate(X,Y);c.rotate(a*(1.13-depth*.38))
  const L=len-8*depth
  spot(c,5,-L*.5,w*1.8,L*.73,'#3d1d1680')
  const curl=3+depth*7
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

function frame(now){
 const dt=clamp((now-last)/1000,.001,.033),t=now/1000;last=now
 if(key){
  const u=.5+.5*sin(t*2.7)
  if(key==='Space')target(305+344*u,294+18*sin(t*2),true)
  else {region='tail';target(743+207*u,339+48*sin(t*2),true)}
 }
 const contact=region&&(key||id!==null||now-moved<340)
 const depth=spring(force,contact?pressure:0,dt,185,22)
 const tilt=spring(lean,contact&&region==='head'?.09:0,dt)
 mood=clamp(mood+dt*(contact?.12:-.095),0,1)
 if(hand.alpha<.04){hand.x=x;hand.y=y}
 hand.alpha=lerp(hand.alpha,region?1:0,dt*14)
 const follow=1-exp(-32*dt)
 hand.x=lerp(hand.x,x,follow);hand.y=lerp(hand.y,y,follow)
 ctx.resetTransform();ctx.drawImage(bg,0,0)
 ctx.scale(dpr,dpr);ctx.translate(ox,oy);ctx.rotate(angle)
 ctx.scale(scale*settings.size,scale*settings.size);ctx.translate(-523,-313)
 drawTail(t,dt)
 ctx.save();ctx.translate(0,303);ctx.scale(1,settings.build);ctx.translate(0,-303)
 spot(ctx,435,328,402,169,'#482b1be0')
 for(let i=140;i<710;i+=35)spot(ctx,i,spine(i)+radius(i)*.75+10,94,59,'#42221364')
 const X=hand.x,Y=(hand.y-303)/settings.build+303
 for(let i=70;i<760;i+=5){
  const breath=sin(t*1.93)*.015*bell((i-372)/109)
  const p=depth*bell((i-X)/61)*(i<280?.036:.082)
  const s=1+breath-p
  ctx.drawImage(body,i*2,0,10,680,i,303-170*s+tilt*54*bell((i-180)/88),5.7,340*s)
 }
 for(let j of [-1,1]){
  for(let i=0;i<7;i++)line(ctx,'M135 '+(305+j*(25+i*4))+'q-35 '+(j*8)+' -54 '+(j*(36+i*4)),'#fff8e9a0',.8)
  ear(j,t,tilt)
 }
 traces=traces.filter(q=>now-q.t<1050)
 for(const q of traces){
  const r=seeded(1+Math.floor(q.t*41)),a=(1-(now-q.t)/1050)
  ctx.globalAlpha=a*.16
  const dx=cos(q.dir)*10,dy=sin(q.dir)*10
  for(let j=0;j<45;j++){
   const xx=q.x+r()*70-35,yy=(q.y-303)/settings.build+303+r()*72-36
   if(Math.abs(yy-spine(xx))>radius(xx)-12)continue
   ctx.strokeStyle=j%2?'#fff4d9':'#311c16';ctx.lineWidth=.74;ctx.beginPath();ctx.moveTo(xx,yy)
   ctx.quadraticCurveTo(xx+dx*.4,yy+dy*.35-1,xx+dx*a+10*(1-a),yy+dy*a+r()*7-3.5);ctx.stroke()
  }
 }
 ctx.globalAlpha=clamp(depth,0,1)
 spot(ctx,X+6,Y+9,72,63,'#2c140f9a')
 spot(ctx,X-39,Y-27,52,21,'#fff0d536',-.65)
 ctx.restore()
 if(hand.alpha>.01)drawHand(X,hand.y+depth*5,hand.alpha,depth)
 if(settings.night){
  ctx.resetTransform();ctx.fillStyle='#0b1b3a88';ctx.fillRect(0,0,canvas.width,canvas.height)
 }
 if(audio)audio.out.gain.setTargetAtTime(settings.sound?mood*(.195+.025*sin(t*1.9)):0,audio.ac.currentTime,.12)
 requestAnimationFrame(frame)
}

let audio=null;function initAudio(){if(audio){audio.ac.resume().catch(()=>{});return}try{const ac=new (window.AudioContext||window.webkitAudioContext)(),osc=ac.createOscillator(),pulse=ac.createOscillator(),gain=ac.createGain(),mod=ac.createGain(),out=ac.createGain();osc.type='triangle';osc.frequency.value=32;pulse.frequency.value=24;mod.gain.value=.34;gain.gain.value=.44;out.gain.value=0;pulse.connect(mod);mod.connect(gain.gain);osc.connect(gain);gain.connect(out);const buffer=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),data=buffer.getChannelData(0);let v=0,r=seeded(12);for(let i=0;i<data.length;i++){v=.95*v+(r()*2-1)*.05;data[i]=v}const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),ng=ac.createGain();noise.buffer=buffer;noise.loop=true;filter.type='lowpass';filter.frequency.value=150;ng.gain.value=.32;noise.connect(filter);filter.connect(ng);ng.connect(gain);out.connect(ac.destination);osc.start();pulse.start();noise.start();audio={ac,out};ac.resume().catch(()=>{})}catch{}}
function sync(){document.body.classList.toggle('night',settings.night);$('night').setAttribute('aria-pressed',String(settings.night));$('night').querySelector('.icon').textContent=settings.night?'☀':'☾';$('night').querySelector('.action-label').textContent=settings.night?'日間':'夜間';$('coat-name').textContent=coats[settings.coat][0];$('sound').setAttribute('aria-pressed',String(settings.sound));$('size').value=settings.size;$('build').value=settings.build;[...$('coats').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===settings.coat)))}
coats.forEach(([name,base,light,dark,pattern],i)=>{const b=document.createElement('button');b.className='coat';b.title=name;b.setAttribute('aria-label',name);const swatch=document.createElement('span');swatch.className='swatch';b.append(swatch);swatch.style.background=pattern==='plain'?'radial-gradient(circle at 30% 25%,'+light+','+base+','+dark+')':'repeating-linear-gradient(115deg,'+base+' 0 7px,'+dark+' 8px 12px,'+light+' 13px 18px)';b.addEventListener('click',()=>{if(settings.coat===i)return;settings.coat=i;sync();rebuild();save()});$('coats').append(b)});
for(const field of ['size','build'])$(field).addEventListener('input',e=>{settings[field]=Number(e.target.value);save()});$('night').addEventListener('click',()=>{settings.night=!settings.night;sync();save()});$('sound').addEventListener('click',()=>{settings.sound=!settings.sound;if(settings.sound)initAudio();sync();save()});$('full').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else return}catch{}});sync();requestAnimationFrame(frame);
