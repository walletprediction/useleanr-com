const CA = "5MPnKr1erSYNZGxo7WS16uVhHQg83kJLurvq28tUZNf3";
(function(){
  const NS='http://www.w3.org/2000/svg';
  const $=id=>document.getElementById(id);
  const el=(tag,attrs,parent)=>{const e=document.createElementNS(NS,tag); for(const k in attrs) e.setAttribute(k,attrs[k]); if(parent) parent.appendChild(e); return e;};
  const fmt=(n,d)=>n.toFixed(d===undefined?1:d);

  /* ---------- load test drawing ---------- */
  const hatch=$('hatch');
  for(let x=104;x<=1504;x+=22) el('line',{x1:x,y1:792,x2:x-16,y2:812},hatch);

  const cap=$('capsule'), blk=$('block'), shardsG=$('shards');
  const shards=[0,1,2,3].map(i=>$('shard'+i));

  // capsule angle at which it touches the block, for each block angle (measured from the geometry)
  const CONTACT=[7.55,8.77,9.97,11.16,12.34,13.5,14.64,15.78,16.89,18.0,19.09,20.16,21.22,22.27,23.3,24.31,25.31,26.3,27.27,28.23,29.17,30.1,31.01,31.91,32.79,33.66,34.52,35.36,36.19,37.0,37.8,38.58,39.35,40.11,40.85,41.58,42.29,42.99,43.68,44.35,45.02,45.67,46.3,46.92,47.53,48.13,48.71,49.29,49.85,50.4,50.93,51.45,51.93,51.94,51.96,52.0,52.05,52.11,52.19,52.28,52.38,52.49,52.62,52.75,52.89,53.04,53.2,53.36,53.54,53.72,53.91,54.11,54.31,54.52,54.74,54.96,55.19,55.42,55.66,55.9,56.15,56.4,56.66,56.92,57.19,57.46,57.73,58.0,58.28,58.57,58.85];
  const contact=ph=>{const i=Math.max(0,Math.min(89,Math.floor(ph))); const f=Math.max(0,Math.min(1,ph-i)); return CONTACT[i]+(CONTACT[i+1]-CONTACT[i])*f;};
  const TH_HIT=7.55, TH_SLAB=58.85;

  // shard0 stays and holds the capsule; the others tumble right and settle on the ground
  const SH=[
    {dx:0,     dy:0,    rot:0,  hop:0,  delay:0},
    {dx:74.9,  dy:-6.8, rot:-8, hop:46, delay:0},
    {dx:110.0, dy:0,    rot:0,  hop:34, delay:50},
    {dx:167.5, dy:-3.8, rot:-6, hop:42, delay:100},
  ];
  const shardPivot=[[727,705],[890,705],[1026,705],[1141,705]];

  const HOLD=600, WOB=380, FALL=640, T_HIT=HOLD+WOB+FALL;
  const KNOCK=820, T_GROUND=T_HIT+KNOCK;
  const BREAK=820, T_BROKEN=T_GROUND+BREAK;
  const SETTLE=300, T_SHINE=T_BROKEN+140, SHINE=900, TOTAL=T_SHINE+SHINE;
  const easeIn=p=>p*p*p*0.9+p*0.1;

  function stateAt(ms){
    const S={t:ms, th:0, ph:0, broken:false, sp:[0,0,0,0], showBlock:true, phase:'at rest', since:0};
    if(ms<HOLD) return S;
    ms-=HOLD;
    if(ms<WOB){ const p=ms/WOB; S.th=-1.4*Math.sin(p*Math.PI); S.phase='rocking'; return S; }
    ms-=WOB;
    if(ms<FALL){ const p=ms/FALL; S.th=TH_HIT*easeIn(p); S.phase='falling'; return S; }
    ms-=FALL;
    if(ms<KNOCK){
      const p=ms/KNOCK;
      S.ph=Math.min(90,90*(0.18*p+0.82*p*p));
      const b=Math.exp(-7*p)*Math.abs(Math.sin(p*Math.PI*2.4))*1.6;
      S.th=contact(S.ph)-b; S.phase='impact';
      return S;
    }
    ms-=KNOCK;
    S.ph=90; S.broken=true; S.showBlock=false; S.since=ms;
    const q=Math.min(1,ms/260);
    S.th=TH_SLAB+(ms<260?0.9*Math.sin(q*Math.PI*2)*Math.exp(-3*q):0);
    if(ms<BREAK){
      S.phase='breaking';
      for(let i=0;i<4;i++) S.sp[i]=Math.max(0,Math.min(1,(ms-SH[i].delay)/(BREAK-SH[i].delay-40)));
      return S;
    }
    S.sp=[1,1,1,1]; S.th=TH_SLAB; S.phase='settled';
    return S;
  }

  function setShard(i,q){
    const s=SH[i], e=1-Math.pow(1-q,2.6);
    const dx=s.dx*e, dy=s.dy*e, hop=-s.hop*4*q*(1-q);
    const spin=s.rot*e+(i===0?0:(i%2?1:-1))*14*Math.sin(q*Math.PI)*(1-q);
    shards[i].setAttribute('transform','translate('+fmt(dx,2)+' '+fmt(dy+hop,2)+') rotate('+fmt(spin,2)+' '+shardPivot[i][0]+' '+shardPivot[i][1]+')');
  }

  const rot=(x,y,cx,cy,deg)=>{const a=deg*Math.PI/180, c=Math.cos(a), s=Math.sin(a); return [cx+(x-cx)*c-(y-cy)*s, cy+(x-cx)*s+(y-cy)*c];};
  const COM=[315,532];
  const arc=$('arc'), arcL=$('arc-l'), vW=$('vW'), vWl=$('vW-l'), vN=$('vN'), vNl=$('vN-l');
  const dimH=$('dim-h'), pvB=$('pv-blk'), sheen=$('sheen'), bsheen=$('bsheen'), roBar=$('ro-bar');
  const easeIO=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
  const ro={state:$('ro-state'), th:$('ro-th'), ph:$('ro-ph'), n:$('ro-n')};

  function apply(S){
    const piv=[315,705];
    cap.setAttribute('transform','rotate('+fmt(S.th,3)+' '+piv[0]+' '+piv[1]+')');
    blk.setAttribute('transform','rotate('+fmt(S.ph,3)+' 620 790)');
    blk.style.display=S.showBlock?'':'none';
    shardsG.style.display=S.broken?'':'none';
    if(S.broken) for(let i=0;i<4;i++) setShard(i,S.sp[i]);

    // once settled: lean angle against the ground, and the contact force from the first piece
    const nOp=S.broken?Math.max(0,Math.min(1,(S.since-320)/300)):0;
    if(nOp>0){
      const al=90-S.th, R=150, a=al*Math.PI/180;
      arc.setAttribute('d','M'+(315+R)+' 790 A'+R+' '+R+' 0 0 0 '+fmt(315+R*Math.cos(a),2)+' '+fmt(790-R*Math.sin(a),2));
      const m=a/2, LR=R+16;
      arcL.setAttribute('x',fmt(315+LR*Math.cos(m),1)); arcL.setAttribute('y',fmt(790-LR*Math.sin(m)+6,1));
      arcL.textContent='\u03B1 '+fmt(al)+'\u00B0';
      const t=S.th*Math.PI/180, L=74;
      const x2=620-L*Math.cos(t), y2=620-L*Math.sin(t);
      vN.setAttribute('x1',620); vN.setAttribute('y1',620); vN.setAttribute('x2',fmt(x2,2)); vN.setAttribute('y2',fmt(y2,2));
      vNl.setAttribute('x',634); vNl.setAttribute('y',604);
    }
    arc.style.opacity=arcL.style.opacity=vN.style.opacity=vNl.style.opacity=nOp;

    // weight vector from the centre of mass, always vertical
    const c=rot(COM[0],COM[1],piv[0],piv[1],S.th);
    vW.setAttribute('x1',fmt(c[0],2)); vW.setAttribute('y1',fmt(c[1],2));
    vW.setAttribute('x2',fmt(c[0],2)); vW.setAttribute('y2',fmt(c[1]+118,2));
    vWl.setAttribute('x',fmt(c[0]+12,1)); vWl.setAttribute('y',fmt(c[1]+112,1));

    dimH.style.opacity=Math.max(0,1-S.ph/6);
    pvB.style.opacity=S.broken?0:1;

    // specular sweeps: across the block before the test, along the capsule once it has settled
    const bp=Math.max(0,Math.min(1,S.t/HOLD));
    bsheen.setAttribute('transform','translate(0 '+fmt(easeIO(bp)*1150,1)+') rotate(-28 540 -155)');
    const sp=Math.max(0,Math.min(1,(S.t-T_SHINE)/SHINE));
    sheen.setAttribute('transform','translate(0 '+fmt(easeIO(sp)*1150,1)+') rotate(-28 315 -105)');
    roBar.style.width=fmt(Math.min(1,S.t/TOTAL)*100,2)+'%';
    ro.state.textContent=S.phase;
    ro.th.textContent=fmt(Math.max(0,S.th))+'\u00B0';
    ro.ph.textContent=fmt(S.ph)+'\u00B0';
    ro.n.textContent=S.broken?'4':'1';
  }
  function renderAt(ms){ const S=stateAt(ms); apply(S); if(window.__ballHero) window.__ballHero(ms); }

  let start=null, running=false;
  function frame(ts){
    if(start===null) start=ts;
    const ms=ts-start; renderAt(ms);
    if(ms<TOTAL) requestAnimationFrame(frame); else { running=false; renderAt(TOTAL); }
  }
  function play(){ if(running) return; running=true; start=null; renderAt(0); requestAnimationFrame(frame); }
  window.leanr={stateAt,renderAt,TOTAL,T_HIT,T_GROUND,T_BROKEN,play};

  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bench=$('bench');
  if(reduce){ renderAt(TOTAL); $('replay').style.display='none'; }
  else {
    renderAt(0);
    new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting) play(); }),{threshold:.5}).observe(bench);
    bench.addEventListener('mouseenter',play);
    bench.addEventListener('click',play);
  }

  /* ---------- system diagram: data pulses along the edges ---------- */
  if(!reduce) document.querySelectorAll('#sys .edge').forEach((e,i)=>{
    const c=e.cloneNode(); c.removeAttribute('marker-start'); c.removeAttribute('marker-end');
    c.setAttribute('class','edge-pulse'); c.style.animationDelay=(-i*0.37)+'s';
    e.parentNode.insertBefore(c,e.nextSibling);
  });

  /* ---------- CA ---------- */
  const caText=$('ca-text'), caBtn=$('ca-copy');
  if(CA){ caText.textContent=CA.slice(0,4)+'...'+CA.slice(-4); caBtn.disabled=false; caBtn.onclick=()=>{navigator.clipboard.writeText(CA); caBtn.textContent='Copied'; setTimeout(()=>caBtn.textContent='Copy',1400);}; }

  /* ---------- example rate model ---------- */
  const KINK=0.8, BASE=1, SLOPE1=9, SLOPE2=40, RESERVE=0.10;
  const borrowAt=u=>u<=KINK?BASE+u/KINK*SLOPE1:BASE+SLOPE1+(u-KINK)/(1-KINK)*SLOPE2;
  const supplyAt=u=>borrowAt(u)*u*(1-RESERVE);
  const ASSETS={SOL:{u:null}, USDC:{u:null}};
  const UPCT=k=>ASSETS[k].u==null?'—':Math.round(ASSETS[k].u*100)+'%';
  const markers={};

  const svg=$('curve');
  const X0=52, X1=620, Y0=356, Y1=16, YMAX=50;
  const sx=u=>X0+u*(X1-X0), sy=v=>Y0-v/YMAX*(Y0-Y1);
  for(let v=0;v<=YMAX;v+=10){
    if(v>0) el('line',{x1:X0,y1:sy(v),x2:X1,y2:sy(v),class:'gl'},svg);
    el('text',{x:X0-10,y:sy(v)+4,'text-anchor':'end',class:'tk'},svg).textContent=v+'%';
  }
  for(let u=0;u<=100;u+=20){
    el('line',{x1:sx(u/100),y1:Y0,x2:sx(u/100),y2:Y0+5,class:'ax'},svg);
    el('text',{x:sx(u/100),y:Y0+20,'text-anchor':'middle',class:'tk'},svg).textContent=u+'%';
  }
  el('line',{x1:X0,y1:Y0,x2:X1,y2:Y0,class:'ax'},svg);
  el('line',{x1:X0,y1:Y1-6,x2:X0,y2:Y0,class:'ax'},svg);
  el('text',{x:X1,y:Y0+40,'text-anchor':'end',class:'tk'},svg).textContent='utilization';
  el('text',{x:X0+8,y:Y1+4,class:'tk'},svg).textContent='APY';
  el('line',{x1:sx(KINK),y1:Y1,x2:sx(KINK),y2:Y0,class:'kink'},svg);
  el('text',{x:sx(KINK)-8,y:Y1+12,'text-anchor':'end',class:'lab'},svg).textContent='target 80%';
  const path=f=>{let d=''; for(let i=0;i<=200;i++){const u=i/200; d+=(i?'L':'M')+fmt(sx(u),2)+' '+fmt(sy(f(u)),2);} return d;};
  el('path',{d:path(borrowAt)+'L'+X1+' '+Y0+'L'+X0+' '+Y0+'Z',class:'area'},svg);
  el('path',{d:path(supplyAt),class:'cs'},svg);
  el('path',{d:path(borrowAt),class:'cb'},svg);
  for(const k in ASSETS){
    const g=el('g',{style:'display:none'},svg);
    el('circle',{r:4.5,class:'pt'},g);
    const up=k==='USDC'; el('line',{x1:0,y1:up?-6:6,x2:0,y2:up?-40:44,class:'kink'},g); const lb=el('text',{x:-6,y:up?-32:44,'text-anchor':'end',class:'lab'},g);
    markers[k]={g,lb};
  }
  function placeMarkers(){
    for(const k in ASSETS){
      const u=ASSETS[k].u, m=markers[k];
      if(u==null){m.g.style.display='none'; continue;}
      m.g.style.display=''; m.g.setAttribute('transform','translate('+sx(u)+' '+sy(borrowAt(u))+')');
      m.lb.setAttribute('x',u<0.15?8:-6); m.lb.setAttribute('text-anchor',u<0.15?'start':'end');
      m.lb.textContent=(ASSETS.SOL.u===ASSETS.USDC.u?(k==='SOL'?'SOL + USDC ':''):k+' ')+Math.round(u*100)+'%';
      if(ASSETS.SOL.u===ASSETS.USDC.u&&k==='USDC'){m.g.style.display='none';}
    }
  }
  const cross=el('g',{style:'display:none'},svg);
  const cl=el('line',{y1:Y1,y2:Y0,class:'cross'},cross);
  const cpB=el('circle',{r:4,class:'ptm'},cross), cpS=el('circle',{r:4,class:'pt'},cross);
  const tipBg=el('rect',{width:168,height:62,rx:6,class:'tipbg'},cross);
  const t1=el('text',{class:'tip'},cross), t2=el('text',{class:'tip'},cross), t3=el('text',{class:'tip'},cross);
  svg.addEventListener('mousemove',e=>{
    const p=svg.createSVGPoint(); p.x=e.clientX; p.y=e.clientY;
    const q=p.matrixTransform(svg.getScreenCTM().inverse());
    const u=Math.max(0,Math.min(1,(q.x-X0)/(X1-X0)));
    const x=sx(u), b=borrowAt(u), s=supplyAt(u);
    cross.style.display='';
    cl.setAttribute('x1',x); cl.setAttribute('x2',x);
    cpB.setAttribute('cx',x); cpB.setAttribute('cy',sy(b));
    cpS.setAttribute('cx',x); cpS.setAttribute('cy',sy(s));
    const tx=x>X1-190?x-180:x+12;
    tipBg.setAttribute('x',tx); tipBg.setAttribute('y',Y1+56);
    [[t1,'utilization '+Math.round(u*100)+'%'],[t2,'borrow  '+fmt(b,2)+'%'],[t3,'supply  '+fmt(s,2)+'%']].forEach(([t,s2],i)=>{t.setAttribute('x',tx+12); t.setAttribute('y',Y1+76+i*16); t.textContent=s2;});
  });
  svg.addEventListener('mouseleave',()=>cross.style.display='none');

  /* ---------- rates table and calculator ---------- */
  let mode='supply', asset='SOL';
  const rows=[...document.querySelectorAll('.rates tbody tr')], amt=$('amt');
  function fillRows(){ rows.forEach(tr=>{const k=tr.dataset.asset, u=ASSETS[k].u; tr.querySelector('.u').textContent=UPCT(k); tr.querySelector('.s').textContent=u==null?'—':fmt(supplyAt(u),2)+'%'; tr.querySelector('.b').textContent=u==null?'—':fmt(borrowAt(u),2)+'%';}); }
  function render(){
    rows.forEach(tr=>tr.classList.toggle('is-sel',tr.dataset.asset===asset));
    const u=ASSETS[asset].u, v=parseFloat(amt.value)||0;
    if(u==null){ $('amt-label').textContent=(mode==='supply'?'Supply ':'Borrow ')+asset; $('amt-unit').textContent=asset; $('calc-label').textContent=(mode==='supply'?'Yearly interest earned':'Yearly interest owed'); $('calc').textContent='—'; return; }
    const rate=mode==='supply'?supplyAt(u):borrowAt(u);
    $('amt-label').textContent=(mode==='supply'?'Supply ':'Borrow ')+asset;
    $('amt-unit').textContent=asset;
    $('calc-label').textContent=(mode==='supply'?'Yearly interest earned':'Yearly interest owed')+' at '+fmt(rate,2)+'%';
    $('calc').textContent=(v*rate/100).toLocaleString(undefined,{maximumFractionDigits:asset==='SOL'?3:2})+' '+asset;
  }
  document.querySelectorAll('.seg-b').forEach(b=>b.onclick=()=>{mode=b.dataset.mode; document.querySelector('.seg').dataset.mode=mode; document.querySelectorAll('.seg-b').forEach(x=>x.classList.toggle('is-on',x===b)); render();});
  rows.forEach(tr=>tr.onclick=()=>{asset=tr.dataset.asset; amt.value=asset==='SOL'?10:1000; render();});
  amt.oninput=render;
  function refresh(){ placeMarkers(); fillRows(); render(); }
  refresh();

  /* live utilization from the mainnet market account (reserve cash at +0, borrowed at +8; SOL reserve at 120, USDC at 168) */
  (async()=>{
    try{
      const r=await fetch('https://solana-rpc.publicnode.com',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getAccountInfo',params:['8ejkHrXE52fyAty8HeJps27QH3T7gajVTTbJyu11XGW',{encoding:'base64'}]})});
      const j=await r.json(), v=j.result&&j.result.value;
      if(!v||v.owner!=='8ifi5NTe7tkG6FJu97fornk4LbLWemXK3TvRukfip4L8') return;
      const bin=atob(v.data[0]); if(bin.length<216) return;
      const dv=new DataView(Uint8Array.from(bin,c=>c.charCodeAt(0)).buffer);
      const u64=o=>Number(dv.getBigUint64(o,true));
      [['SOL',120],['USDC',168]].forEach(([k,o])=>{const cash=u64(o), bor=u64(o+8), tot=cash+bor; ASSETS[k].u=tot>0?bor/tot:0;});
      refresh();
    }catch(e){}
  })();
})();
