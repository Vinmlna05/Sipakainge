// Original low-poly city: actual 3D geometry projected onto Canvas 2D, no asset/CDN dependency.
export function mountCity(canvas){
 const ctx=canvas.getContext('2d'); if(!ctx)return()=>{};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'); let W=0,H=0,raf=0,dead=false;
 const objs=[]; let groundCount=0;
 function box(x,z,w,d,h,c,y=0){objs.push({x,z,w,d,h,c,y});}
 // floating city tile, landscaped blocks and two roads
 box(0,0,13,10,.5,['#adc4a0','#76987a','#587963'],-.5);
 box(0,0,12.7,9.7,.06,['#dce5cb','#c8d4ba','#b1c4ad']);
 box(0,0,12.7,2.7,.08,['#425953','#334a43','#29423a'],.08);
 box(2.5,0,2.2,9.7,.08,['#425953','#334a43','#29423a'],.08);
 for(let x=-5.8;x<6;x+=1.05)if(Math.abs(x-2.5)>1.3)box(x,0,.55,.065,.015,['#e9f0d2','#e9f0d2','#e9f0d2'],.17);
 for(let z=-4.3;z<4.6;z+=.9)if(Math.abs(z)>1.5)box(2.5,z,.065,.44,.015,['#e9f0d2','#e9f0d2','#e9f0d2'],.17);
 groundCount=objs.length;
 // buildings with window bands, rooftop volumes and urban trees
 const buildings=[[-4.7,-3.4,1.55,1.3,2.6],[-2.6,-3.4,1.5,1.35,3.9],[-.6,-3.6,1.3,1.5,2.0],[4.7,-3.25,1.8,1.7,3.1],[-4.9,3.45,1.5,1.35,1.7],[-2.85,3.55,1.45,1.45,2.6],[-.8,3.5,1.6,1.45,1.25],[4.65,3.4,1.7,1.5,2.25]];
 buildings.forEach(([x,z,w,d,h],i)=>{box(x,z,w+.15,d+.15,.13,['#a5b6a0','#899d88','#708c78'],.06);box(x,z,w,d,h,['#edf1df','#a9c4b5','#86a797'],.19);box(x,z,w+.08,d+.08,.12,['#c4d9c2','#87ac95','#729b88'],h+.19);if(i%2===1)box(x-.15,z,.45,.45,.32,['#f0f1dc','#a8bbab','#87a99a'],h+.31);for(let y=.6;y<h-.1;y+=.47){for(let a=-w/2+.22;a<w/2-.12;a+=.34)box(x+a,z+d/2+.012,.18,.025,.22,['#71988c','#4d8174','#466c61'],y);for(let a=-d/2+.22;a<d/2-.12;a+=.34)box(x+w/2+.012,z+a,.025,.18,.22,['#71988c','#4d8174','#466c61'],y);}});
 for(const [x,z] of [[-5.8,1.9],[-3.8,1.9],[-1.4,1.9],[.7,3.8],[5.7,1.9],[-5.8,-1.9],[.5,-3],[5.8,-1.8]]){box(x,z,.12,.12,.7,['#af8a5e','#8e714c','#6c543a'],.15);box(x,z,.53,.52,.67,['#a5c956','#5caa65','#378552'],.62);box(x,z,.39,.36,.23,['#c5dd76','#70b76a','#4a9c5b'],1.29);}
 // work zone / trench, cones, excavator and roller
 box(-2.55,.56,4.0,.74,.055,['#cfaa59','#ba9447','#a9843b'],.18);box(-2.55,.56,3.55,.32,.018,['#806943','#705633','#5c4c36'],.24);
 for(let x=-4.4;x<-.5;x+=.65){box(x,1.02,.19,.19,.07,['#f8ca58','#d69a31','#b87929'],.18);box(x,1.02,.10,.10,.25,['#f6aa38','#e08b27','#b66b21'],.25);}
 box(-3.2,.48,1.06,.62,.18,['#293c36','#1a2f29','#102a22'],.25);box(-3.2,.48,.85,.56,.38,['#f9cb4e','#dfa42d','#bc8a24'],.43);box(-3.45,.48,.35,.49,.46,['#c5d9cd','#688f82','#51766a'],.81);box(-2.8,.48,.72,.16,.15,['#f7c544','#d79c2b','#b87d20'],1.08);box(-2.42,.48,.15,.16,.52,['#f7c544','#d79c2b','#b87d20'],.66);box(-2.3,.48,.34,.30,.15,['#a9a482','#766d4e','#5e5c43'],.51);
 box(4.4,-.58,.85,.55,.22,['#d7e6cf','#b2cbb3','#749b88'],.2);box(4.25,-.58,.4,.48,.25,['#e8f0df','#8bb3a4','#6f9c8c'],.42);box(4.75,-.58,.25,.55,.24,['#7b8f84','#586e65','#3d554b'],.19);
 function draw(){if(dead)return;const rect=canvas.getBoundingClientRect(); if(!rect.width||!rect.height)return;const ratio=Math.min(devicePixelRatio||1,1.6);if(W!==rect.width||H!==rect.height){W=rect.width;H=rect.height;canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);}ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H);
 const p=reduced.matches?0:Math.min(1,Math.max(0,scrollY/Math.max(innerHeight,600)));const yaw=-.64+p*.75, tilt=.60+p*.10; const c=Math.cos(yaw),s=Math.sin(yaw),sc=Math.min(W/17.8,H/11.5)*(1+p*.07);const cx=W*.5,cy=H*.62;
 const project=(x,y,z)=>{const rx=x*c-z*s,rz=x*s+z*c;return [cx+rx*sc,cy+rz*Math.sin(tilt)*sc-y*Math.cos(tilt)*sc,rz*Math.cos(tilt)+y*Math.sin(tilt)];};
 ctx.save();ctx.translate(cx,cy+25);ctx.scale(1,.45);let g=ctx.createRadialGradient(0,0,10,0,0,W*.42);g.addColorStop(0,'#102d2540');g.addColorStop(1,'#102d2500');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,W*.42,0,Math.PI*2);ctx.fill();ctx.restore();
 const faces=[]; for(const [index,o] of objs.entries()){let {x,z,w,d,h,y,c:colors}=o;let a=x-w/2,b=x+w/2,e=z-d/2,f=z+d/2;const v=[[a,y,e],[b,y,e],[b,y,f],[a,y,f],[a,y+h,e],[b,y+h,e],[b,y+h,f],[a,y+h,f]].map(v=>project(...v));const fs=[[4,5,6,7,0],s>=0?[1,2,6,5,1]:[0,3,7,4,1], [3,2,6,7,2]];for(const [i,j,k,l,n] of fs){let pts=[v[i],v[j],v[k],v[l]];faces.push({pts,c:colors[n],group:index<groundCount?index:groundCount,depth:pts.reduce((s,p)=>s+p[2],0)/4});}}
 faces.sort((a,b)=>a.group-b.group||a.depth-b.depth); for(const f of faces){ctx.beginPath();f.pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=f.c;ctx.fill();ctx.strokeStyle=f.c;ctx.lineWidth=.55;ctx.stroke();}
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw();});}const ro=new ResizeObserver(schedule);ro.observe(canvas);window.addEventListener('scroll',schedule,{passive:true});reduced.addEventListener('change',schedule);schedule();return()=>{dead=true;cancelAnimationFrame(raf);ro.disconnect();window.removeEventListener('scroll',schedule);reduced.removeEventListener('change',schedule);};
}
