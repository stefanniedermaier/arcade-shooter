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
function pencil(shape,o){const {c,d,ol,ang=-32,gap=1.9,w=1.5,sh=[6,6],base=[.6,1],over=3.4,bg,soft}=o;const id='p'+(uid++);const b=bbox(shape);
 /* `soft`: the dark shading fades in from the top of the shape instead of ending at a hard line (the sky bands) */
 const shade=soft?`<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${id}m" maskUnits="userSpaceOnUse" ${BIG}><rect x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}g)"/></mask>`:`<mask id="${id}m" maskUnits="userSpaceOnUse" ${BIG}><rect ${BIG} fill="#fff"/><g fill="#000" transform="translate(${-sh[0]} ${-sh[1]})">${shape}</g></mask>`;
 let defs=`<mask id="${id}c" maskUnits="userSpaceOnUse" ${BIG}><g fill="#fff">${shape}</g>${over?`<g fill="none" stroke="#fff" stroke-width="${over}" stroke-dasharray="${dash()}" filter="url(#rough)">${shape}</g>`:''}</mask>${shade}`;
 if(ol) defs+=`<mask id="${id}o" maskUnits="userSpaceOnUse" ${BIG}><rect ${BIG} fill="#fff"/><g fill="#000">${shape}</g></mask>`;
 const body=lines(b,ang,gap,c,w,base)+lines(b,ang+9,gap*2,c,w*.8,[.25,.55])+(d?`<g mask="url(#${id}m)">${lines(b,ang+62,gap*.95,d,w,[.45,.9])}</g>`:'');
 const out=ol?`<g mask="url(#${id}o)" fill="none" stroke="${ol}" stroke-width="2.4" stroke-opacity=".85" filter="url(#rough)">${shape}</g>`:'';
 return `<defs>${defs}</defs>${bg?`<g fill="${bg}">${shape}</g>`:''}<g mask="url(#${id}c)" filter="url(#grain)">${body}</g>${out}`}
const circ=(cs)=>cs.map(([x,y,r])=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`).join('');
const glow=(x,y,r,c,op=.4)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" opacity="${op}" filter="url(#blur)"/>`;
const ember=(x,y,s,c='#ff9a3a')=>`${glow(x,y,10*s,'#ff6a1a',.5)}<path d="M${f(x-12*s)} ${f(y-3*s)}l${f(9*s)} ${f(3.2*s)}l${f(-8*s)} ${f(2*s)}zM${f(x+12*s)} ${f(y-3*s)}l${f(-9*s)} ${f(3.2*s)}l${f(8*s)} ${f(2*s)}z" fill="${c}" stroke="#ffd9a0" stroke-width="${f(.6*s)}" stroke-linejoin="round"/>`;
/* a lone band that starts below the top (the night's light dome) fades in from above: no hard upper edge */
function sky(w,h,bands){return `<rect width="${w}" height="${h}" fill="#1c1b21"/>`+bands.map(([y,hh,c,d],i)=>{const m='sk'+(uid++);const band=pencil(`<rect x="0" y="${y}" width="${w}" height="${hh}"/>`,{c,d,ang:-26,gap:2.6,base:[.35,.8],sh:[0,hh*.35],over:0,soft:1});return `<defs><mask id="${m}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect x="0" y="${y}" width="${w}" height="${hh}" fill="url(#${i?(i===bands.length-1?'fadeIn':'fadeBoth'):bands.length===1&&y>0?'fadeIn':'fadeOut'})"/></mask></defs><g mask="url(#${m})">${band}</g>`}).join('')}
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
  return pencil(body,{c:C[0],d:C[1],ol:C[2],base:[.35,.75],sh:[5*s,5*s]})+label+pencil(`<rect x="${f(capX-7*s)}" y="${f(y+cy*s)}" width="${f(14*s)}" height="${f(9*s)}" rx="${f(2*s)}"/>`,{c:'#c8402f',d:'#7a2418',ol:'#f08a7a',gap:2})+ember(x,y+(v===1?0:-5)*s,s*.6)},
 oil:(x,y,s)=>`<g opacity=".55">${[[-6,30,8],[6,28,6],[0,36,8]].map(([a,b,l])=>`<path d="M${f(x+a*s)} ${f(y+b*s)}v${f(l*s)}" stroke="#8a7ab0" stroke-width="${f(1.6*s)}" stroke-linecap="round"/>`).join('')}</g>`+pencil(`<path d="M${f(x)} ${f(y+26*s)}q${f(18*s)} ${f(-20*s)} ${f(17*s)} ${f(-33*s)}a${f(17*s)} ${f(17*s)} 0 0 0 ${f(-34*s)} 0q${f(-1*s)} ${f(13*s)} ${f(17*s)} ${f(33*s)}z"/>`,{c:'#3b3052',d:'#140f1c',ol:'#8f80b8',sh:[5*s,5*s]})+`<path d="M${f(x-11*s)} ${f(y+2*s)}q${f(11*s)} ${f(6*s)} ${f(22*s)} 0" stroke="#7fe0ff" stroke-width="${f(1.4*s)}" fill="none" opacity=".6"/><path d="M${f(x-8*s)} ${f(y+7*s)}q${f(8*s)} ${f(4*s)} ${f(16*s)} 0" stroke="#ff7fd0" stroke-width="${f(1.4*s)}" fill="none" opacity=".5"/>`+ember(x,y-9*s,s*.65,'#c9a0ff')
};
function stack(x,y,s,len=60){return pencil(`<rect x="${f(x-10*s)}" y="${f(y-len*s)}" width="${f(20*s)}" height="${f(len*s)}"/><rect x="${f(x-13*s)}" y="${f(y-(len+6)*s)}" width="${f(26*s)}" height="${f(8*s)}"/>`,{c:'#9a5038',d:'#5a2a1c',ol:'#c98a6e',sh:[5,5]})+glow(x,y-66*s,10*s,'#ff7a2a',.4)}
function flakeD(x,y,s){let p='';for(let i=0;i<6;i++){const a=i*Math.PI/3+.26;const P=(r,o)=>[x+Math.cos(a+o)*r*s,y+Math.sin(a+o)*r*s];const [ex,ey]=P(10,0),[mx,my]=P(5.6,0),[ax,ay]=P(8.4,.42),[bx,by]=P(8.4,-.42);p+=`M${f(x)} ${f(y)}L${f(ex)} ${f(ey)}M${f(mx)} ${f(my)}L${f(ax)} ${f(ay)}M${f(mx)} ${f(my)}L${f(bx)} ${f(by)}`}return p}
const flake=(x,y,s=1)=>{const d=flakeD(x,y,s);return `<g opacity=".7" filter="url(#halo)"><path d="${d}" stroke="#9fd4ff" stroke-width="${f(5*s)}" stroke-linecap="round" fill="none"/></g><path d="${d}" stroke="#6f93b0" stroke-width="${f(2.8*s)}" stroke-linecap="round" fill="none" filter="url(#rough)"/><path d="${d}" stroke="#eef8ff" stroke-width="${f(1.3*s)}" stroke-linecap="round" fill="none" filter="url(#grain)"/>`};
const sun=(x,y,r)=>{let rays='';for(let i=0;i<12;i++){const a=i*Math.PI/6,b=.13;rays+=`<path d="M${f(x+Math.cos(a-b)*r*1.1)} ${f(y+Math.sin(a-b)*r*1.1)}L${f(x+Math.cos(a)*r*1.6)} ${f(y+Math.sin(a)*r*1.6)}L${f(x+Math.cos(a+b)*r*1.1)} ${f(y+Math.sin(a+b)*r*1.1)}z"/>`}return glow(x,y,r*2.2,'#ffb347',.35)+pencil(rays,{c:'#f0a540',d:'#b8641e',ol:'#ffd58a',gap:1.6,sh:[2,2]})+pencil(circ([[x,y,r]]),{c:'#f6c04e',d:'#c77a24',ol:'#ffe3a0',sh:[r*.3,r*.3]})};
function whirl(x,y,s,dark=false){const d=`<path d="M${f(x-15*s)} ${f(y-16*s)}q${f(15*s)} ${f(-7*s)} ${f(30*s)} 0q${f(-4*s)} ${f(10*s)} ${f(-11*s)} ${f(16*s)}q${f(-1*s)} ${f(8*s)} ${f(-5*s)} ${f(15*s)}q${f(-4*s)} ${f(-7*s)} ${f(-5*s)} ${f(-15*s)}q${f(-7*s)} ${f(-6*s)} ${f(-9*s)} ${f(-16*s)}z"/>`;return pencil(d,dark?{c:'#7d8696',d:'#2e3440',ol:'#1c2028',base:[.35,.75],sh:[3*s,3*s]}:{c:'#b9bec8',d:'#5d636e',ol:'#e4e8ee',base:[.35,.75],sh:[3*s,3*s]})+[-10,-3,4].map((o,i)=>`<path d="M${f(x-(12-i*3)*s)} ${f(y+o*s)}q${f((12-i*3)*s)} ${f(4*s)} ${f((24-i*6)*s)} 0" stroke="${dark?'#1c2028':'#eef1f5'}" stroke-width="${f(1.2*s)}" fill="none" opacity=".7"/>`).join('')}
/* ---------- Forest (plan 04), from design/sketches/sketches-forest.html: warm cream paper, DARKER outlines ----------
 * Flowers have no eyes and never use orange; the evil ones keep the ember eye slits. */
