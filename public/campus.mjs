import { easeInOut, easeOut } from './presentation.mjs';
import { Underground } from './underground.mjs';
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// Ground colour by depth (ft): topsoil -> clay -> limestone -> navy bedrock.
const stops=[[0,[78,56,38]],[60,[92,66,44]],[160,[70,58,60]],[350,[44,52,80]],[800,[28,38,72]],[1400,[18,28,58]],[2600,[11,18,42]],[5200,[6,11,28]]];
function colorAt(depth){let i=stops.findIndex(([d])=>d>depth);if(i<0)return stops.at(-1)[1];if(!i)return stops[0][1];const[a,c]=stops[i-1],[b,k]=stops[i];return c.map((n,j)=>Math.round(mix(n,k[j],(depth-a)/(b-a))));}
const landmarks=[[20,'below the sidewalk chalk','L'],[60,'tree roots give up about here','R'],[120,'the steam tunnels hiss','L'],[200,'deeper than any campus basement','R'],[300,'THE LIMESTONE','L'],[385,'central PA is riddled with caves','R'],[535,'this rock was once a seafloor','L'],[660,'trilobites — PA\'s state fossil — lived here','R'],[800,'groundwater drips through the cracks','L'],[1040,'THE CAVERNS','L'],[1240,'stalactites hold tight to the ceiling','R'],[1550,'stalagmites might make it up','L'],[1850,'no signal. no wi-fi. no problem','R'],[2150,'quieter than the stacks during finals','L'],[2500,'the rock is warmer down here','R'],[3000,'THE BEDROCK','L'],[3800,'these rocks predate the mountains above','R'],[4400,'crystals glitter in the dark','L'],[4900,'half a billion years of stone','R'],[5500,'you have out-dug every exam you will ever take','L'],[6000,'THE LION\'S DEN','R'],[6500,'something down here is purring','L'],[7000,'the den floor — a perfect dig ends here','R']];
function seed(n){const v=Math.sin(n*127.1+311.7)*43758.5453123;return v-Math.floor(v);}
export class Campus {
  constructor(canvas,mascot){
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.mascot=mascot;
    this.scenery=new Underground();this.phase='intro';this.depth=0;this.target=0;this.cameraDepth=-45;this.cameraTarget=-45;this.active=0;this.targetActive=0;this.time=0;this.particles=[];this.fx=null;
    this.lowPower=false;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.last=0;this.mx=.72;this.my=.66;
    this.sprites={};for(const name of ['lion','lion-gold','books','gradcap','column','glasses','paw']){const img=new Image();img.src='/assets/'+name+'.svg';this.sprites[name]=img;}
    this.resize();this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);requestAnimationFrame(t=>this.tick(t));
  }
  layout(){const mobile=this.w<700,rail=this.w>=1200?180:0,bottom=mobile?50:90;return{mobile,rail,bottom,height:this.h-bottom,left:rail,width:this.w-rail*2,center:this.w/2-24};}
  resize(){const previousHeight=this.h,previousWidth=this.w;this.w=this.canvas.clientWidth;this.h=this.canvas.clientHeight;this.canvas.width=Math.ceil(this.w/2);this.canvas.height=Math.ceil(this.h/2);this.ctx.setTransform(.5,0,0,.5,0,0);this.ctx.imageSmoothingEnabled=false;
    if(previousHeight&&(previousHeight!==this.h||previousWidth!==this.w)&&['preview','answering'].includes(this.phase)){const l=this.layout(),cardHeight=document.getElementById('prompt-card')?.offsetHeight||180,dockTop=l.height-80;this.roundAnchor=Math.max(8,Math.min(l.mobile?175:210,(dockTop-cardHeight)/2));this.cameraDepth=this.cameraTarget=(this.roundBase||0)+(l.height/2-this.roundAnchor)/2;this.cameraJob=null;}
    this.draw();}
  moveCamera(to,duration=2200,ease=easeInOut){this.cameraTarget=to;this.cameraJob={from:this.cameraDepth,to,start:performance.now(),duration:this.reduced?1:duration,ease};}
  setPhase(phase){this.phase=phase;this.targetActive=phase==='intro'||phase==='done'?0:1;if(phase==='intro')this.moveCamera(-45,700);}
  setDepth(value){this.target=value;if(!['plunge','surface'].includes(this.phase)){this.depth=value;if(this.phase==='landed')this.moveCamera(value+30,500);}}
  round(depth){this.target=depth;this.depth=depth;this.fx=null;this.roundBase=depth;const l=this.layout(),card=document.getElementById('prompt-card'),dockTop=l.height-80,cardHeight=card?.offsetHeight||180;this.roundAnchor=Math.max(8,Math.min(l.mobile?175:210,(dockTop-cardHeight)/2));this.moveCamera(depth+(l.height/2-this.roundAnchor)/2,2200);}
  drop(oldDepth,result,progress){this.cameraJob=null;this.fx={tier:result.tier,progress,startDepth:oldDepth,resultDepth:oldDepth+result.score*10};const eased=result.tier==='plankton'?(1-Math.cos(Math.PI*progress))/2:easeInOut(progress);this.cameraDepth=mix(oldDepth+120,oldDepth+result.score*10+30,eased);this.cameraTarget=oldDepth+result.score*10+30;this.depth=result.tier==='krillion'?oldDepth:mix(oldDepth,oldDepth+result.score*10,eased);this.target=oldDepth+result.score*10;}
  typeAt(x,y,n=2){if(this.reduced)return;for(let i=0;i<n;i++)this.particles.push({x:x+(Math.random()-.5)*8,y:y+Math.random()*10,vx:(Math.random()-.5)*30,vy:-30-Math.random()*25,life:1,color:Math.random()<.5?'#d9c3a0':'#eaf2ff',chip:true,r:1+Math.random()*2});}
  burst(color='#9fc4f0',n=30){if(this.reduced)return;const l=this.layout();for(let i=0;i<(this.lowPower?n/3:n);i++)this.particles.push({x:l.center,y:l.height/2-60,vx:(Math.random()-.5)*220,vy:(Math.random()-.5)*240-40,life:1,color});}
  tick(now){const dt=Math.min(.05,(now-this.last)/1000||.016);if(!document.hidden&&(!this.lowPower||now-this.last>=50)){this.dt=dt;this.last=now;this.time+=this.reduced?0:dt;if(this.cameraJob){const job=this.cameraJob,t=clamp((now-job.start)/job.duration,0,1);this.cameraDepth=mix(job.from,job.to,job.ease(t));if(t===1)this.cameraJob=null;}this.active=mix(this.active,this.targetActive,1-Math.exp(-3.6*dt));for(const p of this.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.chip?120:90)*dt;p.life-=dt*.65;}this.particles=this.particles.filter(p=>p.life>0);this.draw();}requestAnimationFrame(t=>this.tick(t));}
  cloud(x,y,scale){const c=this.ctx;const blocks=[[0,4,5,2],[2,3,7,3],[4,1,5,5],[6,0,4,5],[9,2,4,4],[12,3,5,2],[15,4,5,1],[1,5,6,1],[8,5,5,1]];c.fillStyle='#eaf6fa';for(const[a,b,w,h]of blocks)c.fillRect(Math.round(x+a*scale),Math.round(y+b*scale),w*scale,h*scale);c.fillStyle='#c8e0e8';for(const[a,b,w,h]of [[1,5,4,1],[5,4,2,1],[8,5,4,1],[13,4,3,1]])c.fillRect(x+a*scale,y+b*scale,w*scale,h*scale);}
  // Generic campus skyline, drawn in a 288-unit-wide space scaled to the screen. Original shapes only.
  skyline(ground,s,mobile){const c=this.ctx,w=this.w;
    // Distant ridge
    c.fillStyle='#7fa6d6';c.beginPath();c.moveTo(0,ground);for(const[x,y]of[[0,-26],[30,-34],[70,-44],[110,-60],[150,-76],[172,-82],[196,-74],[230,-58],[262,-46],[288,-40]])c.lineTo(x*w/288,ground+y*s);c.lineTo(w,ground);c.closePath();c.fill();
    c.fillStyle='#6b93c6';c.beginPath();c.moveTo(120*w/288,ground);for(const[x,y]of[[150,-70],[172,-82],[186,-70],[206,-56],[240,-40]])c.lineTo(x*w/288,ground+y*s);c.lineTo(240*w/288,ground);c.closePath();c.fill();
    const r=(x,y,ww,hh,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.ceil(ww),Math.ceil(hh));};
    // Trees
    const tree=(x,size)=>{r(x-1*s,ground-6*s*size,2*s,6*s*size,'#3d2a1c');c.fillStyle='#2f6b3a';c.beginPath();c.arc(x,ground-9*s*size,6*s*size,0,Math.PI*2);c.fill();c.fillStyle='#3f8a4a';c.beginPath();c.arc(x-1.5*s*size,ground-10.5*s*size,3.6*s*size,0,Math.PI*2);c.fill();};
    // Bell-tower hall: columned portico + central clock tower (generic).
    const hx=(mobile?62:60)*w/288,hw=58*s,base=ground;
    r(hx-hw/2,base-22*s,hw,22*s,'#e9e3d6');r(hx-hw/2,base-23*s,hw,2*s,'#c8bfae');
    for(let i=0;i<6;i++)r(hx-hw/2+4*s+i*9.6*s,base-19*s,2*s,19*s,'#fbf8f1');
    r(hx-15*s,base-27*s,30*s,4*s,'#d9d1c1');c.fillStyle='#cfc6b4';c.beginPath();c.moveTo(hx-16*s,base-27*s);c.lineTo(hx,base-33*s);c.lineTo(hx+16*s,base-27*s);c.fill();
    r(hx-5*s,base-48*s,10*s,21*s,'#ece6da');r(hx-2.5*s,base-44*s,5*s,5*s,'#ffffff');r(hx-2*s,base-43.5*s,4*s,4*s,'#1e407c');r(hx-.3*s,base-43*s,.6*s,2*s,'#ffffff');
    r(hx-6*s,base-49*s,12*s,2*s,'#cfc6b4');r(hx-4*s,base-55*s,8*s,6*s,'#e4ddce');c.fillStyle='#9fb3cf';c.beginPath();c.moveTo(hx-4.5*s,base-55*s);c.lineTo(hx,base-61*s);c.lineTo(hx+4.5*s,base-55*s);c.fill();r(hx-.4*s,base-64*s,.8*s,3*s,'#5b6f8f');
    for(let i=0;i<5;i++)r(hx-hw/2+6*s+i*11*s,base-8*s,4*s,5*s,'#8ea6c8');
    // Big stadium bowl with light towers.
    const sx=(mobile?222:214)*w/288,sw=(mobile?84:96)*s;
    c.fillStyle='#d7e0ee';c.beginPath();c.moveTo(sx-sw/2,ground);c.lineTo(sx-sw/2+6*s,ground-24*s);c.lineTo(sx+sw/2-6*s,ground-24*s);c.lineTo(sx+sw/2,ground);c.fill();
    r(sx-sw/2+6*s,ground-26*s,sw-12*s,3*s,'#1e407c');r(sx-sw/2+8*s,ground-20*s,sw-16*s,1.5*s,'#aebdd6');r(sx-sw/2+4*s,ground-12*s,sw-8*s,1.5*s,'#aebdd6');
    for(let i=0;i<Math.floor(sw/(5*s));i++)r(sx-sw/2+5*s+i*5*s,ground-6*s,1*s,6*s,'#b5c4dc');
    for(const lx of[sx-sw/2+10*s,sx+sw/2-12*s]){r(lx,ground-42*s,1.4*s,18*s,'#55657f');r(lx-3*s,ground-46*s,8*s,4*s,'#e7edf6');if(Math.sin(this.time*2)>.6)r(lx-2*s,ground-45*s,6*s,2*s,'#fff6c8');}
    // Lion-on-a-rock statue (generic crouching cat silhouette).
    const lx=(mobile?132:124)*w/288;
    c.fillStyle='#8d8f97';c.beginPath();c.moveTo(lx-14*s,ground);c.lineTo(lx-10*s,ground-7*s);c.lineTo(lx+6*s,ground-9*s);c.lineTo(lx+14*s,ground-4*s);c.lineTo(lx+15*s,ground);c.fill();
    const st='#ddd6c8',sh='#b9b1a2';c.fillStyle=st;c.beginPath();c.moveTo(lx-10*s,ground-7*s);c.lineTo(lx-10*s,ground-12*s);c.lineTo(lx-6*s,ground-14*s);c.lineTo(lx+3*s,ground-14*s);c.lineTo(lx+5*s,ground-12*s);c.lineTo(lx+8*s,ground-9*s);c.lineTo(lx+8*s,ground-7*s);c.fill();
    c.fillStyle=sh;c.beginPath();c.arc(lx+6*s,ground-16*s,5*s,0,Math.PI*2);c.fill();c.fillStyle=st;c.beginPath();c.arc(lx+7*s,ground-16*s,3.6*s,0,Math.PI*2);c.fill();r(lx+3*s,ground-21*s,2*s,2.4*s,sh);r(lx+8*s,ground-21*s,2*s,2.4*s,sh);
    r(lx+8*s,ground-17*s,.9*s,.9*s,'#4b4f5a');r(lx+9.5*s,ground-14.5*s,1.4*s,1*s,'#8a8378');r(lx+2*s,ground-9*s,6*s,2*s,st);r(lx-13*s,ground-13*s,3*s,1.2*s,st);r(lx-14*s,ground-15*s,1.6*s,3*s,sh);
    // Creamery-style cone sign on a small building (desktop).
    if(!mobile){const cx=168*w/288;r(cx-11*s,ground-14*s,22*s,14*s,'#f1ece2');r(cx-12*s,ground-15*s,24*s,2*s,'#1e407c');r(cx-3*s,ground-8*s,6*s,8*s,'#8ea6c8');
      c.fillStyle='#d9a55b';c.beginPath();c.moveTo(cx-3*s,ground-20*s);c.lineTo(cx+3*s,ground-20*s);c.lineTo(cx,ground-14*s);c.fill();c.fillStyle='#ffffff';c.beginPath();c.arc(cx,ground-21.5*s,3.4*s,0,Math.PI*2);c.fill();c.fillStyle='#9fc4f0';c.beginPath();c.arc(cx-1*s,ground-23*s,1.6*s,0,Math.PI*2);c.fill();}
    for(const[x,sz]of mobile?[[18,1],[104,.8],[160,1.1],[276,.9]]:[[12,1.1],[100,.9],[146,1],[186,.8],[268,1.1],[282,.8]])tree(x*w/288,sz);
  }
  dust(x,y,r,alpha=.5){const c=this.ctx;c.fillStyle=`rgba(226,214,190,${alpha})`;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(r)),Math.max(1,Math.round(r)));}
  draw(){
    if(!this.ctx)return;const c=this.ctx,w=this.w,h=this.h,t=this.time,l=this.layout(),sea=l.height/2-this.cameraDepth*2,worldY=d=>l.height/2+(d-this.cameraDepth)*2;
    c.fillStyle='#041433';c.fillRect(0,0,w,h);
    if(sea>0){const sky=c.createLinearGradient(0,sea-620,0,sea);sky.addColorStop(0,'#3f7fcf');sky.addColorStop(.6,'#7fb2ea');sky.addColorStop(1,'#d8e9fb');c.fillStyle=sky;c.fillRect(0,0,w,sea+8);
      if(l.mobile){const sunX=w*.79,sunY=sea-151;c.fillStyle='#fff3c4';c.fillRect(sunX,sunY,38,38);c.fillStyle='#fff9e0';c.fillRect(sunX-4,sunY+8,46,22);this.cloud(40,sea-147,6.5);this.cloud(210,sea-140,3.5);this.cloud(142,sea-105,4);this.cloud(-25,sea-100,3);this.cloud(335,sea-110,5);}
      else{const sy=sea-600,sunX=w*.84,sunY=sy+80;c.fillStyle='#fff3c4';c.fillRect(sunX,sunY,128,128);c.fillStyle='#fff9e0';c.fillRect(sunX-8,sunY+12,144,104);this.cloud(w*.1,sy+20,24);this.cloud(w*.54,sy+40,13);this.cloud(w*.36,sy+205,17);this.cloud(-120,sy+215,12);this.cloud(w*.85,sy+230,16);}
      this.skyline(sea,Math.min(w/288,l.mobile?1.35:3.2),l.mobile);
    }
    for(let y=Math.max(0,Math.floor(sea)-3);y<h;y+=6){const d=Math.max(0,this.cameraDepth+(y-l.height/2)/2);const color=colorAt(d);c.fillStyle=`rgb(${color.join(',')})`;c.fillRect(0,y,w,7);}
    if(sea>-20&&sea<h+10){c.fillStyle='#3f7d3a';c.fillRect(0,sea,w,10);c.fillStyle='#5a9a4a';for(let x=0;x<=w;x+=6)c.fillRect(x,sea-2-((x*7)%5===0?2:0),3,4);c.fillStyle='#2c5a2a';c.fillRect(0,sea+10,w,3);
      for(let i=0;i<40;i++){const x=seed(i+501)*w,yy=sea+16+seed(i+77)*60;c.fillStyle=i%3?'#6b4c33':'#8a6a4d';c.fillRect(x,yy,2+seed(i)*4,2+seed(i+3)*3);}}
    this.scenery.draw(c,w,h,worldY);
    for(let i=0;i<(this.lowPower?65:220);i++){const x=seed(i+91)*w,yy=((seed(i+331)*h+t*(1+seed(i)*4)+this.cameraDepth*.35)%h+h)%h;if(yy<sea+14)continue;c.fillStyle=`rgba(226,214,190,${.06+seed(i+2)*.2})`;c.fillRect(x,yy,seed(i+20)>.8?2:1,seed(i+20)>.8?2:1);}
    for(let i=0;i<(l.mobile?18:34);i++){const d=this.cameraDepth+(seed(i+7)-.5)*500,yy=worldY(d);if(yy<sea+20||yy<-20||yy>h+20)continue;const x=seed(i+32)*w,sz=2+seed(i+40)*5;c.fillStyle=d>300?'#2a3658':'#5a4030';c.fillRect(x,yy,sz*1.6,sz);c.fillStyle=d>300?'#3b4a72':'#7a5a42';c.fillRect(x,yy,sz*1.6,1);}
    this.depthLife(worldY,l);
    if(this.cameraDepth>3200){const floorY=worldY(7000);c.fillStyle='#1a1430';c.beginPath();c.moveTo(0,floorY);for(let x=0;x<=w+20;x+=12)c.lineTo(x,floorY+Math.sin(x*.014)*30+Math.sin(x*.045)*9);c.lineTo(w,h);c.lineTo(0,h);c.fill();}
    const rulerX=w-l.rail-14;c.lineWidth=1.5;c.strokeStyle='#9fb2cf8c';c.fillStyle='#9fb2cfe6';c.font='13px VT323';c.textAlign='right';c.beginPath();c.moveTo(rulerX,Math.max(0,sea));c.lineTo(rulerX,l.height);c.stroke();
    const minD=Math.max(0,Math.floor((this.cameraDepth-l.height/4)/10)*10),maxD=this.cameraDepth+l.height/4;
    for(let d=minD;d<=maxD;d+=10){const yy=worldY(d);if(yy<0||yy>l.height)continue;const size=d%100===0?16:d%50===0?10:5;c.beginPath();c.moveTo(rulerX-size,yy);c.lineTo(rulerX,yy);c.stroke();if(d%100===0&&(!this.roundIndex||Math.abs(yy-worldY(this.target))>14))c.fillText(d===0?'0 ft':`-${d.toLocaleString()} ft`,rulerX-size-5,yy+4);}
    if(this.roundIndex){const yy=worldY(this.target);if(yy>0&&yy<l.height){c.fillStyle='#ffffff';c.beginPath();c.moveTo(rulerX+4,yy);c.lineTo(rulerX+12,yy-5);c.lineTo(rulerX+12,yy+5);c.fill();c.strokeStyle='#ffffff';c.beginPath();c.moveTo(rulerX-20,yy);c.lineTo(rulerX+4,yy);c.stroke();c.fillText('YOU',rulerX-24,yy+4);}}
    c.font=`${l.mobile?13:17}px VT323`;c.fillStyle=this.phase==='plunge'?'#b9c8e0d9':'#b9c8e01a';for(const[d,text,side]of landmarks){const yy=worldY(d);if(yy<90||yy>l.height-100)continue;if(['intro','done'].includes(this.phase))continue;c.textAlign=side==='L'?'left':'right';c.fillText(side==='L'?`── ${text}`:`${text} ──`,side==='L'?l.left+l.width*.05:w-l.rail-96,yy);}
    c.textAlign='left';
    if(this.fx&&(this.phase==='plunge'||this.phase==='landed'&&this.fx.tier==='krillion'))this.drawEffect(l);
    for(const p of this.particles){c.globalAlpha=p.life;c.fillStyle=p.color;c.fillRect(p.x,p.y,p.chip?Math.ceil(p.r||2):3,p.chip?Math.ceil(p.r||2):4);}c.globalAlpha=1;
    const introTop=document.getElementById('intro')?.offsetTop||l.height-190,fadeTop=this.phase==='intro'?introTop-14:l.height-85,fade=c.createLinearGradient(0,fadeTop,0,this.phase==='intro'?fadeTop+85:l.height+40);fade.addColorStop(0,'#04143300');fade.addColorStop(.35,'#041433de');fade.addColorStop(1,'#041433');c.fillStyle=fade;c.fillRect(0,fadeTop,w,h-fadeTop);
    for(let i=0;i<(this.lowPower?3:10);i++){const x=seed(i+741)*w+Math.sin(t*.3+i)*10,yy=((t*14+seed(i+94)*h)%(h*.9));if(yy>sea+20)this.dust(x,yy,1+i%3,.32);}
    const hero=document.getElementById('hero');if(hero){hero.style.top=(sea-336)+'px';hero.style.opacity=this.phase==='intro'?'1':this.phase==='preview'?String(clamp((sea-175)/360,0,1)):'0';}
    if(['preview','answering','plunge'].includes(this.phase)){const card=document.getElementById('prompt-card');if(card)card.style.top=worldY(this.roundBase||0)+'px';}
    if(this.phase==='plunge')document.querySelectorAll('.tier-line').forEach(line=>line.style.top=worldY((this.fx?.startDepth||0)+Number(line.dataset.score)*10)+'px');
    const landing=document.getElementById('landing');if(landing&&this.phase==='landed')landing.style.top=(worldY(this.target)-124)+'px';
    const target=this.phase==='intro'?{x:l.left+l.width*.72,y:sea+105}:this.phase==='done'?{x:l.left+l.width*.82,y:l.height*.16}:this.phase==='landed'&&this.fx?.tier==='krillion'?{x:l.center,y:worldY(this.target)-80}:this.phase==='landed'?{x:l.left+l.width*.16,y:l.height*.28}:this.phase==='plunge'?{x:Math.min(l.center+95,w-l.rail-44),y:l.height/2-74}:{x:l.left+48,y:l.height-168};
    const follow=1-Math.exp(-2.6*(this.dt||.016));this.mx=mix(this.mx*w,target.x,follow)/w;this.my=mix(this.my*h,target.y,follow)/h;const mascotSize=this.phase==='landed'&&this.fx?.tier==='krillion'?(l.mobile?66:88):64;this.mascot.style.width=mascotSize+'px';this.mascot.style.height=mascotSize+'px';this.mascot.style.left=(this.mx*w-mascotSize/2)+'px';this.mascot.style.top=(this.my*h-mascotSize/2)+'px';this.mascot.style.transform='none';
  }
  depthLife(worldY,l){const c=this.ctx,t=this.time,w=this.w;
    // Steam pipes near the top.
    const pipeY=worldY(130);if(pipeY>-40&&pipeY<this.h+40){c.fillStyle='#5c6478';c.fillRect(0,pipeY,w,10);c.fillStyle='#7b8499';c.fillRect(0,pipeY+1,w,2);for(let x=40;x<w;x+=160){c.fillStyle='#454c5e';c.fillRect(x,pipeY-2,8,14);}for(let i=0;i<5;i++){const x=(i*211+40)%w,yy=pipeY-6-((t*20+i*13)%30);c.fillStyle=`rgba(235,242,255,${.25-((t*20+i*13)%30)/140})`;c.fillRect(x,yy,6,4);}}
    // Water drips in the caverns.
    const y=worldY(800);if(y>-100&&y<this.h+100)for(let i=0;i<22;i++){c.fillStyle=`rgba(159,196,240,${.22+.18*Math.sin(t*3+i)})`;c.fillRect(w*(.12+i*.034),y+((t*30+i*17)%44),2,3);}
    // Bats' eyes in the dark.
    const eyeY=worldY(1300);if(eyeY>-100&&eyeY<this.h+100)for(let i=0;i<6;i++){const x=w*(.1+i*.16)+Math.sin(t*.5+i)*6,yy=eyeY+i%3*22;const blink=Math.sin(t*1.7+i*2)>-.9;if(blink){c.fillStyle='#ffe28a';c.fillRect(x,yy,2,2);c.fillRect(x+5,yy,2,2);}}
    // A big fossil trilobite in the rock.
    const fy=worldY(3800);if(fy>-160&&fy<this.h+160){c.save();c.translate(w*.5,fy);c.fillStyle='#1d2a4c';c.beginPath();c.ellipse(0,0,46,30,0,0,Math.PI*2);c.fill();c.fillStyle='#2b3c66';for(let i=-3;i<=3;i++)c.fillRect(-36+Math.abs(i)*3,i*7-2,72-Math.abs(i)*6,3);c.fillStyle='#24345a';c.fillRect(-6,-28,12,56);c.restore();}
    // Crystals glinting deep down.
    const sparkY=worldY(4400);if(sparkY>-80&&sparkY<this.h+80)for(let i=0;i<8;i++){c.fillStyle=`rgba(${i%2?'255,209,102':'159,196,240'},${.2+.25*Math.sin(t*4+i*3)})`;const x=w*(.05+i*.13),yy=sparkY+i%3*14;c.beginPath();c.moveTo(x,yy-6);c.lineTo(x+3,yy);c.lineTo(x,yy+6);c.lineTo(x-3,yy);c.fill();}
  }
  drawEffect(l){const c=this.ctx,t=this.time,p=this.fx.progress,x=l.center,landed=this.phase==='landed',y=landed?l.height/2-60:l.height/2-60,tier=this.fx.tier,scatter=landed?clamp((performance.now()-(this.goldLandAt||performance.now())-1000)/1500,0,1):0;if(tier==='deepcut'){const g=c.createRadialGradient(x,y,66,x,y,330);g.addColorStop(0,'#02040a00');g.addColorStop(.55,'#02040ab8');g.addColorStop(1,'#02040af5');c.fillStyle=g;c.fillRect(0,0,this.w,this.h);}
    if(tier==='rare'){for(let i=0;i<9;i++){const xx=x+Math.sin(i*4+t)*55,yy=y+Math.cos(i*3+t)*35,r=30+seed(i)*50;const g=c.createRadialGradient(xx,yy,0,xx,yy,r);g.addColorStop(0,'#dbe8ff55');g.addColorStop(1,'#dbe8ff00');c.fillStyle=g;c.fillRect(xx-r,yy-r,r*2,r*2);}}
    if(tier==='tooclever'&&this.sprites.glasses.complete){for(let i=0;i<11;i++){const direction=i%2?1:-1,progress=clamp(p*2-i*.07,0,1),xx=mix(direction>0?-70:this.w+70,direction>0?this.w+70:-70,progress),yy=l.height*.42+(seed(i+8)-.5)*260;c.save();c.translate(xx,yy);c.scale(-direction,1);c.rotate(Math.sin(t+i)*.2);c.drawImage(this.sprites.glasses,-27,-27,54,54);c.restore();}}
    if(!landed){const glow=c.createRadialGradient(x,y-32,6,x,y-32,80);glow.addColorStop(0,'#9fc4f024');glow.addColorStop(1,'#9fc4f000');c.fillStyle=glow;c.fillRect(x-80,y-112,160,160);}
    if(tier==='schooler'&&this.sprites.books.complete){for(const[dx,dy]of[[-64,-26],[-88,10],[64,-18],[88,18],[-40,34],[44,38]]){c.save();c.translate(x+dx,y+dy+Math.sin(t*4+dx)*6);c.scale(dx>0?-1:1,1);c.drawImage(this.sprites.books,-16,-16,32,32);c.restore();}}
    const sprite=tier==='krillion'?this.sprites.paw:null;
    if(sprite?.complete){for(let i=0;i<(tier==='krillion'?18:7);i++){const angle=t*(i%2?1:-1)+i*2.4,r=(30+seed(i)*48)*(landed?.62:1)*(1+scatter*7),xx=x+Math.cos(angle)*r*1.12,yy=y+Math.sin(angle)*r*.62,size=tier==='krillion'?15+seed(i+3)*13:24;c.save();c.globalAlpha=Math.max(0,.92-scatter*1.15);c.translate(xx,yy);c.scale(-Math.sin(angle)*(i%2?1:-1)>0?-1:1,1);c.drawImage(sprite,-size/2,-size/2,size,size);c.restore();}}
    for(let i=0;i<(landed?24:18);i++){const yy=y-((seed(i+62)*180+t*(landed?38:24))%180),xx=x+Math.sin(i*3+t)*30;this.dust(xx,yy,1.5+seed(i)*3,landed?.35:.5);}
  }
}
