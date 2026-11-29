// Original, reproducible illustrations for Lion's Den. Generic shapes only:
// no sampled pixels, external images, or university logos/marks.
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const rgb=c=>'#'+c.map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join('');
const hash=(x,y)=>{const n=Math.sin(x*31.7+y*83.9)*48731.5;return n-Math.floor(n)};
// Draws with smooth vector shapes on a 64-unit grid (same coordinates the old pixel grid used).
let gid=0;
class Pixels{
 constructor(){this.body='';this.defs=''}
 grad(c1,c2,x1,y1,x2,y2,units){const id='g'+(++gid);this.defs+=`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${units?' gradientUnits="userSpaceOnUse"':''}><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;return`url(#${id})`}
 put(x,y,c){this.body+=`<circle cx="${Math.round(x)+.5}" cy="${Math.round(y)+.5}" r=".7" fill="${c}"/>`}
 rect(x,y,w,h,c){const r=Math.min(w,h)>=3?.6:0;this.body+=`<rect x="${x}" y="${y}" width="${w}" height="${h}"${r?` rx="${r}"`:''} fill="${c}"/>`}
 poly(points,c){const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs),y1=Math.max(...ys);
  const fill=typeof c==='function'?this.grad(c(x0,y0),c(x1,y1),x0,y0,x1,y1,true):c;
  this.body+=`<polygon points="${points.map(([x,y])=>`${x+.5},${y+.5}`).join(' ')}" fill="${fill}" stroke="${typeof c==='function'?'none':fill}" stroke-width=".6" stroke-linejoin="round"/>`}
 oval(cx,cy,rx,ry,light,dark){const fill=Array.isArray(light)?this.grad(rgb(light),rgb(mix(light,dark,.75)),.2,0,.8,1):light;this.body+=`<ellipse cx="${cx+.5}" cy="${cy+.5}" rx="${rx+.5}" ry="${ry+.5}" fill="${fill}"/>`}
 line(points,color,width=1){this.body+=`<polyline points="${points.map(([x,y])=>`${(x+width/2).toFixed(2)},${(y+width/2).toFixed(2)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`}
 curve(a,b,c,d,col,width=1){const o=width/2,f=([x,y])=>`${x+o},${y+o}`;this.body+=`<path d="M${f(a)} C${f(b)} ${f(c)} ${f(d)}" fill="none" stroke="${col}" stroke-width="${width}" stroke-linecap="round"/>`}
 svg(){return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${this.defs?`<defs>${this.defs}</defs>`:''}${this.body}</svg>`}
}

const PALETTES={
 cub:{mane:[[196,108,38],[120,56,18]],maneEdge:'#5c2a0c',face:[[247,206,140],[214,154,84]],muzzle:'#fff1d6',ear:'#e7a868',nose:'#7a3b2a',eye:'#1c1020'},
 gold:{mane:[[255,214,92],[214,120,10]],maneEdge:'#9a5508',face:[[255,236,160],[240,190,70]],muzzle:'#fff6d4',ear:'#ffc94a',nose:'#a2501a',eye:'#3a1e04'},
 snow:{mane:[[244,248,255],[150,182,226]],maneEdge:'#5d7fb3',face:[[255,255,255],[206,222,244]],muzzle:'#ffffff',ear:'#c9dbf5',nose:'#1e407c',eye:'#041433'},
};
// Front-facing cartoon lion cub. kind: 'cub' | 'gold' | 'snow'
export function lion(kind='cub'){
 const p=new Pixels(),c=PALETTES[kind];
 // Jagged mane: a ring of tufts behind a main oval.
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2,x=32+Math.cos(a)*21,y=33+Math.sin(a)*20;p.oval(x,y,7,7,c.maneEdge)}
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2,x=32+Math.cos(a)*20,y=33+Math.sin(a)*19;p.oval(x,y,6,6,c.mane[0],c.mane[1])}
 p.oval(32,33,21,20,c.mane[0],c.mane[1]);
 // Ears
 for(const x of[18,46]){p.oval(x,17,7,7,c.maneEdge);p.oval(x,17,6,6,c.ear);p.oval(x,18,3,3,kind==='snow'?'#9fbbe6':'#c46a4a')}
 // Face
 p.oval(32,35,15,14,c.face[0],c.face[1]);
 // Brows/fur tuft on forehead
 p.poly([[29,21],[32,26],[35,21],[33,23],[32,20],[31,23]],c.mane[1].map?rgb(c.mane[1]):c.mane[1]);
 // Eyes with highlights
 for(const x of[25,36]){p.rect(x,30,3,4,c.eye);p.put(x+1,30,'#ffffff')}
 // Muzzle + nose + mouth
 p.oval(29,41,5,4,c.muzzle);p.oval(35,41,5,4,c.muzzle);
 p.poly([[29,37],[35,37],[33,40],[31,40]],c.nose);
 p.line([[32,40],[32,42]],c.nose);p.line([[29,44],[31,43],[32,42],[33,43],[35,44]],c.nose);
 // Whisker dots & cheeks
 for(const[x,y]of[[26,41],[25,43],[38,41],[39,43]])p.put(x,y,c.nose);
 p.rect(21,38,3,2,kind==='snow'?'#c9dbf5':'#f3a07c');p.rect(41,38,3,2,kind==='snow'?'#c9dbf5':'#f3a07c');
 // Chin
 p.oval(32,47,4,2,c.muzzle);
 return p.svg();
}
// Freshman: a navy backpack with white trim.
export function backpack(){
 const p=new Pixels();
 p.line([[24,16],[26,9],[38,9],[40,16]],'#4f86d8',3);
 p.poly([[16,20],[48,20],[50,54],[14,54]],'#08183a');
 p.poly([[18,21],[46,21],[48,52],[16,52]],(x,y)=>rgb(mix([42,84,156],[16,42,96],(x-16)/40+(y-21)/90)));
 p.rect(18,21,28,3,'#4f86d8');
 p.poly([[22,34],[42,34],[43,50],[21,50]],'#0d2a63');p.poly([[23,35],[41,35],[42,48],[22,48]],'#1d4a95');
 p.rect(22,34,21,2,'#eaf2ff');p.rect(31,37,3,2,'#ffd166');
 p.rect(20,24,2,26,'#eaf2ff');p.rect(42,24,2,26,'#eaf2ff');
 return p.svg();
}
// Overthinker: oversized round glasses with tape on the bridge.
export function glasses(){
 const p=new Pixels(),frame='#3b1d05',lens=[[255,236,200],[255,190,120]];
 for(const x of[19,45]){p.oval(x,33,13,12,frame);p.oval(x,33,10,9,lens[0],lens[1]);p.rect(x-6,27,4,2,'#ffffff');p.rect(x-7,29,2,2,'#ffffff')}
 p.rect(30,30,4,4,frame);p.rect(29,29,6,6,'#f4f0e4');p.line([[29,30],[34,34]],'#cfc6ae');p.line([[29,34],[34,30]],'#cfc6ae');
 p.line([[6,31],[2,27]],frame,2);p.line([[58,31],[62,27]],frame,2);
 return p.svg();
}
// Upperclass: a stack of three textbooks.
export function books(){
 const p=new Pixels();
 const book=(x,y,w,h,cover,spine,band)=>{p.rect(x,y,w,h,spine);p.rect(x+1,y+1,w-2,h-2,cover);p.rect(x+w-5,y+1,4,h-2,'#f4f1e6');for(let i=y+2;i<y+h-1;i+=2)p.rect(x+w-5,i,4,1,'#d8d2bf');p.rect(x+4,y+Math.floor(h/2)-1,w-12,2,band)};
 book(10,44,44,10,'#1e4fa0','#0a1f4a','#eaf2ff');
 book(14,34,38,10,'#eef3ff','#7f93b8','#1e407c');
 book(8,24,42,10,'#5ab0ff','#1a5c9a','#ffffff');
 p.rect(14,16,30,4,'#ffd166');p.poly([[44,16],[49,18],[44,20]],'#f2b8a0');p.rect(10,16,4,4,'#ff8fa3');
 return p.svg();
}
// Dean's List: a mortarboard with a gold tassel.
export function gradcap(){
 const p=new Pixels();
 p.poly([[18,34],[46,34],[45,46],[32,50],[19,46]],'#0a1430');p.poly([[20,35],[44,35],[43,44],[32,48],[21,44]],'#1b2a55');
 p.poly([[4,26],[32,14],[60,26],[32,38]],'#050b1e');p.poly([[7,26],[32,16],[57,26],[32,35]],(x,y)=>rgb(mix([52,74,128],[14,26,62],(y-16)/20)));
 p.line([[10,26],[32,17]],'#8aa6dc');
 p.rect(31,24,3,3,'#ffd166');p.line([[33,26],[48,30],[52,38]],'#ffd166',2);
 p.poly([[49,38],[55,38],[56,48],[48,48]],'#ffbf3c');for(let x=49;x<56;x+=2)p.rect(x,46,1,4,'#e59a10');
 return p.svg();
}
// Alumni: a classical stone column (generic, not any specific building).
export function column(){
 const p=new Pixels(),stone=[[245,242,236],[176,166,206]];
 p.rect(14,8,36,5,'#8f84b8');p.rect(15,9,34,3,'#f1eee8');
 p.oval(20,15,5,3,stone[0],stone[1]);p.oval(44,15,5,3,stone[0],stone[1]);p.rect(18,13,28,5,'#e7e3dc');
 p.rect(20,18,24,34,'#a99fd0');
 for(let x=21;x<43;x+=4){p.rect(x,18,3,34,(x/4)%2?'#f2efe9':'#e2ddd3');p.rect(x+3,18,1,34,'#b8b0d6')}
 p.rect(16,52,32,4,'#8f84b8');p.rect(17,52,30,3,'#ece8e1');p.rect(12,56,40,4,'#7d72a8');p.rect(13,56,38,3,'#dcd6cc');
 return p.svg();
}
// A small paw print used in celebration effects.
export function paw(color='#ffd166',edge='#b9770a'){
 const p=new Pixels();
 p.oval(32,40,13,11,edge);p.oval(32,40,11,9,color);
 for(const[x,y]of[[17,26],[27,18],[37,18],[47,26]]){p.oval(x,y,6,7,edge);p.oval(x,y,4,5,color)}
 return p.svg();
}