const FOREST=(function(){
const eyes=(x,y,s)=>`${glow(x,y,10*s,'#ff6a1a',.45)}<path d="M${f(x-12*s)} ${f(y-3*s)}l${f(9*s)} ${f(3.2*s)}l${f(-8*s)} ${f(2*s)}zM${f(x+12*s)} ${f(y-3*s)}l${f(-9*s)} ${f(3.2*s)}l${f(8*s)} ${f(2*s)}z" fill="#ff8a2a" stroke="#7a2a08" stroke-width="${f(.8*s)}" stroke-linejoin="round"/>`;
const PAPER='<defs><filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="2" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .25  0 0 0 .5 -.12"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>';
/* cream paper with pencil bands that fade into each other; `paper:false` leaves the base out (a layer to fade over the sky) */
function sky(w,h,bands,paper=true){return (paper?PAPER+`<rect width="${w}" height="${h}" fill="#f6efdc"/><rect width="${w}" height="${h}" filter="url(#paper)" fill="#fff"/>`:'')+bands.map(([y,hh,c,d],i)=>{const m='sk'+(uid++);const band=pencil(`<rect x="0" y="${y}" width="${w}" height="${hh}"/>`,{c,d,ang:-26,gap:3,base:[.25,.6],sh:[0,hh*.35],over:0,soft:1,w:1.3});return `<defs><mask id="${m}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect x="0" y="${y}" width="${w}" height="${hh}" fill="url(#${i?(i===bands.length-1?'fadeIn':'fadeBoth'):bands.length===1&&y>0?'fadeIn':'fadeOut'})"/></mask></defs><g mask="url(#${m})">${band}</g>`}).join('')}
const SKY_CLEAR=(w,h)=>[[0,h*.7,'#a8d4ee','#86bbdf'],[h*.55,h*.45,'#b9da98','#8fbb72']];
const SKY_HAZE=(w,h)=>[[0,h*.6,'#e6d29c','#cdb072'],[h*.4,h*.6,'#c4d79a','#99b674']];
const halo=(shape,x,y,c,op,k)=>`<g opacity="${op}" filter="url(#halo)"><g fill="${c}" transform="translate(${f(x)} ${f(y)}) scale(${k}) translate(${f(-x)} ${f(-y)})">${shape}</g></g>`;
const dropS=(x,y,s)=>`<path d="M${f(x)} ${f(y-10*s)}q${f(6*s)} ${f(9*s)} ${f(5.5*s)} ${f(14*s)}a${f(5.5*s)} ${f(5.5*s)} 0 0 1 ${f(-11*s)} 0q${f(-.5*s)} ${f(-5*s)} ${f(5.5*s)} ${f(-14*s)}z"/>`;
const drop=(x,y,s=1)=>halo(dropS(x,y,s),x,y,'#5fb0f0',.6,1.5)+pencil(dropS(x,y,s),{c:'#6fb8ee',d:'#2f6fa8',ol:'#1f4f80',gap:1.6*Math.max(1,s/2),w:1.1*Math.max(1,s/2.5),sh:[2*s,2*s],bg:'#d8eeff'});
/* a small flame (forest enemy shots): a teardrop with its tip up, a yellow core inside */
const flameS=(x,y,s)=>`<path d="M${f(x)} ${f(y-12*s)}q${f(7*s)} ${f(8*s)} ${f(6*s)} ${f(15*s)}a${f(6*s)} ${f(6*s)} 0 0 1 ${f(-12*s)} 0q${f(-1*s)} ${f(-7*s)} ${f(6*s)} ${f(-15*s)}z"/>`;
const flameCore=(x,y,s)=>`<path d="M${f(x)} ${f(y-4*s)}q${f(3.5*s)} ${f(4*s)} ${f(3*s)} ${f(7.5*s)}a${f(3*s)} ${f(3*s)} 0 0 1 ${f(-6*s)} 0q${f(-.5*s)} ${f(-3.5*s)} ${f(3*s)} ${f(-7.5*s)}z"/>`;
const flame=(x,y,s=1)=>halo(flameS(x,y,s),x,y,'#ff7a1a',.7,1.6)+pencil(flameS(x,y,s),{c:'#ff9a2a',d:'#c44a10',ol:'#6a2406',gap:1.3,w:1,sh:[1.5*s,1.5*s],base:[.75,1],bg:'#ffb860'})+pencil(flameCore(x,y,s),{c:'#ffe27a',d:'#ffb02a',ol:'#ffb02a',gap:1.2,w:.8,sh:[0,0],base:[.6,.9],bg:'#fff4c0',over:0});
const cloudS=(x,y,s)=>circ(CLOUD.map(([a,b,r])=>[x+a*s,y+b*s,r*s]));
const cloud=(x,y,s,c='#c6d6ea',d='#7d93b4',ol='#4f6688',bg='#f4f8fd')=>glow(x,y+6*s,40*s,'#8fa9c8',.22)+pencil(cloudS(x,y,s),{c,d,ol,gap:1.7,sh:[7*s,7*s],base:[.45,.9],bg});
const RB=['#e0524a','#e8963a','#e8cf48','#5fb46a','#4a8fd8','#7a62d0'];
/* rainbow arc: concentric pencil bands (clipped at clipY, so the lower part can stay behind something) */
function rainbow(cx,cy,r,bw,clipY,gap=1.6){const id='rb'+(uid++);return `<defs><clipPath id="${id}"><rect x="${cx-r-10}" y="${cy-r-10}" width="${2*r+20}" height="${clipY-(cy-r-10)}"/></clipPath></defs><g clip-path="url(#${id})" opacity=".9">`+RB.map((c,i)=>{const ro=r-i*bw,ri=ro-bw;return pencil(`<path d="M${f(cx-ro)} ${f(cy)}A${f(ro)} ${f(ro)} 0 0 1 ${f(cx+ro)} ${f(cy)}H${f(cx+ri)}A${f(ri)} ${f(ri)} 0 0 0 ${f(cx-ri)} ${f(cy)}Z"/>`,{c,gap,base:[.55,.95],ang:-60,over:0,w:1.3})}).join('')+`</g>`}
const stem=(x,y,len,s,lean=0)=>pencil(`<path d="M${f(x-1.6*s)} ${f(y)}q${f(lean*s)} ${f(len*.5*s)} ${f(-lean*.4*s)} ${f(len*s)}h${f(3.2*s)}q${f(lean*.4*s+1)} ${f(-len*.5*s)} ${f(-lean*s+1)} ${f(-len*s)}z"/><path d="M${f(x)} ${f(y+len*.55*s)}q${f(12*s)} ${f(-4*s)} ${f(16*s)} ${f(4*s)}q${f(-10*s)} ${f(4*s)} ${f(-16*s)} ${f(-4*s)}z"/>`,{c:'#7fb069',d:'#4f7a45',ol:'#365a2e',gap:1.6,sh:[2*s,2*s],bg:'#d9ebc8'});
const PETAL=[['#e98bb4','#b8507e','#7a2a50','#fbe0ec'],['#a98bd8','#7558a8','#43306e','#ebe2fa'],['#f1eef6','#b9b2c8','#6e6884','#ffffff']];
const F={
 bud:(x,y,s,open,col=0)=>{const P=PETAL[col];
  if(!open) return stem(x,y+8*s,34,s,3)+pencil(`<path d="M${f(x)} ${f(y-14*s)}q${f(10*s)} ${f(10*s)} ${f(8*s)} ${f(20*s)}q${f(-8*s)} ${f(6*s)} ${f(-16*s)} 0q${f(-2*s)} ${f(-10*s)} ${f(8*s)} ${f(-20*s)}z"/>`,{c:P[0],d:P[1],ol:P[2],sh:[3*s,3*s],bg:P[3]})+pencil(`<path d="M${f(x-9*s)} ${f(y+2*s)}q${f(4*s)} ${f(10*s)} ${f(9*s)} ${f(8*s)}q${f(5*s)} ${f(2*s)} ${f(9*s)} ${f(-8*s)}q${f(-4*s)} ${f(4*s)} ${f(-9*s)} ${f(3*s)}q${f(-5*s)} ${f(1*s)} ${f(-9*s)} ${f(-3*s)}z"/>`,{c:'#7fb069',d:'#4f7a45',ol:'#365a2e',gap:1.4,sh:[2*s,2*s],bg:'#d9ebc8'});
  let pet='';for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;pet+=`<ellipse cx="${f(x+Math.cos(a)*11*s)}" cy="${f(y+Math.sin(a)*11*s)}" rx="${f(9*s)}" ry="${f(6.5*s)}" transform="rotate(${f(a*180/Math.PI)} ${f(x+Math.cos(a)*11*s)} ${f(y+Math.sin(a)*11*s)})"/>`}
  return stem(x,y+8*s,34,s,1)+pencil(pet,{c:P[0],d:P[1],ol:P[2],sh:[3*s,3*s],bg:P[3]})+pencil(circ([[x,y,5.5*s]]),{c:'#f2e28a',d:'#c9ac48',ol:'#7a6420',gap:1.3,sh:[1.5*s,1.5*s],bg:'#fff6c8'})},
 /* ONE bell of a bellflower vine (the waves send three side by side), with a piece of vine to each side so neighbours join up */
 bell:(x,y,s,open)=>{const vineBit=pencil(`<path d="M${f(x-19*s)} ${f(y-1*s)}q${f(19*s)} ${f(-9*s)} ${f(38*s)} 0v${f(3*s)}q${f(-19*s)} ${f(-8*s)} ${f(-38*s)} 0z"/>`,{c:'#7fb069',d:'#4f7a45',ol:'#365a2e',gap:1.5,sh:[2,2],bg:'#d9ebc8'});
  return vineBit+`<path d="M${f(x)} ${f(y-3*s)}v${f(6*s)}" stroke="#4f7a45" stroke-width="${f(1.4*s)}"/>`+(open?pencil(`<path d="M${f(x-5*s)} ${f(y+3*s)}q${f(-1*s)} ${f(9*s)} ${f(-7*s)} ${f(14*s)}q${f(12*s)} ${f(3*s)} ${f(24*s)} 0q${f(-6*s)} ${f(-5*s)} ${f(-7*s)} ${f(-14*s)}z"/>`,{c:'#a98bd8',d:'#7558a8',ol:'#43306e',gap:1.4,sh:[2*s,2*s],bg:'#ebe2fa'})
   :pencil(`<path d="M${f(x)} ${f(y+2*s)}q${f(6*s)} ${f(6*s)} ${f(4*s)} ${f(15*s)}q${f(-4*s)} ${f(3*s)} ${f(-8*s)} 0q${f(-2*s)} ${f(-9*s)} ${f(4*s)} ${f(-15*s)}z"/>`,{c:'#9fb87a',d:'#6a8a52',ol:'#3c5a2e',gap:1.4,sh:[2*s,2*s],bg:'#e6efd4'}))},
 dandelion:(x,y,s,open)=>{let l='';const n=open?0:22;for(let i=0;i<n;i++){const a=i*Math.PI*2/n;l+=`M${f(x)} ${f(y)}l${f(Math.cos(a)*13*s)} ${f(Math.sin(a)*13*s)}`}
  if(!open) return stem(x,y+4*s,36,s,2)+glow(x,y,16*s,'#ffffff',.7)+`<path d="${l}" stroke="#8a8f80" stroke-width="${f(.9*s)}" opacity=".8"/>`+pencil(circ([[x,y,13*s]]),{c:'#e4e6dc',d:'#a8ad9a',ol:'#5c6250',gap:1.5,base:[.3,.6],sh:[3*s,3*s],over:0})+pencil(circ([[x,y,3*s]]),{c:'#b8a25a',gap:1});
  let seeds='';for(let i=0;i<9;i++){const sx=x-26*s+rnd()*52*s,sy=y-34*s+rnd()*40*s;seeds+=`<path d="M${f(sx)} ${f(sy+6*s)}v${f(-6*s)}m0 0l${f(-4*s)} ${f(-3*s)}m${f(4*s)} ${f(3*s)}l${f(4*s)} ${f(-3*s)}m${f(-4*s)} ${f(3*s)}v${f(-5*s)}" stroke="#6e7462" stroke-width="${f(.9*s)}" fill="none" stroke-linecap="round"/>`}
  return stem(x,y+4*s,36,s,2)+pencil(circ([[x,y,3.2*s]]),{c:'#9ca07a',ol:'#5c6250',gap:1})+seeds},
 sunflower:(x,y,s,open)=>{const st=pencil(`<path d="M${f(x-3*s)} ${f(y+16*s)}v${f(60*s)}h${f(6*s)}v${f(-60*s)}z"/><path d="M${f(x)} ${f(y+48*s)}q${f(-22*s)} ${f(-12*s)} ${f(-28*s)} ${f(2*s)}q${f(16*s)} ${f(8*s)} ${f(28*s)} ${f(-2*s)}zM${f(x)} ${f(y+36*s)}q${f(22*s)} ${f(-12*s)} ${f(28*s)} ${f(2*s)}q${f(-16*s)} ${f(8*s)} ${f(-28*s)} ${f(-2*s)}z"/>`,{c:'#7fb069',d:'#4f7a45',ol:'#365a2e',gap:1.7,sh:[3*s,3*s],bg:'#d9ebc8'});
  if(!open) return st+pencil(`<ellipse cx="${f(x+4*s)}" cy="${f(y+6*s)}" rx="${f(18*s)}" ry="${f(14*s)}" transform="rotate(30 ${f(x+4*s)} ${f(y+6*s)})"/>`,{c:'#8fb66c',d:'#5a8446',ol:'#365a2e',sh:[4*s,4*s],bg:'#dcecc8'})+`<path d="M${f(x-10*s)} ${f(y+2*s)}l${f(-4*s)} ${f(-6*s)}M${f(x-4*s)} ${f(y-6*s)}l${f(-2*s)} ${f(-7*s)}M${f(x+6*s)} ${f(y-8*s)}l${f(2*s)} ${f(-7*s)}" stroke="#4f7a45" stroke-width="${f(1.6*s)}" stroke-linecap="round"/>`;
  let pet='';for(let i=0;i<14;i++){const a=i*Math.PI*2/14,px=x+Math.cos(a)*21*s,py=y+Math.sin(a)*21*s;pet+=`<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(10*s)}" ry="${f(4.5*s)}" transform="rotate(${f(a*180/Math.PI)} ${f(px)} ${f(py)})"/>`}
  return st+pencil(pet,{c:'#f0e27a',d:'#c9b43e',ol:'#6e6214',gap:1.5,sh:[3*s,3*s],bg:'#fff8cc'})+pencil(circ([[x,y,13*s]]),{c:'#8a6a3e',d:'#4e3a1e',ol:'#3a2a12',gap:1.4,sh:[3*s,3*s],bg:'#c8ae86'})}
};
const E={
 beetle:(x,y,s)=>{let legs='';for(let i=-1;i<=1;i++){legs+=`M${f(x-12*s)} ${f(y+i*7*s)}l${f(-9*s)} ${f(i*4*s-2*s)}M${f(x+12*s)} ${f(y+i*7*s)}l${f(9*s)} ${f(i*4*s-2*s)}`}
  return `<path d="${legs}" stroke="#3a2a1e" stroke-width="${f(2*s)}" stroke-linecap="round"/>`+pencil(`<ellipse cx="${f(x)}" cy="${f(y+3*s)}" rx="${f(14*s)}" ry="${f(17*s)}"/><ellipse cx="${f(x)}" cy="${f(y-15*s)}" rx="${f(9*s)}" ry="${f(6*s)}"/>`,{c:'#6a4a32',d:'#2e1e12',ol:'#1e140a',sh:[4*s,4*s],bg:'#a88a6c'})+`<path d="M${f(x)} ${f(y-10*s)}v${f(30*s)}" stroke="#1e140a" stroke-width="${f(1.4*s)}"/><path d="M${f(x-4*s)} ${f(y-20*s)}l${f(-5*s)} ${f(-7*s)}M${f(x+4*s)} ${f(y-20*s)}l${f(5*s)} ${f(-7*s)}" stroke="#3a2a1e" stroke-width="${f(1.6*s)}" stroke-linecap="round"/>`+eyes(x,y-15*s,s*.55)},
 sprite:(x,y,s)=>glow(x,y,26*s,'#ff8a2a',.35)+pencil(`<path d="M${f(x)} ${f(y-30*s)}q${f(6*s)} ${f(12*s)} ${f(14*s)} ${f(16*s)}q${f(8*s)} ${f(10*s)} ${f(4*s)} ${f(22*s)}q${f(-6*s)} ${f(14*s)} ${f(-18*s)} ${f(14*s)}q${f(-12*s)} 0 ${f(-18*s)} ${f(-14*s)}q${f(-4*s)} ${f(-12*s)} ${f(6*s)} ${f(-20*s)}q${f(-2*s)} ${f(8*s)} ${f(4*s)} ${f(10*s)}q${f(-2*s)} ${f(-16*s)} ${f(8*s)} ${f(-28*s)}z"/>`,{c:'#f6862a',d:'#c4401a',ol:'#7a2206',sh:[4*s,4*s],bg:'#ffc46a'})+pencil(`<ellipse cx="${f(x)}" cy="${f(y+8*s)}" rx="${f(9*s)}" ry="${f(11*s)}"/>`,{c:'#ffd86a',ol:'#c4701a',gap:1.4,over:0,bg:'#fff0b0'})+eyes(x,y+6*s,s*.6),
 match:(x,y,s,v=0)=>{const one=(mx,my,rot,burnt)=>`<g transform="rotate(${rot} ${f(mx)} ${f(my)})">`+pencil(`<rect x="${f(mx-3.5*s)}" y="${f(my-14*s)}" width="${f(7*s)}" height="${f(46*s)}" rx="${f(1*s)}"/>`,{c:burnt?'#6a5a4a':'#e6c88e',d:burnt?'#3a2e24':'#b08a52',ol:burnt?'#2a2018':'#6e5228',gap:1.6,sh:[2*s,2*s],bg:burnt?'#8a7a6a':'#f6e6c4'})+pencil(`<ellipse cx="${f(mx)}" cy="${f(my-17*s)}" rx="${f(6.5*s)}" ry="${f(9*s)}"/>`,{c:burnt?'#3a302a':'#c8402f',d:burnt?'#1a1410':'#7a2418',ol:burnt?'#140e0a':'#4a1408',gap:1.4,sh:[2*s,2*s],bg:burnt?'#5a504a':'#e88a7a'})+(burnt?`<path d="M${f(mx-2*s)} ${f(my-26*s)}q${f(-4*s)} ${f(-8*s)} ${f(2*s)} ${f(-14*s)}" stroke="#9a9488" stroke-width="${f(1.2*s)}" fill="none" opacity=".7"/>`:glow(mx,my-30*s,9*s,'#ff9a2a',.6)+pencil(`<path d="M${f(mx)} ${f(my-38*s)}q${f(5*s)} ${f(6*s)} ${f(3*s)} ${f(11*s)}q${f(-3*s)} ${f(3*s)} ${f(-6*s)} 0q${f(-2*s)} ${f(-5*s)} ${f(3*s)} ${f(-11*s)}z"/>`,{c:'#ffa83a',ol:'#a8460e',gap:1.2,over:0,bg:'#ffe08a'}))+eyes(mx,my-16*s,s*.42)+`</g>`;
  return v===0?one(x,y,-8,false):v===1?one(x-9*s,y,-20,false)+one(x+9*s,y,20,false):one(x,y,10,true)},
 grill:(x,y,s)=>{let grate='';for(let i=-3;i<=3;i++)grate+=`M${f(x+i*7*s)} ${f(y-9*s)}v${f(16*s)}`;
  return pencil(`<path d="M${f(x-28*s)} ${f(y-8*s)}h${f(56*s)}l${f(-5*s)} ${f(18*s)}h${f(-46*s)}z"/>`,{c:'#b8bcc2',d:'#6c7278',ol:'#3c4248',sh:[4*s,4*s],bg:'#e4e6ea'})+glow(x,y-6*s,22*s,'#ff6a1a',.5)+pencil(circ([[x-14*s,y-8*s,5*s],[x-4*s,y-10*s,6*s],[x+8*s,y-9*s,5.5*s],[x+18*s,y-8*s,4*s]]),{c:'#e8641e',d:'#8a2a0a',ol:'#4a1404',gap:1.3,sh:[2*s,2*s],bg:'#ffb070'})+`<path d="${grate}M${f(x-26*s)} ${f(y-9*s)}h${f(52*s)}" stroke="#4a5058" stroke-width="${f(1.4*s)}"/>`+`<path d="M${f(x-18*s)} ${f(y+10*s)}l${f(-6*s)} ${f(10*s)}M${f(x+18*s)} ${f(y+10*s)}l${f(6*s)} ${f(10*s)}" stroke="#4a5058" stroke-width="${f(2*s)}" stroke-linecap="round"/>`+eyes(x,y+3*s,s*.6)},
 /* the telegraph line is drawn by the game */
 shard:(x,y,s)=>pencil(`<path d="M${f(x-6*s)} ${f(y-26*s)}l${f(20*s)} ${f(10*s)}l${f(4*s)} ${f(24*s)}l${f(-14*s)} ${f(18*s)}l${f(-18*s)} ${f(-14*s)}l${f(-2*s)} ${f(-20*s)}z"/>`,{c:'#8fc4b4',d:'#4a8474',ol:'#24504a',sh:[4*s,4*s],base:[.35,.7],bg:'#e2f4ee'})+`<path d="M${f(x-4*s)} ${f(y-18*s)}l${f(8*s)} ${f(26*s)}M${f(x+6*s)} ${f(y-16*s)}l${f(4*s)} ${f(12*s)}" stroke="#ffffff" stroke-width="${f(2*s)}" opacity=".9" stroke-linecap="round"/>`+eyes(x,y+4*s,s*.5),
 cone:(x,y,s)=>{let sc='';for(let r=0;r<5;r++){const n=r%2?3:2;for(let i=0;i<n;i++){const sx=x+(i-(n-1)/2)*10*s,sy=y-16*s+r*8*s;sc+=`<path d="M${f(sx-6*s)} ${f(sy)}q${f(6*s)} ${f(9*s)} ${f(12*s)} 0q${f(-6*s)} ${f(3*s)} ${f(-12*s)} 0z"/>`}}
  return glow(x,y,34*s,'#ff7a1a',.38)+pencil(`<path d="M${f(x)} ${f(y+30*s)}q${f(18*s)} ${f(-16*s)} ${f(16*s)} ${f(-34*s)}q${f(-2*s)} ${f(-14*s)} ${f(-16*s)} ${f(-16*s)}q${f(-14*s)} ${f(2*s)} ${f(-16*s)} ${f(16*s)}q${f(-2*s)} ${f(18*s)} ${f(16*s)} ${f(34*s)}z"/>`,{c:'#8a5a32',d:'#4a2a14',ol:'#2a1406',sh:[5*s,5*s],bg:'#c8986a'})+pencil(sc,{c:'#e8762a',d:'#a8400e',ol:'#5a1e04',gap:1.3,sh:[2*s,2*s],base:[.55,.95]})+eyes(x,y-2*s,s*.6)}
};
/* the Clear-Cutter, drawn in field coordinates (the machine's centre is x 200 in these pieces) */
const blade=(x,y,r)=>{let t='';for(let i=0;i<16;i++){const a=i*Math.PI/8;t+=(i?'L':'M')+f(x+Math.cos(a)*r)+' '+f(y+Math.sin(a)*r)+'L'+f(x+Math.cos(a+.2)*(r+6))+' '+f(y+Math.sin(a+.2)*(r+6))}return pencil(`<path d="${t}z"/>`,{c:'#c8ccd2',d:'#7c8288',ol:'#3a4046',gap:1.5,sh:[3,3],bg:'#eef0f2'})+`<circle cx="${x}" cy="${y}" r="5" fill="#3a4046"/>`};
const CUT={
 /* tracks, hull and cab, 200 x 104, the top of the cab at y 0 */
 body:()=>pencil(`<rect x="10" y="68" width="180" height="34" rx="17"/>`,{c:'#4e5250',d:'#262a28',ol:'#141614',sh:[6,6],bg:'#8a8e8a'})+circ([[30,85,9],[70,85,9],[130,85,9],[170,85,9]]).replace(/<circle/g,'<circle fill="#2a2e2c" stroke="#9a9e9a" stroke-width="2"')
  +pencil(`<path d="M20 68V28q0 -10 10 -10h140q10 0 10 10V68z"/>`,{c:'#6e8a4a',d:'#3e5428',ol:'#22300e',sh:[10,8],bg:'#bcd0a0'})
  +pencil(`<path d="M68 18V-24q0 -6 6 -6h52q6 0 6 6V18z"/>`,{c:'#6e8a4a',d:'#3e5428',ol:'#22300e',sh:[6,6],bg:'#bcd0a0'})+pencil(`<rect x="76" y="-22" width="48" height="28" rx="3"/>`,{c:'#3a4440',d:'#1a201e',ol:'#0e1210',gap:1.6,sh:[3,3],bg:'#5a6460'})+eyes(100,-7,1.15)
  +`<path d="M20 52h160" stroke="#e8c84a" stroke-width="6" stroke-dasharray="12 10" opacity=".9"/>`,
 /* a saw arm with its blade; the blade's centre is the origin, the arm reaches towards +x / +y (mirrored for the right one) */
 saw:(mirror)=>`<g transform="${mirror?'scale(-1 1)':''}">`+pencil(`<path d="M6 -4L58 56l-12 10L-6 6z"/>`,{c:'#5e7a3e',d:'#344a20',ol:'#1e2c0c',sh:[4,4],bg:'#b4c89a'})+blade(0,0,24)+`</g>`,
 /* the same arm with its blade thrown: an empty hub at the origin, and the blade alone (it flies like a boomerang) */
 arm:(mirror)=>`<g transform="${mirror?'scale(-1 1)':''}">`+pencil(`<path d="M6 -4L58 56l-12 10L-6 6z"/>`,{c:'#5e7a3e',d:'#344a20',ol:'#1e2c0c',sh:[4,4],bg:'#b4c89a'})+`<circle cx="0" cy="0" r="7" fill="#3a4046" stroke="#8a9096" stroke-width="2"/></g>`,
 blade:()=>blade(0,0,24),
 /* phase 3's stream of flames: a cone pointing up from the nozzle at the origin, `L` long and `W` half wide at its end
    (the game's SWEEP_REACH and SWEEP_ARC); wavy sides, rounded tongues licking up at the far end, an orange body with a
    dark-red pencil outline, a yellow middle and a pale core near the nozzle, like the small flames of the forest */
 cone:(L=520,W=133)=>{
  const smooth=(pts)=>{let d=`M${f(pts[0][0])} ${f(pts[0][1])}`;for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
   d+=`C${f(p1[0]+(p2[0]-p0[0])/6)} ${f(p1[1]+(p2[1]-p0[1])/6)} ${f(p2[0]-(p3[0]-p1[0])/6)} ${f(p2[1]-(p3[1]-p1[1])/6)} ${f(p2[0])} ${f(p2[1])}`}return `<path d="${d}Z"/>`};
  /* one flame shape: half width k·W at the end, length m·L, n tongues; the sides wave a little more towards the end */
  const shape=(k,m,n,ph)=>{const side=(sg)=>{const out=[];for(let i=1;i<=9;i++){const t=i/10;const y=-L*m*t*.9;const x=sg*(3+(W*k-3)*Math.pow(t,.85))+sg*Math.sin(t*9+ph+(sg>0?1.7:0))*W*k*.07*t;out.push([x,y])}return out};
   const left=side(-1),right=side(1).reverse();const top=[];
   for(let i=0;i<=n*2;i++){const u=i/(n*2);const x=-W*k*.98+u*2*W*k*.98;const tip=i%2===0;const lift=tip?(.1+.06*Math.sin(i*2.3+ph)):-.04;
    const y=-L*m*(.9+lift)+Math.abs(x)/(W*k)*L*m*.04;top.push([x*(tip?1:.97),y])}
   return smooth([[0,0],...left,...top,...right])};
  const outer=shape(1,1,5,0),mid=shape(.62,.86,4,1.3),core=shape(.28,.55,3,2.1);
  return halo(outer,0,-L/2,'#ff7a1a',.45,1.04)
   +pencil(outer,{c:'#ff8a22',d:'#c8401a',ol:'#7a2206',ang:-60,gap:2.4,w:1.6,sh:[10,14],base:[.7,1],bg:'#ffb05a'})
   +pencil(mid,{c:'#ffb42e',d:'#f07a1a',ang:-58,gap:2.1,w:1.4,sh:[6,10],base:[.7,1],bg:'#ffd068',over:0})
   +pencil(core,{c:'#ffe27a',d:'#ffc23a',ang:-55,gap:1.8,w:1.2,sh:[0,0],base:[.6,.9],bg:'#fff2b8',over:0})},
 burner:()=>pencil(`<rect x="-11" y="12" width="22" height="28" rx="3"/>`,{c:'#8a8e92',d:'#4a4e52',ol:'#22262a',sh:[3,3],bg:'#d4d6d8'})+glow(0,0,20,'#ff7a1a',.55)+pencil(`<path d="M0 -28q10 14 8 26q-4 10 -8 12q-6 -2 -9 -12q-2 -12 9 -26z"/>`,{c:'#ffa83a',d:'#d4501a',ol:'#7a2206',gap:1.3,sh:[2,2],bg:'#ffe08a'})
};
return {eyes,sky,SKY_CLEAR,SKY_HAZE,flame,drop,cloud,rainbow,F,E,CUT,stem,halo};
})();
/* ---------- Mountains (plan 05): ported from design/sketches/sketches-ice.html ---------- */
const ICE=(function(){
const eyes=FOREST.eyes;
const SNOW={c:'#e6edf2',d:'#9fb2c4',ol:'#4a5e72',bg:'#fbfdfe'};
const DIRTY={c:'#cbc5bb',d:'#8a8276',ol:'#4e463c',bg:'#ece8e1'};
const ROCK={c:'#9aa4ae',d:'#5c6670',ol:'#2e3640',bg:'#dde2e6'};
const ICEC={c:'#9fd8de',d:'#4f9aa6',ol:'#1f5a64',bg:'#e2f6f8'};
const SOOT={c:'#5a5048',d:'#1e1a18',ol:'#0e0c0a',bg:'#8a827a'};
const SMOKE={c:'#8a8076',d:'#4a423a',ol:'#2a241e',bg:'#cfc8be'};
const SKY_FOEHN=(w,h)=>[[0,h*.6,'#ddd2ae','#bcae88'],[h*.45,h*.55,'#c6c2b8','#8f8a80']];
const SKY_FROST=(w,h)=>[[0,h*.65,'#bfd8ec','#96b8d4'],[h*.5,h*.5,'#eef3f7','#b4c4d2']];
const PAPER='<defs><filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="2" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .35  0 0 0 0 .4  0 0 0 0 .45  0 0 0 .5 -.12"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>';
/* cool pale paper with pencil bands that fade into each other; `paper:false` leaves the base out (a layer to fade over the sky) */
function sky(w,h,bands,paper=true){return (paper?PAPER+`<rect width="${w}" height="${h}" fill="#edf1f4"/><rect width="${w}" height="${h}" filter="url(#paper)" fill="#fff"/>`:'')+bands.map(([y,hh,c,d],i)=>{const m='sk'+(uid++);const band=pencil(`<rect x="0" y="${y}" width="${w}" height="${hh}"/>`,{c,d,ang:-26,gap:3,base:[.25,.6],sh:[0,hh*.35],over:0,soft:1,w:1.3});return `<defs><mask id="${m}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect x="0" y="${y}" width="${w}" height="${hh}" fill="url(#${i?(i===bands.length-1?'fadeIn':'fadeBoth'):bands.length===1&&y>0?'fadeIn':'fadeOut'})"/></mask></defs><g mask="url(#${m})">${band}</g>`}).join('')}
const specks=(x,y,w,h,n,c='#2a2420')=>{let p='';for(let i=0;i<n;i++)p+=`<circle cx="${f(x+rnd()*w)}" cy="${f(y+rnd()*h)}" r="${f(.6+rnd()*1.3)}"/>`;return `<g fill="${c}" opacity=".7">${p}</g>`};
function flakeD(x,y,s){let p='';for(let i=0;i<6;i++){const a=i*Math.PI/3+.26;const P=(r,o)=>[x+Math.cos(a+o)*r*s,y+Math.sin(a+o)*r*s];const [ex,ey]=P(10,0),[mx,my]=P(5.6,0),[ax,ay]=P(8.4,.42),[bx,by]=P(8.4,-.42);p+=`M${f(x)} ${f(y)}L${f(ex)} ${f(ey)}M${f(mx)} ${f(my)}L${f(ax)} ${f(ay)}M${f(mx)} ${f(my)}L${f(bx)} ${f(by)}`}return p}
function peak(cx,top,hw,base,k,dirty){const sy=top+(base-top)*k,sw=hw*k;
 let s=pencil(`<path d="M${f(cx-hw)} ${f(base)}L${f(cx)} ${f(top)}L${f(cx+hw)} ${f(base)}Z"/>`,{...ROCK,gap:2.2,sh:[hw*.5,0],base:[.4,.75]});
 const cap=`<path d="M${f(cx)} ${f(top)}L${f(cx+sw)} ${f(sy)}L${f(cx+sw*.45)} ${f(sy-5)}L${f(cx+sw*.1)} ${f(sy+7)}L${f(cx-sw*.35)} ${f(sy-3)}L${f(cx-sw*.7)} ${f(sy+5)}L${f(cx-sw)} ${f(sy)}Z"/>`;
 s+=pencil(cap,{...(dirty?DIRTY:SNOW),gap:2.2,sh:[sw*.6,0],base:[.35,.7]});
 if(dirty)s+=specks(cx-sw*.6,top+(sy-top)*.35,sw*1.2,(sy-top)*.6,Math.round(sw/3));
 return s}
function pine(x,y,s,snowy){const tiers=[[0,18],[-12,14],[-22,10]];let p='',sn='';
 tiers.forEach(([dy,w])=>{p+=`<path d="M${f(x-w*s)} ${f(y+(dy+6)*s)}L${f(x)} ${f(y+(dy-14)*s)}L${f(x+w*s)} ${f(y+(dy+6)*s)}Z"/>`;
  sn+=`<path d="M${f(x-w*.55*s)} ${f(y+(dy-3)*s)}L${f(x)} ${f(y+(dy-14)*s)}L${f(x+w*.55*s)} ${f(y+(dy-3)*s)}q${f(-w*.55*s)} ${f(-3*s)} ${f(-w*1.1*s)} 0z"/>`});
 return pencil(`<rect x="${f(x-2*s)}" y="${f(y+4*s)}" width="${f(4*s)}" height="${f(8*s)}"/>`,{c:'#8a6e54',d:'#4e3a28',ol:'#2e2214',gap:1.4,sh:[1,1],bg:'#c8b49c'})
  +pencil(p,{c:'#5e8a74',d:'#2f5244',ol:'#1c3a2e',gap:1.6,sh:[4*s,4*s],bg:'#cfe0d6'})
  +pencil(sn,{...(snowy?SNOW:DIRTY),gap:1.4,sh:[0,2],over:1.5})}
const glacier=(x,y,w,h)=>pencil(`<path d="M${f(x)} ${f(y)}q${f(w*.5)} ${f(-h*.3)} ${f(w)} 0l${f(-w*.18)} ${f(h)}q${f(-w*.32)} ${f(h*.15)} ${f(-w*.64)} 0z"/>`,{...ICEC,gap:2,sh:[w*.3,4],base:[.45,.85]})
 +`<path d="M${f(x+w*.3)} ${f(y+h*.2)}l${f(w*.06)} ${f(h*.5)}M${f(x+w*.55)} ${f(y+h*.1)}l${f(-w*.04)} ${f(h*.6)}" stroke="#1f5a64" stroke-width="1.2" opacity=".6"/>`;
function snowballOnly(x,y,s){const r=14*s;return pencil(circ([[x,y,r]]),{...DIRTY,sh:[r*.45,r*.45],gap:1.6})+specks(x-r*.7,y-r*.7,r*1.4,r*1.4,Math.round(r*.8))}
const E={
 blackSnow:(x,y,s)=>{const d=flakeD(x,y,s*1.75);return `<path d="${d}" stroke="#0e0c0a" stroke-width="${f(3.4*s)}" stroke-linecap="round" fill="none" filter="url(#rough)"/><path d="${d}" stroke="#6a5e54" stroke-width="${f(1.3*s)}" stroke-linecap="round" fill="none"/>`
  +pencil(`<path d="${Array.from({length:6},(_,i)=>{const a=i*Math.PI/3+.26;return (i?'L':'M')+f(x+Math.cos(a)*7*s)+' '+f(y+Math.sin(a)*7*s)}).join('')}z"/>`,{...SOOT,gap:1.2,sh:[2*s,2*s],over:1.5})+eyes(x,y+.5*s,s*.4)},
 snowball:(x,y,s,big)=>{const r=(big?20:14)*s;return pencil(circ([[x,y,r]]),{...DIRTY,sh:[r*.45,r*.45],gap:1.7})
  +specks(x-r*.7,y-r*.7,r*1.4,r*1.4,Math.round(r*.9))+`<path d="M${f(x-r*.55)} ${f(y+r*.5)}q${f(r*.6)} ${f(r*.35)} ${f(r*1.1)} ${f(-r*.1)}" stroke="#4e463c" stroke-width="${f(1.1*s)}" fill="none" opacity=".6"/>`+eyes(x,y-r*.1,s*(big?.75:.55))},
 cup:(x,y,s)=>{let st='';for(let i=-1;i<=1;i++)st+=`<path d="M${f(x+i*6*s)} ${f(y-20*s)}q${f(-5*s)} ${f(-6*s)} 0 ${f(-12*s)}q${f(5*s)} ${f(-6*s)} 0 ${f(-12*s)}" stroke="#b8b0a4" stroke-width="${f(1.6*s)}" fill="none" opacity=".7" stroke-linecap="round"/>`;
  return st+glow(x,y-18*s,14*s,'#ff8a2a',.25)+pencil(`<path d="M${f(x-13*s)} ${f(y-16*s)}h${f(26*s)}l${f(-4*s)} ${f(34*s)}h${f(-18*s)}z"/>`,{c:'#ece4d4',d:'#a8987e',ol:'#4e4230',sh:[4*s,4*s],bg:'#faf6ee'})
  +pencil(`<path d="M${f(x-11.6*s)} ${f(y-4*s)}h${f(23.2*s)}l${f(-1.4*s)} ${f(12*s)}h${f(-20.4*s)}z"/>`,{c:'#9a5a3e',d:'#5e2e1a',ol:'#3a1a0c',gap:1.4,sh:[2*s,2*s],bg:'#d4a088'})
  +pencil(`<rect x="${f(x-15*s)}" y="${f(y-20*s)}" width="${f(30*s)}" height="${f(5*s)}" rx="${f(2*s)}"/>`,{c:'#d8d2c6',d:'#8e877a',ol:'#4e4230',gap:1.2,sh:[1,1],bg:'#f4f0e8'})+eyes(x,y-9*s,s*.62)},
 gondola:(x,y,s,chair)=>{const hang=`<path d="M${f(x)} ${f(y-34*s)}v${f(14*s)}" stroke="#2e3640" stroke-width="${f(2.2*s)}"/><circle cx="${f(x)}" cy="${f(y-34*s)}" r="${f(3*s)}" fill="#2e3640"/>`;
  if(chair) return hang+pencil(`<path d="M${f(x-18*s)} ${f(y-2*s)}h${f(36*s)}v${f(5*s)}h${f(-36*s)}z M${f(x-18*s)} ${f(y-2*s)}v${f(-14*s)}h${f(4*s)}v${f(14*s)}z"/>`,{c:'#d24a3a',d:'#7a2418',ol:'#3a0e08',gap:1.4,sh:[2,2],bg:'#f0b0a4'})
   +`<path d="M${f(x-16*s)} ${f(y+2*s)}v${f(-22*s)}h${f(32*s)}v${f(22*s)}" stroke="#2e3640" stroke-width="${f(1.6*s)}" fill="none"/>`+eyes(x,y-9*s,s*.5);
  return hang+pencil(`<rect x="${f(x-17*s)}" y="${f(y-20*s)}" width="${f(34*s)}" height="${f(32*s)}" rx="${f(6*s)}"/>`,{c:'#d24a3a',d:'#7a2418',ol:'#3a0e08',sh:[5*s,5*s],bg:'#f0b0a4'})
   +pencil(`<rect x="${f(x-12*s)}" y="${f(y-15*s)}" width="${f(24*s)}" height="${f(12*s)}" rx="${f(2*s)}"/>`,{c:'#4a5664',d:'#1e2630',ol:'#0e141a',gap:1.3,sh:[2,2],bg:'#3a4450'})+eyes(x,y-9*s,s*.55)},
 cannon:(x,y,s)=>{const legs=`<path d="M${f(x)} ${f(y)}l${f(-16*s)} ${f(22*s)}M${f(x)} ${f(y)}l${f(16*s)} ${f(22*s)}M${f(x)} ${f(y)}v${f(22*s)}" stroke="#3a4046" stroke-width="${f(2.6*s)}" stroke-linecap="round"/>`;
  const body=`<g transform="rotate(-38 ${f(x)} ${f(y)})"><rect x="${f(x-16*s)}" y="${f(y-14*s)}" width="${f(42*s)}" height="${f(28*s)}" rx="${f(6*s)}"/></g>`;
  const muzzle=`<g transform="rotate(-38 ${f(x)} ${f(y)})"><ellipse cx="${f(x+26*s)}" cy="${f(y)}" rx="${f(5*s)}" ry="${f(15*s)}"/></g>`;
  const mx=x+Math.cos(-38*Math.PI/180)*30*s,my=y+Math.sin(-38*Math.PI/180)*30*s;
  return legs+pencil(body,{c:'#e8c84a',d:'#a8862a',ol:'#4e3e0c',sh:[6*s,6*s],bg:'#f8ecb8'})+pencil(muzzle,{c:'#6c7278',d:'#2e3238',ol:'#14181c',gap:1.4,sh:[2,2],bg:'#9aa0a6'})
   +glow(mx+6*s,my-6*s,16*s,'#ff7a1a',.4)+ember(mx+10*s,my-12*s,.9*s)+ember(mx+18*s,my-4*s,.8*s)+ember(mx+2*s,my-20*s,.8*s)+eyes(x-2*s,y+1*s,s*.55)},
 yeti:(x,y,s)=>{let fur='';for(let i=0;i<9;i++){const a=Math.PI*(.15+i*.0875),r=34*s;fur+=`<path d="M${f(x+Math.cos(a)*r)} ${f(y+Math.sin(a)*r*.95)}l${f(Math.cos(a)*6*s)} ${f(Math.sin(a)*7*s)}"/>`}
  const body=`<path d="M${f(x-30*s)} ${f(y+30*s)}q${f(-8*s)} ${f(-40*s)} ${f(8*s)} ${f(-58*s)}q${f(22*s)} ${f(-18*s)} ${f(44*s)} 0q${f(16*s)} ${f(18*s)} ${f(8*s)} ${f(58*s)}q${f(-30*s)} ${f(10*s)} ${f(-60*s)} 0z"/>`;
  const arms=`<path d="M${f(x-28*s)} ${f(y-8*s)}q${f(-22*s)} ${f(8*s)} ${f(-22*s)} ${f(30*s)}q${f(6*s)} ${f(4*s)} ${f(10*s)} 0q${f(0)} ${f(-14*s)} ${f(14*s)} ${f(-18*s)}z"/><path d="M${f(x+28*s)} ${f(y-8*s)}q${f(24*s)} ${f(-4*s)} ${f(26*s)} ${f(-28*s)}q${f(-6*s)} ${f(-5*s)} ${f(-10*s)} ${f(-1*s)}q${f(-2*s)} ${f(14*s)} ${f(-16*s)} ${f(16*s)}z"/>`;
  return glow(x,y,46*s,'#ff7a1a',.18)+pencil(arms,{...DIRTY,c:'#a8a096',d:'#5e564c',sh:[5*s,5*s]})+pencil(body,{...DIRTY,c:'#a8a096',d:'#5e564c',ol:'#2e2820',sh:[10*s,8*s]})
   +`<g stroke="#2e2820" stroke-width="${f(1.4*s)}" stroke-linecap="round" opacity=".7">${fur}</g>`+specks(x-24*s,y-20*s,48*s,44*s,Math.round(30*s))
   +pencil(`<ellipse cx="${f(x)}" cy="${f(y-12*s)}" rx="${f(17*s)}" ry="${f(11*s)}"/>`,{...SOOT,gap:1.4,sh:[3,3]})+eyes(x,y-12*s,s*.95)}
};
/* ice shell: a translucent turquoise block with crossed highlight strokes (the game draws the enemy under it) */
const shell=(x,y,w,h)=>`<g opacity=".72">`+pencil(`<path d="M${f(x-w/2)} ${f(y-h/2+6)}l${f(10)} ${f(-6)}h${f(w-18)}l${f(8)} ${f(8)}v${f(h-16)}l${f(-12)} ${f(8)}h${f(-w+22)}l${f(-6)} ${f(-8)}z"/>`,{...ICEC,gap:2.1,sh:[w*.3,h*.3],base:[.35,.7]})+`</g>`
 +`<path d="M${f(x-w/2+8)} ${f(y-h/2+12)}l${f(14)} ${f(-6)}M${f(x-w/2+8)} ${f(y-h/2+20)}l${f(24)} ${f(-10)}M${f(x+w/2-10)} ${f(y+h/2-18)}l${f(-10)} ${f(14)}" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".95"/>`;
const shards=(x,y,s)=>{let p='';[[-30,-18,0],[24,-22,40],[-26,20,-30],[30,16,70],[0,-34,15],[4,30,-50]].forEach(([dx,dy,r])=>{p+=`<path d="M${f(x+dx*s)} ${f(y+dy*s)}l${f(8*s)} ${f(-3*s)}l${f(-2*s)} ${f(10*s)}z" transform="rotate(${r} ${f(x+dx*s)} ${f(y+dy*s)})"/>`});return pencil(p,{...ICEC,gap:1.3,sh:[1,1],over:1})};
/* the hail cloud: heavy white-grey cloud, slate-blue underside, hailstones hanging in its lower edge */
const hailS=(x,y,s)=>{let p='';for(let i=0;i<9;i++){const a=i/9*Math.PI*2,r=(8+((i*37)%5)*.5)*s;p+=(i?'L':'M')+f(x+Math.cos(a)*r)+' '+f(y+Math.sin(a)*r)}return `<path d="${p}z" stroke-linejoin="round"/>`};
const hailCloud=(x,y,s)=>glow(x,y+6*s,42*s,'#9fb4c8',.25)+pencil(`<ellipse cx="${f(x)}" cy="${f(y+16*s)}" rx="${f(40*s)}" ry="${f(9*s)}"/>`,{c:'#7f93a6',d:'#3e5266',ol:'#1e2c3a',gap:1.6,sh:[0,4],bg:'#b4c2d0'})
 +pencil(cloudS(x,y,s),{c:'#dfe7ee',d:'#6f8496',ol:'#2e3e4e',gap:1.6,sh:[7*s,7*s],base:[.45,.9],bg:'#f6f9fb'})
 +[[-24,22],[-10,26],[6,25],[20,22]].map(([a,b])=>pencil(hailS(x+a*s,y+b*s,.42*s),{c:'#a9c3d6',d:'#46637a',ol:'#1e2c3a',gap:1.2,sh:[1,1],bg:'#3a4a5a'})).join('');
/* the player's hailstone for light paper: dark outline, fall streaks */
const hailI=(x,y,s)=>`<path d="M${f(x-3*s)} ${f(y-10*s)}v${f(-12*s)}M${f(x+3*s)} ${f(y-9*s)}v${f(-8*s)}" stroke="#8fa6bc" stroke-width="${f(1.4*s)}" stroke-linecap="round" opacity=".7"/>`+halo(hailS(x,y,s),x,y,'#7fb0d8',.55,1.4)+pencil(hailS(x,y,s),{c:'#a9c3d6',d:'#46637a',ol:'#1e3a5a',gap:1.5*Math.max(1,s/2),w:1.1*Math.max(1,s/2.5),sh:[2*s,2*s],bg:'#eaf2f8'});
/* the dragon's three projectile shapes, all with the orange enemy halo */
const smokeS=(x,y,s)=>circ([[x,y,7*s],[x-5*s,y+3*s,5*s],[x+5*s,y+2.5*s,5.5*s],[x+1*s,y-5*s,5*s]]);
const smokeShot=(x,y,s=1)=>halo(smokeS(x,y,s),x,y,'#ff7a1a',.55,1.45)+pencil(smokeS(x,y,s),{...SMOKE,c:'#6a6056',d:'#2a241e',gap:1.3*Math.max(1,s/2),w:1.1*Math.max(1,s/2.5),sh:[2*s,2*s],over:1.5})+glow(x,y,4.5*s,'#ff7a1a',.8)+`<circle cx="${f(x)}" cy="${f(y)}" r="${f(2.2*s)}" fill="#ffb04a"/>`;
const gustS=(x,y,s,r)=>`<path d="M${f(x-15*s)} ${f(y+3*s)}Q${f(x)} ${f(y-13*s)} ${f(x+15*s)} ${f(y+3*s)}Q${f(x)} ${f(y-5*s)} ${f(x-15*s)} ${f(y+3*s)}Z" transform="rotate(${r} ${f(x)} ${f(y)})"/>`;
const gust=(x,y,s=1,r=0)=>halo(gustS(x,y,s,r),x,y,'#ff7a1a',.55,1.5)+pencil(gustS(x,y,s,r),{c:'#f6b070',d:'#c46a2a',ol:'#6a2a08',gap:1.1*Math.max(1,s/2),w:1*Math.max(1,s/2.5),sh:[1.5*s,1.5*s],bg:'#fde2c0',over:1.2})
 +`<g transform="rotate(${r} ${f(x)} ${f(y)})" stroke="#c46a2a" stroke-width="${f(.9*s)}" fill="none" opacity=".7" stroke-linecap="round"><path d="M${f(x-10*s)} ${f(y+7*s)}q${f(10*s)} ${f(-7*s)} ${f(20*s)} 0"/><path d="M${f(x-6*s)} ${f(y+11*s)}q${f(6*s)} ${f(-4*s)} ${f(12*s)} 0"/></g>`;
const spikeS=(x,y,s,r)=>`<path d="M${f(x)} ${f(y-13*s)}L${f(x+3.6*s)} ${f(y+7*s)}L${f(x)} ${f(y+4*s)}L${f(x-3.6*s)} ${f(y+7*s)}Z" transform="rotate(${r} ${f(x)} ${f(y)})"/>`;
const spikeShot=(x,y,s=1,r=0)=>{const a=r*Math.PI/180,tx=x+Math.sin(a)*10*s,ty=y-Math.cos(a)*10*s;return halo(spikeS(x,y,s,r),x,y,'#ff7a1a',.55,1.6)+pencil(spikeS(x,y,s,r),{...SOOT,gap:1*Math.max(1,s/2),w:.9*Math.max(1,s/2.5),sh:[1.5*s,1.5*s],over:1})+glow(tx,ty,4*s,'#ff7a1a',.9)+`<circle cx="${f(tx)}" cy="${f(ty)}" r="${f(1.6*s)}" fill="#ffd08a"/>`};
/* ---- the Smoke Dragon in sketch coordinates (400 x 300); the game draws every part as its own sprite and rotates it around its joint */
const HIDE={...SMOKE,gap:1.9,sh:[8,8],base:[.4,.85],over:3};
const WING={c:'#a49a90',d:'#5a5048',ol:'#2a241e',gap:2,sh:[14,14],base:[.3,.7],bg:'#ddd6ce'},HORN={c:'#4a423c',d:'#1e1a18',ol:'#0e0c0a',gap:1.2,sh:[2,2],bg:'#7a7066'};
const bez=(p0,p1,p2,p3,t)=>{const u=1-t;return [0,1].map(k=>u*u*u*p0[k]+3*u*u*t*p1[k]+3*u*t*t*p2[k]+t*t*t*p3[k])};
const ribbon=(P,w0,w1,n=24)=>{const c=[];for(let i=0;i<=n;i++)c.push(bez(...P,i/n));const L=[],R=[];c.forEach((q,i)=>{const a=c[Math.max(0,i-1)],b=c[Math.min(n,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),w=w0+(w1-w0)*i/n;L.push([q[0]-dy/l*w,q[1]+dx/l*w]);R.push([q[0]+dy/l*w,q[1]-dx/l*w])});
 return {d:`<path d="M${L.map(q=>f(q[0])+' '+f(q[1])).join('L')}L${R.reverse().map(q=>f(q[0])+' '+f(q[1])).join('L')}Z"/>`,c}};
const puffs=(pts,r)=>pts.map(([x,y],i)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r*(.7+((i*37)%10)/22))}"/>`).join('');
const edge=(rb,k)=>rb.c.filter((_,i)=>i%k===0);
const dwing=(S,W,T,B,dark)=>{let m=`M${S[0]} ${S[1]}L${W[0]} ${W[1]}`;let prev=W;T.forEach(t=>{const mx=(prev[0]+t[0])/2,my=(prev[1]+t[1])/2;m+=`Q${f(mx+(S[0]-mx)*.42)} ${f(my+(S[1]-my)*.42)} ${t[0]} ${t[1]}`;prev=t});
 const mx=(prev[0]+B[0])/2,my=(prev[1]+B[1])/2;m+=`Q${f(mx+(S[0]-mx)*.3)} ${f(my+(S[1]-my)*.3)} ${B[0]} ${B[1]}Z`;
 const bones=`M${S[0]} ${S[1]}L${W[0]} ${W[1]}`+T.map(t=>`M${W[0]} ${W[1]}L${t[0]} ${t[1]}`).join('');
 return `<g opacity="${dark?.8:1}">`+pencil(`<path d="${m}"/>`,dark?{...WING,c:'#8a8076',d:'#4a423a'}:WING)+`<path d="${bones}" stroke="#3a322a" stroke-width="${dark?2.2:3}" stroke-linecap="round" fill="none" filter="url(#rough)" opacity=".8"/><path d="${bones}" stroke="#ff9a3a" stroke-width="1" fill="none" opacity="${dark?.35:.6}"/><path d="M${W[0]} ${W[1]}l-6 -10" stroke="#3a322a" stroke-width="3" stroke-linecap="round"/></g>`};
const DTAIL=ribbon([[262,236],[312,268],[362,258],[374,206]],15,3);
const DNECK=ribbon([[122,108],[142,130],[132,172],[168,192]],10,22);
const DRAGON={
 tail:()=>pencil(DTAIL.d+puffs(edge(DTAIL,3).map(q=>[q[0],q[1]-4]),9),HIDE)+pencil(`<path d="M362 210Q360 192 375 178Q386 194 384 210Q374 202 362 210Z"/>`,{...HIDE,sh:[4,4]})
  +pencil(DTAIL.c.filter((_,i)=>i%4===2&&i<22).map(q=>[q[0]+4,q[1]-12]).map(([x,y])=>`<path d="M${f(x-5)} ${f(y+4)}L${f(x)} ${f(y-8)}L${f(x+5)} ${f(y+4)}Z"/>`).join(''),{...HORN,over:1}),
 wingF:()=>dwing([206,160],[254,56],[[322,46],[364,96],[350,146]],[262,178],true),
 wingN:()=>dwing([184,158],[222,48],[[294,36],[340,86],[328,138]],[236,172],false),
 body:()=>{const rim=[];for(let i=0;i<14;i++){const a=Math.PI*(1.05+i*.075);rim.push([212+Math.cos(a)*64,212+Math.sin(a)*44])}
  const spikes=[...DNECK.c.filter((_,i)=>i%4===2).map(q=>[q[0]+12,q[1]-6]),[196,160],[218,158],[240,164],[262,176]];
  return pencil(`<ellipse cx="244" cy="230" rx="28" ry="22"/><path d="M236 246L230 266L216 270L226 275L240 272L252 275L254 266L252 246Z"/>`,HIDE)
  +pencil(`<path d="M150 182Q190 150 250 175Q286 196 272 240Q232 262 172 252Q140 236 150 182Z"/>`+DNECK.d+puffs(rim,11)+puffs(edge(DNECK,3).map(q=>[q[0]+8,q[1]-2]),9),HIDE)
  +`<g opacity=".4" filter="url(#rough)"><path d="M114 104Q140 130 136 170Q150 200 200 214Q240 222 262 236" stroke="#ff8a2a" stroke-width="2" fill="none"/><path d="M200 214Q214 190 226 172M160 196Q150 220 160 240" stroke="#ff8a2a" stroke-width="1.3" fill="none"/></g>`
  +pencil(spikes.map(([x,y])=>`<path d="M${f(x-5)} ${f(y+4)}L${f(x)} ${f(y-8)}L${f(x+5)} ${f(y+4)}Z"/>`).join(''),{...HORN,over:1})
  +pencil(`<path d="M170 226Q160 250 150 262L136 266L144 271L156 268L160 274L170 267Q180 250 186 234Z"/>`,HIDE)},
 head:()=>pencil(`<path d="M112 86Q130 66 152 62Q136 74 122 94Z"/><path d="M104 82Q114 56 132 46Q122 64 114 86Z"/>`,HORN)
  +`<path d="M58 98L80 100L112 106L74 114Z" fill="#5a1408"/>`+glow(84,106,16,'#ff7a1a',.7)
  +pencil(`<path d="M122 98Q114 78 92 80L62 84Q50 86 54 96L80 99L112 106L124 112Z"/>`+puffs([[118,84],[124,98],[122,112]],8),HIDE)+pencil(`<path d="M112 106L74 114Q62 118 66 126L96 124Q116 122 124 112Z"/>`,HIDE)
  +`<path d="M60 96l3 5l3 -5M70 97l3 5l3 -5M82 99l3 5l3 -5M78 114l3 -5l3 5M90 112l3 -5l3 5" stroke="#f6f0e2" stroke-width="1.4" fill="#f6f0e2"/>`
  +`<path d="M90 87l12 3l-11 2z" fill="#ff8a2a" stroke="#7a2a08" stroke-width=".8"/>`+glow(96,89,8,'#ff6a1a',.5)
  +`<g stroke="#8a8076" stroke-width="2" fill="none" opacity=".6" stroke-linecap="round"><path d="M56 88q-8 -8 -2 -16q6 -8 -2 -16"/><path d="M64 84q-4 -10 4 -16"/></g>`
};
/* backgrounds in field coordinates: snow-covered ridge, pines and the glacier; `clean` is the same view with white snow */
const ridge=(clean)=>{const D=clean?SNOW:DIRTY;
 return `<g opacity=".55">`+peak(70,452,120,610,.38,!clean)+peak(300,444,130,610,.32,!clean)+`</g>`+glacier(120,520,110,80)
  +pine(24,560,1.5,clean)+pine(340,552,1.6,clean)+pine(62,584,1.1,clean)+pine(300,580,1.2,clean)+pine(190,574,.9,clean)
  +pencil(`<path d="M0 590q70 -22 150 -12t120 -10q50 -8 90 8V640H0z"/>`,{...D,gap:2.4,sh:[0,-16],base:[.35,.7]})+(clean?'':specks(0,580,360,60,44))};
return {E,shell,shards,hailCloud,hailI,smokeShot,gust,spikeShot,sky,SKY_FOEHN,SKY_FROST,ridge,DRAGON,snowballOnly,flakeD};
})();
/* ---------- Ocean (plan 06): the top-down sea; enemies are oil and plastic with ember eyes, animals have small dark dot eyes ---------- */
const SEA=(function(){
const eyes=FOREST.eyes;
const OL='#cfe0dc';
const dots=(x,y,s,gap=5)=>`<circle cx="${f(x-gap*s)}" cy="${f(y)}" r="${f(1.5*s)}" fill="#141a1a"/><circle cx="${f(x+gap*s)}" cy="${f(y)}" r="${f(1.5*s)}" fill="#141a1a"/>`;
const PLASTIC={c:'#d8d6cc',d:'#8a897f',ol:'#f4f2ea',bg:'#3a403c'};
const OIL={c:'#2e2a2a',d:'#0e0c0e',ol:'#8a7a9a',bg:'#1a1618'};
const SKY_SEA=(w,h)=>[[0,h*.7,'#3a9a92','#237068'],[h*.5,h*.5,'#52b8ac','#2f8a82']];
const SKY_OIL=(w,h)=>[[0,h*.7,'#55623e','#34402a'],[h*.4,h*.6,'#6a5a44','#42362a']];
const sheen=(x,y,r)=>`<ellipse cx="${f(x-r*.2)}" cy="${f(y-r*.2)}" rx="${f(r*.55)}" ry="${f(r*.3)}" fill="none" stroke="#9a7ad0" stroke-width="1.6" opacity=".7"/><ellipse cx="${f(x+r*.2)}" cy="${f(y+r*.25)}" rx="${f(r*.4)}" ry="${f(r*.22)}" fill="none" stroke="#5ac0a0" stroke-width="1.4" opacity=".7"/>`;
const ring6=(x,y,s)=>[[-1,-1],[0,-1],[1,-1],[-1,1],[0,1],[1,1]].map(([a,b])=>`<circle cx="${f(x+a*5*s)}" cy="${f(y+b*4*s)}" r="${f(3.4*s)}" fill="none" stroke="#e8e6dc" stroke-width="${f(1.3*s)}"/>`).join('');
const E={
 micro:(x,y,s)=>{const c=['#e0524a','#e8cf48','#4a8fd8','#5fb46a'];return [[-8,-4],[6,-7],[8,6],[-5,8],[0,0]].map(([a,b],i)=>pencil(`<path d="M${f(x+a*s)} ${f(y+b*s-6*s)}l${f(5*s)} ${f(10*s)}h${f(-10*s)}z"/>`,{c:c[i%4],gap:1.1,sh:[1,1],ol:OL,bg:'#222',over:1})).join('')+eyes(x,y,s*.3)},
 slick:(x,y,s)=>pencil(circ([[x-10*s,y+3*s,13*s],[x+8*s,y-3*s,15*s],[x+2*s,y+9*s,12*s]]),{...OIL,gap:1.7,sh:[5*s,5*s]})+sheen(x,y,22*s)+eyes(x,y+1*s,s*.8),
 jelly:(x,y,s)=>{let t='';for(let i=-2;i<=2;i++)t+=`M${f(x+i*4.5*s)} ${f(y+8*s)}q${f(-3*s)} ${f(6*s)} 0 ${f(11*s)}q${f(3*s)} ${f(5*s)} 0 ${f(9*s)}`;return `<path d="${t}" stroke="#d8d6cc" stroke-width="${f(1.5*s)}" fill="none" opacity=".8" stroke-linecap="round"/>`+pencil(`<path d="M${f(x-16*s)} ${f(y+8*s)}q${f(1*s)} ${f(-24*s)} ${f(16*s)} ${f(-24*s)}q${f(15*s)} 0 ${f(16*s)} ${f(24*s)}q${f(-8*s)} ${f(-5*s)} ${f(-16*s)} 0q${f(-8*s)} ${f(-5*s)} ${f(-16*s)} 0z"/>`,PLASTIC)+eyes(x,y-6*s,s*.6)},
 drum:(x,y,s)=>pencil(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(15*s)}" ry="${f(15*s)}"/>`,{c:'#c8a02a',d:'#6a5412',ol:OL,gap:1.4,sh:[4*s,4*s],bg:'#3a3418'})+pencil(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(10*s)}" ry="${f(10*s)}"/>`,{c:'#8a8a82',d:'#4a4a44',ol:OL,gap:1.2,sh:[2,2],bg:'#2a2a28'})+`<path d="M${f(x-4*s)} ${f(y-3*s)}l${f(8*s)} ${f(8*s)}M${f(x+4*s)} ${f(y-3*s)}l${f(-8*s)} ${f(8*s)}" stroke="#1a1818" stroke-width="${f(1.6*s)}"/>`+eyes(x,y-1*s,s*.55),
 rig:(x,y,s)=>`<path d="M${f(x-18*s)} ${f(y+14*s)}l${f(10*s)} ${f(-26*s)}M${f(x+18*s)} ${f(y+14*s)}l${f(-10*s)} ${f(-26*s)}" stroke="#7a7a74" stroke-width="${f(3*s)}" stroke-linecap="round"/>`+pencil(`<rect x="${f(x-20*s)}" y="${f(y-14*s)}" width="${f(40*s)}" height="${f(14*s)}" rx="${f(2*s)}"/>`,{c:'#9a4a2a',d:'#4a2410',ol:OL,gap:1.4,sh:[3,3],bg:'#3a1e10'})+`<path d="M${f(x+14*s)} ${f(y-14*s)}v${f(-20*s)}" stroke="#7a7a74" stroke-width="${f(2.4*s)}"/>`+glow(x+14*s,y-36*s,11*s,'#ff7a1a',.55)+ember(x+14*s,y-37*s,.7*s)+eyes(x,y-7*s,s*.6),
 islet:(x,y,s)=>{const bits=[[-14,-6,'#d24a3a'],[6,-10,'#4a8fd8'],[14,4,'#e8cf48'],[-6,8,'#5fb46a'],[0,-1,'#d8d6cc'],[-18,6,'#e8e6dc']];return glow(x,y,38*s,'#ff7a1a',.15)+pencil(circ([[x,y,24*s],[x-14*s,y+4*s,16*s],[x+14*s,y+2*s,17*s]]),{c:'#7a7a72',d:'#3a3a34',ol:OL,gap:1.8,sh:[8*s,8*s],bg:'#2a2a28'})+bits.map(([a,b,c])=>pencil(`<rect x="${f(x+a*s-5*s)}" y="${f(y+b*s-4*s)}" width="${f(10*s)}" height="${f(8*s)}" rx="1"/>`,{c,gap:1.2,sh:[1,1],ol:OL,bg:'#222',over:1})).join('')+eyes(x,y-2*s,s*.9)}
};
const fishS=(x,y,s,r=0)=>`<g transform="rotate(${r} ${f(x)} ${f(y)})"><path d="M${f(x-10*s)} ${f(y)}q${f(10*s)} ${f(-9*s)} ${f(20*s)} 0q${f(-10*s)} ${f(9*s)} ${f(-20*s)} 0zM${f(x+9*s)} ${f(y)}l${f(8*s)} ${f(-6*s)}v${f(12*s)}z"/></g>`;
const A={
 fish:(x,y,s)=>ring6(x,y,s*1.2)+pencil(fishS(x,y,s),{c:'#c8d4dc',d:'#6a7a86',ol:OL,gap:1.2,sh:[2,2],bg:'#3a4650'})+dots(x-4*s,y-1*s,s*.6,2),
 fishFree:(x,y,s)=>pencil(fishS(x,y,s*1.1,-20),{c:'#e8f0f6',d:'#7a96ac',ol:'#fff',gap:1,sh:[2,2],bg:'#5a7080'})+`<path d="M${f(x-18*s)} ${f(y+6*s)}l${f(-8*s)} ${f(4*s)}M${f(x-16*s)} ${f(y+10*s)}l${f(-8*s)} ${f(2*s)}" stroke="#fff" stroke-width="1.4" opacity=".8"/>`+dots(x-4*s,y-3*s,s*.6,2),
 gull:(x,y,s)=>pencil(`<path d="M${f(x-18*s)} ${f(y-2*s)}q${f(9*s)} ${f(-10*s)} ${f(18*s)} ${f(2*s)}q${f(9*s)} ${f(-12*s)} ${f(18*s)} ${f(-2*s)}q${f(-9*s)} ${f(14*s)} ${f(-18*s)} ${f(6*s)}q${f(-9*s)} ${f(8*s)} ${f(-18*s)} ${f(-6*s)}z"/>`,{c:'#f0f0ea',d:'#8a8a84',ol:'#fff',gap:1.2,sh:[2,2],bg:'#505850'})+pencil(`<path d="M${f(x-6*s)} ${f(y+2*s)}h${f(12*s)}l${f(-2*s)} ${f(12*s)}h${f(-8*s)}z"/>`,{c:'#d8d6cc',d:'#8a897f',ol:'#fff',gap:1.1,sh:[1,1],bg:'#40443f'})+dots(x,y-1*s,s*.5,3),
 gullFree:(x,y,s)=>pencil(`<path d="M${f(x-20*s)} ${f(y+4*s)}q${f(10*s)} ${f(-16*s)} ${f(20*s)} ${f(-2*s)}q${f(10*s)} ${f(-14*s)} ${f(20*s)} ${f(2*s)}q${f(-10*s)} ${f(4*s)} ${f(-20*s)} ${f(2*s)}q${f(-10*s)} ${f(2*s)} ${f(-20*s)} ${f(-2*s)}z"/>`,{c:'#fafaf6',d:'#9a9a94',ol:'#fff',gap:1.1,sh:[2,2],bg:'#606860'})+dots(x,y-2*s,s*.5,3),
 turtle:(x,y,s)=>{let net='';for(let i=-3;i<=3;i++)net+=`M${f(x+i*7*s)} ${f(y-22*s)}v${f(44*s)}M${f(x-24*s)} ${f(y+i*7*s)}h${f(48*s)}`;return pencil(circ([[x,y,19*s]])+`<ellipse cx="${f(x)}" cy="${f(y-19*s)}" rx="${f(6*s)}" ry="${f(7*s)}"/><ellipse cx="${f(x-19*s)}" cy="${f(y-8*s)}" rx="${f(6*s)}" ry="${f(3.5*s)}"/><ellipse cx="${f(x+19*s)}" cy="${f(y-8*s)}" rx="${f(6*s)}" ry="${f(3.5*s)}"/><ellipse cx="${f(x-13*s)}" cy="${f(y+16*s)}" rx="${f(5*s)}" ry="${f(3*s)}"/><ellipse cx="${f(x+13*s)}" cy="${f(y+16*s)}" rx="${f(5*s)}" ry="${f(3*s)}"/>`,{c:'#5a9a5a',d:'#2a5a2a',ol:OL,gap:1.5,sh:[4*s,4*s],bg:'#233a23'})+`<path d="${net}" stroke="#e8e6dc" stroke-width="${f(1.2*s)}" opacity=".85"/>`+dots(x,y-21*s,s*.55,3)},
 turtleFree:(x,y,s)=>pencil(circ([[x,y,19*s]])+`<ellipse cx="${f(x)}" cy="${f(y-20*s)}" rx="${f(6*s)}" ry="${f(8*s)}"/><ellipse cx="${f(x-22*s)} " cy="${f(y-6*s)}" rx="${f(9*s)}" ry="${f(4*s)}"/><ellipse cx="${f(x+22*s)}" cy="${f(y-6*s)}" rx="${f(9*s)}" ry="${f(4*s)}"/>`,{c:'#6aaa6a',d:'#2a6a2a',ol:'#fff',gap:1.4,sh:[4*s,4*s],bg:'#2a4a2a'})+dots(x,y-22*s,s*.55,3),
 dolphin:(x,y,s)=>{let net='';for(let i=-4;i<=4;i++)net+=`M${f(x+i*9*s)} ${f(y-18*s)}v${f(36*s)}`;for(let j=-2;j<=2;j++)net+=`M${f(x-38*s)} ${f(y+j*8*s)}h${f(76*s)}`;return pencil(`<path d="M${f(x-26*s)} ${f(y+4*s)}q${f(16*s)} ${f(-22*s)} ${f(46*s)} ${f(-6*s)}l${f(8*s)} ${f(-10*s)}l${f(-2*s)} ${f(16*s)}q${f(-30*s)} ${f(14*s)} ${f(-52*s)} ${f(0*s)}z"/>`,{c:'#8aa4bc',d:'#3a5470',ol:OL,gap:1.3,sh:[4*s,4*s],bg:'#2a3a4a'})+`<path d="${net}" stroke="#e8e6dc" stroke-width="${f(1.3*s)}" opacity=".85"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(38*s)}" ry="${f(20*s)}" fill="none" stroke="#c8c6bc" stroke-width="${f(2*s)}" opacity=".9"/>`+dots(x-20*s,y-1*s,s*.6,2)},
 dolphinFree:(x,y,s)=>pencil(`<path d="M${f(x-26*s)} ${f(y+8*s)}q${f(18*s)} ${f(-34*s)} ${f(44*s)} ${f(-8*s)}l${f(10*s)} ${f(-14*s)}l${f(-2*s)} ${f(20*s)}q${f(-30*s)} ${f(12*s)} ${f(-52*s)} ${f(2*s)}z"/>`,{c:'#9ab8d0',d:'#3a5a7a',ol:'#fff',gap:1.2,sh:[4*s,4*s],bg:'#2a4258'})+dots(x-18*s,y-2*s,s*.6,2)+`<path d="M${f(x-30*s)} ${f(y+16*s)}q${f(8*s)} ${f(6*s)} ${f(16*s)} 0M${f(x+18*s)} ${f(y+14*s)}q${f(8*s)} ${f(6*s)} ${f(16*s)} 0" stroke="#fff" stroke-width="1.4" fill="none" opacity=".7"/>`
};
const cloud=(x,y,s)=>glow(x,y+8*s,40*s,'#7a9a90',.25)+pencil(circ([[x-26*s,y+6*s,17*s],[x-8*s,y-6*s,21*s],[x+14*s,y-3*s,19*s],[x+30*s,y+7*s,14*s],[x,y+9*s,21*s]]),{c:'#aab8b0',d:'#4a5e58',ol:'#e0eee8',gap:1.6,sh:[7*s,7*s],base:[.5,.95],bg:'#2a3a36'})
 +pencil(`<path d="M${f(x-9*s)} ${f(y+14*s)}h${f(18*s)}l${f(-4*s)} ${f(10*s)}l${f(3*s)} ${f(6*s)}h${f(-8*s)}l${f(-2*s)} ${f(-6*s)}z"/>`,{c:'#8a9a92',d:'#3a4e48',ol:'#e0eee8',gap:1.3,sh:[2,2],bg:'#26322e'});
/* boss: the maelstrom's spiral arms (270 x 270, centre at the middle), the trash knots and an eye */
const spiral=()=>{let s='';for(let a=0;a<3;a++){let d='';for(let t=0;t<=1;t+=.04){const r=20+t*108,ang=a*Math.PI*2/3+t*3.4;d+=(t?'L':'M')+f(Math.cos(ang)*r)+' '+f(Math.sin(ang)*r)}
  s+=`<path d="${d}" stroke="#2a2420" stroke-width="22" stroke-linecap="round" fill="none" opacity=".75"/>`}
 const cols=['#d24a3a','#4a8fd8','#e8cf48','#d8d6cc','#5fb46a','#8a7a9a'];let bits='';for(let i=0;i<46;i++){const a=i%3,t=((i*37)%100)/100,r=20+t*108,ang=a*Math.PI*2/3+t*3.4+(((i*13)%10)-5)*.02,x=Math.cos(ang)*r,y=Math.sin(ang)*r;bits+=pencil(`<rect x="${f(x-4)}" y="${f(y-3)}" width="${8+(i%3)*2}" height="6" rx="1" transform="rotate(${(i*47)%180} ${f(x)} ${f(y)})"/>`,{c:cols[i%6],gap:1.1,sh:[1,1],ol:OL,bg:'#222',over:0})}
 return s+`<circle r="${f(22)}" fill="#0a0c0c" opacity=".9"/>`+bits};
const knot=(x,y,s)=>glow(x,y,30*s,'#ff7a1a',.3)+pencil(circ([[x,y,20*s],[x-14*s,y+6*s,13*s],[x+13*s,y+5*s,14*s],[x+2*s,y-14*s,12*s]]),{c:'#8a8a80',d:'#3a3a34',ol:OL,gap:1.7,sh:[6*s,6*s],bg:'#242422'})
 +[['#d24a3a',-8,-4],['#4a8fd8',7,0],['#e8cf48',0,9],['#d8d6cc',-12,8]].map(([c,a,b])=>pencil(`<rect x="${f(x+a*s-5*s)}" y="${f(y+b*s-4*s)}" width="${f(10*s)}" height="${f(8*s)}" rx="1"/>`,{c,gap:1.1,sh:[1,1],ol:OL,bg:'#222',over:1})).join('')+eyes(x,y-1*s,s*.7);
const wave=(w,y0,h,n)=>{let p='';for(let i=0;i<n;i++){const x=(i*97)%w,y=y0+((i*53)%h),l=20+(i*29)%34;p+=`M${f(x)} ${f(y)}q${f(l/4)} ${f(-5)} ${f(l/2)} 0t${f(l/2)} 0`}return `<path d="${p}" stroke="#d8f0ec" stroke-width="1.6" fill="none" opacity=".55" stroke-linecap="round"/>`};
/* The sea's surface seen from above (2026-12-12): tiles that the game repeats and moves slowly. The swell: rows of long
   wave crests (a light line, darker strokes on the shadow side below it, foam at the tops); the ripples: short light
   arcs in between. Everything that runs over the left or right edge is drawn again one tile width over, so the tile
   repeats without a seam; nothing crosses the top or bottom edge. */
const wrapX=(w,draw)=>draw(0)+draw(-w)+draw(w);
const crest=(x0,y0,len,amp,lam)=>{let d=`M${f(x0)} ${f(y0)}`;const n=Math.max(2,Math.round(len/(lam/2)));const step=len/n;
 for(let i=0;i<n;i++)d+=`q${f(step/2)} ${f(i%2?amp:-amp)} ${f(step)} 0`;return d};
const swell=(w,h)=>{let glowL='',light='',shade='',foam='';const rows=7,gap=h/rows;
 for(let r=0;r<rows;r++){const y=gap*(r+.45)+(rnd()-.5)*8;let x=rnd()*w;const end=x+w;
  while(x<end){const len=80+rnd()*130,amp=8+rnd()*6,lam=90+rnd()*60,yy=y+(rnd()-.5)*10;
   // the lit face: a soft wide band just above the crest
   glowL+=wrapX(w,dx=>`<path d="${crest(x+dx+len*.05,yy-4,len*.9,amp,lam)}"/>`);
   light+=wrapX(w,dx=>`<path d="${crest(x+dx,yy,len,amp,lam)}"/>`);
   // the shadow side: shorter darker strokes under the crest
   shade+=wrapX(w,dx=>`<path d="${crest(x+dx+len*.08,yy+5,len*.84,amp*.85,lam)}"/><path d="${crest(x+dx+len*.2,yy+10,len*.6,amp*.7,lam)}"/><path d="${crest(x+dx+len*.32,yy+14.5,len*.36,amp*.55,lam)}"/>`);
   for(let k=0;k<2;k++)if(rnd()<.65){const fx=x+len*(.15+rnd()*.7),fy=yy-amp-2;foam+=wrapX(w,dx=>`<path d="M${f(fx+dx-6)} ${f(fy+1.5)}q3.5 -3.5 7 -1t6 0"/><circle cx="${f(fx+dx+9)}" cy="${f(fy-1.5)}" r="1.2"/><circle cx="${f(fx+dx-9)}" cy="${f(fy+2)}" r=".9"/>`)}
   x+=len+14+rnd()*36}}
 return `<g fill="none" stroke-linecap="round"><g stroke="#8fd8cc" stroke-width="8" opacity=".16">${glowL}</g><g stroke="#061c1a" stroke-width="2.2" opacity=".7">${shade}</g>`
  +`<g stroke="#e2f6f2" stroke-width="2.2" opacity=".75">${light}</g><g stroke="#f6fcfa" stroke-width="1.2" fill="#f6fcfa" opacity=".8">${foam}</g></g>`};
const ripples=(w,h,n)=>{let p='';for(let i=0;i<n;i++){const x=rnd()*w,y=8+rnd()*(h-16),l=10+rnd()*18;
  p+=wrapX(w,dx=>`M${f(x+dx)} ${f(y)}q${f(l/4)} ${f(-3)} ${f(l/2)} 0t${f(l/2)} 0`)}
 return `<path d="${p}" stroke="#cfeae6" stroke-width="1.1" fill="none" opacity=".35" stroke-linecap="round"/>`};
return {E,A,cloud,spiral,knot,wave,swell,ripples,SKY_SEA,SKY_OIL};
})();
/* ---------- Open-pit mine (plan 07): coal, dust and machines; ember eye slits on every evil thing ---------- */
const MINE=(function(){
const eyes=FOREST.eyes;
const OL='#e0d6c4';
const COAL={c:'#2a2624',d:'#0c0a0a',ol:'#bdb4a4',bg:'#1a1614'};
const SKY_MINE=(w,h)=>[[0,h*.7,'#b89a6a','#7a6040'],[h*.45,h*.55,'#c8aa78','#8a6c48']];
const SKY_GREEN=(w,h)=>[[0,h*.7,'#7aa6c8','#3e6a96'],[h*.45,h*.55,'#9ac0d8','#5a86aa']];
const gl=(x,y,s)=>`<path d="M${f(x-3*s)} ${f(y-4*s)}l${f(5*s)} ${f(-2*s)}" stroke="#cfc8bc" stroke-width="${f(1.4*s)}" stroke-linecap="round"/>`;
const E={
 lump:(x,y,s)=>pencil(`<path d="M${f(x-10*s)} ${f(y+4*s)}l${f(-2*s)} ${f(-9*s)}l${f(9*s)} ${f(-6*s)}l${f(10*s)} ${f(3*s)}l${f(3*s)} ${f(9*s)}l${f(-8*s)} ${f(7*s)}z"/>`,{...COAL,gap:1.2,sh:[3*s,3*s]})+gl(x-2*s,y-1*s,s)+eyes(x,y+1*s,s*.5),
 plume:(x,y,s)=>glow(x,y,26*s,'#d8c8a8',.3)+pencil(circ([[x-12*s,y+6*s,12*s],[x+2*s,y-2*s,15*s],[x+14*s,y+8*s,10*s],[x,y+10*s,13*s]])+`<path d="M${f(x-20*s)} ${f(y+16*s)}q${f(8*s)} ${f(8*s)} ${f(16*s)} ${f(2*s)}"/>`,{c:'#cdbf9f',d:'#7a6c4e',ol:'#efe6d0',gap:1.6,sh:[6*s,6*s],base:[.45,.9],bg:'#40382c'})+eyes(x,y,s*.75),
 brick:(x,y,s)=>glow(x,y,24*s,'#ff7a1a',.45)+pencil(`<rect x="${f(x-14*s)}" y="${f(y-9*s)}" width="${f(28*s)}" height="${f(18*s)}" rx="${f(3*s)}"/>`,{c:'#7a3a22',d:'#2a1208',ol:OL,gap:1.3,sh:[3*s,3*s],bg:'#2a1408'})+`<path d="M${f(x-9*s)} ${f(y-3*s)}h${f(18*s)}M${f(x-6*s)} ${f(y+4*s)}h${f(14*s)}" stroke="#ff9a3a" stroke-width="${f(1.6*s)}" stroke-linecap="round" opacity=".9"/>`+eyes(x,y-1*s,s*.55),
 truck:(x,y,s)=>pencil(`<path d="M${f(x-24*s)} ${f(y-6*s)}h${f(34*s)}l${f(10*s)} ${f(-12*s)}h${f(8*s)}v${f(26*s)}h${f(-52*s)}z"/>`,{c:'#b08a3a',d:'#4a3a14',ol:OL,gap:1.4,sh:[4*s,4*s],bg:'#2e260e'})+pencil(`<path d="M${f(x-26*s)} ${f(y-8*s)}l${f(8*s)} ${f(-12*s)}h${f(28*s)}l${f(2*s)} ${f(12*s)}z"/>`,{c:'#4a4440',d:'#1a1614',ol:OL,gap:1.2,sh:[2,2],bg:'#14100e'})+[-16,2,18].map((dx)=>pencil(circ([[x+dx*s,y+12*s,8*s]]),{c:'#2e2a28',d:'#0c0a0a',ol:OL,gap:1.2,sh:[2,2],bg:'#141010'})).join('')+eyes(x+24*s,y-10*s,s*.6),
 charge:(x,y,s)=>glow(x,y,28*s,'#ff5a1a',.4)+pencil(`<rect x="${f(x-10*s)}" y="${f(y-12*s)}" width="${f(20*s)}" height="${f(24*s)}" rx="${f(3*s)}"/>`,{c:'#a03a2a',d:'#3a1008',ol:OL,gap:1.3,sh:[3*s,3*s],bg:'#2a0c06'})+`<path d="M${f(x)} ${f(y-12*s)}q${f(5*s)} ${f(-8*s)} ${f(10*s)} ${f(-8*s)}" stroke="#d8c8a0" stroke-width="${f(1.6*s)}" fill="none"/>`+ember(x+10*s,y-20*s,.6*s)+`<path d="M${f(x-10*s)} ${f(y)}h${f(20*s)}" stroke="#e8cf48" stroke-width="${f(2*s)}"/>`+eyes(x,y+5*s,s*.55),
 seam:(x,y,s)=>glow(x,y,40*s,'#ff5a1a',.4)+pencil(`<path d="M${f(x-24*s)} ${f(y+14*s)}l${f(-4*s)} ${f(-22*s)}l${f(18*s)} ${f(-14*s)}l${f(22*s)} ${f(4*s)}l${f(10*s)} ${f(20*s)}l${f(-14*s)} ${f(16*s)}z"/>`,{...COAL,gap:1.7,sh:[6*s,6*s]})+`<path d="M${f(x-14*s)} ${f(y-8*s)}l${f(8*s)} ${f(10*s)}l${f(-4*s)} ${f(10*s)}M${f(x+6*s)} ${f(y-12*s)}l${f(-4*s)} ${f(12*s)}l${f(10*s)} ${f(6*s)}" stroke="#ff8a2a" stroke-width="${f(2.2*s)}" fill="none" stroke-linejoin="round"/>`+eyes(x,y-2*s,s*.9)
};
const gustCloud=(x,y,s)=>{let streaks='';for(let i=0;i<6;i++)streaks+=`M${f(x+30*s)} ${f(y-9*s+i*4.4*s)}l${f((14+(i%3)*5)*s)} ${f((i-2.5)*.8*s)}`;
 return `<path d="${streaks}" stroke="#d8d2c0" stroke-width="${f(2*s)}" stroke-linecap="round" opacity=".8"/>`+pencil(circ([[x-26*s,y+2*s,11*s],[x-8*s,y-5*s,15*s],[x+10*s,y-2*s,14*s],[x+24*s,y+3*s,9*s],[x-2*s,y+6*s,15*s]]),{c:'#c9c4b4',d:'#6e6858',ol:'#ece6d4',gap:1.5,sh:[6*s,6*s],base:[.5,.95],bg:'#2e2a22'})};
const fan=(x,y,s)=>`<path d="M${f(x-6*s)} ${f(y+8*s)}q${f(-3*s)} ${f(-9*s)} ${f(6*s)} ${f(-16*s)}q${f(-1*s)} ${f(8*s)} ${f(2*s)} ${f(16*s)}z" fill="#f4f0e0" stroke="#bcb6a2" stroke-width="${f(.8*s)}"/>`;
/* the excavator after the approved sketch (2026-12-12): yellow steel, grey superstructure, dark crawlers */
const STEEL={c:'#8a8e92',d:'#3e4246',ol:'#eef0f2',gap:1.6,sh:[4,4],bg:'#4e5256'};
const YEL={c:'#e8c048',d:'#9a7a18',ol:'#fff4c8',gap:1.5,sh:[4,4],bg:'#c8a030'};
const COALB={c:'#3a3634',d:'#0e0c0c',ol:'#d8d4cc',gap:1.4,sh:[3,3],bg:'#1a1816'};
const lumpS=(x,y,s)=>pencil(`<path d="M${f(x-8*s)} ${f(y-2*s)}l${f(5*s)} ${f(-6*s)}l${f(8*s)} ${f(1*s)}l${f(4*s)} ${f(7*s)}l${f(-6*s)} ${f(6*s)}l${f(-9*s)} ${f(-2*s)}z"/>`,COALB)+`<path d="M${f(x-3*s)} ${f(y-5*s)}l${f(5*s)} ${f(1*s)}" stroke="#c8c4bc" stroke-width="${f(1.2*s)}" opacity=".8"/>`;
/* hull in its own units (drawn at 1.5× with its centre at the field's y 540; the wheel hub is at (-72, -20), the
   boom's foot at (36.7, -14.7), the cab at (0, -23.3) in these units): crawlers, the grey superstructure, the tower with
   its A-frame head, the yellow arm from a pivot on the superstructure to the wheel hub, a bracket for the boom's foot,
   and two cables from the tower head to each arm (to the wheel arm near the hub, to the boom's outer half) */
const hull=(x,y,s)=>{let t='';const P=(u,v)=>`${f(x+u*s)} ${f(y+v*s)}`;
 const head=[0,-62];
 const cables=[[-61.3,-16],[-52,-12.5],[86.7,-38.7],[72,-32]];
 t+=`<path d="${cables.map(([u,v])=>`M${P(head[0],head[1])}L${P(u,v)}`).join('')}" stroke="#d8dce0" stroke-width="${f(1*s)}" opacity=".9"/>`;
 // the wheel arm: a yellow band from inside the superstructure past the hub
 const p1=[-33.3,-6.7],w=[-72,-20];const L=Math.hypot(w[0]-p1[0],w[1]-p1[1]),du=(w[0]-p1[0])/L,dv=(w[1]-p1[1])/L,nu=-dv*4.2,nv=du*4.2;
 const a0=[p1[0]-du*6,p1[1]-dv*6],a1=[w[0]+du*5,w[1]+dv*5];
 t+=pencil(`<path d="M${P(a0[0]+nu,a0[1]+nv)}L${P(a1[0]+nu,a1[1]+nv)}L${P(a1[0]-nu,a1[1]-nv)}L${P(a0[0]-nu,a0[1]-nv)}z"/>`,YEL);
 t+=pencil(`<rect x="${f(x-66*s)}" y="${f(y+22*s)}" width="${f(132*s)}" height="${f(18*s)}" rx="${f(9*s)}"/>`,{...COALB,ol:'#c8c4bc'});
 t+=[-52,-26,0,26,52].map((dx)=>`<circle cx="${f(x+dx*s)}" cy="${f(y+31*s)}" r="${f(5*s)}" fill="#5a5650" stroke="#c8c4bc" stroke-width="${f(.6*s)}"/>`).join('');
 t+=pencil(`<path d="M${P(-44,22)}V${f(y-12*s)}h${f(88*s)}v${f(34*s)}z"/><path d="M${P(-22,-12)}L${P(-7,-56)}h${f(14*s)}L${P(22,-12)}z"/>`,STEEL);
 // the tower head: a small A-frame the cables hang from
 t+=`<path d="M${P(-7,-56)}L${P(0,-63)}L${P(7,-56)}" stroke="#eef0f2" stroke-width="${f(1.4*s)}" fill="none" stroke-linejoin="round"/><circle cx="${f(x)}" cy="${f(y-62*s)}" r="${f(1.6*s)}" fill="#eef0f2"/>`;
 t+=`<path d="M${P(-40,6)}h${f(80*s)}" stroke="#e8c048" stroke-width="${f(2.4*s)}" stroke-dasharray="${f(6*s)} ${f(5*s)}" opacity=".9"/>`;
 // the wheel arm's pivot on the superstructure, and the boom's bracket on its top right corner
 t+=pencil(circ([[x+p1[0]*s,y+p1[1]*s,4.2*s]]),YEL)+`<circle cx="${f(x+p1[0]*s)}" cy="${f(y+p1[1]*s)}" r="${f(1.6*s)}" fill="#2a2e32"/>`;
 t+=pencil(`<path d="M${P(30,-12)}L${P(33,-20)}h${f(8*s)}L${P(44,-12)}z"/>`,STEEL);
 return t};
/* the bucket wheel: eight yellow buckets with dark mouths round a yellow rim and a steel hub (it turns as a whole) */
const wheel=(x,y,s)=>{let buckets='',mouths='';for(let i=0;i<8;i++){const a=i*45;buckets+=`<g transform="rotate(${a} ${f(x)} ${f(y)})"><path d="M${f(x-6.5*s)} ${f(y-28*s)}h${f(13*s)}l${f(-2*s)} ${f(-10*s)}h${f(-9*s)}z"/></g>`;mouths+=`<g transform="rotate(${a} ${f(x)} ${f(y)})"><path d="M${f(x-4.5*s)} ${f(y-34.5*s)}h${f(9*s)}" stroke="#1a1816" stroke-width="${f(2.8*s)}" stroke-linecap="round"/></g>`}
 return glow(x,y,40*s,'#ffd060',.14)+pencil(buckets,YEL)+mouths+pencil(circ([[x,y,26*s]]),YEL)+pencil(circ([[x,y,17*s]]),STEEL)+`<path d="M${f(x-17*s)} ${f(y)}h${f(34*s)}M${f(x)} ${f(y-17*s)}v${f(34*s)}" stroke="#2a2e32" stroke-width="${f(1.6*s)}" opacity=".7"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(4.5*s)}" fill="#2a2e32"/>`};
/* the discharge boom (unscaled, centred on its zone): from its foot at (-45, 28), where it hinges on the hull's
   bracket, up to its tip at (55, -20); the dashed dark belt and two lumps riding on it */
const boom=(x,y,s)=>{const P=(u,v)=>`${f(x+u*s)} ${f(y+v*s)}`;const A=[-45,28],B=[55,-20];const L=Math.hypot(B[0]-A[0],B[1]-A[1]),du=(B[0]-A[0])/L,dv=(B[1]-A[1])/L,nu=-dv*6,nv=du*6;
 const at=(k,o=0)=>[A[0]+(B[0]-A[0])*k+nu/6*o,A[1]+(B[1]-A[1])*k+nv/6*o];
 return pencil(`<path d="M${P(A[0]+nu,A[1]+nv)}L${P(B[0]+nu,B[1]+nv)}L${P(B[0]-nu+du*3,B[1]-nv+dv*3)}L${P(A[0]-nu,A[1]-nv)}z"/>`,YEL)
  +`<path d="M${P(...at(0.06,-1.5))}L${P(...at(0.97,-1.5))}" stroke="#2a2e32" stroke-width="${f(3*s)}" stroke-dasharray="${f(6*s)} ${f(5*s)}"/>`
  +lumpS(x+at(.45,-9)[0]*s,y+at(.45,-9)[1]*s,.7*s)+lumpS(x+at(.75,-9)[0]*s,y+at(.75,-9)[1]*s,.7*s)
  +pencil(circ([[x+A[0]*s,y+A[1]*s,5*s]]),YEL)+`<circle cx="${f(x+A[0]*s)}" cy="${f(y+A[1]*s)}" r="${f(1.8*s)}" fill="#2a2e32"/>`};
/* the cab: a yellow box with a dark blue window and ember eyes, a headlight on top */
const cab=(x,y,s)=>glow(x,y-18*s,8*s,'#ffe9a0',.55)+pencil(`<rect x="${f(x-18*s)}" y="${f(y-12*s)}" width="${f(36*s)}" height="${f(24*s)}" rx="${f(3*s)}"/>`,YEL)+`<rect x="${f(x-13*s)}" y="${f(y-8*s)}" width="${f(26*s)}" height="${f(11*s)}" rx="${f(1.5*s)}" fill="#2a3440" stroke="#fff4c8" stroke-width="${f(.8*s)}"/>`+`<rect x="${f(x-4*s)}" y="${f(y-17*s)}" width="${f(8*s)}" height="${f(5*s)}" rx="${f(1*s)}" fill="#fff4c8"/>`+eyes(x,y-2.5*s,s*.5);
/* the pit (2026-12-12, after the sketch): earth terraces stepping down on both sides from the rim to the coal seam,
   light edges (green with grass in the green version), the dark seam with the haul road at the bottom */
const EARTH={c:'#a88a62',d:'#5e4a32',ol:'#f0e2c8',gap:2.2,sh:[0,-10],base:[.4,.75],bg:'#6e5a42'};
const PIT={top:170,seam:505,steps:5,sw:27};
const terraces=(green)=>{const {top,seam,steps,sw}=PIT;const sh=(seam-top)/steps;let t='';
 if(!green){let L='';for(let i=0;i<steps;i++){const y=top+i*sh;L+=`<rect x="0" y="${f(y)}" width="${f(sw*(i+1))}" height="${f(sh+2)}"/><rect x="${f(360-sw*(i+1))}" y="${f(y)}" width="${f(sw*(i+1))}" height="${f(sh+2)}"/>`}
  t+=pencil(L,EARTH);
  for(let i=0;i<steps;i++){const y=top+i*sh;t+=`<path d="M0 ${f(y)}h${f(sw*(i+1))}M360 ${f(y)}h${f(-sw*(i+1))}" stroke="#e8d4a8" stroke-width="1.4" opacity=".9"/>`}
  return t}
 /* the green version only adds what grows: a hatched strip of grass on every step and young birches (it fades in) */
 let G='';for(let i=0;i<steps;i++){const y=top+i*sh;G+=`<rect x="0" y="${f(y-1)}" width="${f(sw*(i+1))}" height="7"/><rect x="${f(360-sw*(i+1))}" y="${f(y-1)}" width="${f(sw*(i+1))}" height="7"/>`}
 t+=pencil(G,{c:'#8cc06a',d:'#3e6a2a',gap:1.6,sh:[0,2],base:[.6,1],over:0,bg:'#4e7a3a'});
 for(let i=0;i<steps;i++){const y=top+i*sh;t+=`<path d="M0 ${f(y-1)}h${f(sw*(i+1))}M360 ${f(y-1)}h${f(-sw*(i+1))}" stroke="#a8d888" stroke-width="2" opacity=".9"/>`;
  for(const x of (i?[sw*(i+1)-9]:[]).concat([360-sw*(i+1)+9]))t+=`<path d="M${f(x)} ${f(y-1)}v-13" stroke="#f0ece0" stroke-width="1.6"/><path d="M${f(x-.8)} ${f(y-6)}h1.6M${f(x-.8)} ${f(y-10)}h1.6" stroke="#2c241c" stroke-width="1"/>`+pencil(circ([[x,y-15,4.5],[x-3,y-12,3.5],[x+3,y-12,3.5]]),{c:'#9ad070',d:'#3e6a2a',ol:'#d8f0c0',gap:1.2,sh:[1,1],over:0,bg:'#5a8a3a'})}
 return t};
const seamFloor=()=>{const {seam}=PIT;return pencil(`<rect x="0" y="${seam}" width="360" height="${640-seam}"/>`,{...COALB,sh:[0,-6],gap:1.8,base:[.5,.9],over:0})+`<path d="M0 ${seam}h360" stroke="#d8d4cc" stroke-width="1.4" opacity=".7"/><path d="M6 ${seam+30}h348" stroke="#e8e0c8" stroke-width="1.6" stroke-dasharray="10 8" opacity=".7"/>`};
/* brown-grey paper: light dust at the rim, darker towards the seam */
const SKY_PIT=(w,h)=>[[0,h*.5,'#b8a888','#8a7a60'],[h*.35,h*.65,'#6a5a48','#3e342a']];
const SKY_DUST=(w,h)=>[[0,h*.55,'#c8b48a','#9a8460'],[h*.4,h*.6,'#8a7458','#5a4a38']];
return {E,gustCloud,fan,hull,wheel,boom,cab,terraces,seamFloor,SKY_MINE,SKY_GREEN,SKY_PIT,SKY_DUST,PIT};
})();
/* ---------- Starry night (plan 08): enemy lights are cold white, magenta or cyan, never warm; ember eye slits on every evil thing ---------- */
const NIGHT=(function(){
const eyes=FOREST.eyes;
const OL='#d6dcf0';
const INK={c:'#262a42',d:'#0a0c18',ol:OL,bg:'#10122a'};
const SKY_NIGHT=(w,h)=>[[0,h*.7,'#1a2250','#0c1030'],[h*.45,h*.55,'#2a3470','#141a46']];
const SKY_DOME=(w,h)=>[[h*.35,h*.65,'#b08a6a','#6a5a60']];
const led=(x,y,s,c)=>glow(x,y,9*s,c,.7)+`<circle cx="${f(x)}" cy="${f(y)}" r="${f(2.2*s)}" fill="${c}"/>`;
const E={
 show:(x,y,s)=>`<path d="M${f(x-16*s)} ${f(y-6*s)}l${f(32*s)} ${f(12*s)}M${f(x+16*s)} ${f(y-6*s)}l${f(-32*s)} ${f(12*s)}" stroke="#d6dcf0" stroke-width="${f(1.8*s)}" stroke-linecap="round"/>`+pencil(circ([[x,y,8*s]]),{...INK,gap:1.2,sh:[2,2]})+led(x,y+6*s,s,'#5fe8ff')+eyes(x,y-1*s,s*.5),
 lantern:(x,y,s)=>glow(x,y,26*s,'#bfe4ff',.4)+pencil(`<path d="M${f(x-9*s)} ${f(y-14*s)}h${f(18*s)}l${f(5*s)} ${f(26*s)}h${f(-28*s)}z"/>`,{c:'#e8e4f0',d:'#8a88a8',ol:'#ffffff',gap:1.5,sh:[4*s,4*s],bg:'#40405a'})+`<path d="M${f(x-8*s)} ${f(y-3*s)}h${f(16*s)}M${f(x-9*s)} ${f(y+6*s)}h${f(18*s)}" stroke="#8a88a8" stroke-width="${f(1.1*s)}"/>`+`<path d="M${f(x)} ${f(y+12*s)}q${f(-4*s)} ${f(-8*s)} 0 ${f(-14*s)}q${f(4*s)} ${f(6*s)} 0 ${f(14*s)}z" fill="#dff2ff" opacity=".9"/>`+eyes(x,y,s*.7),
 ad:(x,y,s)=>`<path d="M${f(x-16*s)} ${f(y-12*s)}l${f(32*s)} ${f(4*s)}" stroke="#d6dcf0" stroke-width="${f(1.8*s)}" stroke-linecap="round"/>`+pencil(`<rect x="${f(x-14*s)}" y="${f(y-8*s)}" width="${f(28*s)}" height="${f(18*s)}" rx="${f(2*s)}"/>`,{...INK,gap:1.3,sh:[3*s,3*s]})+`<rect x="${f(x-11*s)}" y="${f(y-5*s)}" width="${f(22*s)}" height="${f(9*s)}" fill="#ff5ad8" opacity=".75"/>`+glow(x,y,22*s,'#ff5ad8',.3)+eyes(x,y-1*s,s*.55),
 camera:(x,y,s)=>glow(x,y,24*s,'#ffffff',.35)+pencil(`<rect x="${f(x-14*s)}" y="${f(y-10*s)}" width="${f(28*s)}" height="${f(20*s)}" rx="${f(3*s)}"/>`,{...INK,gap:1.3,sh:[3*s,3*s]})+pencil(circ([[x,y,8*s]]),{c:'#c8d0e8',d:'#6a7090',ol:'#ffffff',gap:1.1,sh:[2,2],bg:'#20243a'})+`<circle cx="${f(x)}" cy="${f(y)}" r="${f(4*s)}" fill="#ffffff" opacity=".85"/>`+eyes(x,y-6*s,s*.5),
 beamer:(x,y,s)=>`<path d="M${f(x-14*s)} ${f(y+18*s)}l${f(10*s)} ${f(-18*s)}h${f(8*s)}l${f(10*s)} ${f(18*s)}z" stroke="#d6dcf0" stroke-width="${f(1.4*s)}" fill="#1a1c30"/>`+glow(x,y-14*s,24*s,'#dff4ff',.5)+pencil(`<rect x="${f(x-12*s)}" y="${f(y-22*s)}" width="${f(24*s)}" height="${f(16*s)}" rx="${f(3*s)}"/>`,{...INK,gap:1.3,sh:[3*s,3*s]})+`<ellipse cx="${f(x)}" cy="${f(y-24*s)}" rx="${f(9*s)}" ry="${f(3*s)}" fill="#e8f8ff"/>`+eyes(x,y-14*s,s*.6),
 ball:(x,y,s)=>{const cs=['#e8f0ff','#5fe8ff','#ff5ad8','#b8c4ff'];let t='';for(let i=0;i<14;i++){const a=i*2.4,r=(i%4)*5*s;t+=`<rect x="${f(x+Math.cos(a)*r-3*s)}" y="${f(y+Math.sin(a)*r-3*s)}" width="${f(6*s)}" height="${f(6*s)}" fill="${cs[i%4]}" opacity=".85"/>`}
  return glow(x,y,38*s,'#8ad8ff',.35)+pencil(circ([[x,y,22*s]]),{c:'#8a94b8',d:'#2a3050',ol:'#ffffff',gap:1.6,sh:[6*s,6*s],bg:'#181c34'})+t+eyes(x,y,s*.9)},
 moth:(x,y,s)=>pencil(`<path d="M${f(x)} ${f(y)}q${f(-12*s)} ${f(-12*s)} ${f(-16*s)} ${f(2*s)}q${f(8*s)} ${f(8*s)} ${f(16*s)} ${f(-2*s)}q${f(12*s)} ${f(-12*s)} ${f(16*s)} ${f(2*s)}q${f(-8*s)} ${f(8*s)} ${f(-16*s)} ${f(-2*s)}z"/>`,{c:'#cfc8d8',d:'#6a6478',ol:'#ffffff',gap:1.2,sh:[2,2],bg:'#30303e'})+`<circle cx="${f(x-2*s)}" cy="${f(y-2*s)}" r="${f(1.3*s)}" fill="#141418"/><circle cx="${f(x+2*s)}" cy="${f(y-2*s)}" r="${f(1.3*s)}" fill="#141418"/>`
};
/* The aurora cloud (owner, 2026-12-16): a soft light veil like the one the game draws (auroraCurtain.ts) hangs from the
   flat cloud – narrow at the cloud, widening, green turning violet, fading out to the sides and the bottom, with a few
   pale folds – instead of seven hard wavy lines. Pencil hatching and a blurred glow, both under one soft mask; a deeper
   crossing pencil keeps it visible on the light menus too. */
const aurora=(x,y,s)=>{const id='au'+(uid++),t=y+2*s,b=y+31*s;
 const veil=`<path d="M${f(x-24*s)} ${f(t)}C${f(x-27*s)} ${f(t+10*s)} ${f(x-36*s)} ${f(t+20*s)} ${f(x-38*s)} ${f(b)}L${f(x+38*s)} ${f(b)}C${f(x+36*s)} ${f(t+20*s)} ${f(x+27*s)} ${f(t+10*s)} ${f(x+24*s)} ${f(t)}Z"/>`;
 const g=(n,x2,y2,st)=>`<linearGradient id="${id}${n}" gradientUnits="userSpaceOnUse" x1="${f(x-(x2?40*s:0))}" y1="${f(t)}" x2="${f(x+(x2?40*s:0))}" y2="${f(y2?b:t)}">${st.map(([o,c,a])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
 const m=(n)=>`<mask id="${id}${n}" maskUnits="userSpaceOnUse" ${BIG}><rect x="${f(x-60*s)}" y="${f(t-4*s)}" width="${f(120*s)}" height="${f(b-t+8*s)}" fill="url(#${id}${n}g)"/></mask>`;
 const defs=`<defs>${g('vg',0,1,[[.05,'#fff',1],[.5,'#fff',.9],[.88,'#fff',0]])}${g('hg',1,0,[[0,'#fff',0],[.25,'#fff',1],[.75,'#fff',1],[1,'#fff',0]])}`
  +`${g('gg',0,1,[[.22,'#fff',1],[.58,'#fff',0]])}${g('pg',0,1,[[.2,'#fff',0],[.5,'#fff',1]])}${g('cg',0,1,[[0,'#6aff9a',.55],[.6,'#a98aff',.45],[1,'#a98aff',0]])}${m('v')}${m('h')}${m('g')}${m('p')}</defs>`;
 const folds=`<path d="M${f(x-8*s)} ${f(t+4*s)}c${f(-2*s)} ${f(9*s)} ${f(-7*s)} ${f(18*s)} ${f(-11*s)} ${f(28*s)}M${f(x+8*s)} ${f(t+4*s)}c${f(2*s)} ${f(9*s)} ${f(7*s)} ${f(18*s)} ${f(11*s)} ${f(28*s)}M${f(x)} ${f(t+4*s)}c0 ${f(10*s)} ${f(-1*s)} ${f(20*s)} 0 ${f(29*s)}" stroke="#eafff4" stroke-width="${f(2.4*s)}" stroke-opacity=".25" fill="none" stroke-linecap="round" filter="url(#rough)"/>`;
 const glowV=`<g fill="url(#${id}cg)" filter="url(#blur)" opacity=".7">${veil}</g>`;
 const hatch=`<g mask="url(#${id}g)">${pencil(veil,{c:'#6aff9a',gap:2.2,w:1.4,base:[.45,.85],over:2})}</g><g mask="url(#${id}p)">${pencil(veil,{c:'#a98aff',gap:2.2,w:1.4,base:[.45,.85],over:2})}</g>`
  /* a deeper pencil over it, crossing, so the veil also stands out on the light paper of the menus */
  +`<g mask="url(#${id}g)">${pencil(veil,{c:'#1f9a55',ang:28,gap:2.8,w:1.2,base:[.45,.8],over:0})}</g><g mask="url(#${id}p)">${pencil(veil,{c:'#5a36b8',ang:28,gap:2.6,w:1.3,base:[.55,.9],over:0})}</g>`;
 return defs+`<g mask="url(#${id}v)"><g mask="url(#${id}h)">${glowV}${hatch}${folds}</g></g>`
  +pencil(`<path d="M${f(x-30*s)} ${f(y+4*s)}q${f(30*s)} ${f(-14*s)} ${f(60*s)} 0q${f(-30*s)} ${f(6*s)} ${f(-60*s)} 0z"/>`,{c:'#c8d4e8',d:'#6a7898',ol:'#eef4ff',gap:1.3,sh:[3*s,3*s],bg:'#242c44'})};
/* The Light Eater after the owner's draft (2026-12-12): lattice arms from the billboard's edges carry the floodlight
   boxes. All arm sprites are drawn for the left arm (the game mirrors the right one) around the lit box's centre;
   the billboard's edge is at (+83, +17). */
const truss=(a,b,h=7)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),nx=-dy/L*h/2,ny=dx/L*h/2;
 let z='';const n=Math.max(2,Math.round(L/11));for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,s0=i%2?1:-1;
  z+=`M${f(a[0]+dx*t0+nx*s0)} ${f(a[1]+dy*t0+ny*s0)}L${f(a[0]+dx*t1-nx*s0)} ${f(a[1]+dy*t1-ny*s0)}`}
 return `<path d="M${f(a[0]+nx)} ${f(a[1]+ny)}L${f(b[0]+nx)} ${f(b[1]+ny)}M${f(a[0]-nx)} ${f(a[1]-ny)}L${f(b[0]-nx)} ${f(b[1]-ny)}" stroke="#c8d0ec" stroke-width="2" stroke-linecap="round"/><path d="${z}" stroke="#7a84a8" stroke-width="1.1" fill="none"/>`};
/* the floodlight box: 4 lamps, lit (with eyes) or shattered */
const lampBox=(x,y,rot,lit)=>`<g transform="rotate(${rot} ${x} ${y})">`+(lit?glow(x,y,40,'#dff4ff',.3):'')+pencil(`<rect x="${x-28}" y="${y-16}" width="56" height="32" rx="4"/>`,{...INK,gap:1.4,sh:[4,4]})
 +[-19,-6,7,20].map(dx=>lit?glow(x+dx,y,10,'#eef4ff',.6)+`<circle cx="${x+dx}" cy="${y}" r="5" fill="#f4f8ff"/><circle cx="${x+dx-1.5}" cy="${y-1.5}" r="1.6" fill="#fff"/>`
   :`<circle cx="${x+dx}" cy="${y}" r="5" fill="#20243a" stroke="#5a6488"/><path d="M${x+dx-4} ${y-2}l3 1.5l-1 3.5M${x+dx+.5} ${y-4.5}l1 4l3.5 1" stroke="#a8b2d0" stroke-width=".7" fill="none"/>`).join('')
 +(lit?eyes(x,y-24,.6):'')+`</g>`;
const armLit=()=>truss([22,4],[88,17])+lampBox(0,0,0,true);
/* broken: kinked at (50 8), the stub bends down, the box hangs from its cable at (8 34); the torn cable ends at (24 4) */
const armBroken=()=>truss([88,17],[50,8])+truss([50,8],[38,20],6)+`<path d="M50 8C44 16 34 20 24 22" stroke="#0a0c18" stroke-width="2.2" fill="none"/>`
 +lampBox(8,34,-38,false)+`<path d="M52 6C46 0 34 -2 24 4" stroke="#0a0c18" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M24 4l-3 -2M24 4l-3 2M24 4l-4 0" stroke="#c8d0ec" stroke-width=".9"/>`;
/* fallen: only a jagged stump with a dangling cable is left */
const armStump=()=>truss([88,17],[62,11])+`<path d="M62 7l-4 3l3 3l-4 3" stroke="#c8d0ec" stroke-width="1.6" fill="none"/><path d="M62 12c-4 10 0 22 -4 32" stroke="#0a0c18" stroke-width="2" fill="none"/>`;
/* the box lying on the hill with a broken piece of its arm */
const armWreck=()=>truss([-6,12],[30,4],6)+lampBox(0,0,-14,false);
/* a spark of a broken arm: a small yellow-white star with a short trail behind it (pointing up; the game turns it) */
const sparkShot=(x,y,s)=>`<path d="M${f(x)} ${f(y+14*s)}L${f(x)} ${f(y+3*s)}" stroke="#ffe27a" stroke-width="${f(2*s)}" stroke-linecap="round" opacity=".6"/>`+glow(x,y,8*s,'#fff2b0',.8)
 +`<path d="M${f(x)} ${f(y-6*s)}L${f(x+1.5*s)} ${f(y-1.5*s)}L${f(x+6*s)} ${f(y)}L${f(x+1.5*s)} ${f(y+1.5*s)}L${f(x)} ${f(y+6*s)}L${f(x-1.5*s)} ${f(y+1.5*s)}L${f(x-6*s)} ${f(y)}L${f(x-1.5*s)} ${f(y-1.5*s)}Z" fill="#fffbe6" stroke="#ffa01a" stroke-width="${f(.9*s)}" stroke-linejoin="round"/>`;
/* the billboard on its pole; the ad, the glass and the previews are drawn by the game */
const screen=(x,y,s)=>pencil(`<rect x="${f(x-8*s)}" y="${f(y+36*s)}" width="${f(16*s)}" height="${f(104*s)}"/>`,{...INK,gap:1.5,sh:[3,3]})
 +pencil(`<rect x="${f(x-52*s)}" y="${f(y-38*s)}" width="${f(104*s)}" height="${f(76*s)}" rx="${f(4*s)}"/>`,{...INK,gap:1.7,sh:[5*s,5*s]})
 +`<rect x="${f(x-44*s)}" y="${f(y-30*s)}" width="${f(88*s)}" height="${f(60*s)}" fill="#1a1440" stroke="#d6dcf0" stroke-width="1.2"/>`+eyes(x,y+21*s,s*.55);
const hill=(green)=>{let t=pencil(`<path d="M0 640V560Q90 500 180 520Q270 540 360 490V640z"/>`,{c:'#161a34',d:'#06081a',ol:OL,gap:2.2,sh:[6,6],bg:'#0a0c20',over:0});
 for(const [x,y,w] of [[40,540,22],[90,525,26],[260,520,24],[310,508,20]])t+=`<path d="M${x} ${y}h${w}v${-w*.6}l${-w/2} ${-8}l${-w/2} ${8}z" fill="#0c0e22" stroke="${OL}" stroke-width=".8"/><rect x="${x+w*.3}" y="${y-w*.4}" width="3" height="4" fill="#d6e8ff" opacity=".8"/>`;
 t+=`<path d="M168 524v-40h28v40z" fill="#0c0e22" stroke="${OL}" stroke-width=".9"/><path d="M164 484a18 14 0 0 1 36 0z" fill="#161a34" stroke="${OL}" stroke-width="1"/><path d="M178 478l8 -10" stroke="#9fb4ff" stroke-width="1.4" opacity="${green?.9:.3}"/>`;
 return t};
/* constellation figures (draft 2026-12-12): a pale hatched picture in field units around the real stars, shown faintly
   behind them like a star chart. Cygnus: a swan in flight, tail at Deneb (209 118), head at Albireo (291 222), wings
   through Delta, iota and kappa (upper right) and Gienah and zeta (lower left) */
const FIG={c:'#aeb8e0',d:'#5a6496',ol:'#e6ecff',gap:1.9,sh:[5,5],base:[.35,.8],w:1.2,bg:'#323a6a'};
const swan=()=>{let t='';
 // the wings first, behind the body: long feathered sweeps with notched trailing edges
 t+=pencil(`<path d="M238 146C250 128 262 118 274 112C286 100 296 84 308 62C312 72 304 88 300 96C306 92 310 90 314 88C306 104 296 114 288 120C294 120 298 120 302 122C288 132 270 140 250 156Z"/>`,FIG);
 t+=pencil(`<path d="M230 162C222 176 212 182 202 186C190 192 178 202 166 218C176 216 184 210 188 206C186 214 184 220 182 226C194 214 204 204 212 198C214 204 214 210 214 214C224 200 236 186 244 170Z"/>`,FIG);
 // the tail fan at Deneb
 t+=pencil(`<path d="M228 140L212 112L204 106L206 118L196 114L204 126L194 128L216 140Z"/>`,FIG);
 // the body along the axis from Deneb to Albireo, the long neck and the head with its beak
 t+=pencil(`<ellipse cx="236" cy="153" rx="30" ry="14" transform="rotate(51.7 236 153)"/>`,FIG);
 t+=pencil(`<path d="M248 168C258 182 270 196 282 210C286 214 290 216 294 218L296 224C290 224 284 222 278 216C266 202 254 188 242 174Z"/>`,FIG);
 t+=pencil(`<ellipse cx="292" cy="220" rx="6" ry="4.6" transform="rotate(30 292 220)"/><path d="M296 222L306 232L294 226Z"/>`,FIG);
 // feather lines on the wings, light pencil
 t+=`<path d="M252 146L280 118M258 150L292 116M224 170L196 196M230 172L204 206" stroke="#e6ecff" stroke-width=".9" opacity=".55" fill="none"/>`;
 return t};
/* Little Dipper (Kleiner Wagen): the bowl is the wagon's box (zeta 134 181, eta 104 175, Pherkad 94 235, Kochab 129 233),
   two spoked wheels under it, the shaft runs from the front through epsilon (160 132) and Yildun (204 107) to the yoke at
   Polaris (246 95) */
const wagon=()=>{let t='';
 // the shaft: a slightly bent pole from the box's front edge up to Polaris, a short yoke across its end
 t+=pencil(`<path d="M136 196C146 170 154 146 164 130C178 116 196 108 212 102C224 98 236 96 246 92L248 99C236 102 224 104 214 108C198 114 182 122 170 136C160 150 152 172 144 200Z"/>`,FIG);
 t+=pencil(`<path d="M240 82L246 80L254 110L248 112Z"/>`,FIG);
 // the box: planked sides, a little wider at the top
 t+=pencil(`<path d="M98 166L142 174L136 240L88 240Z"/>`,FIG);
 t+=`<path d="M96 188L140 194M93 206L139 212M91 224L137 228M114 170L111 240" stroke="#e6ecff" stroke-width=".9" opacity=".55" fill="none"/>`;
 // the axle and two spoked wheels
 const wheel=(x,y,r)=>pencil(`<path d="M${x-r} ${y}A${r} ${r} 0 1 0 ${x+r} ${y}A${r} ${r} 0 1 0 ${x-r} ${y}ZM${x-r+3.5} ${y}A${r-3.5} ${r-3.5} 0 1 1 ${x+r-3.5} ${y}A${r-3.5} ${r-3.5} 0 1 1 ${x-r+3.5} ${y}Z" fill-rule="evenodd"/>`,FIG)
  +`<path d="M${x-r+3} ${y}L${x+r-3} ${y}M${x} ${y-r+3}L${x} ${y+r-3}M${x-(r-3)*.7} ${y-(r-3)*.7}L${x+(r-3)*.7} ${y+(r-3)*.7}M${x-(r-3)*.7} ${y+(r-3)*.7}L${x+(r-3)*.7} ${y-(r-3)*.7}" stroke="#c8d0f0" stroke-width="1.3" opacity=".8" fill="none"/><circle cx="${x}" cy="${y}" r="2.4" fill="#e6ecff"/>`;
 t+=`<path d="M86 250L140 250" stroke="#c8d0f0" stroke-width="2" opacity=".7"/>`;
 t+=wheel(96,250,15)+wheel(130,250,15);
 return t};
/* Cassiopeia: the queen on her throne; the W: Segin (114 100) and Ruchbah (143 142) along her raised arm with a palm
   frond, gamma (181 139) at her head, Schedar (205 182) at her lap, Caph (246 150) on the throne's back */
const queen=()=>{let t='';
 // the throne: a tall back on the right, the seat and its legs
 t+=pencil(`<path d="M240 112L256 108L258 226L248 228L246 204L212 206L212 226L204 226L204 194L242 192Z"/>`,FIG);
 // the dress: from the shoulders down over the lap to the feet, forward to the left
 t+=pencil(`<path d="M176 150C190 146 200 150 206 160C214 176 220 186 226 196C214 202 200 206 186 212C176 220 168 226 158 232C156 222 160 212 168 204C174 196 176 186 176 176C172 166 172 158 176 150Z"/>`,FIG);
 // the raised arm through Ruchbah to the hand at Segin, holding a palm frond
 t+=pencil(`<path d="M182 156C170 150 156 146 142 140C132 132 122 118 114 104L120 102C128 114 138 126 148 134C160 138 172 144 186 150Z"/>`,FIG);
 t+=`<path d="M114 102L104 80M108 90L98 86M110 94L102 96M106 84L100 76M110 86L114 76" stroke="#c8d0f0" stroke-width="1.4" stroke-linecap="round" opacity=".8" fill="none"/>`;
 // the head with its crown
 t+=pencil(`<ellipse cx="184" cy="136" rx="8" ry="9"/>`,FIG)+`<path d="M176 128L178 120L182 126L185 118L188 126L192 120L192 129" stroke="#e6ecff" stroke-width="1.2" fill="none" stroke-linejoin="round"/>`;
 t+=`<path d="M186 166C194 178 200 188 206 196M176 186C182 196 186 204 190 210" stroke="#e6ecff" stroke-width=".9" opacity=".5" fill="none"/>`;
 return t};
/* Orion the hunter: Betelgeuse (114 186) and Bellatrix (182 195) his shoulders, Meissa (159 163) his head, the belt
   (146 271 – 166 256), Saiph (131 340) and Rigel (206 327) knee and foot; the raised club through mu, nu, chi1 (98 165,
   89 119, 119 70), the shield (pelt) on the right through the pi stars (259 172 – 252 231) */
const hunter=()=>{let t='';
 // the club arm and club
 t+=pencil(`<path d="M112 192C104 180 98 168 94 156C90 144 88 132 90 120L98 120C98 134 100 146 104 156C108 166 114 176 120 186Z"/>`,FIG);
 t+=pencil(`<path d="M86 126C94 108 104 90 114 68C120 64 126 68 124 76C116 96 104 114 96 132Z"/>`,FIG);
 // the shield arm and the pelt
 t+=pencil(`<path d="M182 192C202 188 222 186 246 186L246 194C224 196 204 198 184 202Z"/>`,FIG);
 t+=pencil(`<path d="M252 160C262 166 268 180 268 196C268 212 262 228 252 240C248 232 248 222 250 214C246 204 246 192 248 182C246 174 248 166 252 160Z"/>`,FIG);
 // legs: the left one bent to Saiph, the right one long to Rigel
 t+=pencil(`<path d="M140 296L146 300C142 314 138 328 136 344L124 344C128 328 134 312 140 296Z"/><path d="M176 294L184 292C192 306 200 318 212 328L206 336C192 326 182 312 176 294Z"/>`,FIG);
 // tunic: shoulders to belt, skirt below
 t+=pencil(`<path d="M108 186C130 180 160 182 188 196C182 220 174 244 170 262L144 274C134 250 120 216 108 186Z"/><path d="M144 274L170 262C178 274 188 288 194 300C176 306 152 306 124 304C132 292 138 284 144 274Z"/>`,FIG);
 // the head
 t+=pencil(`<ellipse cx="158" cy="164" rx="10" ry="12"/>`,FIG);
 // belt, sword and a few folds
 t+=`<path d="M140 272L170 256" stroke="#e6ecff" stroke-width="2.2" opacity=".75"/><path d="M152 270L150 300" stroke="#e6ecff" stroke-width="1.4" opacity=".7"/><path d="M128 216L152 250M160 206L166 240M138 286L130 300M162 284L170 300" stroke="#e6ecff" stroke-width=".9" opacity=".5" fill="none"/>`;
 return t};
/* Lyra: a lyre around the parallelogram zeta (274 156), delta (235 170), gamma (215 255), beta (253 242); the sound box
   at the bottom, two curved arms with a crossbar, four strings; a ribbon from the right horn to Vega (305 131) */
const lyre=()=>{let t='';
 t+=pencil(`<path d="M212 256C206 236 200 214 206 196C212 182 222 172 226 160C222 154 216 152 210 154C214 144 226 144 232 152C236 160 232 172 226 182C218 196 218 220 224 252Z"/>`,FIG);
 t+=pencil(`<path d="M262 246C268 226 278 206 276 188C274 174 268 164 270 152C272 142 280 136 288 140C282 142 278 148 280 156C284 168 288 184 286 200C284 220 276 236 270 250Z"/>`,FIG);
 t+=pencil(`<path d="M204 248C220 240 246 236 272 240L274 262C250 260 226 264 206 270Z"/>`,FIG);
 t+=pencil(`<path d="M222 166L276 152L278 160L224 174Z"/>`,FIG);
 t+=`<path d="M232 172L226 250M244 169L242 247M256 166L256 244M268 163L268 242" stroke="#e6ecff" stroke-width="1" opacity=".75"/>`;
 t+=`<path d="M286 142C294 136 300 134 306 130M286 142C290 132 296 124 302 118" stroke="#c8d0f0" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".8"/>`;
 return t};
return {E,aurora,armLit,armBroken,armStump,armWreck,sparkShot,screen,hill,swan,wagon,queen,hunter,lyre,SKY_NIGHT,SKY_DOME};
})();
/* ---- Prairie (plan 11), after the sketch of 2026-12-12: straw paper, dark outlines, side view. Evil things have ember
   eyes; the chemicals are poison green. */
const PRAIRIE=(function(){
const eyes=FOREST.eyes;
const DARK='#3a3020';
const PAPER='<defs><filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="2" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .22  0 0 0 .5 -.12"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>';
function sky(w,h,bands,paper=true){return (paper?PAPER+`<rect width="${w}" height="${h}" fill="#efe6c8"/><rect width="${w}" height="${h}" filter="url(#paper)" fill="#fff" opacity=".6"/>`:'')+bands.map(([y,hh,c,d],i)=>{const m='sk'+(uid++);const band=pencil(`<rect x="0" y="${y}" width="${w}" height="${hh}"/>`,{c,d,ang:-26,gap:3,base:[.25,.6],sh:[0,hh*.35],over:0,soft:1,w:1.3});return `<defs><mask id="${m}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect x="0" y="${y}" width="${w}" height="${hh}" fill="url(#${i?(i===bands.length-1?'fadeIn':'fadeBoth'):bands.length===1&&y>0?'fadeIn':'fadeOut'})"/></mask></defs><g mask="url(#${m})">${band}</g>`}).join('')}
const SKY_SUMMER=(w,h)=>[[0,h*.74,'#a4cdea','#86b6da'],[h*.6,h*.3,'#f2e6c0','#dcc89a']];
const SKY_DUSTY=(w,h)=>[[0,h*.55,'#d8c8a0','#b8a47c'],[h*.4,h*.5,'#d6b888','#b09060']];
const poisonC={c:'#8ac43a',d:'#4a6a1a',ol:DARK,gap:1.4,bg:'#b8e070'};
const E={
 chaff:(x,y,s)=>{let t='';for(let i=0;i<9;i++){const a=i*.7,r=(4+i)*s;t+=`<path d="M${f(x+Math.cos(a)*r)} ${f(y+Math.sin(a)*r*.7)}l${f(4*s)} ${f(-2*s)}" stroke="#a8884a" stroke-width="${f(1.4*s)}" stroke-linecap="round"/>`}
  return pencil(circ([[x,y,9*s],[x-6*s,y+3*s,6*s],[x+6*s,y+2*s,6*s]]),{c:'#c8b07a',d:'#8a7448',ol:DARK,gap:1.3,sh:[2*s,2*s],bg:'#e0cc98'})+t+eyes(x,y,s*.55)},
 sack:(x,y,s)=>pencil(`<path d="M${f(x-12*s)} ${f(y-14*s)}q${f(12*s)} ${f(-5*s)} ${f(24*s)} 0q${f(4*s)} ${f(14*s)} ${f(1*s)} ${f(28*s)}q${f(-13*s)} ${f(4*s)} ${f(-26*s)} 0q${f(-3*s)} ${f(-14*s)} ${f(1*s)} ${f(-28*s)}z"/>`,{c:'#e4dcc8',d:'#9a927e',ol:DARK,gap:1.4,sh:[3*s,3*s],bg:'#f0ead8'})
  +`<path d="M${f(x-10*s)} ${f(y-15*s)}l${f(3*s)} ${f(-4*s)}l${f(3*s)} ${f(3*s)}l${f(4*s)} ${f(-4*s)}l${f(3*s)} ${f(4*s)}l${f(4*s)} ${f(-3*s)}l${f(2*s)} ${f(3*s)}" stroke="${DARK}" stroke-width="${f(1.2*s)}" fill="none"/>`
  +`<rect x="${f(x-9*s)}" y="${f(y-1*s)}" width="${f(18*s)}" height="${f(8*s)}" rx="${f(1*s)}" fill="#8ac43a" opacity=".9"/><path d="M${f(x-6*s)} ${f(y+3*s)}h${f(3*s)}M${f(x-1*s)} ${f(y+3*s)}h${f(3*s)}M${f(x+4*s)} ${f(y+3*s)}h${f(3*s)}" stroke="#2e3a10" stroke-width="${f(1.6*s)}"/>`+eyes(x,y-7*s,s*.55),
 /* a fertiliser pellet as blue granules ("Blaukorn"), lumpy and blue so it never reads as a coin */
 pellet:(x,y,s)=>glow(x,y,4*s,'#5a8ae0',.35)+pencil(circ([[x-.9*s,y+.3*s,1.6*s],[x+1*s,y+.5*s,1.4*s],[x+.1*s,y-1.1*s,1.3*s]]),{c:'#4a78d0',d:'#24408a',ol:DARK,gap:.5,sh:[.4*s,.4*s],bg:'#7aa4ec'})
  +`<circle cx="${f(x-1.3*s)}" cy="${f(y-.2*s)}" r="${f(.45*s)}" fill="#e8f0ff"/><circle cx="${f(x-.2*s)}" cy="${f(y-1.6*s)}" r="${f(.35*s)}" fill="#e8f0ff"/>`,
 can:(x,y,s)=>pencil(`<rect x="${f(x-9*s)}" y="${f(y-11*s)}" width="${f(18*s)}" height="${f(22*s)}" rx="${f(4*s)}"/>`,{...poisonC,sh:[3*s,3*s]})
  +`<path d="M${f(x+3*s)} ${f(y-11*s)}v${f(-5*s)}h${f(9*s)}" stroke="${DARK}" stroke-width="${f(2*s)}" fill="none"/><circle cx="${f(x+12*s)}" cy="${f(y-16*s)}" r="${f(2*s)}" fill="#a8dc4a" stroke="${DARK}" stroke-width="${f(.6*s)}"/>`+eyes(x,y+1*s,s*.55),
 sprayer:(x,y,s)=>{const boom=`<path d="M${f(x-40*s)} ${f(y-18*s)}h${f(80*s)}" stroke="${DARK}" stroke-width="${f(2.4*s)}"/>`+Array.from({length:7},(_,i)=>`<path d="M${f(x-36*s+i*12*s)} ${f(y-18*s)}v${f(4*s)}" stroke="${DARK}" stroke-width="${f(1.4*s)}"/><circle cx="${f(x-36*s+i*12*s)}" cy="${f(y-13*s)}" r="${f(1.3*s)}" fill="#a8dc4a"/>`).join('');
  return boom+pencil(`<rect x="${f(x-20*s)}" y="${f(y-16*s)}" width="${f(30*s)}" height="${f(12*s)}" rx="${f(2*s)}"/><rect x="${f(x-4*s)}" y="${f(y-28*s)}" width="${f(14*s)}" height="${f(13*s)}" rx="${f(2*s)}"/>`,{c:'#c84a2a',d:'#7a2418',ol:DARK,gap:1.4,sh:[3*s,3*s],bg:'#e07a5a'})
   +pencil(`<rect x="${f(x+10*s)}" y="${f(y-20*s)}" width="${f(16*s)}" height="${f(14*s)}" rx="${f(5*s)}"/>`,{...poisonC,sh:[2*s,2*s]})
   +pencil(circ([[x-12*s,y-2*s,8*s],[x+16*s,y,6*s]]),{c:'#4a4438',d:'#1a1810',ol:DARK,gap:1.2,sh:[2*s,2*s],bg:'#6a6050'})+eyes(x+3*s,y-22*s,s*.45)},
 duster:(x,y,s)=>pencil(`<path d="M${f(x-24*s)} ${f(y)}q${f(10*s)} ${f(-6*s)} ${f(40*s)} ${f(-2*s)}l${f(8*s)} ${f(4*s)}l${f(-8*s)} ${f(4*s)}q${f(-30*s)} ${f(3*s)} ${f(-40*s)} ${f(-6*s)}z"/>`,{c:'#e8c840',d:'#a8862e',ol:DARK,gap:1.4,sh:[2*s,2*s],bg:'#f4e08a'})
  +pencil(`<path d="M${f(x-2*s)} ${f(y-14*s)}h${f(10*s)}l${f(4*s)} ${f(24*s)}h${f(-10*s)}z"/>`,{c:'#d8b430',d:'#8a6a1e',ol:DARK,gap:1.3,sh:[2*s,2*s],bg:'#ecd070'})
  +pencil(`<path d="M${f(x-24*s)} ${f(y)}l${f(-4*s)} ${f(-9*s)}h${f(6*s)}l${f(5*s)} ${f(6*s)}z"/>`,{c:'#d8b430',d:'#8a6a1e',ol:DARK,gap:1.3,sh:[1,1],bg:'#ecd070'})
  +`<path d="M${f(x+24*s)} ${f(y-8*s)}v${f(14*s)}" stroke="${DARK}" stroke-width="${f(1.6*s)}"/><path d="M${f(x-14*s)} ${f(y+5*s)}h${f(22*s)}" stroke="#8ac43a" stroke-width="${f(2*s)}" stroke-dasharray="${f(2*s)} ${f(2.4*s)}"/>`+eyes(x+14*s,y-1*s,s*.45),
 fire:(x,y,s)=>`<ellipse cx="${f(x)}" cy="${f(y+6*s)}" rx="${f(18*s)}" ry="${f(5*s)}" fill="#ff8a2a" opacity=".45" filter="url(#blur)"/><ellipse cx="${f(x)}" cy="${f(y+6*s)}" rx="${f(15*s)}" ry="${f(3.6*s)}" fill="#5a3a1a" stroke="#c8501e" stroke-width="${f(1.2*s)}" stroke-dasharray="${f(3*s)} ${f(2*s)}"/>`
  +pencil(`<path d="M${f(x-9*s)} ${f(y+6*s)}q${f(-2*s)} ${f(-10*s)} ${f(4*s)} ${f(-18*s)}q${f(0)} ${f(8*s)} ${f(5*s)} ${f(7*s)}q${f(2*s)} ${f(-7*s)} ${f(5*s)} ${f(-13*s)}q${f(6*s)} ${f(12*s)} ${f(4*s)} ${f(24*s)}z"/>`,{c:'#ff9a3a',d:'#c8401a',ol:'#7a2a08',gap:1.3,sh:[2*s,2*s],bg:'#ffc070'})+eyes(x,y-2*s,s*.45),
 /* the pivot arm, drawn as a turning hub with two arms (the game turns the sprite) */
 pivot:(x,y,s)=>{let t='';for(const k of [-1,1]){const ex=x+k*40*s;t+=`<path d="M${f(x)} ${f(y)}L${f(ex)} ${f(y)}" stroke="${DARK}" stroke-width="${f(3.4*s)}" stroke-linecap="round"/><path d="M${f(x)} ${f(y)}L${f(ex)} ${f(y)}" stroke="#9aa0a8" stroke-width="${f(1.8*s)}" stroke-linecap="round"/>`;
   for(let i=1;i<=3;i++){const px=x+k*i*12*s;t+=`<path d="M${f(px)} ${f(y)}l${f(-3*s)} ${f(8*s)}M${f(px)} ${f(y)}l${f(3*s)} ${f(8*s)}" stroke="${DARK}" stroke-width="${f(1.2*s)}"/><circle cx="${f(px)}" cy="${f(y+9*s)}" r="${f(2.2*s)}" fill="#a8dc4a" stroke="${DARK}" stroke-width="${f(.6*s)}"/>`}}
  return glow(x,y,30*s,'#a8dc4a',.25)+t+pencil(`<rect x="${f(x-10*s)}" y="${f(y-14*s)}" width="${f(20*s)}" height="${f(28*s)}" rx="${f(3*s)}"/>`,{c:'#9aa0a8',d:'#5a6068',ol:DARK,gap:1.3,sh:[3*s,3*s],bg:'#c8ccd0'})+`<circle cx="${f(x)}" cy="${f(y-14*s)}" r="${f(3*s)}" fill="#8ac43a" stroke="${DARK}" stroke-width="${f(.8*s)}"/>`+eyes(x,y-3*s,s*.55)},
 bale:(x,y,s)=>pencil(`<rect x="${f(x-14*s)}" y="${f(y-9*s)}" width="${f(28*s)}" height="${f(18*s)}" rx="${f(3*s)}"/>`,{c:'#e8cc5a',d:'#a8862e',ol:DARK,gap:1.2,sh:[3*s,3*s],bg:'#f4e08a'})+`<path d="M${f(x-6*s)} ${f(y-9*s)}v${f(18*s)}M${f(x+6*s)} ${f(y-9*s)}v${f(18*s)}" stroke="#8a6a1e" stroke-width="${f(1.2*s)}"/>`+[-10,-2,4,10].map((d)=>`<path d="M${f(x+d*s)} ${f(y-9*s)}l${f(1.5*s)} ${f(-3*s)}" stroke="#c8a83a" stroke-width="${f(.9*s)}"/>`).join(''),
};
const poison=(x,y,s)=>glow(x,y,6*s,'#8ac43a',.55)+`<path d="M${f(x)} ${f(y+5*s)}q${f(4*s)} ${f(-5*s)} ${f(3.5*s)} ${f(-7*s)}a${f(3.5*s)} ${f(3.5*s)} 0 0 0 ${f(-7*s)} 0q${f(-.5*s)} ${f(2*s)} ${f(3.5*s)} ${f(7*s)}z" fill="#a8dc4a" stroke="#3a5a10" stroke-width="${f(.9*s)}"/>`;
/* a wheat kernel: pointed at both ends, brown with a dark crease, so the boss's grain never reads as a coin */
const grain=(x,y,s)=>`<path d="M${f(x)} ${f(y-3.4*s)}q${f(2.8*s)} ${f(1.4*s)} 0 ${f(6.8*s)}q${f(-2.8*s)} ${f(-5.4*s)} 0 ${f(-6.8*s)}z" fill="#b8702a" stroke="${DARK}" stroke-width="${f(.6*s)}" stroke-linejoin="round"/><path d="M${f(x+.2*s)} ${f(y-2.4*s)}q${f(-.8*s)} ${f(2.4*s)} 0 ${f(4.8*s)}" stroke="#5a3010" stroke-width="${f(.5*s)}" fill="none" stroke-linecap="round"/><path d="M${f(x-.9*s)} ${f(y-1.4*s)}q${f(-.5*s)} ${f(1.2*s)} ${f(-.2*s)} ${f(2.4*s)}" stroke="#e8b070" stroke-width="${f(.4*s)}" fill="none" stroke-linecap="round"/>`;
/* a tile of the dust front: a band 70 high (y 0 to 70) with puffy edges, repeated sideways by the game */
const dustBand=()=>{let puffs='';for(let x=-10;x<380;x+=18)puffs+=circ([[x+rnd()*6,4+rnd()*6,12+rnd()*8],[x+rnd()*6,66-rnd()*6,12+rnd()*8]]);
 return pencil(`<rect x="-10" y="0" width="380" height="70"/>`+puffs,{c:'#b8a27a',d:'#7a6a4a',ol:'#5a4a30',gap:1.8,sh:[0,6],base:[.55,.95],bg:'#d4c4a0',over:3})};
/* the land (field y 400 to 640, 2026-12-13 redrawn): the horizon at field y 490 with far blue hills, a windbreak of
   poplars, a farmstead with a red barn and a silo, the pivot tower, power poles running into the distance; in front the
   monoculture, its rows drawn by hand in two alternating tones that run towards the horizon, wheat ears in the
   foreground. Healed: the same land in green – hedges, a pond where the pump stood, wild flowers, bison. */
const HZ=90;
const land=(healed)=>{const w=360,h=240,y=HZ;let s='';
 const G=healed;
 // far hills, pale and blue-grey, in two layers
 s+=pencil(`<path d="M0 ${y-22}Q50 ${y-44} 110 ${y-28}T220 ${y-34}T300 ${y-24}T360 ${y-40}V${y+2}H0z"/>`,{c:'#a0aec2',d:'#7e8ca4',ol:'#6a7890',gap:2.2,sh:[0,4],base:[.4,.75],over:0,bg:'#ccd4de'});
 s+=pencil(`<path d="M0 ${y-4}Q60 ${y-14} 130 ${y-6}T250 ${y-9}T360 ${y-5}V${y+2}H0z"/>`,{c:G?'#7a9a6a':'#a8a07a',d:G?'#5a7a4a':'#7a7458',gap:2,sh:[0,3],base:[.4,.8],over:0,bg:G?'#b8c8a0':'#d0c8a4'});
 // a windbreak of poplars and round shrubs along the horizon on the left
 const poplar=(x,b,hh,c,d)=>pencil(`<path d="M${x} ${b}q${-hh*.16} ${-hh*.5} 0 ${-hh}q${hh*.16} ${hh*.5} 0 ${hh}z"/>`,{c,d,ol:'#2e3a22',gap:1.5,sh:[2,2],base:[.45,.85],bg:G?'#b8d0a0':'#c8c8a0'});
 const shrub=(x,b,r,c,d)=>pencil(circ([[x,b-r*.8,r],[x-r*.8,b-r*.4,r*.7],[x+r*.8,b-r*.4,r*.7]]),{c,d,ol:'#2e3a22',gap:1.6,sh:[2,2],base:[.45,.85],bg:G?'#c0d4a8':'#d0ccaa'});
 const tc=G?['#5a8a3e','#355a22']:['#7a8a52','#4a5432'];
 s+=shrub(14,y-2,10,...tc)+poplar(30,y-1,46,...tc)+poplar(44,y-2,38,...tc)+shrub(62,y-1,8,...tc)+poplar(76,y-2,42,...tc)+poplar(90,y-1,32,...tc)+shrub(106,y-1,7,...tc);
 if(G)s+=shrub(150,y-1,7,...tc)+poplar(162,y-1,28,...tc);
 // the farmstead: red barn with a white-trimmed door, the silo beside it
 const barn=`<path d="M232 ${y}V${y-22}L250 ${y-36}L268 ${y-22}V${y}z"/>`;
 s+=pencil(barn,{c:'#c0402a',d:'#7a2418',ol:DARK,gap:1.3,sh:[3,3],bg:'#d8705a'});
 s+=`<path d="M230 ${y-21}L250 ${y-38}L270 ${y-21}" stroke="#5a4a40" stroke-width="2.4" fill="none" stroke-linejoin="round"/><rect x="244" y="${y-14}" width="12" height="14" fill="none" stroke="#f4ecdc" stroke-width="1.4"/><path d="M244 ${y-14}l12 14M256 ${y-14}l-12 14" stroke="#f4ecdc" stroke-width="1"/>`;
 s+=pencil(`<rect x="274" y="${y-48}" width="16" height="48"/><path d="M274 ${y-48}q8 -10 16 0z"/>`,{c:'#b8b4a8',d:'#6a665a',ol:DARK,gap:1.4,sh:[3,3],bg:'#d8d4c8'});
 s+=`<path d="M274 ${y-36}h16M274 ${y-24}h16M274 ${y-12}h16" stroke="#6a665a" stroke-width=".9"/>`;
 // the pivot tower with its arm reaching over the field (in green: gone, a pond in its place)
 if(!G){s+=pencil(`<rect x="176" y="${y-26}" width="10" height="26" rx="2"/>`,{c:'#9aa0a8',d:'#5a6068',ol:DARK,gap:1.3,sh:[2,2],bg:'#c8ccd0'});
  s+=`<path d="M186 ${y-22}L226 ${y-14}" stroke="${DARK}" stroke-width="2"/>`+[198,212].map((px)=>{const py=y-22+(px-186)*.2;return `<path d="M${px} ${f(py)}l-3 ${f(y-py-2)}M${px} ${f(py)}l3 ${f(y-py-2)}" stroke="${DARK}" stroke-width="1"/><circle cx="${px-3}" cy="${y-2}" r="2" fill="#4a4438"/><circle cx="${px+3}" cy="${y-2}" r="2" fill="#4a4438"/>`}).join('')}
 // power poles from the right foreground to the horizon, with sagging wires
 const poles=[[352,y+120,1.6],[318,y+52,1],[300,y+22,.7],[291,y+8,.5]];
 let wires='';
 for(const [px,py,k] of poles){wires+=`<path d="M${px} ${py}v${f(-56*k)}M${f(px-9*k)} ${f(py-50*k)}h${f(18*k)}" stroke="#5a4a38" stroke-width="${f(2.2*k)}" stroke-linecap="round"/>`}
 for(let i=0;i+1<poles.length;i++){const [ax,ay,ak]=poles[i],[bx,by,bk]=poles[i+1];for(const side of [-1,1]){const x0=ax+side*8*ak,y0=ay-50*ak,x1=bx+side*8*bk,y1=by-50*bk;wires+=`<path d="M${f(x0)} ${f(y0)}Q${f((x0+x1)/2)} ${f((y0+y1)/2+6*ak)} ${f(x1)} ${f(y1)}" stroke="#4a4038" stroke-width=".8" fill="none" opacity=".75"/>`}}
 // the field: rows towards a vanishing point on the horizon, alternate strips in two tones, drawn with a hand's wobble
 const vx=w*.46,n=12;const at=(i,t)=>{const bx=-w*.6+i*(w*2.2/n);return [vx+(bx-vx)*t,y+(h-y)*t]};
 const fieldC=G?{c:'#a8b860',d:'#6a7a3a',bg:'#c8cc88'}:{c:'#d8b44a',d:'#a8862e',bg:'#ead690'};
 s+=pencil(`<rect x="0" y="${y}" width="${w}" height="${h-y}"/>`,{...fieldC,ol:DARK,gap:2.2,sh:[0,-8],base:[.35,.7],over:0});
 for(let i=0;i<n;i+=2){const pts=[];for(let t=0;t<=1.0001;t+=.1){const [x,yy]=at(i,t);pts.push([x+(rnd()-.5)*1.2*t,yy])}for(let t=1;t>=-.0001;t-=.1){const [x,yy]=at(i+1,t);pts.push([x+(rnd()-.5)*1.2*t,yy])}
  s+=pencil(`<path d="M${pts.map(([x,yy])=>`${f(x)} ${f(yy)}`).join('L')}z"/>`,{c:G?'#8aa04a':'#c49a34',d:G?'#5a6a2a':'#8a6a22',gap:1.8,sh:[0,-6],base:[.35,.75],over:0})}
 for(let i=0;i<=n;i++){let d='';for(let t=0;t<=1.0001;t+=.1){const [x,yy]=at(i,t);d+=(t?'L':'M')+f(x+(rnd()-.5)*1.4*t)+' '+f(yy)}s+=`<path d="${d}" stroke="${G?'#5a6a2a':'#7a5a20'}" stroke-width="1" fill="none" opacity=".45"/>`}
 // a darker band of soil at the horizon, then ears of wheat (or grass) in the foreground, denser and bigger near the bottom
 s+=`<path d="M0 ${y+1}H${w}" stroke="${G?'#4a5a2a':'#6a5428'}" stroke-width="2.4" opacity=".5"/>`;
 for(let i=0;i<70;i++){const t=.45+rnd()*.55,x=rnd()*w,yy=y+(h-y)*t,hh=(5+rnd()*6)*t*1.6,lean=(rnd()-.5)*3;
  s+=`<path d="M${f(x)} ${f(yy)}q${f(lean*.4)} ${f(-hh*.6)} ${f(lean)} ${f(-hh)}" stroke="${G?'#4a6a2a':'#8a6a22'}" stroke-width="${f(.9*t+.3)}" fill="none"/>`;
  if(!G)s+=`<ellipse cx="${f(x+lean)}" cy="${f(yy-hh-1.6*t)}" rx="${f(1.1*t+.4)}" ry="${f(2.4*t+.6)}" fill="#c89a30" stroke="#7a5418" stroke-width=".5" transform="rotate(${f(lean*6)} ${f(x+lean)} ${f(yy-hh-1.6*t)})"/>`;
  else if(rnd()<.25)s+=`<circle cx="${f(x+lean)}" cy="${f(yy-hh)}" r="${f(1.2+t)}" fill="${['#e8c040','#d86aa8','#f4f0e0','#8a7ad8'][Math.floor(rnd()*4)]}"/>`}
 if(G){s+=`<ellipse cx="190" cy="${y+26}" rx="40" ry="7" fill="#7ab4d8" stroke="${DARK}" stroke-width="1.2" opacity=".9"/>`;
  s+=[118,132,150,166].map((bx)=>pencil(`<path d="M${bx-10} ${y}q-1 -9 6 -10q7 -1 11 3l2 7z"/>`,{c:'#5a4030',d:'#2a1e14',gap:1.2,sh:[1,1],over:0})).join('');
  s+=pencil(`<path d="M0 ${y+60}q30 -8 70 -2q40 -6 70 2v5H0z"/>`,{c:'#5a7a3a',d:'#3a5020',gap:1.4,sh:[0,2],over:0})}
 return s+wires};
/* the Giant Combine, front view (centre at (0, 0) = the header's line, as COMB_Y in the game): body with cab and
   floodlights, the header, the wheels; the reel halves, the auger and the drum's flap are sprites of their own */
const GREEN={c:'#4a9a3a',d:'#2a5a1e',ol:DARK,gap:1.8,sh:[6,6],bg:'#6aba5a'};
const combBody=()=>{let s='';
 s+=pencil(`<path d="M-80 -30h160l-10 -60h-140z"/>`,GREEN);
 s+=pencil(`<rect x="-34" y="-140" width="68" height="52" rx="6"/>`,{...GREEN,gap:1.6,sh:[5,5]});
 s+=`<rect x="-28" y="-134" width="56" height="30" rx="3" fill="#cfe4f0" opacity=".9" stroke="${DARK}" stroke-width="1.6"/>`+eyes(0,-118,1.1);
 s+=[[-30,-146],[30,-146]].map(([dx,dy])=>glow(dx,dy,12,'#fff2b0',.8)+`<circle cx="${dx}" cy="${dy}" r="5" fill="#fff8d0" stroke="${DARK}" stroke-width="1.2"/>`).join('');
 s+=pencil(`<path d="M-170 -8h340l-8 24h-324z"/>`,{c:'#c8b030',d:'#8a7418',ol:DARK,gap:1.6,sh:[4,4],bg:'#e4cc5a'});
 s+=`<path d="M-166 12h332" stroke="${DARK}" stroke-width="1.6" stroke-dasharray="6 5"/>`;
 s+=pencil(circ([[-90,18,20],[90,18,20]]),{c:'#3a3428',d:'#1a1810',ol:DARK,gap:1.3,sh:[3,3],bg:'#5a5040'});
 s+=`<circle cx="-90" cy="18" r="6" fill="#c8b030" stroke="${DARK}" stroke-width="1.2"/><circle cx="90" cy="18" r="6" fill="#c8b030" stroke="${DARK}" stroke-width="1.2"/>`;
 return s};
/* one half of the reel (centred on its own middle, 156 wide): red bats on a drum, an ember eye; the game turns its bats by shifting looks */
const reelHalf=()=>{let s=pencil(`<rect x="-78" y="-15" width="156" height="30" rx="14"/>`,{c:'#d84a2a',d:'#8a2a18',ol:DARK,gap:1.5,sh:[3,4],bg:'#e87a5a'});
 for(let i=0;i<7;i++)s+=`<path d="M${f(-74+i*23.5)} -13l8 26" stroke="${DARK}" stroke-width="1.8"/>`;
 return s+eyes(0,0,.9)};
/* the unloading auger: a green tube from its foot (0, 0) to the spout at (120, 0); the game turns it about the foot */
const auger=()=>`<path d="M0 0L120 0" stroke="${DARK}" stroke-width="14" stroke-linecap="round"/><path d="M0 0L120 0" stroke="#6aba5a" stroke-width="10" stroke-linecap="round"/><path d="M8 -4l6 8M24 -4l6 8M40 -4l6 8M56 -4l6 8M72 -4l6 8M88 -4l6 8M104 -4l6 8" stroke="#2a5a1e" stroke-width="1.4"/>`+pencil(`<path d="M112 -9h14v18h-14z"/>`,{...GREEN,gap:1.2,sh:[2,2]})+`<circle cx="0" cy="0" r="6" fill="#c8b030" stroke="${DARK}" stroke-width="1.2"/>`;
/* the drum's flap, closed (green) and open (the glowing drum behind it); both 72 × 42, centred */
const flap=()=>pencil(`<rect x="-36" y="-21" width="72" height="42" rx="4"/>`,{c:'#3a7a2e',d:'#1e4a16',ol:DARK,gap:1.4,sh:[3,3],bg:'#5aa04a'})+`<path d="M-36 0h72" stroke="${DARK}" stroke-width="1.4"/><circle cx="-26" cy="-12" r="2" fill="${DARK}"/><circle cx="26" cy="-12" r="2" fill="${DARK}"/>`;
const drum=()=>glow(0,0,30,'#ff6a1a',.55)+pencil(`<rect x="-36" y="-21" width="72" height="42" rx="4"/>`,{c:'#5a5040',d:'#2a2418',ol:DARK,gap:1.4,sh:[4,4],bg:'#3a3020'})+Array.from({length:6},(_,i)=>`<path d="M${-30+i*12} -17v34" stroke="#ff8a2a" stroke-width="2" opacity=".85"/>`).join('')+eyes(0,0,.8);
return {E,poison,grain,dustBand,land,combBody,reelHalf,auger,flap,drum,sky,SKY_SUMMER,SKY_DUSTY};
})();
/* ---- the Tornadowolke (plan 10), after the sketch: a dark round low cloud with a turning underside, and its funnel */
const TORNADO=(function(){
const TOR=[[-24,4,17],[-6,-9,21],[15,-5,19],[28,6,14],[0,8,22]];
const cloud=(x,y,s)=>{let swirl='';
 for(let i=0;i<5;i++){const rx=(30-i*4)*s,ry=(6-i*.7)*s,yy=y+(20+i*2)*s,a0=rnd()*.6;
  swirl+=`<path d="M${f(x-rx)} ${f(yy)}A${f(rx)} ${f(ry)} 0 0 0 ${f(x+rx*(.6+a0))} ${f(yy+ry*.8)}" stroke="${i%2?'#b8c2d8':'#8a94ae'}" stroke-width="${f(1.6*s)}" fill="none" stroke-linecap="round" opacity="${(.85-i*.1).toFixed(2)}"/>`}
 return glow(x,y,46*s,'#7f8fb8',.16)+pencil(circ(TOR.map(([a,b,r])=>[x+a*s,y+b*s,r*s])),{c:'#5a6278',d:'#262a3a',ol:'#a8b2cc',gap:1.5,sh:[7*s,7*s],base:[.6,1],bg:'#22263a'})
  +`<ellipse cx="${f(x)}" cy="${f(y+21*s)}" rx="${f(30*s)}" ry="${f(7*s)}" fill="#1c1f2c" opacity=".55" filter="url(#rough)"/>`+swirl};
/* the funnel, 60 wide at the top and 200 long (the game stretches it to the stage's reach and width): a translucent
   column tapering to a rope, with turning arcs; top centre at (0, 0) */
const funnel=()=>{const len=200,wTop=60,wBot=14,n=22;const ph=3;
 const cx=(t)=>Math.sin(t*Math.PI*1.6+ph)*3.5*t,ww=(t)=>wBot+(wTop-wBot)*Math.pow(1-t,1.2);
 const L=[],R=[];for(let i=0;i<=n*2;i++){const t=i/(n*2),yy=len*t;L.push([cx(t)-ww(t)/2,yy]);R.push([cx(t)+ww(t)/2,yy])}
 const body=`<path d="M${L.map((p)=>f(p[0])+' '+f(p[1])).join('L')}L${R.slice().reverse().map((p)=>f(p[0])+' '+f(p[1])).join('L')}Z"/>`;
 const edge=(P,k)=>`<path d="M${P.map((p)=>f(p[0]+k)+' '+f(p[1])).join('L')}" stroke="#c8d0e4" stroke-width="1.1" fill="none" opacity=".55" stroke-dasharray="${dash()}"/>`;
 let arcs=edge(L,1.5)+edge(R,-1.5);
 for(let i=1;i<=n;i++){const t=Math.min(1,(i-.5*rnd())/n),yy=len*t,w=ww(t)/2,c=cx(t),ry=Math.max(1.2,w*.28);
  arcs+=`<path d="M${f(c-w)} ${f(yy)}Q${f(c)} ${f(yy-ry*1.4)} ${f(c+w)} ${f(yy)}" stroke="#8e98b2" stroke-width="1" fill="none" opacity="${(.45-.2*t).toFixed(2)}"/>`;
  const a=.55+rnd()*.45;arcs+=`<path d="M${f(c-w)} ${f(yy)}Q${f(c)} ${f(yy+ry*1.6)} ${f(c-w+2*w*a)} ${f(yy+ry*(a>.9?0:.6))}" stroke="${i%3?'#d4dbec':'#9aa4bc'}" stroke-width="1.4" fill="none" stroke-linecap="round" opacity="${(.9-.3*t).toFixed(2)}"/>`}
 return pencil(body,{c:'#a4aec6',d:'#7a84a0',gap:2,sh:[4,0],base:[.35,.7],over:2,ang:-8})+arcs};
/* the debris at the funnel's foot: dust and bits of straw turning */
const foot=()=>{let s=pencil(circ([[-12,2,9],[2,-3,11],[14,3,8]]),{c:'#d8b878',d:'#8a6e3a',gap:1.5,sh:[2,2],base:[.45,.85],over:2});
 for(let i=0;i<10;i++){const a=rnd()*Math.PI*2,r=12+rnd()*14,bx=Math.cos(a)*r,by=-4+Math.sin(a)*r*.45;s+=`<rect x="${f(bx)}" y="${f(by)}" width="2.6" height="2.2" fill="${i%2?'#4a4038':'#7a6a48'}" transform="rotate(${f(rnd()*90)} ${f(bx)} ${f(by)})"/>`}
 return s+`<path d="M-22 -2q22 10 44 0" stroke="#e8d0a0" stroke-width="1.2" fill="none" opacity=".7"/>`};
return {cloud,funnel,foot};
})();
/* ---- Mid-bosses (plan 12): one per campaign, bigger than the elites, with ember eyes like every evil thing */
const MID=(function(){
const rect=(x,y,w,h,rx=0)=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${rx?` rx="${f(rx)}"`:''}/>`;
const line=(d,c,w,op=1)=>`<path d="${d}" stroke="${c}" stroke-width="${f(w)}" fill="none" stroke-linecap="round" opacity="${op}"/>`;
const wheel=(x,y,r)=>pencil(circ([[x,y,r]]),{c:'#2e2a28',d:'#0c0a0a',ol:'#6a625a',gap:1.2,sh:[2,2],bg:'#141010'})+`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r*.35)}" fill="#8a8278"/>`;
/* City: the jam's bus, soot-grey and yellow, its headlights ember eyes, an exhaust that smokes */
const bus=()=>pencil(rect(-30,-20,60,34,6),{c:'#c9a640',d:'#6a5418',ol:'#f0d890',gap:1.5,sh:[6,6],bg:'#3a3010'})+
 pencil(rect(-26,-16,10,10,2)+rect(-13,-16,10,10,2)+rect(0,-16,10,10,2)+rect(13,-16,11,10,2),{c:'#5a6470',d:'#2a3038',ol:'#a8b4c0',gap:1.2,sh:[2,2],bg:'#1a1e24'})+
 line('M-30 2h60','#4a3a10',1.4,.7)+wheel(-18,15,7)+wheel(18,15,7)+
 pencil(rect(-38,-6,8,5,1),{c:'#55535f',d:'#2a2830',ol:'#9a97a8',gap:1.2,sh:[1,1],bg:'#1e1d24'})+
 `<g opacity=".6">${pencil(circ([[-42,-10,4],[-47,-16,5.5]]),{c:'#8a8276',gap:2.2,base:[.3,.6]})}</g>`+ember(18,5,.75);
/* a car of the jam, bolted with grey armour plates: hits bounce off */
const car=()=>pencil(`<path d="M-20 4v-9l7 -9h22l8 9h3v9z"/>`,{c:'#94503a',d:'#552a1c',ol:'#d08a6a',gap:1.4,sh:[4,4],bg:'#2e1810'})+
 pencil(`<path d="M-11 -5l4 -6h7v6zM3 -5v-6h5l5 6z"/>`,{c:'#5a6470',d:'#2a3038',ol:'#a8b4c0',gap:1.2,sh:[1,1],bg:'#1a1e24'})+
 pencil(rect(-21,-1,42,7,2),{c:'#8a9098',d:'#3a4048',ol:'#d0d6dc',gap:1.1,sh:[2,2],bg:'#2a3038'})+
 [-16,-6,4,14].map((x)=>`<circle cx="${x}" cy="2.5" r="1" fill="#e0e4e8"/>`).join('')+wheel(-11,8,5)+wheel(11,8,5)+ember(15,-2,.45);
/* Forest: the bark-beetle queen, a big glossy beetle with a crown of thorns; with `wings` her wings are spread */
const queen=(wings)=>{let w='';
 if(wings)w=`<g opacity=".75">`+pencil(`<path d="M-6 -6C-30 -40 -54 -30 -50 -6C-46 10 -22 8 -6 2z"/><path d="M6 -6C30 -40 54 -30 50 -6C46 10 22 8 6 2z"/>`,{c:'#c8d0b8',d:'#7a8468',ol:'#eef2e0',gap:2,sh:[6,6],base:[.3,.6]})+`</g>`+line('M-8 -4C-26 -26 -40 -24 -44 -8M8 -4C26 -26 40 -24 44 -8','#5a6448',1,.6);
 return w+pencil(`<ellipse cx="0" cy="6" rx="${wings?19:22}" ry="24"/>`,{c:'#6a3e22',d:'#2c160a',ol:'#c08a5a',gap:1.6,sh:[7,7],bg:'#1e0e06'})+
 (wings?'':line('M0 -16V30','#1e0e06',1.6,.8))+
 pencil(`<ellipse cx="0" cy="-20" rx="13" ry="9"/>`,{c:'#4a2a16',d:'#1e0e06',ol:'#a87448',gap:1.4,sh:[3,3],bg:'#140a04'})+
 pencil(`<path d="M-10 -26l-3 -9l6 5l3 -8l4 8l4 -8l3 8l6 -5l-3 9z"/>`,{c:'#d8a838',d:'#8a6418',ol:'#ffe090',gap:1.2,sh:[2,2],bg:'#4a3408'})+
 line('M-7 -26C-14 -38 -22 -40 -26 -36M7 -26C14 -38 22 -40 26 -36','#2c160a',1.4)+
 line('M-20 -4l-10 -4M-21 8l-11 2M-19 20l-9 8M20 -4l10 -4M21 8l11 2M19 20l9 8','#2c160a',1.6)+ember(0,-19,.8)};
/* a clutch of three pale eggs with dark flecks: shot, it is gone; left alone, beetles hatch */
const egg=()=>pencil(`<ellipse cx="-6" cy="3" rx="6" ry="8"/><ellipse cx="6" cy="3" rx="6" ry="8"/><ellipse cx="0" cy="-5" rx="6" ry="8"/>`,{c:'#e4dcc0',d:'#a89a70',ol:'#6a5a38',gap:1.3,sh:[2,2],bg:'#f4ecd4'})+
 [[-7,1],[-4,6],[7,0],[5,7],[1,-7],[-2,-3]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".9" fill="#5a4a2a"/>`).join('');
/* Mountains: the snow groomer, red cab on wide tracks, a blade in front and a snow cannon on the roof */
const groomer=()=>pencil(rect(-36,8,72,16,8),{c:'#3a3634',d:'#141210',ol:'#8a827a',gap:1.3,sh:[3,3],bg:'#100e0c'})+
 [-28,-14,0,14,28].map((x)=>`<circle cx="${x}" cy="16" r="4" fill="#5a544e" stroke="#1a1614" stroke-width="1"/>`).join('')+
 pencil(`<path d="M-28 8v-18h30l10 -14h14v32z"/>`,{c:'#b0402e',d:'#5a1a10',ol:'#e8907a',gap:1.5,sh:[6,6],bg:'#2e0c06'})+
 pencil(`<path d="M6 -10l7 -10h9v10z"/>`,{c:'#5a6470',d:'#2a3038',ol:'#a8b4c0',gap:1.2,sh:[1,1],bg:'#1a1e24'})+
 pencil(`<path d="M-44 -2l8 -4v26l-8 -4z"/>`,{c:'#8a9098',d:'#3a4048',ol:'#d0d6dc',gap:1.1,sh:[2,2],bg:'#2a3038'})+
 pencil(`<path d="M-20 -10v-8l20 -10l3 5l-17 9v4z"/>`,{c:'#55535f',d:'#2a2830',ol:'#9a97a8',gap:1.2,sh:[2,2],bg:'#1e1d24'})+
 `<g opacity=".7">${pencil(circ([[4,-30,3.5],[9,-35,4.5]]),{c:'#3a3436',gap:2,base:[.4,.7]})}</g>`+ember(17,-14,.55);
/* Ocean: the ghost net, a lost tangle of green-grey mesh with rubbish caught in it */
const net=()=>{let mesh='';const R=30;
 for(let i=-4;i<=4;i++){const k=i*7;mesh+=line(`M${k-26} ${-22}Q${k} 0 ${k+24} 24`,'#c0d0c4',1,.75)+line(`M${k+26} ${-22}Q${k} 0 ${k-24} 24`,'#c0d0c4',1,.75)}
 const blob=`<path d="M-30 -6C-34 -24 -10 -32 6 -28C26 -30 36 -14 32 4C34 22 14 32 -2 28C-22 30 -34 14 -30 -6z"/>`;
 return pencil(blob,{c:'#4a6a5a',d:'#1e3428',ol:'#9ac0aa',gap:2,sh:[6,6],base:[.35,.7],bg:'#122019'})+`<defs><clipPath id="nc${R}">${blob}</clipPath></defs><g clip-path="url(#nc${R})">${mesh}</g>`+
 pencil(rect(-20,8,9,13,2),{c:'#d8e0e8',d:'#8a98a8',ol:'#f4f8fc',gap:1.2,sh:[2,2],bg:'#c0ccd8'})+
 pencil(`<path d="M10 10l12 -3l2 8l-12 3z"/>`,{c:'#c84a3a',d:'#6a1e14',ol:'#f0a090',gap:1.2,sh:[2,2],bg:'#3a100a'})+
 pencil(circ([[16,-16,4]]),{c:'#e8b03a',d:'#8a6418',ol:'#ffe090',gap:1.2,sh:[1,1]})+ember(-2,-6,.85)};
/* a red and white buoy on a line: it holds the net */
const buoy=()=>pencil(circ([[0,0,11]]),{c:'#e0ddd6',d:'#9a968e',ol:'#5a544c',gap:1.3,sh:[3,3],bg:'#f4f0ea'})+
 pencil(`<path d="M-11 -2h22v4h-22z"/><path d="M-6 -9.5a11 11 0 0 1 12 0v3h-12z"/><path d="M-6 9.5a11 11 0 0 0 12 0v-3h-12z"/>`,{c:'#c84a3a',d:'#6a1e14',ol:'#f0a090',gap:1.1,sh:[1,1],bg:'#a83a2a'})+
 line('M0 -11v-6','#3a3634',1.4)+ember(0,0,.35);
/* Mine: the giant drill, a steel cone bit with spiral flutes on a rusty housing */
const drill=()=>pencil(`<path d="M-18 6L0 -40L18 6z"/>`,{c:'#9aa2ac',d:'#455058',ol:'#e0e6ec',gap:1.4,sh:[6,6],bg:'#2a3038'})+
 line('M-14 -2L12 -10M-11 -12L9 -20M-7 -22L6 -29M-4 -31L3 -35','#2a3038',1.6,.85)+
 pencil(rect(-26,4,52,24,5),{c:'#9a5a2a',d:'#4a240c',ol:'#d89a6a',gap:1.5,sh:[6,6],bg:'#2a1206'})+
 pencil(rect(-30,0,60,6,2),{c:'#55535f',d:'#2a2830',ol:'#9a97a8',gap:1.1,sh:[2,2],bg:'#1e1d24'})+
 [-18,-6,6,18].map((x)=>`<circle cx="${x}" cy="3" r="1.3" fill="#d0ccc8"/>`).join('')+
 `<g opacity=".6">${pencil(circ([[-24,30,5],[24,30,5],[0,32,6]]),{c:'#8a7a62',gap:2.2,base:[.3,.6]})}</g>`+ember(0,15,.8);
/* Night: the laser rig, a black flight case with a turning head and two lenses, cyan and magenta */
const rig=()=>pencil(rect(-26,0,52,26,3),{c:'#34323e',d:'#121118',ol:'#8a87a0',gap:1.4,sh:[5,5],bg:'#0e0d14'})+
 [-20,20].map((x)=>`<rect x="${x-3}" y="3" width="6" height="20" fill="none" stroke="#5a5870" stroke-width="1"/>`).join('')+
 pencil(`<path d="M-16 0l4 -18h24l4 18z"/>`,{c:'#4a4858',d:'#1a1924',ol:'#a8a4c0',gap:1.3,sh:[3,3],bg:'#14131c'})+
 glow(-7,-11,8,'#3ae0ff',.6)+glow(7,-11,8,'#ff3ad0',.6)+
 pencil(circ([[-7,-11,4.5]]),{c:'#7af0ff',ol:'#e0fcff',gap:1.2,base:[.7,1]})+pencil(circ([[7,-11,4.5]]),{c:'#ff7ae0',ol:'#ffe0f8',gap:1.2,base:[.7,1]})+
 line('M-30 -24l6 6M30 -24l-6 6M0 -32v7','#e0e0ff',1.2,.6)+ember(0,13,.7);
/* Prairie: the baler, a green box on two wheels with a pickup reel in front and a chute at the back */
const baler=()=>pencil(rect(-32,-18,56,32,4),{c:'#5a8a3a',d:'#2a4a16',ol:'#a8d07a',gap:1.5,sh:[6,6],bg:'#16260a'})+
 pencil(`<path d="M24 -10h12l4 22h-16z"/>`,{c:'#8a9098',d:'#3a4048',ol:'#d0d6dc',gap:1.2,sh:[2,2],bg:'#2a3038'})+
 pencil(rect(-40,6,16,10,4),{c:'#c9a640',d:'#6a5418',ol:'#f0d890',gap:1.2,sh:[2,2],bg:'#3a3010'})+
 [-38,-34,-30,-26].map((x)=>line(`M${x} 6l-2 10`,'#3a2e08',1)).join('')+
 pencil(rect(-24,-12,22,10,2),{c:'#e8cc5a',d:'#a8862e',ol:'#5a4410',gap:1.1,sh:[2,2],bg:'#f4e08a'})+
 [-20,-14,-8].map((x)=>line(`M${x} -12l1 -4`,'#c8a83a',.9)).join('')+wheel(-14,17,8)+wheel(12,17,8)+ember(8,-4,.7);
return {bus,car,queen,egg,groomer,net,buoy,drill,rig,baler};
})();
/* The second mid-boss of every campaign (plan 12, 0.13.0), after the owner's approved sketches */
const MID2=(function(){
const rect=(x,y,w,h,rx=0)=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${rx?` rx="${f(rx)}"`:''}/>`;
const pa=(d)=>`<path d="${d}"/>`;
const ln=(d,c,w,x='')=>`<path d="${d}" stroke="${c}" stroke-width="${f(w)}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const at=(s,g)=>`<g transform="scale(${s})">${g}</g>`;
const STEEL={c:'#8a9098',d:'#3a4048',ol:'#d0d6dc',gap:1.2,sh:[3,3],bg:'#2a3038'}, IRON={c:'#4a4854',d:'#17161c',ol:'#a09db0',gap:1.4,sh:[7,7],bg:'#131218'},
 YELLOW={c:'#d8a830',d:'#7a5a10',ol:'#ffe090',gap:1.4,sh:[4,4],bg:'#3a2c08'}, WOOD={c:'#7a4a28',d:'#351a0a',ol:'#c08a5a',gap:1.5,sh:[5,5],bg:'#24120a'},
 GLASS={c:'#5a6470',d:'#2a3038',ol:'#a8b4c0',gap:1.2,sh:[2,2],bg:'#1a1e24'};
/* City: the tower crane's cab (the mid-boss), its mast on tracks, and the iron ball */
const cab=()=>pencil(rect(-30,-16,60,42,6),YELLOW)+pencil(rect(-23,-10,46,17,3),GLASS)+ember(0,-1,1.1)+pencil(circ([[0,28,8]]),STEEL);
const mast=()=>{let l='';for(let y=-88;y<66;y+=22)l+=ln(`M-14 ${y}L14 ${y+22}M14 ${y}L-14 ${y+22}`,'#ffd870',2);
 return pencil(rect(-17,-96,6,170)+rect(11,-96,6,170),YELLOW)+l+pencil(rect(-60,68,120,26,8),IRON)+[-42,-14,14,42].map(x=>`<circle cx="${x}" cy="81" r="7" fill="#5a544e" stroke="#15131a" stroke-width="2"/>`).join('')};
const ball=()=>pencil(circ([[0,0,25]]),IRON)+pencil(rect(-7,-34,14,11,2),STEEL)+ember(0,2,.7);
/* Forest: the ember fox (as a phantom without eyes), and the hollow stump, dark or with the fox's eyes in it */
const fox=(eyes)=>pencil(pa('M-14 6C-40 2 -58 -14 -66 -34C-54 -26 -50 -28 -52 -44C-38 -30 -34 -34 -30 -48C-22 -26 -8 -18 0 -6z'),{c:'#ff8a2a',d:'#c83a10',ol:'#ffe0a0',gap:1.5,sh:[6,6],bg:'#8a2408'})+
 pencil('<ellipse cx="6" cy="6" rx="27" ry="13"/>',{c:'#e8641e',d:'#8a240a',ol:'#ffc080',gap:1.4,sh:[5,5],bg:'#5a1606'})+ln('M22 14L38 24M14 16L24 30M-8 16L-22 28M-14 12L-32 20','#5a1606',5)+
 pencil(pa('M22 -4L20 -26L32 -15L46 -24L46 -4L58 6L38 12z'),{c:'#f07a26',d:'#9a2e0c',ol:'#ffd090',gap:1.3,sh:[3,3],bg:'#5a1606'})+(eyes?ember(38,-3,.75,'#ffe070'):'')+`<circle cx="57" cy="5" r="2.6" fill="#1a0804"/>`;
const stump=(eyes)=>pencil(pa('M-30 -30L-36 40H36L30 -30z'),WOOD)+pencil('<ellipse cx="0" cy="-30" rx="30" ry="10"/>',{c:'#c89a62',d:'#7a4a22',ol:'#f0d0a0',gap:1.2,sh:[2,2],bg:'#5a3414'})+`<ellipse cx="0" cy="4" rx="17" ry="15" fill="#120804"/>`+(eyes?ember(0,3,.9):'');
/* Mountains: the soot snowball, drawn at its full size (radius 58), and the snowdrift it regrows from */
const snow=()=>pencil(circ([[0,0,58]]),{c:'#7a7f8a',d:'#2c2e36',ol:'#1e2026',gap:2,sh:[14,14],bg:'#d4dae0'})+pencil(pa('M-40 -42C-18 -62 24 -60 42 -38C22 -44 -14 -48 -40 -42z'),{c:'#f4f8fc',d:'#b8c4d0',ol:'#8a98a8',gap:1.4,sh:[3,3],bg:'#ffffff'})+
 ln('M-34 18C-26 34 -8 42 10 40M30 -8C38 6 38 20 28 32M-46 -6C-42 -18 -34 -26 -24 -30','#1e2026',2.6)+ln('M-20 22q10 8 20 0t20 0','#120e10',4)+ember(0,0,2.1);
const drift=()=>pencil(pa('M-34 12C-26 -2 -14 -4 -8 -10C0 -18 12 -12 16 -4C24 -4 32 4 36 12z'),{c:'#f4f8fc',d:'#8ea0b4',ol:'#4a5a6c',gap:1.4,sh:[4,4],bg:'#ffffff'})+ln('M-22 8q8 -8 16 -6M6 4q8 -4 14 2','#7c93a8',1.6);
/* Ocean: the rubbish kraken's head and one link of its arms, a bottle cap in the middle */
const cap1=(x,y,c,r=4.4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#141018" stroke-width="1.4"/>`;
const kraken=()=>pencil(pa('M-58 40C-66 -20 -40 -66 0 -68C40 -66 66 -20 58 40C50 30 42 52 32 40C24 54 12 52 6 40C-4 54 -16 54 -22 40C-32 54 -48 50 -58 40z'),{c:'#6a5890',d:'#281c40',ol:'#c8b8e8',gap:1.9,sh:[9,9],bg:'#1e142e'})+pencil(pa('M-34 -48L-20 -62L-6 -48L-18 -36z'),{c:'#d8e0e8',d:'#8a98a8',ol:'#f4f8fc',gap:1.2,sh:[2,2],bg:'#c0ccd8'})+pencil(rect(14,-54,13,24,4),{c:'#4aa06a',d:'#1c4a2c',ol:'#a8e0ba',gap:1.2,sh:[2,2],bg:'#10301c'})+
 cap1(-44,8,'#e0533a')+cap1(44,2,'#e8b03a')+cap1(-40,26,'#4aa0d8')+cap1(42,24,'#e8e4da')+ember(0,-10,2.1);
const armLink=()=>pencil(circ([[0,0,16]]),{c:'#5a4a78',d:'#241a38',ol:'#b8a8d8',gap:1.7,sh:[4,4],bg:'#1a1228'})+cap1(0,2,'#e8b03a',5);
/* Mine: the blasting truck, and the spark on its fuse */
const truck=()=>pencil(rect(-62,-14,92,34,5),{c:'#b0402e',d:'#5a1a10',ol:'#e8907a',gap:1.5,sh:[6,6],bg:'#2e0c06'})+pencil(pa('M30 20V-30h18l16 22v28z'),YELLOW)+pencil(pa('M36 -24h10l11 16h-21z'),GLASS)+ember(48,2,.9)+[-44,-18,42].map(x=>pencil(circ([[x,24,12]]),{c:'#2e2a28',d:'#0c0a0a',ol:'#6a625a',gap:1.2,sh:[2,2],bg:'#141010'})+`<circle cx="${x}" cy="24" r="4" fill="#8a8278"/>`).join('')+
 pencil(rect(-14,-40,28,26,3),WOOD)+ln('M0 -40V-58M-13 -58H13','#d0d6dc',4)+[-52,-42,-32].map(x=>pencil(rect(x,-34,8,20,2),{c:'#d84a34',d:'#7a1a10',ol:'#ffb0a0',gap:1.1,sh:[1,1],bg:'#4a100a'})+ln(`M${x+4} -34q3 -7 8 -6`,'#e8dcc0',1.6)).join('');
const spark=()=>glow(0,0,20,'#ffd040',.8)+ln('M0 0l-14 -11M0 0l15 -10M0 0l-16 8M0 0l3 -18M0 0l12 12M0 0l-3 15','#fff0b0',2.6)+`<circle r="6" fill="#ffffff"/>`;
/* Night: the Ferris wheel's hub, its stand with the rims, and a gondola in four colours or gone dark */
const hub=()=>pencil(circ([[0,0,24]]),{c:'#5a3a78',d:'#241438',ol:'#d8b8ff',gap:1.4,sh:[4,4],bg:'#1c1030'})+ember(0,0,1.3);
const wheelRim=()=>`<circle r="107" fill="none" stroke="#a8a4d0" stroke-width="4"/><circle r="95" fill="none" stroke="#6a6890" stroke-width="2.4"/>`+Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return ln(`M0 0L${f(Math.cos(a)*112)} ${f(Math.sin(a)*112)}`,'#8a87b0',2.6)}).join('');
const wheelStand=()=>ln('M0 -78L-62 78M0 -78L62 78','#5a5878',9)+ln('M0 -78L-62 78M0 -78L62 78','#a8a4c8',3);
const CARS=['#ff5ac8','#4ae0ff','#ffd84a','#8aff7a'];
const car2=(i)=>{const c=CARS[i],o=c?{c,d:'#3a2050',ol:'#ffffff',gap:1.2,sh:[2,2],bg:'#3a2a50'}:{c:'#3a3a50',d:'#16162a',ol:'#6a6a88',gap:1.2,sh:[2,2],bg:'#10101c'};
 return (c?glow(0,0,24,c,.55):'')+ln('M-11 -4V6M11 -4V6','#c8c4e8',2)+pencil(pa('M-17 -6L0 -19L17 -6z'),o)+pencil(rect(-15,5,30,13,4),o)};
