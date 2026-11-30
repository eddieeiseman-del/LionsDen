// Side-scrolling campus walk. Distance is measured in steps (score × 10).
// Generic, original buildings only: no logos, seals or official marks.
import { easeInOut } from './presentation.mjs';
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mixHex=(a,b,t)=>{const x=hex(a),y=hex(b);return`rgb(${x.map((v,i)=>Math.round(mix(v,y[i],t))).join(',')})`;};
function seed(n){const v=Math.sin(n*127.1+311.7)*43758.5453123;return v-Math.floor(v);}

import { STOPS } from './rules.mjs';
export { STOPS };
const SPREAD=2.5;
const CAPTIONS=[[500,'class starts in 5 minutes'],[1500,'the bus loop rumbles past'],[2500,'shortcut across the lawn'],[3300,'the bell tower chimes'],[4500,'brain freeze incoming'],[5500,'tailgate smoke on the breeze'],[6350,'the trail gets steep'],[6750,'almost to the overlook'],[7000,'the lion’s den — a perfect walk ends here']];
// Sky through the day: morning at the dorms, golden hour by the stadium, sunset on the summit.
const SKY=[[0,'#3f7fcf','#d8e9fb'],[3500,'#3b78c9','#cfe3f7'],[5200,'#4a68ad','#f4d6a6'],[7000,'#283b78','#f29b68']];
const skyAt=d=>{let i=SKY.findIndex(([x])=>x>d);if(i<0)return SKY.at(-1).slice(1);if(!i)return SKY[0].slice(1);const[a,t1,b1]=SKY[i-1],[b,t2,b2]=SKY[i],t=(d-a)/(b-a);return[mixHex(t1,t2,t),mixHex(b1,b2,t)];};

