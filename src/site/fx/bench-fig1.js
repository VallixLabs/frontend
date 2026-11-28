// Fig. 01: quality (Elo) against the compute it took to build each model: the valli team's hero, redrawn from the
// team's own plotting code (PriorFM hero/grid/make_hero_grid.py → valli benchmarks/raw/hero_v2/hero.png) in the site's
// chart language. Taken from that code: the x axis from 150 GPU-hours (log), y padded by 12% of its span, grid
// lines along y only, the released models' frontier as a step line over a filled region, valli's dotted line down to
// the x-axis, its soft halo, and the label offsets (below right; TabPFN-3 below left; TabICLv2 to the left). Changed
// for the site: valli's level line runs left to the y-axis (the team's runs right) with its name to the right; the
// axis titles are just "QUALITY" and "COMPUTE TO BUILD THE MODEL"; nothing is written under the chart; NVIDIA's,
// Prior Labs' and Google's models carry the company in bold over the name ("NVIDIA’s" / "Kumo-Tabular L"), the others
// their name alone; labels move to a free side when the default one is taken.
// On hover: the three short lines of hero_hover.csv. The numbers are opt.data (loadHero() in ../herodata.ts).
// The SVG is drawn in CSS pixels at the host's size (Home.tsx keeps the host at a fixed aspect ratio), so text stays
// a readable size; it is redrawn (without the intro animation) when the host is resized. Earlier versions, kept and
// not imported: bench-fig1.winrate.js (win rate), bench-fig1.v1.js (valli 1.0's first benchmark) and bench-fig1.v0.js.
export function drawFig1(host, opt = {}) {

const NS='http://www.w3.org/2000/svg';
const INK='#141414',VX='#2e5c36',VX_SOFT='#cfdcd0',MID='#6d6a64',TICK='#3e3c38',LAB='#3e3c38',RULE='#e4e1d8',PANEL='#f8f7f4',STEP='#8f8b84';
const MONO='"IBM Plex Mono", ui-monospace, Menlo, monospace',SANS='"Source Sans 3", Arial, sans-serif';
function S(t,a={},p){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
function T(p,x,y,s,a={}){const e=S('text',Object.assign({x,y,'font-family':MONO,'font-size':12,fill:MID},a),p);e.textContent=s;return e;}
const eo=t=>{t=Math.max(0,Math.min(1,t));return 1-Math.pow(1-t,3);};
const back=t=>{t=Math.max(0,Math.min(1,t));const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};
const fmtN=v=>Math.round(v).toLocaleString('en-US');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* data: {metric, m, models: [{id, n, by (company line, e.g. "NVIDIA’s"), ours, y, yLo, yHi (the measure and its 95%
   interval), x, xLo, xHi (H100-equivalent GPU-hours to build), hover: [three lines]}]} */
const D=opt.data,DATA=D.models,YN=({elo:'Elo'})[D.metric]||D.metric;
/** The team's label sides (make_hero_grid.py OFF): below right, except these. */
const PREF={tabpfn_v3:'BL',tabicl_v2:'L'};

const svg=S('svg',{role:'img','aria-label':`Scatter: quality (${YN} at ${D.m} labelled rows) against the compute it took to build each model, for valli and ${DATA.length-1} released in-context tabular foundation models.`});
svg.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;overflow:visible';host.appendChild(svg);
const tip=document.createElement('div');tip.style.cssText='position:absolute;pointer-events:none;background:#141414;color:#f4f2ee;font-family:"IBM Plex Mono",ui-monospace,Menlo,monospace;font-size:11.5px;line-height:1.55;padding:8px 11px;border-radius:2px;white-space:nowrap;opacity:0;transform:translate(-50%,-100%);margin-top:-14px;transition:opacity .12s;z-index:5';host.appendChild(tip);

let M=[],order=[],fades=[],step=null,stepLen=0,raf=0,running=true,started=false,t0=null,animate=true,lastW=0,lastH=0,onScreen=true;

const bbox=(el,pad=3)=>{const b=el.getBBox();return {x:b.x-pad,y:b.y-pad,w:b.width+2*pad,h:b.height+2*pad};};
const hit=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
/** An element that fades in at `start` s of the intro (or is simply shown when there is no intro). */
const fade=(el,start,op=1)=>{el.setAttribute('opacity',animate?0:op);fades.push({el,start,op});return el;};
/** A round tick step giving about `n` ticks over `span`. */
const niceStep=(span,n)=>{const raw=span/n,p=Math.pow(10,Math.floor(Math.log10(raw)));return [1,2,2.5,5,10].map(k=>k*p).find(s=>s>=raw);};

function build(){
  svg.innerHTML='';fades=[];
  const W=Math.max(280,host.clientWidth),H=Math.max(200,host.clientHeight),narrow=W<760;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const fs=W<560?10.5:W<900?12:13;                           // tick size, px, by the chart's width
  M=DATA.map(m=>({...m}));
  const V=M.find(m=>m.ours),rel=M.filter(m=>!m.ours);

  // ---- plot box: room on the left for the y title and ticks, below for the x ticks and title ----
  const X0=narrow?(fs>11?64:54):78,Y0=narrow?8:10,X1=W-(narrow?2:14),Y1=H-(narrow?40:52);   // phones: close to the edges

  // ---- scales (make_hero_grid.py): x log from 150 GPU-hours (lower if a model falls below), y ± 12%; on phones x
  //      starts at the cheapest model, which spreads the crowded middle over more of the narrow width ----
  //      x ends just after the 300k tick (the team's ends at 1.5M, an empty stretch past the last model), or after the
  //      costliest model if one is past it
  const hs=M.map(m=>Math.log10(m.x)),fit0=Math.min(...hs)-.25,L300=Math.log10(3e5),tail=narrow?16:22;
  const LH0=narrow?fit0:Math.min(Math.log10(150),fit0);
  const LH1=Math.max(Math.max(...hs)+.08,L300+tail*(L300-LH0)/Math.max(1,X1-X0-tail));
  const yv=M.map(m=>m.y),lo=Math.min(...yv),hi=Math.max(...yv),span=hi-lo||1,P0=lo-.12*span,P1=hi+.12*span;
  const xs=h=>X0+(Math.log10(h)-LH0)/(LH1-LH0)*(X1-X0),ys=p=>Y1-(p-P0)/(P1-P0)*(Y1-Y0);

  const g=S('g',{},svg);
  // y: grid lines at round steps, as many as the height allows
  const dy=niceStep(span*1.24,Math.max(3,Math.min(8,Math.floor((Y1-Y0)/34))));
  for(let k=Math.ceil(P0/dy-1e-9);k*dy<=P1+1e-9;k++){const p=k*dy,y=ys(p);S('line',{x1:X0,y1:y,x2:X1,y2:y,stroke:RULE,'stroke-width':1},g);
    T(g,X0-(narrow?7:10),y+4,fmtN(p),{'text-anchor':'end','font-size':fs,'font-weight':600,fill:TICK});}
  // x: GPU-hour ticks on the axis, a label dropped when it would touch the previous one
  const TT=[[100,'100'],[300,'300'],[1e3,narrow?'1k':'1,000'],[3e3,narrow?'3k':'3,000'],[1e4,narrow?'10k':'10,000'],[3e4,narrow?'30k':'30,000'],[1e5,'100k'],[3e5,'300k'],[1e6,'1M'],[3e6,'3M']]
    .filter(([h])=>Math.log10(h)>=LH0&&Math.log10(h)<=LH1);
  let lastR=-1e9;
  TT.forEach(([h,l])=>{const x=xs(h);S('line',{x1:x,y1:Y1,x2:x,y2:Y1+4,stroke:MID,'stroke-width':1},g);
    const t=T(g,x,Y1+(narrow?15:20),l,{'text-anchor':'middle','font-size':fs,'font-weight':600,fill:TICK}),w=t.getComputedTextLength();
    if(x-w/2<lastR+8||x+w/2>W-2)t.remove();else lastR=x+w/2;});
  S('path',{d:`M${X0} ${Y0} V${Y1} H${X1}`,stroke:MID,'stroke-width':1.2,fill:'none'},g);
  const ttl={'font-family':SANS,'font-weight':700,'font-size':narrow?10:12,'letter-spacing':narrow?1.2:1.6,fill:INK};
  T(g,(X0+X1)/2,Y1+(narrow?33:43),'COMPUTE TO BUILD THE MODEL',{...ttl,'text-anchor':'middle'});
  T(g,0,0,'QUALITY',{...ttl,'text-anchor':'middle',transform:`translate(${narrow?9:18} ${(Y0+Y1)/2}) rotate(-90)`});

  // ---- the released models' frontier: the best measure reached for at most a given compute ----
  const fr=[];let top=-Infinity;rel.slice().sort((a,b)=>a.x-b.x).forEach(m=>{if(m.y>top){fr.push(m);top=m.y;}});
  let d=`M${xs(fr[0].x).toFixed(1)} ${ys(fr[0].y).toFixed(1)}`;
  for(let k=1;k<fr.length;k++)d+=`H${xs(fr[k].x).toFixed(1)}V${ys(fr[k].y).toFixed(1)}`;
  d+=`H${X1}`;
  fade(S('path',{d:d+`V${Y1}H${xs(fr[0].x).toFixed(1)}Z`,fill:INK,'fill-opacity':.045},g),1.0);
  step=S('path',{d,fill:'none',stroke:STEP,'stroke-width':1.6,'stroke-linejoin':'round'},g);
  stepLen=step.getTotalLength();if(animate){step.style.strokeDasharray=`${stepLen} ${stepLen}`;step.style.strokeDashoffset=stepLen;}

  // ---- dots ----
  const R=narrow?5:7,RV=narrow?7:10;
  const layer=S('g',{},svg),labels=S('g',{},svg),notes=S('g',{},svg);
  order=[...M].sort((a,b)=>(a.ours?1:0)-(b.ours?1:0));
  order.forEach((m,i)=>{m.px=xs(m.x);m.py=ys(m.y);m.r=m.ours?RV:R;m.i=i;m.period=m.ours?1.4:2.6;
    if(m.ours)fade(S('circle',{cx:m.px,cy:m.py,r:m.r*2.1,fill:VX_SOFT,'fill-opacity':.8},layer),1.9);   // the team's soft halo
    m.rings=[0,1].map(()=>S('circle',{cx:m.px,cy:m.py,r:m.r,fill:'none',stroke:m.ours?VX:INK,'stroke-width':m.ours?1.2:.8,opacity:0},layer));
    m.dot=S('circle',{cx:m.px,cy:m.py,r:animate?0:m.r,fill:m.ours?VX:PANEL,stroke:m.ours?VX:INK,'stroke-width':m.ours?0:1.4},layer);});
  const placed=[],dotBox=m=>({x:m.px-m.r-2,y:m.py-m.r-2,w:2*m.r+4,h:2*m.r+4});
  const over=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
  const out=bb=>bb.x<X0+2||bb.x+bb.w>X1-2||bb.y<Y0-2||bb.y+bb.h>Y1-2;
  const halo={stroke:PANEL,'stroke-width':5,'paint-order':'stroke'};

  // ---- valli: dotted lines down to the x-axis and across to the y-axis, its name to the right ----
  const guides=fade(S('g',{},svg),2.1),HR=V.r*2.1;
  S('line',{x1:V.px,y1:V.py+V.r,x2:V.px,y2:Y1,stroke:VX,'stroke-width':1,'stroke-dasharray':'2 3'},guides);
  S('line',{x1:V.px-HR,y1:V.py,x2:X0,y2:V.py,stroke:VX,'stroke-width':1,'stroke-dasharray':'2 3'},guides);
  const vl=fade(S('g',{},notes),2.0),big={'font-family':SANS,'font-size':narrow?20:30,'font-weight':700,fill:VX,...halo,'stroke-width':7};
  let name=T(vl,V.px+HR+(narrow?4:6),V.py+(narrow?7:10),'valli',{...big,'text-anchor':'start'});
  if(bbox(name).x+bbox(name).w>X1-4){name.remove();name=T(vl,V.px,V.py-HR-(narrow?4:6),'valli',{...big,'text-anchor':'middle'});}
  placed.push(bbox(name),{x:V.px-HR,y:V.py-HR,w:2*HR,h:2*HR});
  placed.push({x:V.px-2,y:V.py,w:4,h:Y1-V.py,line:1},{x:X0,y:V.py-2,w:V.px-X0,h:4,line:1});   // no label over valli's lines

  // the frontier's segments count as taken, so no label is written over the step line
  fr.forEach((m,k)=>{const x=xs(m.x),y=ys(m.y),xn=k+1<fr.length?xs(fr[k+1].x):X1;placed.push({x,y:y-3,w:xn-x,h:6,line:1});
    if(k+1<fr.length){const y2=ys(fr[k+1].y);placed.push({x:xn-3,y:y2,w:6,h:y-y2,line:1});}});

  // ---- labels of the released models: the company in bold over the name, same size; the team's side first, then
  //      whichever side is clear of dots, labels and lines; where the dots crowd (phones), a label stands further off
  //      with a thin leader line to its dot. Placed one after another; labels left without a clear place are moved to
  //      the front and the whole set is placed again (a few times), keeping the layout with the fewest such labels. ----
  const lf=W<560?10:W<900?12:13.5,lh=Math.round(lf*1.2),reach=Math.max(60,Math.min(W,H)*.14);
  const items=order.filter(m=>!m.ours).sort((a,b)=>b.y-a.y).map(m=>{
    const grp=S('g',{opacity:animate?0:1},labels);
    const lab=S('text',{'font-family':SANS,'font-size':lf,fill:LAB,...halo,'stroke-width':4},grp);
    // NVIDIA's, Prior Labs' and Google's models: the company in bold over the name; the others, and every model on a
    // phone-sized chart (too little room): the name alone
    const by=W<560?'':m.by;
    const tl=(by?[[by,700,INK]]:[]).concat([[m.n,by?500:600,LAB]]).map(([s,fw,c])=>{const t=S('tspan',{'font-weight':fw,fill:c},lab);t.textContent=s;return t;});
    m.lab=grp;
    const w=Math.max(...tl.map(t=>t.getComputedTextLength()))+6,h=tl.length*lh+5,r=m.r;   // 2-3 px of air around the lines
    // each side as the label's box (left, top), the anchor of its lines, and how far off it stands (0 = beside the dot)
    const at={BR:[m.px+r+3,m.py+4,'start'],R:[m.px+r+6,m.py-h/2,'start'],TR:[m.px+r+3,m.py-4-h,'start'],
      BL:[m.px-r-3-w,m.py+4,'end'],L:[m.px-r-6-w,m.py-h/2,'end'],TL:[m.px-r-3-w,m.py-4-h,'end'],
      B:[m.px-w/2,m.py+r+3,'middle'],A:[m.px-w/2,m.py-r-3-h,'middle']};
    const near=[...new Set([PREF[m.id]||'BR','BR','R','TR','BL','L','TL','B','A'])].map(k=>[...at[k],0]);
    // further off: boxes on a grid around the dot, nearest first (distance from the dot to the box)
    const gapTo=([x,y])=>Math.hypot(Math.max(x-m.px,0,m.px-x-w),Math.max(y-m.py,0,m.py-y-h));
    const far=[];for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){const c=[m.px-w/2+i*w*.2,m.py-h/2+j*lh*.5,'middle',1],dist=gapTo(c);
      if(dist>r+6&&dist<reach){c[2]=c[0]>m.px?'start':c[0]+w<m.px?'end':'middle';c[3]=dist;far.push(c);}}
    far.sort((a,b)=>a[3]-b[3]);
    return {m,lab,tl,w,h,near,far};});
  const boxOf=(it,[x,y])=>({x,y,w:it.w,h:it.h});
  /** The leader of a label standing off: from the dot to the nearest point of its box. */
  const ends=(it,c)=>{const bb=boxOf(it,c),m=it.m,qx=Math.max(bb.x,Math.min(m.px,bb.x+bb.w)),qy=Math.max(bb.y,Math.min(m.py,bb.y+bb.h));return [qx,qy,Math.hypot(qx-m.px,qy-m.py)||1];};
  const along=(it,c,step,f)=>{const [qx,qy,dd]=ends(it,c),m=it.m;for(let s=m.r+3;s<dd-2;s+=step)if(f(m.px+(qx-m.px)/dd*s,m.py+(qy-m.py)/dd*s))return true;return false;};
  function layout(seq){
    const P=placed.slice(),res=new Map(),failed=[];
    const freeIn=(bb,self)=>!P.some(p=>hit(p,bb))&&!M.some(o=>o!==self&&hit(dotBox(o),bb))&&!out(bb);
    const costIn=(bb,self)=>P.reduce((s,p)=>s+over(p,bb),0)+M.filter(o=>o!==self).reduce((s,o)=>s+4*over(dotBox(o),bb),0)+(out(bb)?1e5:0);
    for(const it of seq){const m=it.m;
      // a leader may cross the frontier or valli's lines, but not a dot, a label or another leader
      const clear=c=>!along(it,c,3,(x,y)=>{const p={x:x-1,y:y-1,w:2,h:2};return P.some(b=>!b.line&&hit(b,p))||M.some(o=>o!==m&&hit(dotBox(o),p));});
      let pick=it.near.find(c=>freeIn(boxOf(it,c),m))||it.far.find(c=>freeIn(boxOf(it,c),m)&&clear(c));
      if(!pick){failed.push(it);pick=it.near.reduce((b,c)=>costIn(boxOf(it,c),m)<costIn(boxOf(it,b),m)?c:b);}
      P.push(boxOf(it,pick));
      if(pick[3])along(it,pick,5,(x,y)=>{P.push({x:x-2,y:y-2,w:4,h:4});return false;});   // later labels keep off it
      res.set(it,pick);}
    return {res,failed};
  }
  let seq=items,best=layout(seq);
  for(let t=0;t<8&&best.failed.length;t++){seq=[...best.failed,...seq.filter(it=>!best.failed.includes(it))];
    const r=layout(seq);if(r.failed.length<best.failed.length)best=r;}
  items.forEach(it=>{const pick=best.res.get(it),[bx,by,anchor,off]=pick,w=it.w,m=it.m,tx=anchor==='start'?bx+3:anchor==='end'?bx+w-3:bx+w/2;
    it.lab.setAttribute('text-anchor',anchor);
    it.tl.forEach((t,k)=>{t.setAttribute('x',tx);t.setAttribute('y',by+lf+1.5+k*lh);});
    if(off){const [qx,qy,dd]=ends(it,pick);
      m.lab.insertBefore(S('line',{x1:m.px+(qx-m.px)/dd*(m.r+2),y1:m.py+(qy-m.py)/dd*(m.r+2),x2:qx,y2:qy,stroke:MID,'stroke-width':.8}),it.lab);}});

  // ---- hover: the team's three short lines, nothing else ----
  order.forEach(m=>{const hz=S('circle',{cx:m.px,cy:m.py,r:Math.max(m.r,10)+4,fill:'transparent',style:'cursor:pointer'},svg);
    hz.addEventListener('mousemove',()=>show(m.px,m.py-m.r,`<b>${esc(m.hover[0])}</b><br>${esc(m.hover[1])}<br>${esc(m.hover[2])}`));
    hz.addEventListener('mouseleave',hide);});
  lastW=W;lastH=H;
}
function show(x,y,html){tip.innerHTML=html;
  const ctm=svg.getScreenCTM(),hr=host.getBoundingClientRect(),pt=svg.createSVGPoint();pt.x=x;pt.y=y;const q=pt.matrixTransform(ctm);
  tip.style.left=(q.x-hr.left)+'px';tip.style.top=(q.y-hr.top)+'px';tip.style.opacity=1;}
function hide(){tip.style.opacity=0;}

/* animation: dots pop in, the frontier draws itself, valli's name and lines fade in, every dot keeps a slow pulse */
function loop(ts){if(t0===null)t0=ts;const t=(ts-t0)/1000;
  if(!onScreen&&t>5){raf=requestAnimationFrame(loop);return;}   // off screen: keep the clock, skip the work
  order.forEach(m=>{const start=animate?(m.ours?1.5:.3+m.i*.07):-10,k=(t-start)/(m.ours?.7:.5),s=m.ours?back(k):eo(k);
    m.dot.setAttribute('r',Math.max(0,m.r*s));
    if(m.lab)m.lab.setAttribute('opacity',eo((t-start-.35)/.4));
    m.rings.forEach((ring,j)=>{if(t<start+.6){ring.setAttribute('opacity',0);return;}
      const ph=(((t-start)/m.period)+j*.5)%1;ring.setAttribute('r',m.r+ph*(m.ours?26:12));ring.setAttribute('opacity',(1-ph)*(m.ours?.42:.16));});});
  if(animate){if(step)step.style.strokeDashoffset=stepLen*(1-eo((t-.5)/1.2));fades.forEach(f=>f.el.setAttribute('opacity',eo((t-f.start)/.5)*f.op));}
  if(running)raf=requestAnimationFrame(loop);}

build();
const ro=new ResizeObserver(()=>{if(Math.abs(host.clientWidth-lastW)<4&&Math.abs(host.clientHeight-lastH)<4)return;
  animate=!started;build();});
ro.observe(host);
const io=new IntersectionObserver(([e])=>{onScreen=e.isIntersecting;});io.observe(host);
const play=()=>{if(started)return;started=true;(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(()=>{animate=true;build();t0=null;raf=requestAnimationFrame(loop);});};
if(opt.autoplay!==false)play();
return {play,svg,destroy(){running=false;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();svg.remove();tip.remove();}};

}