/* Prairie: the scarecrow, and one of its straw crows */
const scarecrow=()=>pencil(rect(-4,20,9,92,2),WOOD)+pencil(rect(-76,-10,152,9,3),WOOD)+pencil(pa('M-62 -16L-24 -22H24L62 -16L64 6L26 8L30 62L10 54L0 66L-12 54L-30 62L-26 8L-64 6z'),{c:'#8a4a3a',d:'#3a160e',ol:'#2a0e06',gap:1.6,sh:[6,6],bg:'#c07a5a'})+pencil(rect(-16,14,16,16,1),{c:'#4a7a9a',d:'#1e3c50',ol:'#16242e',gap:1.2,sh:[2,2],bg:'#8ab4cc'})+
 ln('M-62 -14l-16 -7M-63 -6l-18 2M-62 2l-14 9M62 -14l16 -7M63 -6l18 2M62 2l14 9M-20 60l-5 14M-6 58l-2 14M12 56l5 14M24 60l8 10','#a07c28',3)+pencil(circ([[0,-44,23]]),{c:'#e2c25a',d:'#a07c28',ol:'#5a4410',gap:1.3,sh:[4,4],bg:'#f0dc8a'})+pencil(pa('M-38 -56C-20 -66 20 -66 38 -56L20 -60L10 -94L-14 -88L-20 -60z'),{c:'#4a4030',d:'#1c160c',ol:'#120e06',gap:1.4,sh:[4,4],bg:'#7a6a4a'})+ln('M-13 -32l5 5l5 -5l5 5l5 -5l5 5','#3a1a08',2.4)+ember(0,-45,1.2,'#e8501a');
