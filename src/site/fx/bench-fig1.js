// Fig. 01: quality (Elo) against the compute it took to build each model: the valli team's hero
// (valli benchmarks/raw/hero_v2/hero.png), drawn in the design's chart language, laid out to fill its container.
// The numbers are opt.data (loadHero() in ../herodata.ts, data/benchmarks/v2/hero_v2/hero_hover.csv): y = Elo at 50
// labelled rows (random forest = 1,000, as on TabArena), x = H100-equivalent GPU-hours to train the model, as published or
// estimated. As the team's spec asks (hero_v2/FRONTEND.source.md): in the chart only the points, the model names, the
// frontier line and valli with dotted lines to the axes; below it what y and x mean; on hover the three short lines of
// hero_hover.csv. The one more line below it is the fairness note the team's hero/SOURCES.source.md asks for.
// The SVG is drawn in CSS pixels at the host's size, so text stays a readable size; it is redrawn (without the intro
// animation) when the host is resized. Earlier versions, kept and not imported: bench-fig1.winrate.js (win rate),
// bench-fig1.v1.js (valli 1.0's first benchmark) and bench-fig1.v0.js.
export function drawFig1(host, opt = {}) {

const NS='http://www.w3.org/2000/svg';
const INK='#141414',VX='#2e5c36',MID='#6d6a64',TICK='#3e3c38',LAB='#3e3c38',RULE='#dedbd4',PANEL='#f8f7f4',STEP='#8f8b84';
const MONO='"IBM Plex Mono", ui-monospace, Menlo, monospace',SANS='"Source Sans 3", Arial, sans-serif';
function S(t,a={},p){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
function T(p,x,y,s,a={}){const e=S('text',Object.assign({x,y,'font-family':MONO,'font-size':12,fill:MID},a),p);e.textContent=s;return e;}
const eo=t=>{t=Math.max(0,Math.min(1,t));return 1-Math.pow(1-t,3);};
const back=t=>{t=Math.max(0,Math.min(1,t));const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};
const fmtN=v=>Math.round(v).toLocaleString('en-US');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* data: {metric, m, yMeans, xMeans, yShort, xShort, setupRows,
   models: [{n, company, ours, y, yLo, yHi (the measure and its 95% interval), x, xLo, xHi (H100-equivalent GPU-hours
   to build), hover: [three lines]}]} */
const D=opt.data,DATA=D.models,YN=({elo:'Elo'})[D.metric]||D.metric;

const svg=S('svg',{role:'img','aria-label':`Scatter: ${YN} at ${D.m} labelled rows against the compute it took to build each model, for valli and ${DATA.length-1} released in-context tabular foundation models.`});
svg.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;overflow:visible';host.appendChild(svg);
const tip=document.createElement('div');tip.style.cssText='position:absolute;pointer-events:none;background:#141414;color:#f4f2ee;font-family:"IBM Plex Mono",ui-monospace,Menlo,monospace;font-size:11.5px;line-height:1.55;padding:8px 11px;border-radius:2px;white-space:nowrap;opacity:0;transform:translate(-50%,-100%);margin-top:-14px;transition:opacity .12s;z-index:5';host.appendChild(tip);

let M=[],order=[],fades=[],step=null,stepLen=0,raf=0,running=true,started=false,t0=null,animate=true,lastW=0,lastH=0,onScreen=true;

/** Words of `s` in lines no wider than `maxW` (measured with the attributes the lines will have). */
function wrap(s,maxW,a){const probe=T(svg,0,0,'',a),out=[];let cur='';
  for(const w of s.split(' ')){const t=cur?cur+' '+w:w;probe.textContent=t;if(probe.getComputedTextLength()>maxW&&cur){out.push(cur);cur=w;}else cur=t;}
  if(cur)out.push(cur);probe.remove();return out;}
const bbox=(el,pad=3)=>{const b=el.getBBox();return {x:b.x-pad,y:b.y-pad,w:b.width+2*pad,h:b.height+2*pad};};
const hit=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
/** An element that fades in at `start` s of the intro (or is simply shown when there is no intro). */
const fade=(el,start,op=1)=>{el.setAttribute('opacity',animate?0:op);fades.push({el,start,op});return el;};
/** A round tick step giving about `n` ticks over `span`. */
const niceStep=(span,n)=>{const raw=span/n,p=Math.pow(10,Math.floor(Math.log10(raw)));return [1,2,2.5,5,10].map(k=>k*p).find(s=>s>=raw);};

function build(){
  svg.innerHTML='';fades=[];
  const W=Math.max(320,host.clientWidth),H=Math.max(200,host.clientHeight),narrow=W<760;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const fs=narrow?10.5:13;                                   // tick and model-label size, px
  M=DATA.map(m=>({...m}));
  const V=M.find(m=>m.ours),rel=M.filter(m=>!m.ours);

  // ---- below the chart, bottom-up: what y and x are, and what valli's set-up uses that the other models do not see ----
  const X0=narrow?40:72,Y0=narrow?30:22,X1=W-(narrow?10:16);
  const fa={'font-family':SANS,'font-size':narrow?10:11,fill:MID},flh=narrow?12.5:14;
  const asym=narrow?`valli’s set-up also uses up to ${fmtN(D.setupRows)} labelled rows per table, which the other models do not see.`
    :`valli’s set-up also uses up to ${fmtN(D.setupRows)} labelled rows of each table (set aside, never scored), which the other models do not see.`;
  const paras=narrow||H<380?[D.yShort,D.xShort,asym]:[D.yMeans,D.xMeans,asym];
  const lines=paras.flatMap(s=>wrap(s,(narrow?W-8:X1)-(narrow?8:X0),fa));
  const footH=lines.length*flh+(narrow?6:10);
  const Y1=H-footH-(narrow?34:46);
  lines.forEach((s,k)=>T(svg,narrow?8:X0,H-footH+(narrow?4:8)+(k+1)*flh-3,s,fa));

  // ---- scales: x log GPU-hours, y the measure (room above the best for valli's name) ----
  const hs=M.map(m=>Math.log10(m.x)),LH0=Math.min(...hs)-.32,LH1=Math.max(...hs)+.22;
  const ys0=M.map(m=>m.y),lo=Math.min(...ys0),hi=Math.max(...ys0),span=hi-lo||1,dy=niceStep(span,Math.max(3,Math.min(8,Math.floor((Y1-Y0)/30))));
  const P0=Math.floor((lo-.06*span)/dy)*dy,P1=hi+.12*span;
  const xs=h=>X0+(Math.log10(h)-LH0)/(LH1-LH0)*(X1-X0),ys=p=>Y1-(p-P0)/(P1-P0)*(Y1-Y0);

  const defs=S('defs',{},svg);
  const rg=S('radialGradient',{id:'vxbest',cx:X0,cy:Y0,r:Math.max(W,H)*.45,gradientUnits:'userSpaceOnUse'},defs);
  S('stop',{offset:'0','stop-color':INK,'stop-opacity':.07},rg);S('stop',{offset:'1','stop-color':INK,'stop-opacity':0},rg);
  S('rect',{x:X0,y:Y0,width:X1-X0,height:Y1-Y0,fill:'url(#vxbest)'},svg);

  const g=S('g',{},svg);
  // x: GPU-hour ticks, a label dropped when it would touch the previous one
  const TT=[[100,'100'],[300,'300'],[1e3,narrow?'1k':'1,000'],[3e3,narrow?'3k':'3,000'],[1e4,narrow?'10k':'10,000'],[3e4,narrow?'30k':'30,000'],[1e5,'100k'],[3e5,'300k'],[1e6,'1M'],[3e6,'3M']]
    .filter(([h])=>Math.log10(h)>=LH0&&Math.log10(h)<=LH1);
  let lastR=-1e9;
  TT.forEach(([h,l])=>{const x=xs(h);S('line',{x1:x,y1:Y0,x2:x,y2:Y1,stroke:RULE,'stroke-width':1},g);
    const t=T(g,x,Y1+(narrow?15:20),l,{'text-anchor':'middle','font-size':fs,'font-weight':600,fill:TICK}),w=t.getComputedTextLength();
    if(x-w/2<lastR+10||x+w/2>W-2)t.remove();else lastR=x+w/2;});
  // y: every round step
  for(let k=Math.ceil(P0/dy-1e-9);k*dy<=P1+1e-9;k++){const p=k*dy,y=ys(p);S('line',{x1:X0,y1:y,x2:X1,y2:y,stroke:RULE,'stroke-width':1},g);
    T(g,X0-10,y+4.5,fmtN(p),{'text-anchor':'end','font-size':fs,'font-weight':600,fill:TICK});}
  S('path',{d:`M${X0} ${Y0} V${Y1} H${X1}`,stroke:MID,'stroke-width':1.2,fill:'none'},g);
  const ttl={'font-family':SANS,'font-weight':700,'font-size':narrow?9.5:11.5,'letter-spacing':narrow?1:1.4,fill:INK};
  T(g,(X0+X1)/2,Y1+(narrow?30:40),narrow?'COMPUTE TO BUILD · H100-hours, log · ← cheaper':'COMPUTE TO BUILD THE MODEL  ·  H100-equivalent GPU-hours, log scale  ·  ← cheaper',{...ttl,'text-anchor':'middle'});
  // y title: rotated beside the axis if the plot is tall enough for it, else above the plot
  const yT=narrow?null:[`QUALITY  ·  ${YN} at ${D.m} labelled rows  ·  ↑ better`,`QUALITY  ·  ${YN}  ·  ↑ better`]
    .map(s=>T(g,0,0,s,{...ttl,'text-anchor':'middle',transform:`translate(16 ${(Y0+Y1)/2}) rotate(-90)`}))
    .reduce((keep,t)=>{if(!keep&&t.getComputedTextLength()<=Y1-Y0)return t;t.remove();return keep;},null);
  if(!yT)T(g,narrow?4:X0-40,Y0-(narrow?16:8),`QUALITY · ${YN} at ${D.m} rows · ↑ better`,{...ttl,'text-anchor':'start'});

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
    m.rings=[0,1].map(()=>S('circle',{cx:m.px,cy:m.py,r:m.r,fill:'none',stroke:m.ours?VX:INK,'stroke-width':m.ours?1.2:.8,opacity:0},layer));
    m.dot=S('circle',{cx:m.px,cy:m.py,r:animate?0:m.r,fill:m.ours?VX:PANEL,stroke:m.ours?VX:INK,'stroke-width':m.ours?0:1.4},layer);});
  const placed=[],dotBox=m=>({x:m.px-m.r-2,y:m.py-m.r-2,w:2*m.r+4,h:2*m.r+4});
  const over=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
  const cost=(bb,self)=>placed.reduce((s,p)=>s+over(p,bb),0)+M.filter(o=>o!==self).reduce((s,o)=>s+4*over(dotBox(o),bb),0)
    +(bb.x<X0+2||bb.x+bb.w>X1-2||bb.y<Y0-4||bb.y+bb.h>Y1-2?1e5:0);
  const free=(bb,self)=>!placed.some(p=>hit(p,bb))&&!M.some(o=>o!==self&&hit(dotBox(o),bb))&&bb.x>X0+2&&bb.x+bb.w<X1-2&&bb.y>Y0-4&&bb.y+bb.h<Y1-2;
  const halo={stroke:PANEL,'stroke-width':5,'paint-order':'stroke'};

  // ---- valli: dotted lines to both axes, its level carried to the right edge, its name ----
  const guides=fade(S('g',{},svg),2.1);
  S('line',{x1:V.px,y1:V.py+V.r,x2:V.px,y2:Y1,stroke:VX,'stroke-width':1,'stroke-dasharray':'3 4'},guides);
  S('line',{x1:V.px-V.r,y1:V.py,x2:X0,y2:V.py,stroke:VX,'stroke-width':1,'stroke-dasharray':'3 4'},guides);
  S('line',{x1:V.px+V.r+2,y1:V.py,x2:X1,y2:V.py,stroke:VX,'stroke-width':1.2,'stroke-dasharray':'1.5 4','stroke-linecap':'round'},guides);
  S('circle',{cx:V.px,cy:Y1,r:3,fill:VX},guides);S('circle',{cx:X0,cy:V.py,r:3,fill:VX},guides);
  const vl=fade(S('g',{},notes),2.0),big={'font-family':SANS,'font-size':narrow?20:30,'font-weight':700,fill:VX,...halo,'stroke-width':7};
  let name=T(vl,V.px-V.r-(narrow?8:14),V.py+(narrow?6:10),'valli',{...big,'text-anchor':'end'});
  if(bbox(name).x<X0+4){name.remove();name=T(vl,V.px,V.py-V.r-(narrow?8:12),'valli',{...big,'text-anchor':'middle'});}
  placed.push(bbox(name));
  placed.push({x:V.px-2,y:V.py,w:4,h:Y1-V.py},{x:V.px,y:V.py-2,w:X1-V.px,h:4});   // no label over valli's guides

  // the frontier's segments count as taken, so no label is written over the step line
  fr.forEach((m,k)=>{const x=xs(m.x),y=ys(m.y),xn=k+1<fr.length?xs(fr[k+1].x):X1;placed.push({x,y:y-3,w:xn-x,h:6});
    if(k+1<fr.length){const y2=ys(fr[k+1].y);placed.push({x:xn-3,y:y2,w:6,h:y-y2});}});

  // ---- labels of the released models: right, left, above, below or diagonal, clear of dots, labels and lines ----
  order.filter(m=>!m.ours).sort((a,b)=>b.y-a.y).forEach(m=>{
    m.lab=T(labels,0,0,m.n,{'font-family':SANS,'font-size':fs+.5,'font-weight':600,fill:LAB,opacity:animate?0:1,...halo,'stroke-width':4});
    const w=m.lab.getComputedTextLength()+4,h=fs+4,o=m.r+6,c=[[m.px+o,m.py+fs*.36,'start'],[m.px-o,m.py+fs*.36,'end'],[m.px,m.py-m.r-7,'middle'],[m.px,m.py+m.r+fs+3,'middle'],
      [m.px+m.r+3,m.py-m.r-5,'start'],[m.px-m.r-3,m.py-m.r-5,'end'],[m.px+m.r+3,m.py+m.r+fs+1,'start'],[m.px-m.r-3,m.py+m.r+fs+1,'end']];
    const boxOf=([x,y,a])=>({x:a==='start'?x:a==='end'?x-w:x-w/2,y:y-fs,w,h});
    // the first free place; if none is, the one that covers the least of the dots, labels and lines around it
    let pick=c.find(cand=>free(boxOf(cand),m));
    if(!pick)pick=c.reduce((b,cand)=>cost(boxOf(cand),m)<cost(boxOf(b),m)?cand:b);
    placed.push(boxOf(pick));
    m.lab.setAttribute('x',pick[0]);m.lab.setAttribute('y',pick[1]);m.lab.setAttribute('text-anchor',pick[2]);});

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
