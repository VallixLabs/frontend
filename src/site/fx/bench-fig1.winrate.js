// BACKUP, not imported: the landing chart as it rendered the valli team's first hero (head-to-head win rate at 50
// labelled rows against build compute; loadHero() in herodata.winrate.ts, data/benchmarks/v2/hero/). The live chart is
// bench-fig1.js (Elo, data/benchmarks/v2/hero_v2/).
// Fig. 01: head-to-head win rate against the compute it took to build each model: the valli team's hero figure
// (valli benchmarks/raw/hero/hero_pareto.png), drawn in the design's chart language (benchmarkfig1.html), laid out
// to fill its container. The numbers are opt.data (loadHero() in ../herodata.ts, data/benchmarks/v2/hero/):
// y = win rate at 50 labelled rows against the other in-context tabular foundation models, x = H100-equivalent
// GPU-hours to build the model, as published or estimated from parameters × training tables (hero/SOURCES.source.md).
// The SVG is drawn in CSS pixels at the host's size, so text stays a readable size; it is redrawn (without the intro
// animation) when the host is resized. Earlier versions, kept and not imported: bench-fig1.v1.js (valli 1.0's first
// benchmark) and bench-fig1.v0.js.
export function drawFig1(host, opt = {}) {

const NS='http://www.w3.org/2000/svg';
const INK='#141414',VX='#2e5c36',MID='#6d6a64',TICK='#3e3c38',LAB='#3e3c38',RULE='#dedbd4',PANEL='#f8f7f4',STEP='#8f8b84';
const MONO='"IBM Plex Mono", ui-monospace, Menlo, monospace',SANS='"Source Sans 3", Arial, sans-serif';
function S(t,a={},p){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
function T(p,x,y,s,a={}){const e=S('text',Object.assign({x,y,'font-family':MONO,'font-size':12,fill:MID},a),p);e.textContent=s;return e;}
const eo=t=>{t=Math.max(0,Math.min(1,t));return 1-Math.pow(1-t,3);};
const back=t=>{t=Math.max(0,Math.min(1,t));const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};
const fmtN=v=>Math.round(v).toLocaleString('en-US');
const pts=v=>(v*100).toFixed(1);                  // a win rate (0 to 1) in percentage points, one decimal

/* data: {m, field (models in the comparison, valli included), tables, setupMin, setupRows, notYet,
   models: [{n, ours, wr, wrLo, wrHi (win rate and 95% interval), dLo, dHi (valli's lead over it, 95% interval),
   h, hLo, hHi (H100-equivalent GPU-hours to build), how, estimated}]} */
const D=opt.data,DATA=D.models,NOTHERS=D.field-1;

const svg=S('svg',{role:'img','aria-label':`Scatter: head-to-head win rate at ${D.m} labelled rows against the compute it took to build each model, for valli and ${DATA.length-1} released in-context tabular foundation models.`});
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

function build(){
  svg.innerHTML='';fades=[];
  const W=Math.max(320,host.clientWidth),H=Math.max(200,host.clientHeight),narrow=W<760;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const fs=narrow?10.5:13;                                   // tick and model-label size, px
  M=DATA.map(m=>({...m}));
  const V=M.find(m=>m.ours),rel=M.filter(m=>!m.ours),B=rel.reduce((a,b)=>b.wr>a.wr?b:a);
  const tb=D.tables;

  // ---- footnote, bottom-up: what y and x are, and what valli's set-up uses that the others do not see ----
  const X0=narrow?40:72,Y0=narrow?30:22,X1=W-(narrow?10:16);
  const fa={'font-family':SANS,'font-size':narrow?10:11,fill:MID},flh=narrow?12.5:14;
  const pub=[...new Set(M.filter(m=>m.how==='reported').map(m=>m.n.replace(/ [SML]$/,'')))];
  const asym=`valli’s set-up also uses up to ${fmtN(D.setupRows)} labelled rows of each table (set aside, never scored), which the other models do not see.`;
  const paras=narrow?[asym]:[
    ...(H>=380?[`Win rate: share of head-to-head comparisons won against the ${NOTHERS} other in-context tabular foundation models, on the same held-out rows of ${tb.total} real-world tables (TabArena, real scientific, real business; each counts one third), ${D.m} labelled rows per table.`]:[]),
    `Compute: as published (${pub.join(', ')}), otherwise estimated from parameters × training tables. ${asym}`+(W>=1280&&D.notYet.length?` Not yet on our benchmark: ${D.notYet.join(', ')}.`:''),
  ];
  const lines=paras.flatMap(s=>wrap(s,(narrow?W-8:X1)-(narrow?8:X0),fa));
  const footH=lines.length*flh+(narrow?6:10);
  const Y1=H-footH-(narrow?34:46);
  lines.forEach((s,k)=>T(svg,narrow?8:X0,H-footH+(narrow?4:8)+(k+1)*flh-3,s,fa));

  // ---- scales: x log GPU-hours, y win rate ----
  const hs=M.map(m=>Math.log10(m.h)),LH0=Math.min(...hs)-.32,LH1=Math.max(...hs)+.22;
  const ws=M.map(m=>m.wr),P0=Math.floor(Math.min(...ws)*20)/20-.03,P1=Math.ceil(Math.max(...ws)*20)/20+.04;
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
  // y: every 10%
  for(let p=Math.ceil(P0*10-1e-9)/10;p<=P1+1e-9;p=Math.round(p*10+1)/10){const y=ys(p);S('line',{x1:X0,y1:y,x2:X1,y2:y,stroke:RULE,'stroke-width':1},g);
    T(g,X0-10,y+4.5,`${Math.round(p*100)}%`,{'text-anchor':'end','font-size':fs,'font-weight':600,fill:TICK});}
  S('path',{d:`M${X0} ${Y0} V${Y1} H${X1}`,stroke:MID,'stroke-width':1.2,fill:'none'},g);
  const ttl={'font-family':SANS,'font-weight':700,'font-size':narrow?9.5:11.5,'letter-spacing':narrow?1:1.4,fill:INK};
  T(g,(X0+X1)/2,Y1+(narrow?30:40),narrow?'COMPUTE TO BUILD · H100-hours, log · ← cheaper':'COMPUTE TO BUILD THE MODEL  ·  H100-equivalent GPU-hours, log scale  ·  ← cheaper',{...ttl,'text-anchor':'middle'});
  // y title: rotated beside the axis, shortened if the plot is too short for it, or above the plot on phones
  const yT=narrow?null:[`HEAD-TO-HEAD WIN RATE AT ${D.m} LABELLED ROWS  ·  ↑ better`,`WIN RATE AT ${D.m} ROWS  ·  ↑ better`]
    .map(s=>T(g,0,0,s,{...ttl,'text-anchor':'middle',transform:`translate(16 ${(Y0+Y1)/2}) rotate(-90)`}))
    .reduce((keep,t)=>{if(!keep&&t.getComputedTextLength()<=Y1-Y0)return t;t.remove();return keep;},null);
  if(!yT)T(g,narrow?4:X0-40,Y0-(narrow?16:8),`WIN RATE · ${D.m} LABELLED ROWS · ↑ better`,{...ttl,'text-anchor':'start'});

  // ---- the released models' frontier: the best win rate reached for at most a given compute ----
  const fr=[];let top=-1;rel.slice().sort((a,b)=>a.h-b.h).forEach(m=>{if(m.wr>top){fr.push(m);top=m.wr;}});
  let d=`M${xs(fr[0].h).toFixed(1)} ${ys(fr[0].wr).toFixed(1)}`;
  for(let k=1;k<fr.length;k++)d+=`H${xs(fr[k].h).toFixed(1)}V${ys(fr[k].wr).toFixed(1)}`;
  d+=`H${X1}`;
  fade(S('path',{d:d+`V${Y1}H${xs(fr[0].h).toFixed(1)}Z`,fill:INK,'fill-opacity':.045},g),1.0);
  step=S('path',{d,fill:'none',stroke:STEP,'stroke-width':1.6,'stroke-linejoin':'round'},g);
  stepLen=step.getTotalLength();if(animate){step.style.strokeDasharray=`${stepLen} ${stepLen}`;step.style.strokeDashoffset=stepLen;}

  // ---- dots ----
  const R=narrow?5:7,RV=narrow?7:10;
  const layer=S('g',{},svg),labels=S('g',{},svg),notes=S('g',{},svg);
  order=[...M].sort((a,b)=>(a.ours?1:0)-(b.ours?1:0));
  order.forEach((m,i)=>{m.x=xs(m.h);m.y=ys(m.wr);m.r=m.ours?RV:R;m.i=i;m.period=m.ours?1.4:2.6;
    m.rings=[0,1].map(()=>S('circle',{cx:m.x,cy:m.y,r:m.r,fill:'none',stroke:m.ours?VX:INK,'stroke-width':m.ours?1.2:.8,opacity:0},layer));
    m.dot=S('circle',{cx:m.x,cy:m.y,r:animate?0:m.r,fill:m.ours?VX:PANEL,stroke:m.ours?VX:INK,'stroke-width':m.ours?0:1.4},layer);});
  const placed=[],dotBox=m=>({x:m.x-m.r-2,y:m.y-m.r-2,w:2*m.r+4,h:2*m.r+4});
  const over=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
  const cost=(bb,self)=>placed.reduce((s,p)=>s+over(p,bb),0)+M.filter(o=>o!==self).reduce((s,o)=>s+4*over(dotBox(o),bb),0)
    +(bb.x<X0+2||bb.x+bb.w>X1-2||bb.y<Y0-4||bb.y+bb.h>Y1-2?1e5:0);
  const free=(bb,self)=>!placed.some(p=>hit(p,bb))&&!M.some(o=>o!==self&&hit(dotBox(o),bb))&&bb.x>X0+2&&bb.x+bb.w<X1-2&&bb.y>Y0-4&&bb.y+bb.h<Y1-2;
  const halo={stroke:PANEL,'stroke-width':5,'paint-order':'stroke'};

  // ---- valli: guides to both axes, its level carried to the right edge, its name and build note ----
  const guides=fade(S('g',{},svg),2.1);
  S('line',{x1:V.x,y1:V.y+V.r,x2:V.x,y2:Y1,stroke:VX,'stroke-width':1,'stroke-dasharray':'3 4'},guides);
  S('line',{x1:V.x-V.r,y1:V.y,x2:X0,y2:V.y,stroke:VX,'stroke-width':1,'stroke-dasharray':'3 4'},guides);
  S('line',{x1:V.x+V.r+2,y1:V.y,x2:X1,y2:V.y,stroke:VX,'stroke-width':1.2,'stroke-dasharray':'1.5 4','stroke-linecap':'round'},guides);
  S('circle',{cx:V.x,cy:Y1,r:3,fill:VX},guides);S('circle',{cx:X0,cy:V.y,r:3,fill:VX},guides);
  const vl=fade(S('g',{},notes),2.0),big={'font-family':SANS,'font-size':narrow?20:30,'font-weight':700,fill:VX,...halo,'stroke-width':7};
  let name=T(vl,V.x-V.r-(narrow?8:14),V.y+(narrow?6:10),'valli',{...big,'text-anchor':'end'});
  if(bbox(name).x<X0+4){name.remove();name=T(vl,V.x,V.y-V.r-(narrow?8:12),'valli',{...big,'text-anchor':'middle'});}
  placed.push(bbox(name));
  if(!narrow){   // the build note, above valli's level line: one line if it fits, else two
    const na={'font-size':12.5,'font-weight':600,fill:INK,...halo},nx=V.x+V.r+14;
    const one=[`${fmtN(V.h)} H100-hours to build  ·  ${D.setupMin} GPU-minutes set-up per company`],two=[`${fmtN(V.h)} H100-hours to build`,`+ ${D.setupMin} GPU-minutes set-up per company`];
    for(const ls of [one,two]){const els=ls.map((s,k)=>T(vl,nx,V.y-10-(ls.length-1-k)*17,s,na)),bs=els.map(e=>bbox(e));
      if(bs.every(b=>b.x+b.w<X1-4&&b.y>Y0-6&&!placed.some(p=>hit(p,b)))){placed.push(...bs);break;}els.forEach(e=>e.remove());}
  }

  // ---- valli's lead over the best released model: an arrow between the two levels near the right edge ----
  const diff=V.wr-B.wr,ratio=B.h/V.h;
  const ax=X1-(narrow?12:22),ya=V.y,yb=ys(B.wr),gap=yb-ya;
  const lead=fade(S('g',{},notes),2.4);
  if(gap>16){
    S('line',{x1:ax,y1:ya+4,x2:ax,y2:yb-4,stroke:INK,'stroke-width':1.2},lead);
    S('path',{d:`M${ax-4} ${ya+9}L${ax} ${ya+3}L${ax+4} ${ya+9}M${ax-4} ${yb-9}L${ax} ${yb-3}L${ax+4} ${yb-9}`,fill:'none',stroke:INK,'stroke-width':1.2},lead);
    const la={'font-family':SANS,'font-size':narrow?11:14.5,'font-weight':600,fill:INK,'text-anchor':'end',...halo},lh=narrow?13:18;
    const rtxt=ratio>=1.5?`built with 1/${Math.round(ratio)} of its compute`:ratio<1?`with ${(1/ratio).toFixed(1)}× its compute`:'with about the same compute';
    const opts=[[`+${pts(diff)} points over ${B.n},`,rtxt],[`+${pts(diff)} points over ${B.n}`]];
    for(const ls of opts){if(gap<ls.length*lh+8)continue;
      const y0=(ya+yb)/2-(ls.length*lh)/2+lh*.78,els=ls.map((s,k)=>T(lead,ax-10,y0+k*lh,s,la)),bs=els.map(e=>bbox(e));
      if(bs.every(b=>b.x>X0+4&&!placed.some(p=>hit(p,b))&&!M.some(o=>hit(dotBox(o),b)))){placed.push(...bs);break;}els.forEach(e=>e.remove());}
    placed.push({x:ax-6,y:ya,w:12,h:gap});
    const hz=S('rect',{x:ax-14,y:ya,width:28,height:gap,fill:'transparent',style:'cursor:help'},svg);
    hz.addEventListener('mousemove',()=>show(ax,ya+gap/2,`<b>valli − ${B.n}</b><br>+${pts(diff)} points of win rate<br>95% interval +${pts(B.dLo)} to +${pts(B.dHi)} (paired)<br>${B.n}: ${fmtN(B.h)} H100-hours to build, valli ${fmtN(V.h)}`));
    hz.addEventListener('mouseleave',hide);
  }

  // ---- the frontier's caption, in its fill where no dot or label is ----
  if(!narrow){const ca={'font-family':SANS,'font-size':14,fill:MID,'text-anchor':'middle'},cx0=xs(Math.sqrt(B.h*Math.pow(10,LH1)));
    for(const yv of [B.wr-.12,B.wr-.2,B.wr-.07]){const cy=ys(yv);if(cy>Y1-30)continue;
      const els=[T(notes,cx0,cy,'what released models reach',ca),T(notes,cx0,cy+18,'for a given compute',ca)],bs=els.map(e=>bbox(e));
      if(bs.every(b=>free(b))){placed.push(...bs);els.forEach(e=>fade(e,1.6,.9));break;}els.forEach(e=>e.remove());}}

  // the frontier's segments count as taken, so no label is written over the step line
  fr.forEach((m,k)=>{const x=xs(m.h),y=ys(m.wr),xn=k+1<fr.length?xs(fr[k+1].h):X1;placed.push({x,y:y-3,w:xn-x,h:6});
    if(k+1<fr.length){const y2=ys(fr[k+1].wr);placed.push({x:xn-3,y:y2,w:6,h:y-y2});}});

  // ---- labels of the released models: right, left, above, below or diagonal, clear of dots, labels and notes ----
  order.filter(m=>!m.ours).sort((a,b)=>b.wr-a.wr).forEach(m=>{
    m.lab=T(labels,0,0,m.n,{'font-family':SANS,'font-size':fs+.5,'font-weight':600,fill:LAB,opacity:animate?0:1,...halo,'stroke-width':4});
    const w=m.lab.getComputedTextLength()+4,h=fs+4,o=m.r+6,c=[[m.x+o,m.y+fs*.36,'start'],[m.x-o,m.y+fs*.36,'end'],[m.x,m.y-m.r-7,'middle'],[m.x,m.y+m.r+fs+3,'middle'],
      [m.x+m.r+3,m.y-m.r-5,'start'],[m.x-m.r-3,m.y-m.r-5,'end'],[m.x+m.r+3,m.y+m.r+fs+1,'start'],[m.x-m.r-3,m.y+m.r+fs+1,'end']];
    const boxOf=([x,y,a])=>({x:a==='start'?x:a==='end'?x-w:x-w/2,y:y-fs,w,h});
    // the first free place; if none is, the one that covers the least of the dots, labels and lines around it
    let pick=c.find(cand=>free(boxOf(cand),m));
    if(!pick)pick=c.reduce((b,cand)=>cost(boxOf(cand),m)<cost(boxOf(b),m)?cand:b);
    placed.push(boxOf(pick));
    m.lab.setAttribute('x',pick[0]);m.lab.setAttribute('y',pick[1]);m.lab.setAttribute('text-anchor',pick[2]);});

  // ---- hover ----
  const comp=m=>m.ours?`${fmtN(m.h)} H100-equivalent GPU-hours to build (our logs)<br>+ ${D.setupMin} GPU-minutes set-up per company`
    :m.estimated?`≈${fmtN(m.h)} H100-equivalent GPU-hours to build<br>estimated from parameters × training tables: ${fmtN(m.hLo)}–${fmtN(m.hHi)}`
    :`${fmtN(m.h)} H100-equivalent GPU-hours to build, as published`;
  order.forEach(m=>{const hz=S('circle',{cx:m.x,cy:m.y,r:Math.max(m.r,10)+4,fill:'transparent',style:'cursor:pointer'},svg);
    hz.addEventListener('mousemove',()=>show(m.x,m.y-m.r,`<b>${m.n}</b><br>wins ${pts(m.wr)}% of head-to-head comparisons at ${D.m} rows<br>95% interval ${pts(m.wrLo)}–${pts(m.wrHi)}%`+
      (m.ours?`<br>${comp(m)}<br><span style="color:#aaa69e">its set-up also uses up to ${fmtN(D.setupRows)} labelled rows per table,<br>set aside and never scored</span>`
        :`<br>valli ahead by ${pts(m.dLo)} to ${pts(m.dHi)} points (95%, paired)<br>${comp(m)}`)));
    hz.addEventListener('mouseleave',hide);});
  lastW=W;lastH=H;
}
function show(x,y,html){tip.innerHTML=html;
  const ctm=svg.getScreenCTM(),hr=host.getBoundingClientRect(),pt=svg.createSVGPoint();pt.x=x;pt.y=y;const q=pt.matrixTransform(ctm);
  tip.style.left=(q.x-hr.left)+'px';tip.style.top=(q.y-hr.top)+'px';tip.style.opacity=1;}
function hide(){tip.style.opacity=0;}

/* animation: dots pop in, the frontier draws itself, notes fade in, every dot keeps a slow pulse */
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
