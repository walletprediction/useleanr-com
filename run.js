/* the run: a ball knocked off the load test rolls down leaning planks as the page scrolls */
(function(){
  const $=id=>document.getElementById(id);
  const NS='http://www.w3.org/2000/svg';
  const mk=(tag,attrs,parent)=>{const e=document.createElementNS(NS,tag); for(const k in attrs) e.setAttribute(k,attrs[k]); if(parent) parent.appendChild(e); return e;};
  const run=$('run'), svg=$('run-svg'), ball=$('ball'), spin=$('ball-spin'), rig=$('rig'), buy=$('buy-final');
  const L=window.leanr;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ANG=8, RAD=ANG*Math.PI/180, T=Math.tan(RAD), SN=Math.sin(RAD), CS=Math.cos(RAD), TH=14;
  const VA=0.70, VB=0.30;                 // viewport heights where a roll starts and ends
  const K=L.T_GROUND+565, ROLLMS=1100;    // hero: when the last chunk hits the ball, and how long it rolls
  const BX0=1380, BX1=1478, BVR=26, GEND=1510, GY=790;
  const DEG=180/Math.PI;

  let M=null, R=20, segs=[], runMode=false, heroT=reduce?L.TOTAL:0, sm=0, last=0, raf=0, settleT0=-1, endS=0, finalPos=null;
  const api={instant:false};
  window.leanrRun=api;

  const vb=(x,y)=>[M.a*x+M.c*y+M.e, M.b*x+M.d*y+M.f];
  function heroBall(t){
    let x=BX0;
    if(t>K){const p=Math.min(1,(t-K)/ROLLMS); x=BX0+(BX1-BX0)*(1-Math.pow(1-p,3));}
    const d=vb(x,GY-BVR); return {x:d[0],y:d[1],rot:(x-BX0)/BVR*DEG};
  }
  const docRect=e=>{const r=e.getBoundingClientRect(); return {l:r.left+scrollX,r:r.right+scrollX,t:r.top+scrollY,b:r.bottom+scrollY,w:r.width,h:r.height};};

  // plank helpers: top surface y at x, and the ball centre that touches it at contact x
  function plankY(p,x){return p.dir==='l'? p.yHigh+(p.xHigh-x)*T : p.yHigh+(x-p.xHigh)*T;}
  function centerAt(p,cx){ // ball centre given centre x
    const nx=p.dir==='l'?-SN:SN, ny=-CS;
    const contact=cx-nx*R; return [cx, plankY(p,contact)+ny*R];
  }

  function themeAt(y){
    for(const s of document.querySelectorAll('.hero,.sec')){const r=docRect(s); if(y>=r.t&&y<r.b) return (s.dataset.theme==='dark'||s.classList.contains('hero'))?'dark':'light';}
    return 'light';
  }

  // the plank sits under the heading row: the ball rolling on it clears the title and the copy beside it
  function mkPlank(sec,dir,title,xL,xR){
    const sub=sec.querySelector('.sec-sub'), sr=sub?docRect(sub):null, gap=2*R+34;
    let p;
    if(dir==='l'){
      let y=title.b+gap-(xR-title.r)*T; if(sr) y=Math.max(y,sr.b+gap-(xR-sr.r)*T);
      p={dir,xHigh:xR,xLow:xL+56,yHigh:y};
    } else {
      let y=title.b+gap-(title.l-xL)*T; if(sr) y=Math.max(y,sr.b+gap-(sr.l-xL)*T);
      p={dir,xHigh:xL,xLow:xR-56,yHigh:y};
    }
    p.theme=sec.dataset.theme==='dark'?'dark':'light';
    return p;
  }

  function layout(){
    const c=rig.getScreenCTM(); if(!c) return;
    M={a:c.a,b:c.b,c:c.c,d:c.d,e:c.e+scrollX,f:c.f+scrollY};
    R=BVR*c.a;
    ball.style.width=ball.style.height=(2*R).toFixed(2)+'px';
    runMode=innerWidth>=1100;
    document.documentElement.classList.toggle('run-on',runMode);
    svg.innerHTML=''; segs=[];
    const tops=[...document.querySelectorAll('[data-ramp] .sec-top')];
    tops.forEach(t=>t.style.height='');
    if(!runMode){ run.style.height=document.documentElement.scrollHeight+'px'; draw(); return; }

    const w=docRect(document.querySelector('.wrap-run')); const cl=w.l, cr=w.r;
    const xL=cl-88, xR=cr+88;
    const planks=[];
    const slot=$('cup-slot'); slot.style.width=(2*R+28).toFixed(1)+'px'; slot.style.height=(R+18).toFixed(1)+'px';

    document.querySelectorAll('[data-ramp]').forEach(sec=>{
      const dir=sec.dataset.ramp, top=sec.querySelector('.sec-top');
      const tt=docRect(top), title=docRect(sec.querySelector('.sec-title h2')||sec.querySelector('.sec-title'));
      if(dir==='cup'){
        const s=docRect(slot); const cx=(s.l+s.r)/2, bTop=s.b-(R+18);
        const xLow=cx+26+SN*R, yLowS=bTop+2-84+CS*R;
        const p={dir:'l',xHigh:xR,xLow,yHigh:yLowS-(xR-xLow)*T,theme:'dark',cup:{cx,bTop,bot:s.b}};
        planks.push(p); return;
      }
      let p;
      p=mkPlank(sec,dir,title,xL,xR);
      // grow the top band until the body clears the plank
      let need=tt.h;
      const edge=dir==='l'?cl:cr; need=Math.max(need, plankY(p,edge)+TH+64-tt.t);
      top.style.height=Math.ceil(need)+'px';
      planks.push(p);
    });
    // heights changed above, so re-measure planks of later sections
    planks.length=0;
    document.querySelectorAll('[data-ramp]').forEach(sec=>{
      const dir=sec.dataset.ramp;
      const title=docRect(sec.querySelector('.sec-title h2'));
      if(dir==='cup'){
        const s=docRect(slot); const cx=(s.l+s.r)/2, bTop=s.b-(R+18);
        const xLow=cx+26+SN*R, yLowS=bTop+2-84+CS*R;
        planks.push({dir:'l',xHigh:xR,xLow,yHigh:yLowS-(xR-xLow)*T,theme:'dark',cup:{cx,bTop,bot:s.b}}); return;
      }
      planks.push(mkPlank(sec,dir,title,xL,xR));
    });
    run.style.height=document.documentElement.scrollHeight+'px';
    svg.setAttribute('viewBox','0 0 '+document.documentElement.clientWidth+' '+document.documentElement.scrollHeight);
    svg.setAttribute('width',document.documentElement.clientWidth); svg.setAttribute('height',document.documentElement.scrollHeight);

    planks.forEach(drawPlank);
    build(planks);
    draw();
  }

  function drawPlank(p){
    const g=mk('g',{class:'t-'+p.theme},svg);
    const xa=Math.min(p.xHigh,p.xLow), xb=Math.max(p.xHigh,p.xLow), ya=plankY(p,xa), yb=plankY(p,xb);
    const len=Math.hypot(xb-xa,yb-ya), ang=Math.atan2(yb-ya,xb-xa)*DEG;
    const hs=p.dir==='l'?1:-1; // high end is to the right for 'l'
    // support block under the high end, leaning plank rests on it
    const sx1=p.xHigh-hs*40, sx2=p.xHigh-hs*12, uy=x=>plankY(p,x)+TH/CS-1;
    const base=Math.max(uy(sx1),uy(sx2))+44;
    mk('polygon',{points:[sx1,uy(sx1),sx2,uy(sx2),sx2,base,sx1,base].map(v=>v.toFixed(1)).join(' '),class:'sup'},g);
    const pg=mk('g',{transform:'translate('+xa.toFixed(2)+' '+ya.toFixed(2)+') rotate('+ang.toFixed(4)+')'},g);
    mk('rect',{x:0,y:0,width:len.toFixed(2),height:TH,rx:3,class:'pl-body'},pg);
    mk('rect',{x:3,y:.6,width:(len-6).toFixed(2),height:1.3,rx:.6,class:'pl-hi'},pg);
    mk('rect',{x:3,y:TH-2,width:(len-6).toFixed(2),height:2,rx:1,class:'pl-lo'},pg);
    if(p.cup){
      const {cx,bTop,bot}=p.cup, nr=R+2.5, w2=R+14;
      mk('path',{d:'M'+(cx-w2)+' '+bTop+' L'+(cx-nr)+' '+bTop+' A'+nr+' '+nr+' 0 0 0 '+(cx+nr)+' '+bTop+' L'+(cx+w2)+' '+bTop+' L'+(cx+w2)+' '+bot+' L'+(cx-w2)+' '+bot+' Z',class:'cup'},g);
      mk('path',{d:'M'+(cx-w2+2)+' '+(bTop+.8)+' L'+(cx-nr-1)+' '+(bTop+.8)+' M'+(cx+nr+1)+' '+(bTop+.8)+' L'+(cx+w2-2)+' '+(bTop+.8),class:'cup-hi'},g);
    }
    // pin under the low end, and the angle against a level line
    if(p.cup){ const sx=p.xLow+hs*6, uy0=plankY(p,sx)+TH/CS-1; mk('rect',{x:(sx-3).toFixed(1),y:uy0.toFixed(1),width:6,height:(p.cup.bTop-uy0).toFixed(1),class:'sup'},g); return; }
    const px=p.xLow+hs*10, py=plankY(p,px)+TH/(2*CS);
    const pin=mk('g',{class:'pin',transform:'translate('+px.toFixed(1)+' '+py.toFixed(1)+')'},g);
    mk('circle',{r:4.5},pin);
    if(false){
      const ox=px, oy=py, Lr=150, ex=ox+hs*Lr;
      mk('line',{x1:ox+hs*14,y1:oy,x2:ex,y2:oy,class:'ref'},g);
      const ar=110, a2x=ox+hs*ar*CS, a2y=oy-ar*SN;
      mk('path',{d:'M'+(ox+hs*ar)+' '+oy+' A'+ar+' '+ar+' 0 0 '+(hs>0?0:1)+' '+a2x.toFixed(1)+' '+a2y.toFixed(1),class:'ref'},g);
      mk('text',{x:(ex+hs*10).toFixed(1),y:(oy+4).toFixed(1),class:'ang','text-anchor':hs>0?'start':'end'},g).textContent='\u03B1 '+ANG.toFixed(1)+'\u00B0';
    }
  }

  // fall from a to b, bouncing off pegs on long drops
  function fallSeg(a,b,carry){
    const D=b[1]-a[1], pts=[a];
    if(D>300){
      const top=a[1]+R+26, bot=b[1]-R-30, xm=(a[0]+b[0])/2, off=R+7;
      if(false&&bot-top>120){
        const g=mk('g',{class:'tube t-'+themeAt((top+bot)/2)},svg);
        [-1,1].forEach(sd=>mk('line',{x1:(xm+sd*off).toFixed(1),y1:top.toFixed(1),x2:(xm+sd*off).toFixed(1),y2:bot.toFixed(1)},g));
        [top,bot].forEach(yy=>mk('line',{x1:(xm-off-5).toFixed(1),y1:yy.toFixed(1),x2:(xm+off+5).toFixed(1),y2:yy.toFixed(1),class:'cap'},g));
      }
    }
    pts.push(b);
    const lens=[]; let tot=0; for(let i=1;i<pts.length;i++){const l=pts[i][1]-pts[i-1][1]; lens.push(l); tot+=l;}
    return {kind:'fall',a,b,pts,lens,tot,fn(t,rot0){
      let d=t*tot, i=0; while(i<lens.length-1&&d>lens[i]){d-=lens[i]; i++;}
      const v=Math.min(1,d/lens[i]), p0=pts[i], p1=pts[i+1];
      const vy=i===0? v*v : 0.35*v+0.65*v*v, vx=1-(1-v)*(1-v);
      const x=p0[0]+(p1[0]-p0[0])*vx, y=p0[1]+(p1[1]-p0[1])*vy;
      return {x,y,rot:rot0+(x-a[0])/R*DEG};
    }};
  }
  function rollSeg(p,x0){
    const sgn=p.dir==='l'?-1:1;
    const x1=p.xLow-sgn*0+ (p.dir==='l'?-SN*R:SN*R);
    const a=centerAt(p,x0), b=centerAt(p,x1), len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const nx=p.dir==='l'?-SN:SN, ny=-CS;
    return {kind:'roll',a,b,len,fn(t,rot0){
      const e=t*(0.6+0.4*t);
      let x=a[0]+(b[0]-a[0])*e, y=a[1]+(b[1]-a[1])*e;
      if(t<0.06){const h=5*(R/20)*Math.sin(Math.PI*t/0.06); x+=nx*h; y+=ny*h;}
      return {x,y,rot:rot0+sgn*len*e/R*DEG};
    }};
  }

  function build(planks){
    const vh=innerHeight, maxS=document.documentElement.scrollHeight-vh;
    const rest=heroBall(1e9), edge=(()=>{const d=vb(GEND,GY-BVR); return [d[0],d[1]];})();
    segs=[];
    segs.push({kind:'hero',a:[rest.x,rest.y],b:edge,S0:6,S1:6+80,fn(t,rot0){const h=heroBall(heroT); const e=t*t; const x=h.x+(edge[0]-h.x)*e, y=h.y+(edge[1]-h.y)*e; return {x,y,rot:h.rot+(x-h.x)/R*DEG};}});
    let pos=edge, carry=26;
    if(planks[0]&&planks[0].dir==='l') carry=Math.max(26,planks[0].xHigh-56-edge[0]);   // clear the copy beside the first title
    planks.forEach((p,i)=>{
      const lx=pos[0]+carry, land=centerAt(p,lx);
      const f=fallSeg(pos,land,carry); segs.push(f);
      const r=rollSeg(p,lx); segs.push(r);
      pos=r.b; carry=p.dir==='l'?-26:26;
      if(p.cup){ const c=[p.cup.cx,p.cup.bTop+2]; const f2=fallSeg(pos,c,c[0]-pos[0]); f2.cup=true; segs.push(f2); }
    });
    // scroll anchors
    let S=segs[0].S1;
    for(let i=1;i<segs.length;i++){
      const s=segs[i]; s.S0=S;
      if(s.kind==='fall') s.S1=Math.max(S+50, s.cup? s.b[1]-0.55*vh : s.b[1]-VA*vh);
      else s.S1=Math.max(S+220, s.b[1]-VB*vh);
      S=s.S1;
    }
    // squeeze the tail so the ball lands in the cup at the bottom of the page
    if(S>maxS-4){const piv=Math.max(segs[0].S1, maxS-vh*1.1), k=(maxS-4-piv)/(S-piv); segs.forEach(s=>{if(s.S0>piv) s.S0=piv+(s.S0-piv)*k; if(s.S1>piv) s.S1=piv+(s.S1-piv)*k;});}
    endS=segs[segs.length-1].S1;
    // rotation offsets so the spin is continuous
    let rot=rest.rot; segs.forEach(s=>{s.rot0=rot; const e=s.fn(1,rot); rot=e.rot;});
    finalPos=segs[segs.length-1].fn(1,segs[segs.length-1].rot0);
    api.segs=segs.map(s=>({kind:s.kind,S0:Math.round(s.S0),S1:Math.round(s.S1)})); api.endS=endS;
  }

  function posAt(s){
    if(!runMode||!segs.length||s<=segs[0].S0) return heroBall(heroT);
    for(const g of segs){ if(s<g.S1){ const t=Math.max(0,Math.min(1,(s-g.S0)/(g.S1-g.S0))); return g.fn(t,g.rot0); } }
    return finalPos;
  }

  function draw(now){
    if(!M) return;
    let p;
    if(reduce&&runMode) p=finalPos||heroBall(L.TOTAL);
    else p=posAt(sm);
    let x=p.x, y=p.y, rot=p.rot;
    if(runMode&&!reduce&&sm>=endS-0.5&&finalPos){
      if(settleT0<0){settleT0=performance.now(); if(buy) buy.classList.add('ping');}
      const e=(now||performance.now())-settleT0;
      if(e<1600){const dx=9*(R/20)*Math.exp(-e/280)*Math.sin(e/75); x+=dx; y-=dx*dx/(2*R); rot+=dx/R*DEG;}
    } else if(sm<endS-2&&settleT0>=0){settleT0=-1; if(buy) buy.classList.remove('ping');}
    ball.style.transform='translate3d('+(x-R).toFixed(2)+'px,'+(y-R).toFixed(2)+'px,0)';
    spin.style.transform='rotate('+rot.toFixed(2)+'deg)';
  }

  function tick(ts){
    const dt=last?Math.min(64,ts-last):16; last=ts;
    const tgt=scrollY;
    if(api.instant) sm=tgt; else { sm+=(tgt-sm)*(1-Math.exp(-dt/120)); if(Math.abs(tgt-sm)<0.25) sm=tgt; }
    draw(ts);
    const settling=settleT0>=0&&(performance.now()-settleT0)<1700;
    if(sm!==tgt||settling) raf=requestAnimationFrame(tick); else {raf=0; last=0;}
  }
  const kick=()=>{ if(!raf&&!reduce) raf=requestAnimationFrame(tick); };

  window.__ballHero=t=>{heroT=t; if(!reduce) draw();};
  addEventListener('scroll',kick,{passive:true});
  let rz=0; const relayout=()=>{cancelAnimationFrame(rz); rz=requestAnimationFrame(()=>{layout(); kick();});};
  addEventListener('resize',relayout);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(relayout);
  addEventListener('load',relayout);
  sm=scrollY; layout();
  api.layout=layout; api.posAt=posAt; api.draw=()=>{sm=scrollY; draw();};
})();