const crow=()=>pencil(pa('M-24 -8C-14 -16 -6 -10 0 -4C6 -10 14 -16 24 -8C14 -6 8 4 0 8C-8 4 -14 -6 -24 -8z'),{c:'#4a3a28',d:'#1c120a',ol:'#120a04',gap:1.3,sh:[2,2],bg:'#d8b850'})+ln('M-3 7l-3 7M3 7l3 7M-20 -8l-8 1M20 -8l8 1','#8a6a20',1.8)+ember(0,0,.45);
return {at,cab,mast,ball,fox,stump,snow,drift,kraken,armLink,truck,spark,hub,wheelRim,wheelStand,car2,scarecrow,crow};
})();
/* The third mid-boss of every campaign (plan 12, 0.13.0), after the owner's approved sketches */
const MID3=(function(){
const rect=(x,y,w,h,rx=0)=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${rx?` rx="${f(rx)}"`:''}/>`;
const pa=(d)=>`<path d="${d}"/>`;
const ln=(d,c,w,x='')=>`<path d="${d}" stroke="${c}" stroke-width="${f(w)}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const at=(s,g)=>`<g transform="scale(${s})">${g}</g>`;
const STEEL={c:'#8a9098',d:'#3a4048',ol:'#d0d6dc',gap:1.2,sh:[3,3],bg:'#2a3038'}, IRON={c:'#4a4854',d:'#17161c',ol:'#a09db0',gap:1.4,sh:[7,7],bg:'#131218'},
 YELLOW={c:'#d8a830',d:'#7a5a10',ol:'#ffe090',gap:1.4,sh:[4,4],bg:'#3a2c08'}, GLASS={c:'#5a6470',d:'#2a3038',ol:'#a8b4c0',gap:1.2,sh:[2,2],bg:'#1a1e24'},
 CAN={c:'#b8c0c8',d:'#59626c',ol:'#f0f4f8',gap:1.3,sh:[5,5],bg:'#3a424a'}, RED={c:'#d0503a',d:'#6a1c10',ol:'#ffb8a0',gap:1.4,sh:[5,5],bg:'#38100a'},
 PITCH={c:'#4a3a4a',d:'#140c14',ol:'#0c060c',gap:1.4,sh:[6,6],bg:'#1c121c'}, GREEN={c:'#6aa04a',d:'#2c5220',ol:'#1c3814',gap:1.4,sh:[4,4],bg:'#a8c880'};
/* City: the vice's motor, one jaw (its toothed edge at x = 0, the plate to the left), its nut and a bolt */
const vice=()=>pencil(rect(-60,8,120,30,6),IRON)+pencil(rect(-44,-30,88,44,8),RED)+pencil(rect(-32,-22,64,24,4),GLASS)+ember(0,-9,1.7)+ln('M-30 24H30','#a09db0',2.4)+[-46,46].map(x=>`<circle cx="${x}" cy="23" r="5" fill="#8a8898"/>`).join('');
const jaw=()=>{let t='';for(let y=-220;y<220;y+=22)t+=`L0 ${y}L-9 ${y+11}`;const edge=`M0 -220${t}L0 220`;return pencil(pa(`${edge}L-120 220L-120 -220z`),{...STEEL,gap:2.2,sh:[14,14]})+ln(edge,'#e8eef4',2.6)+ln('M-120 -20H-26','#17161c',12)+ln('M-120 -20H-26','#a8b0b8',7,'stroke-dasharray="4 5"')};
const nut=()=>pencil(pa('M-18 0L-9 -14H9L18 0L9 14H-9z'),YELLOW)+pencil(circ([[0,0,6.5]]),IRON);
const bolt=()=>glow(10,0,8,'#ff6a1a',.6)+pencil(rect(-10,-5,22,10,2),STEEL)+pencil(rect(-15,-9,7,18,1),STEEL);
/* Forest: the pitch spider (on her back with her legs in the air), and a drop of pitch on her threads */
const spider=(back)=>{const leg=(s)=>(back?[[-34,-32,-30,-54],[-48,-22,-54,-46],[-52,-4,-70,-22],[-42,10,-62,4]]:[[-46,-34,-62,2],[-54,-14,-72,22],[-50,8,-60,42],[-34,22,-38,54]]).map(([a,b,c,e])=>ln(`M${s*14} ${f(b*.3)}L${s*a} ${b}L${s*c} ${e}`,'#1c121c',5.5)).join('');
 return leg(1)+leg(-1)+pencil('<ellipse cx="0" cy="14" rx="31" ry="28"/>',PITCH)+(back?ln('M-14 6q14 8 28 0M-16 18q16 9 32 0','#8a6a80',2.6):pencil(pa('M-9 4L0 14L9 4L4 26L0 20L-4 26z'),{c:'#ffb84a',d:'#c8641a',ol:'#fff0c0',gap:1.2,sh:[2,2],bg:'#d87a1a'}))+pencil(circ([[0,-16,17]]),PITCH)+(back?ln('M-11 -20l7 7M-4 -20l-7 7M4 -20l7 7M11 -20l-7 7','#ffb84a',2.6):ember(0,-15,1.15)+ln('M-5 -3l-4 8M5 -3l4 8','#ffb84a',2.4))};
const bead=()=>pencil(circ([[0,0,6]]),PITCH)+`<circle cx="-2" cy="-2" r="1.7" fill="#c8a0b8"/>`;
/* Mountains: the grumble horn */
const horn=()=>pencil(pa('M-76 44C-30 44 -6 30 6 -6C12 -26 22 -46 40 -58L74 -30C52 -22 42 -6 34 14C18 52 -22 66 -76 58z'),{c:'#a8703a',d:'#4a2810',ol:'#2a1408',gap:1.7,sh:[7,7],bg:'#d8a468'})+pencil('<ellipse cx="58" cy="-46" rx="25" ry="12" transform="rotate(38 58 -46)"/>',{c:'#3a2a28',d:'#0c0808',ol:'#e8c08a',gap:1.3,sh:[3,3],bg:'#140c0a'})+ln('M-46 46l-3 12M-24 42l4 13M2 26l14 9','#f0d8a0',4)+ember(20,4,1.35)+pencil(rect(-92,42,18,18,3),STEEL);
/* Ocean: the crab without a house, and the houses it wears: bucket, boot, oil barrel, can */
const crab=()=>{const claw=(s)=>ln(`M${s*24} 14L${s*46} 2`,'#a83420',9)+pencil(pa(`M${s*40} 6C${s*40} -18 ${s*58} -28 ${s*70} -22L${s*60} -8L${s*76} -12C${s*76} 6 ${s*58} 16 ${s*40} 6z`),RED);
 return [-1,1].map(s=>ln(`M${s*20} 26l${s*22} 6l${s*4} 14M${s*16} 32l${s*16} 10l${s*2} 12`,'#a83420',5)).join('')+claw(1)+claw(-1)+pencil('<ellipse cx="0" cy="20" rx="29" ry="18"/>',RED)+ln('M-9 8V-1M9 8V-1','#a83420',4)+ember(0,15,1.3)};
const house=(i)=>[
 ()=>pencil(pa('M-24 -26H24L17 24H-17z'),{c:'#4aa0d8',d:'#1c4a70',ol:'#d0ecff',gap:1.3,sh:[5,5],bg:'#12304a'})+ln('M-24 -26C-14 -46 14 -46 24 -26','#d0ecff',2.6),
 ()=>pencil(pa('M-16 -30H10V0C24 2 30 10 28 22H-16z'),{c:'#8a7a56',d:'#2c2414',ol:'#e0d0a0',gap:1.3,sh:[5,5],bg:'#1c160a'})+ln('M-10 -22h14M-10 -14h14','#e0d0a0',2),
 ()=>pencil(rect(-30,-36,60,66,8),{c:'#c89a2a',d:'#5a3c08',ol:'#ffe8a0',gap:1.4,sh:[7,7],bg:'#2e1e04'})+ln('M-30 -18H30M-30 12H30','#ffe8a0',3)+pencil(pa('M0 -14L12 7H-12z'),IRON),
 ()=>pencil(rect(-28,-34,56,62,8),CAN)+pencil(rect(-28,-20,56,26,1),{c:'#3a8ac0',d:'#1c4a70',ol:'#c8e8ff',gap:1.3,sh:[4,4],bg:'#12304a'})+pencil('<ellipse cx="20" cy="-38" rx="20" ry="6" transform="rotate(-24 20 -38)"/>',CAN),
][i]();
/* Mine: the winding tower's wheel and its frame, and a cage */
const wheel=()=>pencil(circ([[0,0,30]]),STEEL)+`<circle r="21" fill="none" stroke="#17161c" stroke-width="3"/>`+ln('M-21 0H21M0 -21V21M-15 -15L15 15M15 -15L-15 15','#d0d6dc',3);
const hub=()=>pencil(circ([[0,0,13]]),RED)+ember(0,1,.85);
const frame=()=>{const d='M0 -140L-62 140M0 -140L62 140M-40 40H40M-26 -24H26M-53 100H53M-40 40L53 100M40 40L-53 100';return ln(d,'#2a2622',13)+ln(d,'#b88a3a',5)};
const cage=()=>pencil(rect(-26,-30,52,58,4),YELLOW)+pencil(rect(-19,-21,38,38,2),{c:'#3a3430',d:'#0c0a08',ol:'#a08a60',gap:1.3,sh:[4,4],bg:'#120e0a'})+ember(0,-1,1.15);
/* Night: the neon snake's head (nose to the right), a link in four colours, and a lamp */
const snake=()=>glow(0,0,30,'#ff4ac0',.55)+at(.78,pencil(pa('M-24 -14C-10 -26 20 -24 32 -8C38 0 38 6 32 12C18 24 -10 24 -24 14z'),{c:'#ff5ac8',d:'#8a1c78',ol:'#ffe0f8',gap:1.3,sh:[4,4],bg:'#3a1040'})+`<path d="M8 -12L22 -5L9 -4zM8 12L22 5L9 4z" fill="#fff0a0"/>`+ln('M34 2h12l6 -6M46 2l6 6','#8affea',2.8));
const LINKS=['#ff5ac8','#c86aff','#6a9aff','#4ae0ff'];
const link=(i)=>glow(0,0,17,LINKS[i],.5)+pencil(rect(-12,-12,24,24,8),{c:LINKS[i],d:'#3a2050',ol:'#ffffff',gap:1.2,sh:[3,3],bg:'#2a1a40'});
const lamp=()=>glow(0,0,20,'#ffd84a',.6)+pencil(circ([[0,-1,10]]),{c:'#ffe070',d:'#d89a20',ol:'#ffffff',gap:1.2,sh:[2,2],bg:'#fff0b0'})+pencil(rect(-5,8,10,7,1),STEEL);
/* Prairie: the seed drill (driving to the right), a sprout, a thistle */
const drill=()=>pencil(rect(-72,-2,104,20,4),GREEN)+pencil(rect(-66,-34,92,34,4),RED)+[-54,-32,-10,12].map(x=>ln(`M${x} 18V38`,'#5a5e64',5)+pencil(pa(`M${x-7} 36h14l-7 12z`),STEEL)).join('')+pencil(rect(40,-28,34,46,5),GREEN)+pencil(rect(46,-22,22,17,3),GLASS)+ln('M66 -28V-46','#2a2a2a',4)+[[48,28,17],[-70,32,13]].map(([x,y,r])=>pencil(circ([[x,y,r]]),IRON)+`<circle cx="${x}" cy="${y}" r="${f(r*.4)}" fill="#e0b040"/>`).join('')+ember(-20,-16,1.5);
const sprout=()=>`<ellipse cx="0" cy="6" rx="13" ry="6" fill="#5a3a1a" stroke="#2c1a08" stroke-width="1.4"/>`+ln('M0 4V-6M0 -4q-3 -9 -12 -9M0 -5q3 -10 12 -10','#3a7a28',3.6);
const thistle=()=>ln('M0 34V8M0 24l-13 -9M0 28l13 -9','#4a5a3a',4)+ln('M-12 -8l-5 -5M12 -8l5 -5M0 -14v-7M-15 2h-6M15 2h6','#3a1a4a',2.4)+pencil(circ([[0,0,14]]),{c:'#8a4a9a',d:'#3a1a4a',ol:'#1c0c24',gap:1.2,sh:[3,3],bg:'#c890d8'})+ember(0,0,.75);
return {at,vice,jaw,nut,bolt,spider,bead,horn,crab,house,wheel,hub,frame,cage,snake,link,lamp,drill,sprout,thistle};
})();
/* Hard-only enemies (plan 15): two per campaign on "Schwer"; drawn like the rest, evil things with ember eyes */
const HARD=(function(){
const rect=(x,y,w,h,rx=0)=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${rx?` rx="${f(rx)}"`:''}/>`;
const line=(d,c,w,op=1)=>`<path d="${d}" stroke="${c}" stroke-width="${f(w)}" fill="none" stroke-linecap="round" opacity="${op}"/>`;
const STEEL={c:'#8a9098',d:'#3a4048',ol:'#d0d6dc',gap:1.2,sh:[2,2],bg:'#2a3038'};
const DARK={c:'#55535f',d:'#2a2830',ol:'#9a97a8',gap:1.2,sh:[2,2],bg:'#1e1d24'};
/* City: a sooty pedestrian light on a pole, its three lamps dark (the game lights the one that is on) and a smoke flag */
const ampel=()=>pencil(rect(-2.5,0,5,24),DARK)+pencil(rect(-10,-33,20,34,5),{c:'#3e3c46',d:'#16151c',ol:'#8a87a0',gap:1.3,sh:[4,4],bg:'#121118'})+
 [-25,-16,-7].map((y)=>`<circle cx="0" cy="${y}" r="4.2" fill="#24232c" stroke="#5a5870" stroke-width="1"/>`).join('')+
 `<g opacity=".65">${pencil(circ([[12,-34,3.5],[17,-39,4.5]]),{c:'#7a7268',gap:2,base:[.3,.6]})}</g>`+
 pencil(rect(-8,22,16,3,1),DARK)+ember(0,-38,.4);
/* a drone with an orange leaf-blower tube pointing up (the game turns it towards its cone), leaves at the nozzle */
const blower=()=>pencil(rect(-14,-4,28,14,5),{c:'#d8b032',d:'#7a5e10',ol:'#ffe48a',gap:1.4,sh:[4,4],bg:'#3a2e08'})+
 [-10,-2,6].map((x)=>line(`M${x} -4l4 14`,'#2a2208',1.6,.7)).join('')+
 line('M-14 0h-8M14 0h8','#2a2830',1.6)+line('M-26 -2h8M18 -2h8','#9a97a8',1.4,.8)+
 pencil(rect(-4,-22,8,20,2),{c:'#e0782a',d:'#7a3410',ol:'#ffb47a',gap:1.2,sh:[2,2],bg:'#3a1a06'})+
 pencil(`<path d="M-6 -22h12l2 -4h-16z"/>`,DARK)+
 `<g opacity=".8">${pencil(`<path d="M-8 -30l-3 -5l5 1z"/><path d="M5 -32l5 -4l-1 5z"/>`,{c:'#a88a3a',gap:1.2,base:[.5,.9]})}</g>`+ember(0,3,.5);
/* Forest: the knobbly root of a bramble with thorny stubs (the vines are drawn by the game) */
const bramble=()=>pencil(`<path d="M-18 10C-22 -2 -10 -12 0 -10C12 -12 22 -2 18 10C14 18 -14 18 -18 10z"/>`,{c:'#7a4e2a',d:'#33200e',ol:'#c08a5a',gap:1.5,sh:[5,5],bg:'#1e1206'})+
 pencil(`<path d="M-4 -10C-6 -18 -2 -22 2 -26C4 -20 6 -16 4 -10z"/>`,{c:'#3e6a2e',d:'#1a3410',ol:'#8ac06a',gap:1.2,sh:[2,2],bg:'#0e1a08'})+
 line('M-12 -4l-6 -5M12 -4l6 -5M-16 6l-7 1M16 6l7 1M0 -22l-5 -2M3 -16l5 -1','#2a1608',1.6)+ember(0,3,.65);
/* a hoof-shaped tinder fungus, brown, its rim glowing orange, sparks rising */
const tinder=()=>pencil(`<path d="M-18 4C-18 -18 18 -18 18 4C18 10 8 12 0 12S-18 10 -18 4z"/>`,{c:'#8a5a32',d:'#3a2210',ol:'#d09a6a',gap:1.5,sh:[5,5],bg:'#221206'})+
 line('M-15 6C-6 12 6 12 15 6','#ff8a2a',3,.9)+line('M-11 -6C-4 -10 4 -10 11 -6M-7 -12C-2 -14 2 -14 7 -12','#3a2210',1.2,.7)+
 glow(0,8,12,'#ff6a1a',.35)+line('M-6 -18l-1 -5M3 -19l2 -6M9 -16l3 -4','#ffb04a',1.4,.9)+ember(0,-1,.6);
/* Mountains: a hexagonal ice plate, rough on the back, one smooth shining edge on top: its mirror face */
const mirror=()=>{const hex='<path d="M18 0L9 15.6L-9 15.6L-18 0L-9 -15.6L9 -15.6z"/>';
 return pencil(hex,{c:'#b4d4e8',d:'#5a84a4',ol:'#eef8ff',gap:1.4,sh:[5,5],bg:'#2a4a64'})+
 line('M-12 4l8 4M4 10l7 -3M-6 -6l6 3','#3a6484',1.2,.7)+glow(0,-15,10,'#ffffff',.55)+
 line('M-9 -15.6L9 -15.6','#ffffff',3.4)+line('M-6 -13L6 -13','#d8f4ff',1.2,.8)+ember(0,2,.55,'#a8e4ff')};
/* a ghost of ice crystals, see-through white and blue, two cold eyes */
const rime=()=>`<g opacity=".88">`+pencil(`<path d="M-14 14C-18 -6 -10 -20 0 -20S18 -6 14 14C11 10 8 10 6 14C4 10 1 10 0 14C-2 10 -5 10 -7 14C-9 10 -12 10 -14 14z"/>`,{c:'#d8ecf8',d:'#7aa4c4',ol:'#ffffff',gap:1.5,sh:[5,5],base:[.45,.85],bg:'#9ec4dc'})+`</g>`+
 line('M-20 16l-4 3M20 16l4 3M-22 6l-5 0M22 6l5 0','#e8f6ff',1.2,.8)+line('M0 -4v6M-3 -1h6','#ffffff',1,.7)+
 glow(-5,-8,5,'#8ad8ff',.7)+glow(5,-8,5,'#8ad8ff',.7)+`<circle cx="-5" cy="-8" r="2.2" fill="#e0f8ff"/><circle cx="5" cy="-8" r="2.2" fill="#e0f8ff"/>`;
/* Ocean: a yellow kitchen sponge with a green scrub side, holes, dripping */
const sponge=()=>pencil(rect(-18,-13,36,22,5),{c:'#e0c040',d:'#8a7014',ol:'#fff0a0',gap:1.4,sh:[5,5],bg:'#4a3c08'})+
 pencil(rect(-18,7,36,7,3),{c:'#4a8a3a',d:'#1e4416',ol:'#9ad07a',gap:1.1,sh:[2,2],bg:'#12260a'})+
 [[-10,-6,2.6],[1,-8,2],[9,-2,3],[-3,2,2],[12,-9,1.6]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#7a6010" stroke-width="1.1"/>`).join('')+
 line('M-11 16v4M2 17v5M12 16v3','#6fc0ff',1.6,.9)+ember(0,-3,.55);
/* an old rusty sea mine full of oil, spikes all round, a red lamp on top (the game makes it blink) */
const mine=()=>{let sp='';for(let i=0;i<8;i++){const a=i*Math.PI/4;sp+=`M${f(Math.cos(a)*12)} ${f(Math.sin(a)*12)}L${f(Math.cos(a)*17)} ${f(Math.sin(a)*17)}`}
 return line(sp,'#3a2a1e',2.4)+pencil(circ([[0,0,12.5]]),{c:'#8a4e2a',d:'#3a1e0c',ol:'#d08a5a',gap:1.4,sh:[5,5],bg:'#241006'})+
 line('M-9 4C-4 8 4 8 9 4','#2a160a',1.2,.7)+`<circle cx="0" cy="-12" r="2.6" fill="#5a1410" stroke="#2a0a08" stroke-width="1"/>`+ember(0,0,.55)};
/* Mine: a heavy vibrating plate, a yellow motor box, a handle bar, dust at its edges */
const thumper=()=>pencil(rect(-20,6,40,10,3),{c:'#8a6a3a',d:'#3a2a12',ol:'#d0aa6a',gap:1.3,sh:[3,3],bg:'#221808'})+
 pencil(rect(-12,-10,24,17,4),{c:'#d8b032',d:'#7a5e10',ol:'#ffe48a',gap:1.3,sh:[4,4],bg:'#3a2e08'})+
 line('M-8 -10L-14 -26H14L8 -10','#2a2830',2.2)+line('M-15 -26H15','#55535f',3)+
 `<g opacity=".6">${pencil(circ([[-22,16,4],[22,16,4]]),{c:'#8a7a62',gap:2,base:[.3,.6]})}</g>`+ember(0,-2,.55);
/* the minecart's switch box: a steel box with a lever and a lamp (the game lights it before each cart) */
const box=()=>pencil(rect(-13,-10,26,22,3),STEEL)+pencil(rect(-10,-7,20,7,1),DARK)+
 line('M4 -10L10 -22','#3a3634',2.4)+pencil(circ([[10,-23,3]]),{c:'#c84a3a',d:'#6a1e14',ol:'#f0a090',gap:1,sh:[1,1]})+
 `<circle cx="-7" cy="-14" r="3" fill="#3a3410" stroke="#1a1608" stroke-width="1"/>`+line('M-13 12h26','#2a2420',1.6)+ember(0,4,.45);
/* a rusty minecart full of coal, sparks under its wheels */
const cart=()=>pencil(`<path d="M-15 -6h30l-4 13h-22z"/>`,{c:'#8a5a32',d:'#3a2210',ol:'#d09a6a',gap:1.3,sh:[3,3],bg:'#221206'})+
 pencil(`<path d="M-13 -6C-10 -12 -4 -13 0 -9C4 -14 11 -12 13 -6z"/>`,{c:'#3a3436',d:'#121010',ol:'#7a7276',gap:1.1,sh:[2,2],bg:'#141212'})+
 [-7,7].map((x)=>`<circle cx="${x}" cy="9" r="3.4" fill="#2a2624" stroke="#6a625a" stroke-width="1"/>`).join('')+line('M-11 12l-3 2M11 12l3 2','#ffb04a',1.4,.9);
/* Night: a carton fireworks battery with three tubes and gold stars */
const fireworks=()=>pencil(rect(-18,-4,36,22,2),{c:'#7a4aa8',d:'#3a1e5a',ol:'#c8a0f0',gap:1.4,sh:[4,4],bg:'#1e0e30'})+
 pencil(rect(-14,-16,8,13),{c:'#c84a3a',d:'#6a1e14',ol:'#f0a090',gap:1.1,sh:[2,2],bg:'#3a100a'})+
 pencil(rect(-4,-20,8,17),{c:'#e0c040',d:'#8a7014',ol:'#fff0a0',gap:1.1,sh:[2,2],bg:'#4a3c08'})+
 pencil(rect(6,-14,8,11),{c:'#3a9a9a',d:'#145050',ol:'#8ae0e0',gap:1.1,sh:[2,2],bg:'#0a2a2a'})+
 `<path d="M-8 7l1.6 3.2 3.4.5-2.5 2.4.6 3.4-3.1-1.6-3.1 1.6.6-3.4-2.5-2.4 3.4-.5z" fill="#ffd84a" stroke="#8a6a10" stroke-width=".7"/>`+
 line('M18 14C24 14 24 20 28 18','#c8b890',1.2)+ember(8,7,.45);
/* a little rocket with a red cap and a spark at its tail */
const rocket=()=>pencil(`<path d="M0 -12L4 -6V8H-4V-6z"/>`,{c:'#e0c040',d:'#8a7014',ol:'#fff0a0',gap:1,sh:[1,1],bg:'#4a3c08'})+
 pencil(`<path d="M0 -13L4 -6H-4z"/>`,{c:'#c84a3a',d:'#6a1e14',ol:'#f0a090',gap:1,sh:[1,1]})+line('M0 8v6','#8a6a3a',1)+glow(0,13,5,'#ffd84a',.8);
/* a modern yard lamp with a sensor eye under its head (the game draws its light and cone) */
const lamp=()=>pencil(rect(-2.5,-8,5,30),DARK)+pencil(`<path d="M-14 -16h28l-5 9h-18z"/>`,{c:'#4a3a6a',d:'#1e1630',ol:'#a090c8',gap:1.2,sh:[3,3],bg:'#120c1e'})+
 `<circle cx="0" cy="-4" r="3.2" fill="#3a0c0c" stroke="#e04a3a" stroke-width="1.2"/>`+pencil(rect(-8,20,16,3,1),DARK)+ember(0,-12,.4);
/* Prairie: one locust (the game draws the swarm), and the whole swarm for the pictures */
const bug=(x,y,a,s=1)=>`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${s})">`+line('M-6 0h11','#5a7a2a',3.6)+line('M-6 0h11','#2a3a10',1)+
 line('M-1 0l-4 -5M2 0l4 -5','#c8d8a0',1.1,.85)+`<circle cx="5" cy="0" r="1.4" fill="#ff9a3a"/></g>`;
const locust=()=>bug(0,0,0,1.4);
const locusts=()=>Array.from({length:12},(_,i)=>bug(-18+((i*7)%36),-16+((i*23)%32),(i*47)%60-30)).join('');
/* a narrow dust devil of dust and chaff, straws circling in it */
const devil=()=>`<g opacity=".85">`+pencil(`<path d="M-16 -18C-6 -24 10 -22 16 -18C14 -10 8 -6 6 0C4 6 2 10 2 18H-2C-3 10 -5 4 -8 -2C-11 -8 -16 -12 -16 -18z"/>`,{c:'#c8aa6a',d:'#7a5e2a',ol:'#f0dca8',gap:1.6,sh:[5,5],base:[.4,.8]})+`</g>`+
 line('M-14 -16C-4 -12 6 -12 14 -16M-9 -6C-3 -3 3 -3 7 -6M-4 4C-1 6 1 6 3 4','#7a5e2a',1.2,.8)+line('M-20 -10l6 2M18 -4l-6 1M-10 10l4 -1','#e0c878',1.2,.9)+ember(0,-12,.5);
return {ampel,blower,bramble,tinder,mirror,rime,sponge,mine,thumper,box,cart,fireworks,rocket,lamp,locust,locusts,devil};
})();
/* ---- the three clouds of 0.11.0 (plans 18 to 20), after the sketches of 2026-12-22: Blutschnee in four rage looks,
   Virga with its flat underside, the Säurewolke; the Blutflocke and a pale acid drop the game tints by stage */