export class Campus {
  constructor(canvas,mascot){
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.mascot=mascot;
    this.phase='intro';this.depth=0;this.target=0;this.walkX=0;this.cameraDepth=0;this.cameraTarget=0;this.active=0;this.targetActive=0;this.time=0;this.particles=[];this.fx=null;
    this.lowPower=false;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.last=0;this.mx=.3;this.my=.7;
    this.sprites={};for(const name of ['lion','lion-gold','books','gradcap','column','glasses','paw']){const img=new Image();img.src='/assets/'+name+'.svg';this.sprites[name]=img;}
    this.resize();this.cameraDepth=this.cameraTarget=this.lead();
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);requestAnimationFrame(t=>this.tick(t));
  }
  layout(){const mobile=this.w<700,rail=this.w>=1200?180:0,bottom=mobile?50:90,height=this.h-bottom;return{mobile,rail,bottom,height,left:rail,width:this.w-rail*2,center:this.w/2-24,ground:Math.round(height*(mobile?.74:.71))};}
  // Pixels per step, and how far ahead of the walker the camera looks.
  // size(): how big buildings are drawn. scale(): screen pixels per step, SPREAD times larger,
  // so each answer carries the walker much farther across campus in the same time.
  size(){return this.w<700?.32:.5;}
  scale(){return this.size()*SPREAD;}
  lead(){return(.5-.34)*this.w/this.scale();}
  sx(d){return this.w/2+(d-this.cameraDepth)*this.scale();}
  groundAt(d,l=this.layout()){const rise=l.mobile?80:110;if(d<=6000)return l.ground;if(d<=7000){const t=(d-6000)/1000;return l.ground-rise*(t*t*(3-2*t));}return l.ground-rise+Math.min(60,(d-7000)*.2);}
  resize(){const ph=this.h,pw=this.w;this.w=this.canvas.clientWidth;this.h=this.canvas.clientHeight;const dpr=Math.min(2,window.devicePixelRatio||1);this.canvas.width=Math.ceil(this.w*dpr);this.canvas.height=Math.ceil(this.h*dpr);this.ctx.setTransform(dpr,0,0,dpr,0,0);this.ctx.imageSmoothingEnabled=true;this.ctx.imageSmoothingQuality='high';
    if(ph&&(ph!==this.h||pw!==this.w)){this.anchor();this.cameraDepth=this.cameraTarget=Math.max(0,this.walkX)+this.lead();this.cameraJob=null;}
    this.draw();}
  anchor(){const l=this.layout(),card=document.getElementById('prompt-card'),cardHeight=card?.offsetHeight||180;this.roundAnchor=Math.max(8,Math.min(l.mobile?150:190,(l.ground-110-cardHeight)/1.4));}
  // `to` is the distance to focus on; the camera keeps the walker left of centre.
  moveCamera(to,duration=2200,ease=easeInOut){const target=Math.max(0,to)+this.lead();this.cameraTarget=target;this.cameraJob={from:this.cameraDepth,to:target,start:performance.now(),duration:this.reduced?1:duration,ease};}
  setPhase(phase){this.phase=phase;this.targetActive=phase==='intro'||phase==='done'?0:1;if(phase==='intro'){this.walkX=0;this.moveCamera(0,700);}}
  setDepth(value){this.target=value;if(!['plunge'].includes(this.phase)){this.depth=value;this.walkX=value;if(this.phase==='landed')this.moveCamera(value,500);}}
  round(depth){this.target=depth;this.depth=depth;this.walkX=depth;this.fx=null;this.roundBase=depth;this.anchor();this.moveCamera(depth,900);}
  drop(oldDepth,result,progress){this.cameraJob=null;const to=oldDepth+result.score*10;this.fx={tier:result.tier,progress,startDepth:oldDepth,resultDepth:to};const eased=result.tier==='plankton'?(1-Math.cos(Math.PI*progress))/2:easeInOut(progress);this.walkX=mix(oldDepth,to,eased);this.cameraDepth=this.walkX+this.lead();this.cameraTarget=to+this.lead();this.depth=result.tier==='krillion'?oldDepth:this.walkX;this.target=to;}
  typeAt(x,y,n=2){if(this.reduced)return;for(let i=0;i<n;i++)this.particles.push({x:x+(Math.random()-.5)*8,y:y+Math.random()*10,vx:(Math.random()-.5)*30,vy:-30-Math.random()*25,life:1,color:Math.random()<.5?'#ffd166':'#eaf2ff',chip:true,r:1+Math.random()*2});}
  burst(color='#9fc4f0',n=30){if(this.reduced)return;const l=this.layout();for(let i=0;i<(this.lowPower?n/3:n);i++)this.particles.push({x:l.center,y:l.height/2-60,vx:(Math.random()-.5)*220,vy:(Math.random()-.5)*240-40,life:1,color});}
  tick(now){const dt=Math.min(.05,(now-this.last)/1000||.016);if(!document.hidden&&(!this.lowPower||now-this.last>=50)){this.dt=dt;this.last=now;this.time+=this.reduced?0:dt;if(this.cameraJob){const job=this.cameraJob,t=clamp((now-job.start)/job.duration,0,1);this.cameraDepth=mix(job.from,job.to,job.ease(t));if(t===1)this.cameraJob=null;}this.active=mix(this.active,this.targetActive,1-Math.exp(-3.6*dt));for(const p of this.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.chip?120:90)*dt;p.life-=dt*.65;}this.particles=this.particles.filter(p=>p.life>0);this.draw();}requestAnimationFrame(t=>this.tick(t));}
  cloud(x,y,scale){const c=this.ctx,puffs=[[3,4.6,2.6],[6.5,3.4,3.4],[10.5,3.6,3.2],[14,4.8,2.4]];c.fillStyle='#d3e6f0';c.beginPath();for(const[a,b,r]of puffs){c.moveTo(x+(a+r)*scale,y+(b+.5)*scale);c.arc(x+a*scale,y+(b+.5)*scale,r*scale,0,Math.PI*2);}c.fill();c.fillStyle='#f4fafd';c.beginPath();for(const[a,b,r]of puffs){c.moveTo(x+(a+r)*scale,y+b*scale);c.arc(x+a*scale,y+b*scale,r*scale,0,Math.PI*2);}c.fill();}
  dust(x,y,r,alpha=.5){const c=this.ctx;c.fillStyle=`rgba(255,240,200,${alpha})`;c.beginPath();c.arc(x,y,Math.max(.8,r/2),0,Math.PI*2);c.fill();}

  // Drawing helpers in "units" (u px each), origin at a building's base centre, y up.
  pen(x,g,u){const c=this.ctx;return{
    R:(x0,y0,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x+x0*u),Math.round(g-(y0+h)*u),Math.ceil(w*u),Math.ceil(h*u));},
    P:(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(x+a*u,g-b*u):c.moveTo(x+a*u,g-b*u));c.closePath();c.fill();},
    C:(cx,cy,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x+cx*u,g-cy*u,r*u,0,Math.PI*2);c.fill();},
  };}
  building(kind,x,g,u){const{R,P,C}=this.pen(x,g,u),t=this.time;
    if(kind==='dorms'){for(const[x0,w,h]of[[-74,62,72],[-8,50,58],[46,30,44]]){R(x0,0,w,h,'#9a5240');R(x0,h,w,3,'#6e3a2e');for(let yy=8;yy<h-6;yy+=11)for(let xx=x0+5;xx<x0+w-6;xx+=10)R(xx,yy,5,6,(seed(xx*3+yy)>.55)?'#ffe9a8':'#cfe0f2');}R(-46,0,10,12,'#4a2a22');}
    if(kind==='hub'){R(-78,0,156,36,'#d9dde6');R(-78,36,156,4,'#8e99ad');for(let i=0;i<13;i++)R(-74+i*12,8,9,22,i%4===0?'#bcd3ee':'#7fa7d6');R(-20,0,40,8,'#5a6f92');R(-90,40,180,3,'#5a6f92');R(-84,0,3,40,'#8e99ad');R(81,0,3,40,'#8e99ad');}
    if(kind==='library'){R(-80,0,160,10,'#c9c1b1');R(-74,10,148,40,'#e3dccc');R(-78,50,156,6,'#b9b09d');R(-70,56,140,4,'#d3cbb9');for(let i=0;i<9;i++){R(-66+i*16,16,9,26,'#5b7398');C(-61.5+i*16,42,4.5,'#5b7398');}R(-14,10,28,4,'#b9b09d');R(-12,0,24,6,'#d3cbb9');}
    if(kind==='oldmain'){const hw=58;R(-hw/2,0,hw,22,'#e9e3d6');R(-hw/2,22,hw,2,'#c8bfae');for(let i=0;i<6;i++)R(-hw/2+4+i*9.6,0,2,19,'#fbf8f1');R(-15,23,30,4,'#d9d1c1');P([[-16,27],[0,33],[16,27]],'#cfc6b4');R(-5,27,10,21,'#ece6da');R(-2.5,39,5,5,'#ffffff');R(-2,39.5,4,4,'#1e407c');R(-.3,41,.6,2,'#ffffff');R(-6,47,12,2,'#cfc6b4');R(-4,49,8,6,'#e4ddce');P([[-4.5,55],[0,61],[4.5,55]],'#9fb3cf');R(-.4,61,.8,3,'#5b6f8f');for(let i=0;i<5;i++)R(-hw/2+6+i*11,3,4,5,'#8ea6c8');R(-34,0,68,1,'#b8ae9b');}
    if(kind==='shrine'){const st='#ddd6c8',sh='#b9b1a2';P([[-14,0],[-10,7],[6,9],[14,4],[15,0]],'#8d8f97');P([[-10,7],[-10,12],[-6,14],[3,14],[5,12],[8,9],[8,7]],st);C(6,16,5,sh);C(7,16,3.6,st);R(3,19,2,2.4,sh);R(8,19,2,2.4,sh);R(8,16,.9,.9,'#4b4f5a');R(9.5,13.5,1.4,1,'#8a8378');R(2,7,6,2,st);R(-13,12,3,1.2,st);R(-14,12,1.6,3,sh);}
    if(kind==='creamery'){R(-30,0,60,26,'#f1ece2');R(-32,26,64,4,'#1e407c');R(-8,0,16,14,'#8ea6c8');for(const xx of[-24,14])R(xx,9,9,9,'#bcd3ee');R(-1,30,2,8,'#6b6f7a');P([[-5,38],[5,38],[0,30]],'#d9a55b');C(0,41,5.5,'#ffffff');C(-1.5,43,2.6,'#9fc4f0');for(let i=0;i<4;i++)R(-44+i*5,0,3,7+(i%2),'#3d4f73');}
    if(kind==='stadium'){const sw=190;P([[-sw/2,0],[-sw/2+10,46],[sw/2-10,46],[sw/2,0]],'#d7e0ee');R(-sw/2+10,46,sw-20,5,'#1e407c');R(-sw/2+14,34,sw-28,2.5,'#aebdd6');R(-sw/2+8,20,sw-16,2.5,'#aebdd6');for(let i=0;i<Math.floor((sw-14)/8);i++)R(-sw/2+8+i*8,0,1.6,11,'#b5c4dc');for(const lx of[-sw/2+16,sw/2-20]){R(lx,51,2.4,30,'#55657f');R(lx-5,80,12,6,'#e7edf6');if(Math.sin(t*2)>.6)R(lx-3,81,8,3,'#fff6c8');}}
    if(kind==='trailhead'){R(-2,0,3,24,'#6b4a2e');R(-16,16,30,10,'#8a6440');R(-14,18,26,6,'#a57c50');for(const[xx,s]of[[-36,1.1],[26,1.3],[44,.9]])this.tree(x+xx*u,g,u*s,true);}
    if(kind==='summit'){P([[-30,0],[-22,8],[-4,12],[14,9],[30,0]],'#6f6a74');P([[-18,8],[-6,11],[8,9],[2,6]],'#8b8590');R(-27,8,2,40,'#d6dbe4');const wave=Math.sin(t*3)*2;P([[-25,48],[-2,44+wave],[-25,38]],'#ffffff');P([[-25,45],[-8,42+wave*.8],[-25,41]],'#1e407c');R(18,8,16,2,'#8a6440');R(19,4,2,4,'#6b4a2e');R(31,4,2,4,'#6b4a2e');}
  }
  tree(x,g,u,pine=false){const c=this.ctx;c.fillStyle='#4a3424';c.fillRect(Math.round(x-1.2*u),Math.round(g-8*u),Math.ceil(2.4*u),Math.ceil(8*u));if(pine){c.fillStyle='#24563a';c.beginPath();c.moveTo(x-8*u,g-6*u);c.lineTo(x,g-26*u);c.lineTo(x+8*u,g-6*u);c.fill();c.fillStyle='#2f6d48';c.beginPath();c.moveTo(x-6*u,g-14*u);c.lineTo(x,g-30*u);c.lineTo(x+6*u,g-14*u);c.fill();return;}c.fillStyle='#2f6b3a';c.beginPath();c.arc(x,g-14*u,8*u,0,Math.PI*2);c.fill();c.fillStyle='#3f8a4a';c.beginPath();c.arc(x-2.5*u,g-16*u,4.8*u,0,Math.PI*2);c.fill();}
  lamp(x,g,u,lit){const c=this.ctx;c.fillStyle='#2c3a55';c.fillRect(Math.round(x-.8*u),Math.round(g-26*u),Math.ceil(1.6*u),Math.ceil(26*u));c.fillRect(Math.round(x-3*u),Math.round(g-28*u),Math.ceil(6*u),Math.ceil(3*u));if(lit){c.fillStyle='#fff1b866';c.beginPath();c.arc(x,g-26*u,6*u,0,Math.PI*2);c.fill();}}
  sign(x,y,text,mobile){const c=this.ctx;c.font=`600 ${mobile?13:16}px 'Barlow Condensed',system-ui,sans-serif`;c.letterSpacing='1px';const w=c.measureText(text).width+(mobile?16:22),h=mobile?20:26;c.fillStyle='#0b2150';c.beginPath();c.roundRect(x-w/2,y-h,w,h,5);c.fill();c.strokeStyle='#ffffffcc';c.lineWidth=1.5;c.stroke();c.fillStyle='#ffffff';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y-h/2+1);c.textBaseline='alphabetic';c.textAlign='left';c.letterSpacing='0px';}

  draw(){
    if(!this.ctx)return;const c=this.ctx,w=this.w,h=this.h,t=this.time,l=this.layout(),k=this.scale(),u=this.size()*4,cam=this.cameraDepth;
    // Sky, sun and clouds.
    const[top,bottom]=skyAt(cam-this.lead()),sky=c.createLinearGradient(0,0,0,l.ground);sky.addColorStop(0,top);sky.addColorStop(1,bottom);c.fillStyle=sky;c.fillRect(0,0,w,h);
    const p=clamp((cam-this.lead())/7000,0,1),sunX=w*(.82-p*.25),sunY=mix(l.ground*.18,l.ground*.62,p*p),sun=l.mobile?34:90;const halo=c.createRadialGradient(sunX+sun/2,sunY+sun/2,sun*.4,sunX+sun/2,sunY+sun/2,sun*1.2);halo.addColorStop(0,p>.75?'#ffc98a88':'#fff9e088');halo.addColorStop(1,'#fff9e000');c.fillStyle=halo;c.fillRect(sunX-sun,sunY-sun,sun*3,sun*3);c.fillStyle=p>.75?'#ffb46b':'#fff3c4';c.beginPath();c.arc(sunX+sun/2,sunY+sun/2,sun/2,0,Math.PI*2);c.fill();
    for(let i=0;i<7;i++){const x=((seed(i+3)*w*1.6-cam*k*.08+t*(3+i))%(w+260)+w+260)%(w+260)-200,y=l.ground*(.08+seed(i+9)*.42);this.cloud(x,y,(l.mobile?3:6)+seed(i)*(l.mobile?3:9));}
    // Distant ridge (parallax), then nearby hills.
    const far=-cam*k*.12;c.fillStyle='#86a8d6';c.beginPath();c.moveTo(0,l.ground);for(let x=0;x<=w+20;x+=20){const wx=x-far;c.lineTo(x,l.ground-(l.mobile?50:90)-Math.sin(wx*.004)*18-Math.sin(wx*.011)*9);}c.lineTo(w,l.ground);c.fill();
    const mtn=w/2+(7000-cam)*this.size()*.35;c.fillStyle='#6e93c4';c.beginPath();c.moveTo(mtn-w*.9,l.ground);c.lineTo(mtn-w*.2,l.ground-(l.mobile?110:190));c.lineTo(mtn,l.ground-(l.mobile?135:230));c.lineTo(mtn+w*.25,l.ground-(l.mobile?95:160));c.lineTo(mtn+w*.9,l.ground);c.fill();
    const mid=-cam*k*.5;for(let i=-2;i<Math.ceil(w/90)+3;i++){const base=Math.floor(-mid/90)+i,x=base*90+mid+seed(base)*40;c.fillStyle='#4f8a55';c.beginPath();c.arc(x,l.ground-4,(l.mobile?16:26)+seed(base+5)*14,Math.PI,0);c.fill();}
    // Ground (rises up Mount Nittany at the end of the route).
    c.fillStyle='#3f7d3a';c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+8;x+=8)c.lineTo(x,this.groundAt(cam+(x-w/2)/k,l));c.lineTo(w,h);c.fill();
    c.fillStyle='#bfc6cf';c.beginPath();for(let x=0;x<=w+8;x+=8)c.lineTo(x,this.groundAt(cam+(x-w/2)/k,l)+6);for(let x=w+8;x>=0;x-=8)c.lineTo(x,this.groundAt(cam+(x-w/2)/k,l)+(l.mobile?14:18));c.fill();
    c.fillStyle='#5a9a4a';for(let x=0;x<=w;x+=6){const gy=this.groundAt(cam+(x-w/2)/k,l);c.fillRect(x,gy-2-((x*7)%5===0?2:0),3,4);}
    // Trees and lamps along the walk, kept clear of buildings.
    const from=cam-(w/2+120)/k,to=cam+(w/2+120)/k;
    const gap=125/SPREAD;for(let d=Math.floor(from/gap)*gap;d<to;d+=gap){if(STOPS.some(s=>Math.abs(s.at-d)<(s.kind==='stadium'?330:s.kind==='shrine'?60:230)/SPREAD))continue;const x=this.sx(d+seed(d)*40/SPREAD),g=this.groundAt(d,l);if(d>6000)this.tree(x,g,u*(.9+seed(d+1)*.4),true);else if(Math.round(d/gap)%3===0)this.lamp(x,g,u,(cam-this.lead())>5000);else this.tree(x,g,u*(.8+seed(d+2)*.5));}
    // Landmarks and their signs.
    for(const s of STOPS){const x=this.sx(s.at);if(x<-w*.6||x>w*1.6)continue;const g=this.groundAt(s.at,l);this.building(s.kind,x,g,u);}
    for(const s of STOPS){const x=this.sx(s.at);if(x<-200||x>w+200)continue;this.sign(x,this.groundAt(s.at,l)+(l.mobile?36:46),s.name.toUpperCase(),l.mobile);}
    // Step markers along the path.
    c.font=`500 ${l.mobile?11:13}px 'Barlow Condensed',system-ui,sans-serif`;c.textAlign='center';for(let d=Math.ceil(from/500)*500;d<to;d+=500){if(d<0||d%1000===0||STOPS.some(s=>Math.abs(s.at-d)<90))continue;const x=this.sx(d),g=this.groundAt(d,l);c.fillStyle='#ffffff99';c.fillRect(Math.round(x)-1,g+4,2,l.mobile?8:10);c.fillStyle='#ffffffb3';c.fillText(d.toLocaleString('en-US'),x,g+(l.mobile?26:32));}c.textAlign='left';
    // Captions appear while walking.
    if(this.phase==='plunge'){c.font=`italic 600 ${l.mobile?15:19}px 'Barlow Condensed',system-ui,sans-serif`;c.textAlign='center';for(const[d,text]of CAPTIONS){const x=this.sx(d);if(x<40||x>w-40)continue;c.fillStyle='#0b2150cc';c.fillText(text,x,this.groundAt(d,l)-(l.mobile?118:190));}c.textAlign='left';}
    // Lower fade so the answer box stays readable.
    const fadeTop=this.phase==='intro'?(document.getElementById('intro')?.offsetTop||l.height-190)-14:l.height-85,fade=c.createLinearGradient(0,fadeTop,0,this.phase==='intro'?fadeTop+85:l.height+40);fade.addColorStop(0,'#04143300');fade.addColorStop(.35,'#041433de');fade.addColorStop(1,'#041433');c.fillStyle=fade;c.fillRect(0,fadeTop,w,h-fadeTop);
    if(this.fx&&(this.phase==='plunge'||this.phase==='landed'&&this.fx.tier==='krillion'))this.drawEffect(l);
    for(const q of this.particles){c.globalAlpha=q.life;c.fillStyle=q.color;c.fillRect(q.x,q.y,q.chip?Math.ceil(q.r||2):3,q.chip?Math.ceil(q.r||2):4);}c.globalAlpha=1;
    // Position DOM overlays.
    const hero=document.getElementById('hero');if(hero){hero.style.top=Math.max(24,l.ground-(l.mobile?470:400))+'px';hero.style.opacity=this.phase==='intro'?'1':'0';}
    const card=document.getElementById('prompt-card');if(card&&['preview','answering','plunge'].includes(this.phase))card.style.top=(this.roundAnchor??120)+'px';
    const landing=document.getElementById('landing');if(landing&&this.phase==='landed')landing.style.top=Math.max(64,this.groundAt(this.walkX,l)-(l.mobile?96:120)-landing.offsetHeight)+'px';
    // The buddy walks the route.
    const size=this.phase==='landed'&&this.fx?.tier==='krillion'?(l.mobile?66:80):64,moving=this.phase==='plunge'||this.cameraJob;
    const target=this.phase==='done'?{x:l.left+l.width*.82,y:l.height*.16}:{x:this.sx(this.walkX),y:this.groundAt(this.walkX,l)-size/2-2-(moving?Math.abs(Math.sin(t*12))*6:0)};
    const follow=this.phase==='done'?1-Math.exp(-2.6*(this.dt||.016)):1;this.mx=mix(this.mx*w,target.x,follow)/w;this.my=mix(this.my*h,target.y,follow)/h;
    this.mascot.style.width=size+'px';this.mascot.style.height=size+'px';this.mascot.style.left=(this.mx*w-size/2)+'px';this.mascot.style.top=(this.my*h-size/2)+'px';this.mascot.style.transform=this.phase==='plunge'?`rotate(${Math.sin(t*12)*6}deg)`:'none';
  }
  drawEffect(l){const c=this.ctx,t=this.time,p=this.fx.progress,x=l.center,landed=this.phase==='landed',y=l.height/2-60,tier=this.fx.tier,scatter=landed?clamp((performance.now()-(this.goldLandAt||performance.now())-1000)/1500,0,1):0;
    if(tier==='deepcut'){const g=c.createRadialGradient(x,y,66,x,y,330);g.addColorStop(0,'#1a103000');g.addColorStop(.55,'#1a103088');g.addColorStop(1,'#1a1030d0');c.fillStyle=g;c.fillRect(0,0,this.w,this.h);}
    if(tier==='rare'){for(let i=0;i<9;i++){const xx=x+Math.sin(i*4+t)*55,yy=y+Math.cos(i*3+t)*35,r=30+seed(i)*50;const g=c.createRadialGradient(xx,yy,0,xx,yy,r);g.addColorStop(0,'#bff1ff66');g.addColorStop(1,'#bff1ff00');c.fillStyle=g;c.fillRect(xx-r,yy-r,r*2,r*2);}}
    if(tier==='tooclever'&&this.sprites.glasses.complete){for(let i=0;i<11;i++){const direction=i%2?1:-1,progress=clamp(p*2-i*.07,0,1),xx=mix(direction>0?-70:this.w+70,direction>0?this.w+70:-70,progress),yy=l.height*.42+(seed(i+8)-.5)*260;c.save();c.translate(xx,yy);c.scale(-direction,1);c.rotate(Math.sin(t+i)*.2);c.drawImage(this.sprites.glasses,-27,-27,54,54);c.restore();}}
    if(!landed){const glow=c.createRadialGradient(x,y-32,6,x,y-32,80);glow.addColorStop(0,'#ffffff30');glow.addColorStop(1,'#ffffff00');c.fillStyle=glow;c.fillRect(x-80,y-112,160,160);}
    if(tier==='schooler'&&this.sprites.books.complete){for(const[dx,dy]of[[-64,-26],[-88,10],[64,-18],[88,18],[-40,34],[44,38]]){c.save();c.translate(x+dx,y+dy+Math.sin(t*4+dx)*6);c.scale(dx>0?-1:1,1);c.drawImage(this.sprites.books,-16,-16,32,32);c.restore();}}
    const sprite=tier==='krillion'?this.sprites.paw:null;
    if(sprite?.complete){for(let i=0;i<18;i++){const angle=t*(i%2?1:-1)+i*2.4,r=(30+seed(i)*48)*(landed?.62:1)*(1+scatter*7),xx=x+Math.cos(angle)*r*1.12,yy=y+Math.sin(angle)*r*.62,size=15+seed(i+3)*13;c.save();c.globalAlpha=Math.max(0,.92-scatter*1.15);c.translate(xx,yy);c.drawImage(sprite,-size/2,-size/2,size,size);c.restore();}}
    for(let i=0;i<(landed?24:18);i++){const yy=y-((seed(i+62)*180+t*(landed?38:24))%180),xx=x+Math.sin(i*3+t)*30;this.dust(xx,yy,1.5+seed(i)*3,landed?.35:.5);}
  }
}
