/* Sprite generator, taken from design/sketches/sketches-v3.html (the approved sketches): one
 * coloured-pencil object = base hatching, crossed shadow hatching, light outline, grain.
 * Runs inside a browser page (needs getBBox); scripts/build-sprites.mjs calls it and writes the SVG files. */
window.ART = (function () {
const NS='http://www.w3.org/2000/svg';
const probe=document.createElementNS(NS,'svg');probe.setAttribute('width','1');probe.setAttribute('height','1');probe.style.cssText='position:absolute;left:-9999px';document.body.appendChild(probe);
function bbox(shape){probe.innerHTML='<g>'+shape+'</g>';const b=probe.firstChild.getBBox();return {x:b.x,y:b.y,w:b.width,h:b.height}}
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
let uid=0;const f=v=>v.toFixed(1);
function lines(b,ang,gap,col,w,op){const a=ang*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx;const cx=b.x+b.w/2,cy=b.y+b.h/2,R=Math.hypot(b.w,b.h)/2+6;let s='';
 for(let t=-R;t<=R;t+=gap*(.7+rnd()*.6)){const px=cx+nx*t,py=cy+ny*t,j1=(rnd()-.5)*2.4,j2=(rnd()-.5)*2.4;
  s+=`<path d="M${f(px-dx*R+nx*j1)} ${f(py-dy*R+ny*j1)}L${f(px+dx*R+nx*j2)} ${f(py+dy*R+ny*j2)}" stroke-opacity="${(op[0]+rnd()*(op[1]-op[0])).toFixed(2)}" stroke-width="${f(w*(.7+rnd()*.6))}"/>`}
 return `<g stroke="${col}" stroke-linecap="round" fill="none">${s}</g>`}
const dash=()=>Array.from({length:6},()=>f(3+rnd()*16)).join(' ');
const BIG='x="-3000" y="-3000" width="7000" height="7000"';
/* one coloured-pencil object: base hatching, crossed shadow hatching, light outline */
function pencil(shape,o){const {c,d,ol,ang=-32,gap=1.9,w=1.5,sh=[6,6],base=[.6,1],over=3.4,bg}=o;const id='p'+(uid++);const b=bbox(shape);
 let defs=`<mask id="${id}c" maskUnits="userSpaceOnUse" ${BIG}><g fill="#fff">${shape}</g>${over?`<g fill="none" stroke="#fff" stroke-width="${over}" stroke-dasharray="${dash()}" filter="url(#rough)">${shape}</g>`:''}</mask><mask id="${id}m" maskUnits="userSpaceOnUse" ${BIG}><rect ${BIG} fill="#fff"/><g fill="#000" transform="translate(${-sh[0]} ${-sh[1]})">${shape}</g></mask>`;
 if(ol) defs+=`<mask id="${id}o" maskUnits="userSpaceOnUse" ${BIG}><rect ${BIG} fill="#fff"/><g fill="#000">${shape}</g></mask>`;
 const body=lines(b,ang,gap,c,w,base)+lines(b,ang+9,gap*2,c,w*.8,[.25,.55])+(d?`<g mask="url(#${id}m)">${lines(b,ang+62,gap*.95,d,w,[.45,.9])}</g>`:'');
 const out=ol?`<g mask="url(#${id}o)" fill="none" stroke="${ol}" stroke-width="2.4" stroke-opacity=".85" filter="url(#rough)">${shape}</g>`:'';
 return `<defs>${defs}</defs>${bg?`<g fill="${bg}">${shape}</g>`:''}<g mask="url(#${id}c)" filter="url(#grain)">${body}</g>${out}`}
const circ=(cs)=>cs.map(([x,y,r])=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`).join('');
const glow=(x,y,r,c,op=.4)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" opacity="${op}" filter="url(#blur)"/>`;
const ember=(x,y,s,c='#ff9a3a')=>`${glow(x,y,10*s,'#ff6a1a',.5)}<path d="M${f(x-12*s)} ${f(y-3*s)}l${f(9*s)} ${f(3.2*s)}l${f(-8*s)} ${f(2*s)}zM${f(x+12*s)} ${f(y-3*s)}l${f(-9*s)} ${f(3.2*s)}l${f(8*s)} ${f(2*s)}z" fill="${c}" stroke="#ffd9a0" stroke-width="${f(.6*s)}" stroke-linejoin="round"/>`;
function sky(w,h,bands){return `<rect width="${w}" height="${h}" fill="#1c1b21"/>`+bands.map(([y,hh,c,d],i)=>{const m='sk'+(uid++);const band=pencil(`<rect x="0" y="${y}" width="${w}" height="${hh}"/>`,{c,d,ang:-26,gap:2.6,base:[.35,.8],sh:[0,hh*.35],over:0});return `<defs><mask id="${m}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect x="0" y="${y}" width="${w}" height="${hh}" fill="url(#${i?(i===bands.length-1?'fadeIn':'fadeBoth'):'fadeOut'})"/></mask></defs><g mask="url(#${m})">${band}</g>`}).join('')}
const SKY_CITY=(w,h)=>[[0,h*.6,'#4a5a92','#2b3563'],[h*.25,h*.55,'#665e74','#433c50'],[h*.5,h*.5,'#76593f','#4a3626']];
const SKY_DUSK=(w,h)=>[[0,h*.75,'#46578e','#29325c'],[h*.35,h*.65,'#5d5670','#3a3448']];
const SKY_SMOG=(w,h)=>[[0,h*.7,'#5f5868','#3c3644'],[h*.3,h*.7,'#7a5d43','#4a3828']];
/* projectiles */
const halo=(shape,x,y,c,op,k)=>`<g opacity="${op}" filter="url(#halo)"><g fill="${c}" transform="translate(${f(x)} ${f(y)}) scale(${k}) translate(${f(-x)} ${f(-y)})">${shape}</g></g>`;
const dropS=(x,y,s)=>`<path d="M${f(x)} ${f(y-10*s)}q${f(6*s)} ${f(9*s)} ${f(5.5*s)} ${f(14*s)}a${f(5.5*s)} ${f(5.5*s)} 0 0 1 ${f(-11*s)} 0q${f(-.5*s)} ${f(-5*s)} ${f(5.5*s)} ${f(-14*s)}z"/>`;
const drop=(x,y,s=1)=>halo(dropS(x,y,s),x,y,'#6fc0ff',.75,1.5)+pencil(dropS(x,y,s),{c:'#a9dcff',d:'#4b86ba',ol:'#e2f4ff',gap:1.8*Math.max(1,s/2),w:1.1*Math.max(1,s/2.5),sh:[2*s,2*s]});
const boltS=(x,y,s)=>`<path d="M${f(x+2*s)} ${f(y-14*s)}l${f(-9*s)} ${f(15*s)}h${f(7*s)}l${f(-4*s)} ${f(13*s)}l${f(12*s)} ${f(-17*s)}h${f(-7*s)}l${f(4*s)} ${f(-11*s)}z"/>`;
const bolt=(x,y,s=1)=>halo(boltS(x,y,s),x,y,'#ffd84a',.7,1.35)+pencil(boltS(x,y,s),{c:'#ffd84a',d:'#c08a1a',ol:'#fff2b0',gap:1.8*Math.max(1,s/2),w:1.1*Math.max(1,s/2.5),sh:[2*s,2*s]});
function hailS(x,y,s){let p='';for(let i=0;i<9;i++){const a=i/9*Math.PI*2,r=(8+((i*37)%5)*.5)*s;p+=(i?'L':'M')+f(x+Math.cos(a)*r)+' '+f(y+Math.sin(a)*r)}return `<path d="${p}z" stroke-linejoin="round"/>`}
const hail=(x,y,s=1)=>`<path d="M${f(x-3*s)} ${f(y-10*s)}v${f(-12*s)}M${f(x+3*s)} ${f(y-9*s)}v${f(-8*s)}" stroke="#cfe2f0" stroke-width="${f(1.4*s)}" stroke-linecap="round" opacity=".5"/>`+halo(hailS(x,y,s),x,y,'#9ec3dc',.55,1.4)+pencil(hailS(x,y,s),{c:'#a9c3d6',d:'#46637a',ol:'#e8f2fa',gap:1.5*Math.max(1,s/2),w:1.2*Math.max(1,s/2.5),base:[.75,1],sh:[3*s,3*s],bg:'#3a4a5a'})+`<path d="M${f(x-4*s)} ${f(y-3*s)}q${f(3*s)} ${f(-3*s)} ${f(6*s)} ${f(-1*s)}" stroke="#fff" stroke-width="${f(1.5*s)}" fill="none" opacity=".9"/><path d="M${f(x+4*s)} ${f(y+1*s)}a${f(4.5*s)} ${f(4.5*s)} 0 0 1 ${f(-6*s)} ${f(4*s)}" stroke="#e8f2fa" stroke-width="${f(.9*s)}" fill="none" opacity=".55"/>`;
const soot=(x,y,s=1)=>halo(circ([[x,y,7*s]]),x,y,'#ff6a1a',.75,1.6)+pencil(circ([[x,y,7*s]]),{c:'#3a302c',d:'#120e0d',ol:'#8a6a5a',gap:1.6*Math.max(1,s/2),w:1.1*Math.max(1,s/2.5),sh:[2*s,2*s]})+pencil(circ([[x,y,3.6*s]]),{c:'#ff9a3a',gap:1.2*Math.max(1,s/2),w:1*Math.max(1,s/2.5),base:[.7,1]});
const capS=(x,y,s)=>`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(6.5*s)}" ry="${f(4*s)}"/>`;
const cap=(x,y,s=1)=>halo(capS(x,y,s),x,y,'#ff5a3a',.7,1.55)+pencil(capS(x,y,s),{c:'#d2483a',d:'#7a2418',ol:'#f4a090',gap:1.6*Math.max(1,s/2),w:1.1*Math.max(1,s/2.5),sh:[2*s,2*s]});
/* lightning as one continuous jagged arc through all points */
function arc(pts,w=1){let d='',br='';for(let i=0;i<pts.length-1;i++){const [ax,ay]=pts[i],[bx,by]=pts[i+1];const L=Math.hypot(bx-ax,by-ay),nx=-(by-ay)/L,ny=(bx-ax)/L,n=Math.max(4,Math.round(L/9)),side=rnd()<.5?-1:1;if(!i)d+=`M${f(ax)} ${f(ay)}`;
 for(let k=1;k<=n;k++){const t=k/n,j=k===n?0:(rnd()-.5)*Math.min(12,L*.14),bow=Math.sin(Math.PI*t)*L*.07*side;const x=ax+(bx-ax)*t+nx*(j+bow),y=ay+(by-ay)*t+ny*(j+bow);d+=`L${f(x)} ${f(y)}`;
  if(k<n&&rnd()<.25){const bl=6+rnd()*8,sg=rnd()<.5?-1:1;br+=`M${f(x)} ${f(y)}l${f((bx-ax)/L*bl+nx*bl*.8*sg)} ${f((by-ay)/L*bl+ny*bl*.8*sg)}`}}}
 const [ex,ey]=pts[pts.length-1];let sp='';for(let i=0;i<6;i++){const a=i*Math.PI/3+rnd()*.5,r=5+rnd()*4;sp+=`M${f(ex)} ${f(ey)}l${f(Math.cos(a)*r*w)} ${f(Math.sin(a)*r*w)}`}
 return `<g opacity=".75" filter="url(#blur)"><path d="${d}${br}" stroke="#ffcf3a" stroke-width="${f(7*w)}" fill="none" stroke-linejoin="round" stroke-linecap="round"/></g>${glow(ex,ey,10*w,'#ffd84a',.6)}<path d="${d}" stroke="#ffd84a" stroke-width="${f(2.8*w)}" fill="none" stroke-linejoin="round" stroke-linecap="round" filter="url(#rough)"/><path d="${br}${sp}" stroke="#ffe27a" stroke-width="${f(1.3*w)}" fill="none" stroke-linecap="round" opacity=".85"/><path d="${d}" stroke="#fffbe6" stroke-width="${f(1.1*w)}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`}
/* thundercell: opaque body, lightning flickering inside */
const tcShape=`<ellipse cx="100" cy="50" rx="46" ry="11"/>`+circ([[100,64,22],[78,76,18],[122,76,18],[100,94,26],[74,102,18],[126,102,18]]);
function thunderBody(){const id='tc'+(uid++);const inner=(dl,pp)=>`<g opacity=".4" clip-path="url(#${id})">${glow(pp[0][0],pp[0][1]+12,26,'#ffd84a',.55)}<path d="M${pp.map(q=>q.join(' ')).join('L')}" stroke="#ffe9a0" stroke-width="2" fill="none" stroke-linejoin="round"/></g>`;
 return pencil(tcShape,{c:'#6b6788',d:'#2f2b44',ol:'#a9a4c8',sh:[8,8],bg:'#24223a'})+`<defs><clipPath id="${id}">${tcShape}</clipPath></defs>`+inner(0,[[94,62],[88,76],[96,80],[90,96]])+inner(1.3,[[118,70],[112,86],[120,90],[114,104]])+inner(2.4,[[74,90],[84,98],[80,106]])}
/* clouds */
const CLOUD=[[-26,6,18],[-8,-8,22],[14,-4,20],[30,8,15],[0,10,22]];
const cloudS=(x,y,s)=>circ(CLOUD.map(([a,b,r])=>[x+a*s,y+b*s,r*s]));
const cloud=(x,y,s,c='#cfd7e3',d='#6f7c96',ol='#eef2f8')=>glow(x,y,40*s,'#9fb4d8',.18)+pencil(cloudS(x,y,s),{c,d,ol,gap:1.6,sh:[7*s,7*s],base:[.55,1],bg:'#262a3c'});
/* enemies */
const E={
 smog:(x,y,s)=>pencil(circ([[x-14*s,y+4*s,13*s],[x,y-6*s,16*s],[x+14*s,y+4*s,13*s],[x,y+8*s,14*s]]),{c:'#857a6c',d:'#4b4239',ol:'#b4a894',sh:[5*s,5*s]})+ember(x,y+2*s,s*.8),
 soot:(x,y,s)=>{let p='';for(let i=0;i<20;i++){const a=i*Math.PI/10,r=(i%2?14:23)*s;p+=(i?'L':'M')+f(x+Math.cos(a)*r)+' '+f(y+Math.sin(a)*r)}return pencil(`<path d="${p}z"/>`,{c:'#3a3230',d:'#141010',ol:'#8a7a72',sh:[5*s,5*s]})+ember(x,y,s*.75)},
 drone:(x,y,s)=>`<g opacity=".7">${pencil(circ([[x,y+28*s,5*s],[x-3*s,y+38*s,6.5*s]]),{c:'#8a8276',gap:2.4,base:[.3,.6]})}</g>`+pencil(`<rect x="${f(x-26*s)}" y="${f(y-14*s)}" width="${f(52*s)}" height="${f(3*s)}"/><ellipse cx="${f(x-24*s)}" cy="${f(y-16*s)}" rx="${f(12*s)}" ry="${f(3*s)}"/><ellipse cx="${f(x+24*s)}" cy="${f(y-16*s)}" rx="${f(12*s)}" ry="${f(3*s)}"/>`,{c:'#9aa2ac',d:'#555b63',ol:'#cdd3da',sh:[2*s,2*s]})+pencil(`<rect x="${f(x-17*s)}" y="${f(y-10*s)}" width="${f(34*s)}" height="${f(22*s)}" rx="${f(8*s)}"/><rect x="${f(x-5*s)}" y="${f(y+10*s)}" width="${f(10*s)}" height="${f(9*s)}"/>`,{c:'#94503a',d:'#552a1c',ol:'#d08a6a',sh:[5*s,5*s]})+glow(x+3*s,y+1*s,9*s,'#ff3a2a',.55)+pencil(circ([[x+3*s,y+1*s,5*s]]),{c:'#ff5a3a',ol:'#ffb0a0',gap:1.4,base:[.7,1]}),
 bag:(x,y,s,v=0)=>{const P=[`<path d="M${f(x-17*s)} ${f(y-14*s)}h${f(34*s)}q${f(4*s)} ${f(20*s)} 0 ${f(32*s)}l${f(-6*s)} ${f(-5*s)}l${f(-6*s)} ${f(6*s)}l${f(-5*s)} ${f(-6*s)}l${f(-6*s)} ${f(6*s)}l${f(-5*s)} ${f(-6*s)}l${f(-6*s)} ${f(5*s)}q${f(-4*s)} ${f(-12*s)} 0 ${f(-32*s)}z"/><path d="M${f(x-16*s)} ${f(y-14*s)}q${f(-3*s)} ${f(-12*s)} ${f(7*s)} ${f(-13*s)}l${f(1*s)} ${f(13*s)}zM${f(x+16*s)} ${f(y-14*s)}q${f(3*s)} ${f(-12*s)} ${f(-7*s)} ${f(-13*s)}l${f(-1*s)} ${f(13*s)}z"/>`,
  `<path d="M${f(x-18*s)} ${f(y+2*s)}q0 ${f(-16*s)} ${f(12*s)} ${f(-18*s)}l${f(-6*s)} ${f(-10*s)}q${f(8*s)} ${f(1*s)} ${f(12*s)} ${f(7*s)}q${f(4*s)} ${f(-6*s)} ${f(12*s)} ${f(-7*s)}l${f(-6*s)} ${f(10*s)}q${f(12*s)} ${f(2*s)} ${f(12*s)} ${f(18*s)}q0 ${f(18*s)} ${f(-18*s)} ${f(20*s)}q${f(-18*s)} ${f(-2*s)} ${f(-18*s)} ${f(-20*s)}z"/>`,
  `<path d="M${f(x-20*s)} ${f(y-12*s)}l${f(14*s)} ${f(-6*s)}l${f(10*s)} ${f(4*s)}l${f(16*s)} ${f(-4*s)}l${f(2*s)} ${f(14*s)}l${f(-4*s)} ${f(10*s)}l${f(4*s)} ${f(10*s)}l${f(-8*s)} ${f(2*s)}l${f(-4*s)} ${f(8*s)}l${f(-6*s)} ${f(-6*s)}l${f(-8*s)} ${f(7*s)}l${f(-4*s)} ${f(-9*s)}l${f(-9*s)} ${f(2*s)}l${f(3*s)} ${f(-12*s)}l${f(-5*s)} ${f(-8*s)}z"/>`];
  const C=[['#c9cdd2','#6c7278','#eceff2'],['#93abbf','#4a5f70','#d2e0ea'],['#d6c8a8','#7a6c50','#f0e6cc']][v];
  return pencil(P[v],{c:C[0],d:C[1],ol:C[2],base:[.25,.6],sh:[5*s,5*s]})+ember(x,y+(v===1?4:-1)*s,s*.7)},
 bottle:(x,y,s,v=0)=>{const cy=[-30,-24,-26][v];
  const body=[`<path d="M${f(x-12*s)} ${f(y+28*s)}v${f(-30*s)}q0 ${f(-8*s)} ${f(7*s)} ${f(-12*s)}v${f(-8*s)}h${f(10*s)}v${f(8*s)}q${f(7*s)} ${f(4*s)} ${f(7*s)} ${f(12*s)}v${f(30*s)}q0 ${f(4*s)} ${f(-4*s)} ${f(4*s)}h${f(-16*s)}q${f(-4*s)} 0 ${f(-4*s)} ${f(-4*s)}z"/>`,
   `<path d="M${f(x-13*s)} ${f(y+24*s)}v${f(-20*s)}q0 ${f(-10*s)} ${f(8*s)} ${f(-14*s)}v${f(-6*s)}h${f(10*s)}v${f(6*s)}q${f(8*s)} ${f(4*s)} ${f(8*s)} ${f(14*s)}v${f(20*s)}q0 ${f(5*s)} ${f(-5*s)} ${f(5*s)}h${f(-16*s)}q${f(-5*s)} 0 ${f(-5*s)} ${f(-5*s)}z"/>`,
   `<path d="M${f(x-16*s)} ${f(y+28*s)}v${f(-30*s)}q0 ${f(-8*s)} ${f(8*s)} ${f(-10*s)}h${f(3*s)}v${f(-6*s)}h${f(11*s)}v${f(6*s)}h${f(3*s)}q${f(6*s)} ${f(2*s)} ${f(6*s)} ${f(10*s)}v${f(30*s)}q0 ${f(4*s)} ${f(-4*s)} ${f(4*s)}h${f(-24*s)}q${f(-4*s)} 0 ${f(-4*s)} ${f(-4*s)}z"/><rect x="${f(x+14*s)}" y="${f(y-4*s)}" width="${f(8*s)}" height="${f(4*s)}"/><rect x="${f(x+19*s)}" y="${f(y-4*s)}" width="${f(4*s)}" height="${f(22*s)}"/><rect x="${f(x+14*s)}" y="${f(y+14*s)}" width="${f(8*s)}" height="${f(4*s)}"/>`][v];
  const C=[['#5ea78c','#2a5e4b','#c2ead9'],['#7fb0d0','#3a6684','#d4ecf8'],['#d4d7da','#7c8288','#f4f6f8']][v];
  const capX=v===2?x+.5*s:x;
  const label=v===0?pencil(`<rect x="${f(x-12*s)}" y="${f(y+6*s)}" width="${f(24*s)}" height="${f(11*s)}"/>`,{c:'#3e62a8',d:'#22386a',gap:2,over:0}):v===1?`<path d="M${f(x-12*s)} ${f(y+8*s)}h${f(24*s)}M${f(x-12*s)} ${f(y+14*s)}h${f(24*s)}M${f(x-12*s)} ${f(y+20*s)}h${f(24*s)}" stroke="${C[2]}" stroke-width="${f(1*s)}" opacity=".6"/>`:'';
  return cap(capX,y+(cy-14)*s,s)+cap(capX+3*s,y+(cy-30)*s,s)+pencil(body,{c:C[0],d:C[1],ol:C[2],base:[.35,.75],sh:[5*s,5*s]})+label+pencil(`<rect x="${f(capX-7*s)}" y="${f(y+cy*s)}" width="${f(14*s)}" height="${f(9*s)}" rx="${f(2*s)}"/>`,{c:'#c8402f',d:'#7a2418',ol:'#f08a7a',gap:2})+ember(x,y+(v===1?0:-5)*s,s*.6)},
 oil:(x,y,s)=>`<g opacity=".55">${[[-6,30,8],[6,28,6],[0,36,8]].map(([a,b,l])=>`<path d="M${f(x+a*s)} ${f(y+b*s)}v${f(l*s)}" stroke="#8a7ab0" stroke-width="${f(1.6*s)}" stroke-linecap="round"/>`).join('')}</g>`+pencil(`<path d="M${f(x)} ${f(y+26*s)}q${f(18*s)} ${f(-20*s)} ${f(17*s)} ${f(-33*s)}a${f(17*s)} ${f(17*s)} 0 0 0 ${f(-34*s)} 0q${f(-1*s)} ${f(13*s)} ${f(17*s)} ${f(33*s)}z"/>`,{c:'#3b3052',d:'#140f1c',ol:'#8f80b8',sh:[5*s,5*s]})+`<path d="M${f(x-11*s)} ${f(y+2*s)}q${f(11*s)} ${f(6*s)} ${f(22*s)} 0" stroke="#7fe0ff" stroke-width="${f(1.4*s)}" fill="none" opacity=".6"/><path d="M${f(x-8*s)} ${f(y+7*s)}q${f(8*s)} ${f(4*s)} ${f(16*s)} 0" stroke="#ff7fd0" stroke-width="${f(1.4*s)}" fill="none" opacity=".5"/>`+ember(x,y-9*s,s*.65,'#c9a0ff')
};
function stack(x,y,s){return pencil(`<rect x="${f(x-10*s)}" y="${f(y-60*s)}" width="${f(20*s)}" height="${f(60*s)}"/><rect x="${f(x-13*s)}" y="${f(y-66*s)}" width="${f(26*s)}" height="${f(8*s)}"/>`,{c:'#9a5038',d:'#5a2a1c',ol:'#c98a6e',sh:[5,5]})+glow(x,y-66*s,10*s,'#ff7a2a',.4)}
function flakeD(x,y,s){let p='';for(let i=0;i<6;i++){const a=i*Math.PI/3+.26;const P=(r,o)=>[x+Math.cos(a+o)*r*s,y+Math.sin(a+o)*r*s];const [ex,ey]=P(10,0),[mx,my]=P(5.6,0),[ax,ay]=P(8.4,.42),[bx,by]=P(8.4,-.42);p+=`M${f(x)} ${f(y)}L${f(ex)} ${f(ey)}M${f(mx)} ${f(my)}L${f(ax)} ${f(ay)}M${f(mx)} ${f(my)}L${f(bx)} ${f(by)}`}return p}
const flake=(x,y,s=1)=>{const d=flakeD(x,y,s);return `<g opacity=".7" filter="url(#halo)"><path d="${d}" stroke="#9fd4ff" stroke-width="${f(5*s)}" stroke-linecap="round" fill="none"/></g><path d="${d}" stroke="#6f93b0" stroke-width="${f(2.8*s)}" stroke-linecap="round" fill="none" filter="url(#rough)"/><path d="${d}" stroke="#eef8ff" stroke-width="${f(1.3*s)}" stroke-linecap="round" fill="none" filter="url(#grain)"/>`};
const sun=(x,y,r)=>{let rays='';for(let i=0;i<12;i++){const a=i*Math.PI/6,b=.13;rays+=`<path d="M${f(x+Math.cos(a-b)*r*1.1)} ${f(y+Math.sin(a-b)*r*1.1)}L${f(x+Math.cos(a)*r*1.6)} ${f(y+Math.sin(a)*r*1.6)}L${f(x+Math.cos(a+b)*r*1.1)} ${f(y+Math.sin(a+b)*r*1.1)}z"/>`}return glow(x,y,r*2.2,'#ffb347',.35)+pencil(rays,{c:'#f0a540',d:'#b8641e',ol:'#ffd58a',gap:1.6,sh:[2,2]})+pencil(circ([[x,y,r]]),{c:'#f6c04e',d:'#c77a24',ol:'#ffe3a0',sh:[r*.3,r*.3]})};
function whirl(x,y,s){const d=`<path d="M${f(x-15*s)} ${f(y-16*s)}q${f(15*s)} ${f(-7*s)} ${f(30*s)} 0q${f(-4*s)} ${f(10*s)} ${f(-11*s)} ${f(16*s)}q${f(-1*s)} ${f(8*s)} ${f(-5*s)} ${f(15*s)}q${f(-4*s)} ${f(-7*s)} ${f(-5*s)} ${f(-15*s)}q${f(-7*s)} ${f(-6*s)} ${f(-9*s)} ${f(-16*s)}z"/>`;return pencil(d,{c:'#b9bec8',d:'#5d636e',ol:'#e4e8ee',base:[.35,.75],sh:[3*s,3*s]})+[-10,-3,4].map((o,i)=>`<path d="M${f(x-(12-i*3)*s)} ${f(y+o*s)}q${f((12-i*3)*s)} ${f(4*s)} ${f((24-i*6)*s)} 0" stroke="#eef1f5" stroke-width="${f(1.2*s)}" fill="none" opacity=".7"/>`).join('')}
return { flake, sun, whirl, pencil, circ, glow, ember, sky, drop, bolt, hail, soot, cap, arc, thunderBody, cloud, E, stack, bbox, f,
  SKY_CITY, SKY_DUSK, SKY_SMOG, setSeed: (v) => { seed = v; }, rnd: () => rnd() };
})();
