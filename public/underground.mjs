// Cached, independently drawn underground scenery for Lion's Den. All geometry is generated here.
const n=i=>{const v=Math.sin(i*91.37+18.9)*43758.54;return v-Math.floor(v)};
const step=v=>Math.round(v/2)*2;
function poly(c,points,color){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(step(x),step(y)):c.moveTo(step(x),step(y)));c.closePath();c.fill()}
function plant(c,x,base,height,phase,color){const count=Math.floor(height/12);c.fillStyle=color;for(let i=0;i<count;i++){const y=base-i*12,bend=Math.round(Math.sin(i*.36+phase)*3)*2,xx=x+bend;c.fillRect(xx-2,y-12,4,16);if(i<2)continue;const leaf=(1-i/count)*11+9;for(const dir of[-1,1]){poly(c,[[xx,y],[xx+dir*leaf*.3,y-5],[xx+dir*leaf*.7,y-6],[xx+dir*(leaf+2),y-17],[xx+dir*leaf,y-20],[xx+dir*leaf*.45,y-12],[xx,y-5]],color)}}}
function tendril(c,x,y,height,phase,color){c.fillStyle=color;for(let j=0;j<height;j+=4){const xx=x+Math.sin(j*.038+phase)*8+Math.sin(j*.1)*2;c.fillRect(step(xx),y-j,3,6);if(j%28===0)c.fillRect(step(xx)+2,y-j-4,3,7)}}
function grain(c,width,height,seed,amount=1){for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=n(x*13+y*57+seed);if(p<.06){c.fillStyle=`rgba(190,170,140,${(.012+p*.08)*amount})`;c.fillRect(x,y,1,1)}else if(p>.96){c.fillStyle=`rgba(0,5,13,${.025*amount})`;c.fillRect(x,y,1,1)}}}