const NEW=(function(){
const CLFLAT=[[-30,4,13],[-12,-6,17],[8,-8,18],[26,0,14],[38,7,9],[-2,7,16],[-38,8,9]];
const CLROUND=[[-22,4,17],[-4,-10,22],[17,-4,19],[26,8,13],[0,9,22]];
const VIRGA=[[-30,0,14],[-12,-10,18],[8,-12,19],[27,-4,15],[40,4,9],[-40,4,9]];
const body=(P,x,y,s,o)=>glow(x,y,44*s,o.glow,.18)+pencil(circ(P.map(([a,b,r])=>[x+a*s,y+b*s,r*s])),{c:o.c,d:o.d,ol:o.ol,gap:1.5,sh:[7*s,7*s],base:[.6,1],bg:o.bg});
const BS=[
 {c:'#e9c2bc',d:'#9a6a66',ol:'#fbe4df',bg:'#3a2a2c',glow:'#ffb0a0'},
 {c:'#e29a90',d:'#8a4a44',ol:'#f8cfc6',bg:'#3a2426',glow:'#ff9080'},
 {c:'#d46a5e',d:'#6e2a24',ol:'#f4b0a4',bg:'#36201f',glow:'#ff7060'},
 {c:'#c2453b',d:'#5a1612',ol:'#ff9a8a',bg:'#321a18',glow:'#ff5040'}];
const blood=(x,y,s,r)=>{let o=body(CLFLAT,x,y,s,BS[r]);
 for(let i=0;i<14;i++){const a=rnd()*Math.PI*2,rr=rnd()*24*s;o+=`<circle cx="${f(x+Math.cos(a)*rr*1.4)}" cy="${f(y+Math.sin(a)*rr*.55)}" r="${f((.7+rnd()*.9)*s)}" fill="#e8a060" opacity=".75"/>`}
 for(let i=0;i<r;i++){const px=x+(-18+i*18)*s,py=y-24*s-(i%2)*4*s;o+=`<path d="M${f(px)} ${f(py)}q${f(-4*s)} ${f(-5*s)} 0 ${f(-10*s)}q${f(4*s)} ${f(-5*s)} 0 ${f(-10*s)}" stroke="${BS[r].ol}" stroke-width="${f(1.5*s)}" fill="none" opacity=".8" stroke-linecap="round"/>`}
 if(r>=2) o+=`<path d="M${f(x-50*s)} ${f(y)}l${f(-7*s)} ${f(-3*s)}M${f(x+50*s)} ${f(y+2*s)}l${f(7*s)} ${f(-3*s)}M${f(x-47*s)} ${f(y+12*s)}l${f(-7*s)} ${f(3*s)}M${f(x+49*s)} ${f(y+14*s)}l${f(7*s)} ${f(3*s)}" stroke="${BS[r].ol}" stroke-width="${f(1.6*s)}" stroke-linecap="round" opacity=".85"/>`;
 return o};
/* a Blutflocke: a pale pink snowflake with five evenly spread arms and a red, faintly glowing core */
const flake5=(x,y,s=1)=>{let arms='';for(let i=0;i<5;i++)arms+=`<g transform="rotate(${i*72})"><path d="M0 -2.2V-8M0 -5.2L-2.4 -7.2M0 -5.2L2.4 -7.2"/></g>`;
 return `<g transform="translate(${f(x)} ${f(y)}) rotate(15) scale(${s})">${glow(0,0,6,'#ff3a2a',.45)}<g stroke="#5a1410" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".75">${arms}</g><g stroke="#ffd2cc" stroke-width="1.3" stroke-linecap="round" fill="none">${arms}</g><circle r="2.6" fill="#d8261c" stroke="#4a0c08" stroke-width=".8"/><circle cx="-.7" cy="-.8" r=".8" fill="#ffc0b4"/></g>`};
const VG={c:'#b4c2d8',d:'#5a6884',ol:'#e2eaf6',bg:'#262c3c',glow:'#9fb8e8'};
const virga=(x,y,s)=>body(VIRGA,x,y,s,VG)+`<path d="M${f(x-46*s)} ${f(y+12*s)}H${f(x+46*s)}" stroke="#e2eaf6" stroke-width="${f(1.6*s)}" opacity=".7"/><rect x="${f(x-46*s)}" y="${f(y+4*s)}" width="${f(92*s)}" height="${f(9*s)}" fill="#b4c2d8" opacity=".55"/>`;
const AC={c:'#cdd67a',d:'#6c7a1c',ol:'#f0f5c0',bg:'#2c3020',glow:'#d8e870'};
const acid=(x,y,s)=>body(CLROUND,x,y,s,AC)+[[-14,14],[6,16],[22,12]].map(([a,b])=>`<path d="M${f(x+a*s)} ${f(y+b*s)}q${f(-2*s)} ${f(4*s)} 0 ${f(6*s)}q${f(2*s)} ${f(-2*s)} 0 ${f(-6*s)}z" fill="#a6c83a" opacity=".8"/>`).join('');
// Ätzperle (plan 20, Fassung 2): a small round pearl in yellow-green with a pale highlight and a faint glow
const acidBead=(x,y,s=1)=>glow(x,y,8*s,'#c8e870',.4)+pencil(circ([[x,y,5.5*s]]),{c:'#9ed040',d:'#5a7a20',ol:'#e4f4b0',gap:1.4,w:1.1,sh:[1.5*s,1.5*s],bg:'#86b83a'})+pencil(circ([[x-1.8*s,y-1.8*s,1.6*s]]),{c:'#f4ffd8',gap:1,w:.9,base:[.8,1]});
// Rostwolke (plan 21): a broader, flatter cloud in rust tones with olive patches and rust runs below
const RU={c:'#d6a070',d:'#7a3f1c',ol:'#f6dcb8',bg:'#3a261a',glow:'#e8a060'};
const CLRUST=[[-30,6,14],[-15,-6,19],[8,-9,20],[27,1,16],[36,11,9],[-2,10,20]];
const rust=(x,y,s)=>body(CLRUST,x,y,s,RU)+pencil(circ([[x-17*s,y-4*s,7*s],[x+13*s,y+7*s,8*s],[x+25*s,y-3*s,5*s]]),{c:'#a8a84a',d:'#6c6c1c',gap:1.7,w:1.1,base:[.35,.6]})+[[-22,13,9],[-6,20,12],[10,20,8],[26,13,11]].map(([a,b,l])=>`<path d="M${f(x+a*s)} ${f(y+b*s)}q${f(-1.5*s)} ${f(l*.6*s)} 0 ${f(l*s)}" fill="none" stroke="#b8552a" stroke-width="${f(2.4*s)}" stroke-linecap="round" opacity=".85"/>`).join('');
/* Rosttropfen: a heavy, jagged clot with flakes trailing above, in pale tones: the game tints it by its stage */
const clot=(x,y,s)=>{const P=[[-2.4,-8.4],[2.2,-9],[3.4,-5.4],[6.4,-3.8],[5,.2],[7.6,3.2],[5.4,5.6],[5,8.6],[1.4,8.2],[-1,10],[-3.4,7.6],[-6.6,7.4],[-6.2,3.6],[-7.8,1],[-4.8,-1.6],[-5.4,-5],[-3,-5.6]];return `<path stroke-linejoin="round" d="M${P.map(([a,b])=>f(x+a*s)+' '+f(y+b*s)).join('L')}Z"/>`};
const rustDrop=(x,y,s=1)=>glow(x,y+2*s,9*s,'#ffffff',.35)+pencil(clot(x,y,s),{c:'#f4f4ec',d:'#77705f',ol:'#ffffff',gap:1.5,w:1.2,sh:[2.5*s,2.5*s],bg:'#d0ccba'})+pencil(circ([[x-2.4*s,y+3.4*s,2*s],[x+2.4*s,y-1.6*s,1.5*s],[x+2.2*s,y+4.8*s,1.2*s]]),{c:'#5c5648',gap:1,w:1,base:[.7,1],over:0})+[[-2,-15,1.5],[2.4,-18,1.2],[-.6,-22,1]].map(([a,b,r])=>`<path d="M${f(x+(a-r)*s)} ${f(y+b*s)}L${f(x+a*s)} ${f(y+(b-r*1.5)*s)}L${f(x+(a+r)*s)} ${f(y+b*s)}L${f(x+a*s)} ${f(y+(b+r*1.5)*s)}Z" fill="#f4f4ec" opacity=".8"/>`).join('');
/* a hatched puff of fog without an outline, soft at its rim, in pale tones: tinted green (Säurenebel) or brown (Rostnebel) */
const fogPuff=()=>{const P=[[-46,8,30],[-18,-12,36],[20,-8,38],[48,10,28],[2,14,40]];const m='fm'+Math.floor(rnd()*1e6);return `<defs><filter id="${m}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="11"/></filter><mask id="${m}" maskUnits="userSpaceOnUse" x="-120" y="-90" width="240" height="180"><g fill="#fff" filter="url(#${m}b)">${circ(P.map(([a,b,r])=>[a,b,r-10]))}</g></mask></defs><g mask="url(#${m})"><rect x="-110" y="-80" width="220" height="160" fill="#fff" opacity=".45"/>${pencil('<rect x="-110" y="-80" width="220" height="160"/>',{c:'#ffffff',gap:3.4,w:1.7,ang:-14,base:[.35,.85],over:0})}</g>`};
/* Mammatuswolke (plan 24): a grey-blue body; its pouches are sprites of their own, so the game can fill them one by one */
const MAMMATUS=[[-33,-6,13],[-16,-15,17],[6,-18,19],[26,-10,16],[41,-3,10],[-43,-1,9],[0,-3,19],[-22,1,13],[24,2,13]];
const mammatus=()=>glow(0,0,46,'#9fb4e8',.16)+pencil(circ(MAMMATUS),{c:'#93a4c6',d:'#434f70',ol:'#dbe5f7',bg:'#232a3e',gap:1.5,sh:[6,7],base:[.6,1]});
// a pouch hangs from (0, 0); w: half its width, h: how far it sags
const sack=(w,h)=>`<path d="M${f(-w)} -4C${f(-w*1.12)} ${f(h*.45)} ${f(-w*.8)} ${f(h)} 0 ${f(h)}C${f(w*.8)} ${f(h)} ${f(w*1.12)} ${f(h*.45)} ${f(w)} -4Z"/>`;
const pouch=(full)=>full?glow(0,12,18,'#6fb4ff',.5)+pencil(sack(14.5,24),{c:'#6ea6f0',d:'#22407f',ol:'#e4f2ff',bg:'#1d3566',gap:1.4,w:1.3,sh:[4,5]})+`<path d="M-8.5 7q-.5 7 4.5 10.5" stroke="#f2f9ff" stroke-width="2.2" fill="none" opacity=".9" stroke-linecap="round"/><circle cx="-8.3" cy="3" r="1.3" fill="#f2f9ff" opacity=".9"/>`
 :pencil(sack(10.5,11),{c:'#7c8cb0',d:'#3c4766',ol:'#c3d0ea',bg:'#262d42',gap:1.6,w:1.2,sh:[3,3]})+`<path d="M-4.5 1q1 4 0 7M3.5 1q-1 4 .5 6" stroke="#dbe5f7" stroke-width="1" fill="none" opacity=".55" stroke-linecap="round"/>`;
// the whole cloud for the menus: every pouch full
const mammatusFull=()=>[[-27,8],[0,11],[27,8]].map(([x,y])=>`<g transform="translate(${x} ${y})">${pouch(true)}</g>`).join('')+mammatus();
/* Schäfchenwolke (plan 26 §4): a woolly body with a bell and the small clouds that carry its extras; `pale`: for dark paper */
const FLEECE=[[-37,5,15],[-25,-9,16],[-8,-18,18],[12,-17,18],[28,-7,16],[38,7,14],[24,15,14],[6,18,15],[-13,17,15],[-28,14,13],[0,0,24]],TUFT=[[-12,2,9],[-4,-7,10],[8,-5,9.5],[13,4,8],[4,7,9],[-6,8,8.5],[0,0,11]];
const wool=(pale)=>pale?{c:'#fbf7ee',d:'#a7a3ba',ol:'#ffffff',bg:'#6d6a80',gap:1.45,sh:[6,7],base:[.75,1]}:{c:'#fbf7ee',d:'#a7a3ba',ol:'#3f3d50',bg:'#a9a6b8',gap:1.45,sh:[6,7],base:[.75,1]};
const curl=(x,y,r)=>`<path d="M${f(x-r)} ${y}a${r} ${r} 0 1 1 ${r} ${r}a${f(r*.55)} ${f(r*.55)} 0 0 1 0 ${f(-r*1.1)}" fill="none" stroke="#7d7a92" stroke-width="2.1" stroke-linecap="round" opacity=".8" filter="url(#rough)"/>`;
const bell=(x,y)=>`<path d="M${x-7} ${y+5}q2-3 2-8q0-6 5-6q5 0 5 6q0 5 2 8z" fill="#ffcf4a" stroke="#7a5410" stroke-width="1.6" stroke-linejoin="round" filter="url(#rough)"/><circle cx="${x}" cy="${y+7}" r="2.2" fill="#7a5410"/>`;
const flock=(pale)=>pencil(circ(FLEECE),wool(pale))+curl(-24,-3,6)+curl(2,-13,7)+curl(25,0,6)+curl(-7,9,5.5)+bell(8,33);
const tuft=(pale)=>pencil(circ(TUFT),{...wool(pale),sh:[3,4],gap:1.25})+curl(-4,-1,3.6)+curl(7,1,3);
return {blood,flake5,virga,acid,acidBead,rust,rustDrop,fogPuff,mammatus,pouch,mammatusFull,flock,tuft};
})();
return { FOREST, ICE, SEA, MINE, NIGHT, PRAIRIE, TORNADO, MID, MID2, MID3, HARD, NEW, flake, sun, whirl, pencil, circ, glow, ember, sky, drop, bolt, hail, soot, cap, arc, thunderBody, cloud, E, stack, bbox, f,
  SKY_CITY, SKY_DUSK, SKY_SMOG, setSeed: (v) => { seed = v; }, resetIds: () => { uid = 0; }, rnd: () => rnd() };
})();