// Steam tunnels: brick arches, pipes and rivets under the quad.
function tunnels(c){const g=c.createLinearGradient(0,0,0,688);g.addColorStop(0,'#3b2a20');g.addColorStop(.4,'#4a3a3a');g.addColorStop(1,'#2a2f45');c.fillStyle=g;c.fillRect(0,0,384,688);grain(c,384,688,1,1.2);
 for(let row=0;row<86;row++)for(let col=0;col<20;col++){const x=col*20+(row%2?10:0),y=row*8;if(n(row*31+col)>.55){c.fillStyle=n(row+col*7)>.5?'#5a3f33':'#4e3a35';c.fillRect(x,y,18,6)}}
 for(const[x,w]of[[40,90],[250,100]]){poly(c,[[x,688],[x,420],[x+w*.15,360],[x+w*.5,340],[x+w*.85,360],[x+w,420],[x+w,688]],'#1c1622');poly(c,[[x+8,688],[x+8,425],[x+w*.2,372],[x+w*.5,356],[x+w*.8,372],[x+w-8,425],[x+w-8,688]],'#120e18')}
 for(const y of[120,150,560]){c.fillStyle='#5c6478';c.fillRect(0,y,384,9);c.fillStyle='#7b8499';c.fillRect(0,y+1,384,2);for(let x=20;x<384;x+=70){c.fillStyle='#3f4556';c.fillRect(x,y-2,6,13)}}
 c.fillStyle='#5c6478';c.fillRect(196,150,9,420);c.fillStyle='#7b8499';c.fillRect(197,150,2,420);
 for(let i=0;i<30;i++){const x=n(i+3)*384,y=200+n(i+9)*340;c.fillStyle='#ffd16633';c.fillRect(step(x),step(y),2,2)}
}
// Limestone caverns: stalactites, stalagmites and pale flowstone.
function caverns(c){const g=c.createLinearGradient(0,0,0,688);g.addColorStop(0,'#1e2846');g.addColorStop(.5,'#26345a');g.addColorStop(1,'#141c36');c.fillStyle=g;c.fillRect(0,0,384,688);grain(c,384,688,3,1.3);
 for(let y=60;y<640;y+=3)for(let x=0;x<384;x+=3){const a=Math.max(0,1-Math.abs(y-240)/70)+Math.max(0,1-Math.abs(y-500)/60);if(n(x*19+y)>.45){c.fillStyle=`rgba(200,210,235,${a*.08})`;c.fillRect(x,y,2,1)}}
 for(let i=0;i<14;i++){const x=10+i*27+n(i)*10,len=30+n(i+4)*90;poly(c,[[x,0],[x+14,0],[x+7,len]],'#3b4a72');poly(c,[[x+3,0],[x+9,0],[x+6,len*.8]],'#56689a')}
 for(let i=0;i<12;i++){const x=6+i*32+n(i+20)*12,len=30+n(i+40)*80;poly(c,[[x,688],[x+16,688],[x+8,688-len]],'#2e3b62');poly(c,[[x+4,688],[x+10,688],[x+7,688-len*.8]],'#45578a')}
 for(const[pts,col]of[[[[0,300],[30,340],[36,420],[52,480],[60,600],[0,640]],'#141b33'],[[[384,280],[360,330],[350,400],[340,470],[336,600],[384,640]],'#141b33']])poly(c,pts,col);
}
// Bedrock: folded strata and glinting crystals.
function bedrock(c){const g=c.createLinearGradient(0,0,0,688);g.addColorStop(0,'#15203f');g.addColorStop(.5,'#0e1631');g.addColorStop(1,'#080d22');c.fillStyle=g;c.fillRect(0,0,384,688);grain(c,384,688,8,1.6);
 for(let band=0;band<11;band++){c.fillStyle=band%2?'#1a2648':'#121b38';c.beginPath();for(let x=0;x<=384;x+=8){const y=band*64+Math.sin(x*.02+band)*18;x?c.lineTo(x,y):c.moveTo(x,y)}for(let x=384;x>=0;x-=8){const y=band*64+28+Math.sin(x*.02+band)*18;c.lineTo(x,y)}c.closePath();c.fill()}
 for(let i=0;i<26;i++){const x=n(i+11)*384,y=n(i+29)*688,s=4+n(i+5)*9,col=n(i+2)>.6?'#ffd166':'#9fc4f0';poly(c,[[x,y-s*1.6],[x+s*.6,y],[x,y+s*.6],[x-s*.6,y]],col+'99');poly(c,[[x,y-s*1.2],[x+s*.25,y-s*.2],[x,y+s*.2]],'#ffffffaa')}
}
export class Underground{
 constructor(){this.layers=[tunnels,caverns,bedrock].map(paint=>{const canvas=document.createElement('canvas');canvas.width=384;canvas.height=688;paint(canvas.getContext('2d'));return canvas});this.trenchMirror=document.createElement('canvas');this.trenchMirror.width=384;this.trenchMirror.height=688;const c=this.trenchMirror.getContext('2d');c.translate(0,688);c.scale(1,-1);c.drawImage(this.layers[2],0,0)}
 draw(ctx,w,h,worldY){for(const [index,start,end,alpha]of[[0,40,470,.45],[1,480,2620,.5],[2,2950,7060,.55]]){
  const topY=worldY(start),bottom=worldY(end);if(topY>h||bottom<0)continue;const scale=w/384,tileH=688*scale;
  ctx.save();
  for(let y=Math.max(0,topY);y<Math.min(h,bottom);){
   const sourceY=((y-topY)%tileH+tileH)%tileH,strip=Math.min(8,h-y,bottom-y,tileH-sourceY),fade=Math.max(0,Math.min(1,(y+strip/2-topY)/150,(bottom-y-strip/2)/150));
   const mirrored=index===2&&Math.floor((y-topY)/tileH)%2===1;ctx.globalAlpha=alpha*fade;ctx.drawImage(mirrored?this.trenchMirror:this.layers[index],0,sourceY/scale,384,strip/scale,0,y,w,strip+.5);y+=strip;
  }
  ctx.restore();
 }}
}
