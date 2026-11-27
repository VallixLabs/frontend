// BACKUP, not imported: the Benchmarks page as it rendered valli 1.0's first published benchmark (valli @ 300e323,
// data/benchmarks/v1/*.csv via benchdata.v1.ts): four slides, Leaderboard / Every setting / Loss / Choices. The live
// page is benchmarks.js (data/benchmarks/v2/, valli @ deddeca, benchmarks/raw/).
// The Benchmarks page's content, from the design's benchmarks.js (Benchmarks.dc.html): styles scoped under .vxb.
// The design's layout (slides that swap in place, one sticky control bar per slide; the page draws the tabs and
// calls show()), styling and figure types; the numbers are valli 1.0's published benchmark
// (data/benchmarks/v1/*.csv, parsed by ../benchdata.ts): the leaderboard of each cell, valli's place in all 48, its
// loss against the best released model and against Kumo-small, and the model it chose per table. The design's
// Accuracy and Calibration slides draw every model's error and calibration curves, which that benchmark does not
// publish (only valli's place by accuracy and by calibration, in "Every setting"), so the four slides are these four.
// The section as it rendered the previous benchmark (before valli 1.0) is kept, not imported, in benchmarks.v0.js.
const CSS = `.vxb{
  color-scheme:light;box-sizing:border-box;
  padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);
  --paper:#f4f3f0;--panel:#f8f7f4;--ink:#141414;--mid:#6d6a64;--faint:#aaa69e;--rule:#dedbd4;
  --mono:"IBM Plex Mono",ui-monospace,Menlo,Consolas,monospace;
  --sans:"Source Sans 3","Helvetica Neue",Arial,sans-serif;
  --serif:"Source Serif 4",Georgia,serif;
}
.vxb *,.vxb *::before,.vxb *::after{box-sizing:inherit}
.vxb{margin:0;background:var(--paper);color:var(--ink);font-family:var(--sans);-webkit-font-smoothing:antialiased}
.vxb .mono{font-family:'Source Sans 3',system-ui,sans-serif;font-weight:600;font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--mid)}
.vxb .wrap{max-width:1300px;margin:0 auto;padding:0 28px}
.vxb nav{display:flex;align-items:center;justify-content:space-between;padding:16px 0 8px;gap:16px}
.vxb nav .links{display:flex;gap:26px;font-size:14px}
.vxb nav .links .on{border-bottom:1px solid var(--ink)}
@media(max-width:820px){.vxb nav .links{display:none}
}
.vxb .logo{font-family:var(--serif);font-style:italic;font-weight:600;font-size:22px}
.vxb .logo small{font-family:var(--mono);font-style:normal;font-size:9px;letter-spacing:.14em;font-weight:500;margin-left:4px;vertical-align:2px}
.vxb .pill{display:inline-flex;align-items:center;gap:10px;border-radius:99px;padding:8px 15px;font-size:14px;border:1px solid var(--rule);background:#fbfaf8;color:var(--ink);text-decoration:none}
.vxb .ph{padding:56px 0 0;max-width:860px}
.vxb .ph h1{font-weight:500;font-size:clamp(38px,5vw,60px);line-height:1.06;letter-spacing:-.028em;margin:10px 0 16px}
.vxb .ph p{font-size:17.5px;line-height:1.6;color:var(--mid);margin:0 0 18px;max-width:700px}
.vxb .links2{display:flex;gap:10px;flex-wrap:wrap}
.vxb .bp{display:block;margin-top:40px}
@media(max-width:1100px){.vxb .bp{grid-template-columns:1fr}
.vxb .toc{display:none}
}
.vxb .toc{position:sticky;top:calc(env(safe-area-inset-top,0px) + 24px);align-self:start}
.vxb .toc a{display:block;color:var(--mid);text-decoration:none;font-family:var(--mono);font-size:11px;letter-spacing:.05em;padding:7px 0 7px 12px;border-left:1px solid var(--rule)}
.vxb .toc a:hover,.vxb .toc a.on{color:var(--ink);border-left-color:var(--ink)}
.vxb .toc a b{font-weight:500;color:var(--faint);margin-right:8px}
.vxb section.sec{margin-bottom:84px}
.vxb .sh{border-top:1px solid var(--ink);padding-top:12px;margin-bottom:22px}
.vxb .sh .n{font-family:var(--mono);font-size:10.5px;letter-spacing:.14em;color:var(--mid)}
.vxb .sh h2{font-weight:500;font-size:30px;letter-spacing:-.018em;margin:6px 0 6px}
.vxb .sh p{color:var(--mid);font-size:16px;line-height:1.55;margin:0;max-width:760px}
.vxb .card{border:1px solid var(--rule);background:var(--panel);margin-bottom:22px}
.vxb .chd,.vxb .cft{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;padding:12px 18px}
.vxb .chd{border-bottom:1px solid var(--rule)}
.vxb .cft{border-top:1px solid var(--rule)}
.vxb .cb{padding:20px 22px 8px}
.vxb .ttl{font-size:21px;font-weight:500;letter-spacing:-.01em;margin:0 0 10px}
.vxb .key{font-family:var(--mono);font-size:11.5px;color:var(--ink);display:flex;gap:26px;flex-wrap:wrap;align-items:center;margin:0 0 6px}
.vxb .key span{display:inline-flex;align-items:center;gap:8px}
.vxb .key svg{width:auto;height:auto;display:inline-block;flex:none;overflow:visible}
.vxb .note{font-family:var(--mono);font-size:9.5px;letter-spacing:.03em;color:var(--faint);line-height:1.6;max-width:820px}
.vxb .ctrls{display:flex;gap:20px;flex-wrap:wrap;align-items:center}
.vxb .seg{display:inline-flex;gap:3px;flex-wrap:wrap;align-items:center}
.vxb .seg .lab{font-family:'Source Sans 3',system-ui,sans-serif;font-weight:600;font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--faint);margin-right:6px}
.vxb .seg button{font-family:var(--mono);font-size:11px;letter-spacing:.04em;background:none;border:1px solid transparent;color:var(--mid);padding:4px 9px;cursor:pointer;border-radius:2px}
.vxb .seg button:hover{color:var(--ink)}
.vxb .seg button[aria-pressed="true"]{border-color:var(--rule);background:var(--paper);color:var(--ink)}
.vxb .pw{position:relative}
.vxb svg{display:block;width:100%;height:auto;overflow:visible}
.vxb .tip{position:absolute;pointer-events:none;background:var(--ink);color:#f4f2ee;font-family:var(--mono);font-size:11px;line-height:1.55;
  padding:8px 11px;border-radius:2px;white-space:nowrap;opacity:0;transform:translate(-50%,-100%);margin-top:-14px;transition:opacity .12s;z-index:5}
.vxb .quad{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
.vxb .quad > div{border-right:1px solid var(--rule)}
.vxb .quad > div:last-child{border-right:0}
@media(max-width:900px){.vxb .quad{grid-template-columns:1fr 1fr}
.vxb .quad > div:nth-child(2){border-right:0}
.vxb .quad > div:nth-child(-n+2){border-bottom:1px solid var(--rule)}
}
.vxb .qh{font-family:'Source Sans 3',system-ui,sans-serif;font-weight:600;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink);padding:12px 14px 0}
.vxb .tw{overflow-x:auto}
.vxb table.t{border-collapse:collapse;width:100%;font-size:14px;min-width:760px}
.vxb table.t th{font-family:'Source Sans 3',system-ui,sans-serif;font-weight:600;font-size:9.5px;letter-spacing:.11em;text-transform:uppercase;color:var(--mid);font-weight:500;text-align:right;padding:11px 12px;border-bottom:1px solid var(--ink);white-space:nowrap;cursor:pointer;user-select:none;background:var(--panel)}
.vxb table.t th.l,.vxb table.t td.l{text-align:left}
.vxb table.t th.c,.vxb table.t td.c{text-align:center}
.vxb table.t th.sorted{color:var(--ink)}
.vxb table.t th.sorted::after{content:" ↓"}
.vxb table.t th.grp{border-bottom:1px solid var(--rule);text-align:center;cursor:default;color:var(--faint);padding-bottom:6px}
.vxb table.t td{padding:0 12px;border-bottom:1px solid var(--rule);text-align:right;height:35px;white-space:nowrap;font-family:var(--mono);font-size:12px}
.vxb table.t td.nm{font-family:var(--sans);font-size:14.5px}
.vxb table.t td.nm small{font-family:var(--mono);font-size:9.5px;color:var(--mid);margin-left:8px;letter-spacing:.03em}
.vxb table.t td.rk{color:var(--faint);font-size:11px;width:40px;text-align:left}
.vxb table.t td.sub{color:var(--mid)}
.vxb table.t td .k{font-size:9px;color:var(--faint);margin-left:6px;letter-spacing:.04em}
.vxb table.t td.h span{display:inline-flex;justify-content:center;align-items:center;min-width:48px;height:25px;padding:0 6px}
.vxb table.t tr.ours td{border-bottom-color:var(--ink);font-weight:600}
.vxb table.t tr.ours td.nm::before{content:"";display:inline-block;width:8px;height:8px;background:var(--ink);border-radius:50%;margin-right:9px;vertical-align:1px}
.vxb table.t tr.vsep td{border-top:1px solid var(--ink)}
.vxb table.t .best{background:var(--ink);color:#f4f2ee;padding:3px 7px}
.vxb table.t .ci{color:var(--faint);font-size:10px;margin-left:4px}
.vxb table.t tbody tr{transition:opacity .35s}
.vxb .tfoot{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:11px 18px;border-top:1px solid var(--rule)}
.vxb .lkey{display:flex;gap:6px;align-items:center;font-family:var(--mono);font-size:9.5px;color:var(--mid);letter-spacing:.06em}
.vxb .lkey i{display:inline-block;width:20px;height:12px}
.vxb .btn{font-family:'Source Sans 3',system-ui,sans-serif;font-weight:600;font-size:10px;letter-spacing:.14em;text-transform:uppercase;background:none;border:1px solid var(--rule);color:var(--mid);padding:5px 11px;cursor:pointer;border-radius:2px}
.vxb .btn:hover{color:var(--ink)}
.vxb .pop{transform:scale(0);transform-box:fill-box;transform-origin:center;transition:transform .6s cubic-bezier(.34,1.56,.64,1)}
.vxb .go .pop{transform:scale(1)}
.vxb .fade{opacity:0;transition:opacity .6s ease}
.vxb .go .fade{opacity:1}
.vxb .pulse{transform-box:fill-box;transform-origin:center;animation:vxbpulse 1.8s ease-out infinite;opacity:0}
@keyframes vxbpulse{0%{transform:scale(1);opacity:.45}100%{transform:scale(2.2);opacity:0}}
@media (prefers-reduced-motion: reduce){.vxb .pop,.vxb .fade{transition:none}
.vxb .pulse{animation:none}
}
.vxb .end{height:110px}
.vxb{background:transparent}
.vxb .toc{top:88px}
.vxb section.sec{scroll-margin-top:84px}
.vxb .bp{margin-top:8px}
.vxb main{min-width:0}
.vxb .card{min-width:0;overflow:hidden}
@media(max-width:1100px){.vxb .bp{grid-template-columns:minmax(0,1fr)}}

.vxb .ctrls{display:flex;gap:14px 28px;flex-wrap:wrap;align-items:center;margin:0 0 16px}
.vxb .seg{display:inline-flex;gap:6px;flex-wrap:wrap;align-items:center}
.vxb .seg .lab{font-family:'Source Sans 3',system-ui,sans-serif;font-weight:600;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--mid);margin-right:4px}
.vxb .seg button{font-family:'Source Sans 3',system-ui,sans-serif;font-size:14px;font-weight:500;letter-spacing:0;color:#141414;background:#f6f5f2;border:1px solid #d6d4ce;border-radius:999px;padding:7px 15px;cursor:pointer;transition:border-color .2s,color .2s,background .2s}
.vxb .seg button:hover{border-color:#2e5c36;color:#2e5c36}
.vxb .seg button[aria-pressed="true"]{background:#141414;border-color:#141414;color:#f6f5f2}
.vxb .seg button[aria-pressed="true"]:hover{background:#2e5c36;border-color:#2e5c36;color:#f6f5f2}
.vxb .chd .ctrls{margin:0}
.vxb .desc{font-size:14.5px;color:var(--mid)}
.vxb ul.stars{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px;font-size:13px;color:var(--mid);flex:1 1 320px}
.vxb ul.stars li::before{content:"* ";color:#2e5c36;font-weight:600}
.vxb .cft{align-items:flex-start}
.vxb table.t tr.ours td{color:#2e5c36;border-bottom-color:#2e5c36}
.vxb table.t tr.ours td.nm::before{background:#2e5c36}
.vxb table.t tr.ours{background:rgba(46,92,54,.06)}
.vxb .seg button{white-space:nowrap}
.vxb .cft .key{display:flex;flex-wrap:wrap;gap:8px 22px;align-items:center;font-family:'Source Sans 3',system-ui,sans-serif;font-size:13.5px;color:#141414;flex:1 1 300px}
.vxb .cft .key span{display:inline-flex;align-items:center;gap:8px;white-space:nowrap}
.vxb table.t tr.ours .best{background:#2e5c36;color:#f6f5f2}
.vxb #leaderboard .sh{border-top:0;padding-top:0}
.vxb .bp{margin-top:8px}
.vxb .illus{font-family:'Source Sans 3',system-ui,sans-serif;font-weight:600;font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:#f4f2ee;background:#a2553f;padding:3px 8px;white-space:nowrap}
.vxb .illus-banner{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap;margin:0 0 28px;padding:14px 18px;border:1px solid #a2553f;background:rgba(162,85,63,.07);font-size:15px;line-height:1.5;color:var(--ink)}
`;
const CSS_MORE = `
.vxb .tfoot .lkey{flex:1 1 100%}
.vxb .quad.q3{grid-template-columns:repeat(3,minmax(0,1fr))}
@media(max-width:900px){.vxb .quad.q3{grid-template-columns:1fr}.vxb .quad.q3 > div{border-right:0;border-bottom:1px solid var(--rule)}}
.vxb table.t td.na{color:var(--faint)}
/* phones: the tables scroll sideways under a fixed rank + model column; a hint says so when they overflow */
.vxb .swipe{display:none;font-family:'Source Sans 3',system-ui,sans-serif;font-weight:600;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--mid);padding:9px 14px;border-top:1px solid var(--rule)}
.vxb .tw.ovf + .swipe{display:block}
@media(max-width:900px){.vxb table.t{min-width:0}}   /* tablets: let the columns size to their content first */
@media(max-width:760px){
.vxb .cb{padding:14px 10px 6px}
.vxb .chd,.vxb .cft,.vxb .tfoot{padding-left:14px;padding-right:14px}
.vxb .sh h2{font-size:26px}
.vxb table.t{min-width:100%;width:max-content}
.vxb table.t th{padding:10px 9px}
.vxb table.t td{padding:0 9px}
.vxb table.t td.rk,.vxb table.t th.l:first-child,.vxb table.t th.grp:first-child,.vxb table.t td.nm:first-child{position:sticky;left:0;z-index:1;background:var(--panel)}
.vxb table.t th.grp:not(:first-child){text-align:left}
.vxb table.t td.rk{width:34px;min-width:34px;max-width:34px;padding:0 0 0 10px}
.vxb table.t td.rk + td.nm,.vxb table.t th.l:first-child + th.l{position:sticky;left:34px;z-index:1;background:var(--panel);box-shadow:1px 0 0 var(--rule)}
.vxb table.t td.nm:first-child{box-shadow:1px 0 0 var(--rule)}
.vxb table.t td.nm{white-space:normal;min-width:112px;max-width:148px;line-height:1.25;padding-top:7px;padding-bottom:7px;font-size:14px}
.vxb table.t td.nm small{display:block;margin:2px 0 0}
.vxb table.t tr.ours td.rk,.vxb table.t tr.ours td.nm{background:#eceee9}
.vxb table.t tr.ours td.nm::before{margin-right:6px}
}
`;

const CSS_V1 = `
.vxb .kpis{display:flex;flex-wrap:wrap;gap:10px 34px;margin:0 0 22px;font-size:14.5px;color:var(--mid);line-height:1.35}
.vxb .kpis div{display:flex;flex-direction:column;max-width:200px}
.vxb .kpis b{color:#2e5c36;font-weight:600;font-size:28px;letter-spacing:-.02em;line-height:1.1}
.vxb table.t.grid{min-width:0}
.vxb table.t.grid th.c{min-width:46px}
.vxb table.t.grid td.h span{min-width:40px}
.vxb table.t.grid td.e{background:repeating-linear-gradient(45deg,transparent 0 5px,rgba(20,20,20,.035) 5px 6px)}
.vxb table.t.grid td.nm small{display:block;margin:1px 0 0;line-height:1.2}
.vxb table.t td.good{color:#2e5c36;font-weight:600}
.vxb table.t td.bad{color:#a2553f;font-weight:600}
.vxb table.t tr.sep td{border-top:1px solid var(--ink);color:var(--mid);font-family:var(--sans);font-size:12.5px;height:30px;text-align:left}
.vxb .swatch{display:inline-block;width:12px;height:12px;vertical-align:-1px}
@media(max-width:760px){.vxb .kpis{gap:10px 22px}.vxb .kpis b{font-size:23px}.vxb .kpis div{max-width:150px}
.vxb table.t.grid th,.vxb table.t.grid td{padding:0 3px}.vxb table.t.grid th.c{min-width:30px}.vxb table.t.grid td.h span{min-width:26px;padding:0 3px}
.vxb table.t.grid td.nm{min-width:96px;max-width:118px;padding-left:10px}}

/* ---- carousel (the design's): one control bar per slide, slides swap in place ---- */
.vxb [hidden]{display:none !important}
.vxb .bx-bar{position:sticky;top:64px;z-index:20;margin:0 0 30px;padding:14px 0 16px;background:rgba(246,245,242,.96);
  /* full-bleed backdrop and bottom rule drawn with shadows, so nothing widens the page */
  box-shadow:0 0 0 100vmax rgba(246,245,242,.96),0 1px 0 100vmax rgba(20,20,20,.1);clip-path:inset(0 -100vmax -1px)}
.vxb .bx-bar-in{min-height:62px;display:flex;align-items:flex-end}
.vxb .bx-ctrls{display:flex;flex-wrap:wrap;align-items:flex-end;gap:14px 34px;width:100%}
.vxb .bx-ctrls .seg{display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.vxb .bx-ctrls .seg .lab{margin:0;font-size:10.5px;color:#5d5a54}
.vxb .pills{display:flex;flex-wrap:wrap;gap:6px}
.vxb .bx-ctrls .seg button{font-size:13.5px;padding:6px 14px}
.vxb .bx-slide .sh{border-top:0;padding-top:0;margin-bottom:20px}
.vxb .bx-slide section.sec{margin-bottom:24px}
.vxb .bx-slide .sh h2{font-size:clamp(30px,3.2vw,40px);letter-spacing:-.025em;margin:0 0 8px}
/* phones: the leaderboard's options take several rows there, too much to keep pinned over the table */
@media(max-width:700px){.vxb .bx-bar{position:static;padding:10px 0 12px;margin-bottom:22px}.vxb .bx-ctrls{gap:12px 20px}.vxb .bx-ctrls .seg button{font-size:13px;padding:5px 11px}}
`;

const HTML = `<div class="bx">
  <!-- one control bar per slide (only the shown slide's is visible), sticky under the site header -->
  <div class="bx-bar"><div class="bx-bar-in">
    <div class="bx-ctrls" data-p="0" role="group" aria-label="Leaderboard options"><div class="seg" id="lbB"><span class="lab">Benchmark</span><div class="pills"></div></div><div class="seg" id="lbT"><span class="lab">Task</span><div class="pills"></div></div><div class="seg" id="lbV"><span class="lab">Show</span><div class="pills"></div></div></div>
    <div class="bx-ctrls" data-p="1" role="group" aria-label="Every setting options" hidden><div class="seg" id="gK"><span class="lab">Ranked by</span><div class="pills"></div></div></div>
    <div class="bx-ctrls" data-p="2" role="group" aria-label="Loss options" hidden><div class="seg" id="lR"><span class="lab">Compared with</span><div class="pills"></div></div><div class="seg" id="lT"><span class="lab">Task</span><div class="pills"></div></div></div>
    <div class="bx-ctrls" data-p="3" role="group" aria-label="Choices options" hidden><div class="seg" id="cV"><span class="lab">Chart</span><div class="pills"></div></div><div class="seg" id="cB"><span class="lab">Benchmark · per-table list</span><div class="pills"></div></div></div>
  </div></div>

  <!-- ========== LEADERBOARD ========== -->
  <div class="bx-slide" data-p="0">
    <section class="sec" id="leaderboard">
      <div class="sh"><h2>Leaderboard</h2><p id="lbHead"></p></div>
      <div class="kpis" id="kpis"></div>
      <div class="card">
        <div class="tw"><table class="t" id="lb"></table></div><div class="swipe">Swipe the table for more columns →</div>
        <div class="tfoot"><div class="lkey"><span>PLACE</span><i style="background:rgba(20,20,20,.82)"></i>1<i style="background:rgba(20,20,20,.42)"></i>≤3<i style="background:rgba(20,20,20,.22)"></i>≤5<i style="background:rgba(20,20,20,.1)"></i>≤10<i style="background:rgba(20,20,20,.04)"></i>≤20</div>
          <ul class="stars"><li>Place: 1 + the number of models with a lower mean rank over the tasks every model completed. Lower is better.</li><li>Mean rank: each task (one context draw and its query rows) ranks the models by log loss (classification) or CRPS divided by the target’s standard deviation (regression); the mean is over the cell’s tasks.</li><li id="t1ctx"></li><li>— = not in that cell’s field. Click any column heading to sort.</li></ul></div>
      </div>
      <div class="card">
        <div class="chd"><span class="desc">Every model over all the cells it is ranked in.</span><span class="mono" id="fctx"></span></div>
        <div class="tw"><table class="t" id="field"></table></div><div class="swipe">Swipe the table for more columns →</div>
        <div class="tfoot"><ul class="stars"><li>Mean place over the cells a model is ranked in. Models ranked in fewer cells come last: most were not run on the low-context benchmarks, so their mean is over a different set of cells and does not compare.</li><li>valli ahead = cells, among those both are ranked in, where valli has the better place.</li><li id="fairness"></li></ul><button type="button" class="btn" id="fAll"></button></div>
      </div>
    </section>
  </div>

  <!-- ========== EVERY CELL ========== -->
  <div class="bx-slide" data-p="1" hidden>
    <section class="sec" id="cells">
      <div class="sh"><h2>Every setting</h2><p id="gHead"></p></div>
      <div class="card">
        <div class="pw" id="wg"><div class="tw"><table class="t grid" id="grid"></table></div><div class="swipe">Swipe the table for more columns →</div><div class="tip"></div></div>
        <div class="tfoot"><div class="lkey"><span>VALLI’S PLACE</span><i style="background:rgba(46,92,54,.82)"></i>1<i style="background:rgba(46,92,54,.42)"></i>≤3<i style="background:rgba(46,92,54,.22)"></i>≤5<i style="background:rgba(46,92,54,.1)"></i>≤10</div>
          <ul class="stars"><li id="gnote"></li><li>Leaderboard metric: log loss or scaled CRPS. Accuracy: accuracy or R². Calibration: calibration error. Each is ranked the same way.</li><li>A hatched cell was not measured: the low-context benchmarks run at 8 to 64 rows, the others at 25 or 50 to 200. Hover a cell for its details.</li></ul></div>
      </div>
    </section>
  </div>

  <!-- ========== LOSS ========== -->
  <div class="bx-slide" data-p="2" hidden>
    <section class="sec" id="loss">
      <div class="sh"><h2>Loss against reference models</h2><p>valli’s mean loss change in each cell, against the best released model there or against plain Kumo-small, the model valli starts from. Below zero, valli’s loss is lower.</p></div>
      <div class="card">
        <div class="cb"><div class="pw" id="w2"><svg id="s2"></svg><div class="tip"></div></div></div>
        <div class="cft"><div class="key" id="lkey"></div><ul class="stars"><li>One mark per cell. Filled: the difference is significant (sign-flip test over tables, p &lt; 0.05); hollow: it is not; a cross: no test reported (one or two tables).</li><li id="mednote"></li></ul></div>
      </div>
      <div class="card">
        <div class="chd"><span class="desc">The same numbers for every cell.</span><span class="mono" id="t2ctx"></span></div>
        <div class="tw"><table class="t" id="res"></table></div><div class="swipe">Swipe the table for more columns →</div>
        <div class="tfoot"><ul class="stars"><li>vs = valli’s mean loss change against that model, in %; negative = lower loss. Green or rust = significant (p &lt; 0.05) in valli’s favour or against it.</li><li>Better on = tables where valli’s mean loss is lower than the best released model’s.</li></ul></div>
      </div>
    </section>
  </div>

  <!-- ========== CHOICES ========== -->
  <div class="bx-slide" data-p="3" hidden>
    <section class="sec" id="choices">
      <div class="sh"><h2>What valli chose</h2><p id="cHead"></p></div>
      <div class="card">
        <div class="cb"><div class="pw" id="w4"><svg id="s4"></svg><div class="tip"></div></div></div>
        <div class="cft"><ul class="stars" id="cnote"></ul></div>
      </div>
      <div class="card">
        <div class="chd"><span class="desc">The model valli chose for each table.</span><span class="mono" id="chctx"></span></div>
        <div class="tw"><table class="t" id="ch"></table></div><div class="swipe">Swipe the table for more columns →</div>
        <div class="tfoot"><ul class="stars"><li>Strength n0: the model is applied as released + n0 / (n0 + m) × (fine-tuned − released) at m labelled rows; full = the fine-tuned weights as they are.</li><li>Fine-tuning steps of the chosen model; 0 = the real-table pool model as it is.</li></ul><button type="button" class="btn" id="chAll"></button></div>
      </div>
    </section>
  </div>
</div>`;

const KINDS = [
  ['PriorFM generator', 'PriorFM generator', '#2e5c36', 'one of the generator programs PriorFM wrote after reading the table’s search rows'],
  ['soup', 'Soup', '#6f9472', 'the weights of the two best candidates averaged'],
  ['graft', 'Graft', '#a9c2ab', 'the real-table pool model trained on the two best candidates’ tables'],
  ['pool', 'Real-table pool model', '#6d6a64', 'Kumo-small fine-tuned once on about 300 real OpenML tables, every benchmark table removed'],
  ['generic', 'Generator library', '#cfccc5', 'the library of published generators, written in one grammar'],
];
const STRENGTHS = [[25, '25', '#2e5c36'], [200, '200', '#6f9472'], [1000, '1,000', '#a9c2ab'], [null, 'full', '#141414']];
const FAMILIES = [['tabarena', 'TabArena', '#141414'], ['scientific', 'Real scientific', '#2e5c36'], ['business', 'Real business', '#a2553f'], ['synthetic', 'Synthetic', '#8c8880']];

/** Draw the benchmark into `host` on slide `opt.page`; returns { show(page, dir), destroy() }. */
export function mountBenchmarks(host, data, opt = {}) {
  if (host.dataset.mounted) return host.__bx; host.dataset.mounted = '1';
  if (!document.getElementById('vxb-style')) { const st = document.createElement('style'); st.id = 'vxb-style'; st.textContent = CSS + CSS_MORE + CSS_V1; document.head.appendChild(st); }
  host.classList.add('vxb'); host.innerHTML = HTML;

/* ================= helpers ================= */
const NS='http://www.w3.org/2000/svg',GR='#2e5c36',INK='#141414',MID='#6d6a64',RULE='#dedbd4',PANEL='#f8f7f4';
const MONO='"IBM Plex Mono", ui-monospace, Menlo, monospace',SANS='"Source Sans 3", Arial, sans-serif';
function S(t,a={},p){const e=document.createElementNS(NS,t);for(const k in a)if(a[k]!=null)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
function T(p,x,y,s,a={}){const e=S('text',Object.assign({x,y,'font-family':MONO,'font-size':11.5,fill:MID},a),p);e.textContent=s;return e;}
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:NaN;
const median=a=>{if(!a.length)return NaN;const s=[...a].sort((x,y)=>x-y),k=s.length>>1;return s.length%2?s[k]:(s[k-1]+s[k])/2;};
const ord=n=>{const v=n%100;return n+((v>10&&v<14)?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'));};
const D=(el,s)=>{el.style.transitionDelay=s+'s';return el;};
const pct=(v,d=1)=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(d)+'%';
const fmtP=(p,n)=>p==null?`no test (${n} table${n===1?'':'s'})`:p<0.001?'p < 0.001':`p = ${p.toFixed(p<0.01?3:2)}`;
function drawLine(p,dur,delay){const L=p.getTotalLength();p.style.strokeDasharray=`${L} ${L}`;p.style.strokeDashoffset=L;p.style.transition=`stroke-dashoffset ${dur}s cubic-bezier(.4,0,.2,1) ${delay}s`;p.dataset.draw=1;return p;}
function go(svg){requestAnimationFrame(()=>requestAnimationFrame(()=>{svg.classList.add('go');svg.querySelectorAll('[data-draw]').forEach(p=>p.style.strokeDashoffset=0);}));}
const observers=[];
function onView(el,fn){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){fn();io.disconnect();}}),{threshold:.2});io.observe(el);observers.push(io);}
function tipFor(id){const w=document.getElementById(id),t=w.querySelector('.tip');return{on(el,h){el.addEventListener('mousemove',ev=>{const r=w.getBoundingClientRect();t.innerHTML=h;t.style.left=(ev.clientX-r.left)+'px';t.style.top=(ev.clientY-r.top)+'px';t.style.opacity=1;});el.addEventListener('mouseleave',()=>t.style.opacity=0);}};}
function seg(id,opts,cur,cb){const el=document.getElementById(id),box=el.querySelector('.pills')||el;el.querySelectorAll('button').forEach(b=>b.remove());opts.forEach(([v,l])=>{const b=document.createElement('button');b.type='button';b.textContent=l;b.setAttribute('aria-pressed',v===cur?'true':'false');
  b.onclick=()=>{el.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed','true');cb(v);};box.appendChild(b);});}
function lazy(id,build){let seen=false;build(false);onView(document.getElementById(id),()=>{seen=true;build(true);});return()=>build(seen);}
function markOverflow(){host.querySelectorAll('.tw').forEach(w=>w.classList.toggle('ovf',w.scrollWidth>w.clientWidth+2));}
function fadeRows(tb){[...tb.querySelectorAll('tbody tr')].forEach((r,i)=>{r.style.opacity=0;setTimeout(()=>r.style.opacity=1,12*i);});}
const logX=(ms,X0,X1)=>m=>ms.length<2?(X0+X1)/2:X0+(Math.log10(m)-Math.log10(ms[0]))/(Math.log10(ms[ms.length-1])-Math.log10(ms[0]))*(X1-X0);

/* ================= data access ================= */
const OURS='kumo_small_pst1',BASE='kumo_tabular_small';
const BENCH=data.benches,M=data.models,CELLS=Object.values(data.cells),NC=CELLS.length;
const name=id=>(M[id]&&M[id].n)||id;
const BL=k=>BENCH.find(b=>b.k===k).l;
const FAM=k=>BENCH.find(b=>b.k===k).family;
const msOf=b=>BENCH.find(x=>x.k===b).ms;
const ALL_MS=[...new Set(CELLS.map(c=>c.m))].sort((a,b)=>a-b);
const cell=(b,t,m)=>data.cells[`${b}|${t}|${m}`];
const row=(c,id)=>c&&c.rows.find(r=>r.id===id);
const TASK={cla:'classification',reg:'regression'};
const taskOpts=[['cla','Classification'],['reg','Regression']];
const sub=id=>id===BASE?'<small>valli’s base</small>':'';
const tablesText=cs=>{const n=[...new Set(cs.map(c=>c.res.tables))].sort((a,b)=>a-b);const s=n.length===1?n[0].toLocaleString():`${n[0]}–${n[n.length-1]}`;return `${s} table${n.length===1&&n[0]===1?'':'s'}`;};
// mean place per model over the cells it is ranked in, and how often valli is ahead of it
const FIELD=(()=>{const acc={};CELLS.forEach(c=>c.rows.forEach(r=>(acc[r.id]??=[]).push([c,r.place])));
  return Object.entries(acc).map(([id,ps])=>{const places=ps.map(p=>p[1]);let ahead=0;
    ps.forEach(([c,p])=>{const v=row(c,OURS);if(v&&v.place<p)ahead++;});
    return{id,cells:ps.length,mean:mean(places),firsts:places.filter(p=>p===1).length,top3:places.filter(p=>p<=3).length,best:Math.min(...places),ahead};});})();
const EVERY=FIELD.filter(x=>x.cells===NC).sort((a,b)=>a.mean-b.mean),FEWER=FIELD.filter(x=>x.cells<NC).sort((a,b)=>a.mean-b.mean);
const V=FIELD.find(x=>x.id===OURS),NEXT=EVERY.find(x=>x.id!==OURS);
const firstBy=k=>CELLS.filter(c=>c.res[k]===1).length;

/* ================= headline ================= */
const nRel=[...new Set(CELLS.flatMap(c=>c.rows.map(r=>r.id)))].filter(id=>id!==OURS).length;
document.getElementById('lbHead').textContent=`valli 1.0 against ${nRel} other models (every released tabular model we could run, and baselines), on ${BENCH.length} benchmarks at ${ALL_MS[0]} to ${ALL_MS[ALL_MS.length-1]} labelled rows. A cell is one benchmark, task and number of labelled rows; ${NC} in all. valli builds one model per table.`;
const better=CELLS.filter(c=>c.res.vsBase<0).length;
document.getElementById('kpis').innerHTML=[
  [`${firstBy('place')} of ${NC}`,'cells where valli places first'],
  [`${CELLS.filter(c=>c.res.place<=3).length}`,'cells in the top 3'],
  [V.mean.toFixed(2),`mean place over all ${NC} (next: ${name(NEXT.id)}, ${NEXT.mean.toFixed(2)})`],
  [`${better} of ${NC}`,'cells with lower loss than plain Kumo-small'],
].map(([b,s])=>`<div><b>${b}</b><span>${s}</span></div>`).join('');
document.getElementById('fairness').textContent='valli read only each table’s search rows (up to 1,000, a quarter of the table) and every score is on the other rows; the released models see only each task’s context rows, so valli used labelled rows they did not, as it is meant to be used.';

/* ================= leaderboard ================= */
let lbB=BENCH[0].k,lbT='cla',lbV='place',lbS='mean';
const tintR=r=>r<=1?.82:r<=3?.42:r<=5?.22:r<=10?.1:r<=20?.04:0;
function lb(anim){const ms=msOf(lbB),cells=ms.map(m=>cell(lbB,lbT,m)),tb=document.getElementById('lb'),mr=lbV==='mr';
  document.getElementById('t1ctx').textContent=`${BL(lbB)}, ${TASK[lbT]}: ${tablesText(cells)}, each split once. The number after each column heading is the size of that cell’s field.`;
  const all=[...new Set(cells.flatMap(c=>c.rows.map(r=>r.id)))];
  const rows=all.map(id=>{const rs=cells.map(c=>row(c,id)||null);const p=rs.map(r=>r?r.place:null),v=rs.map(r=>r?(mr?r.mr:r.place):null);return{id,p,v,mean:mean(v.filter(x=>x!=null)),pm:mean(p.filter(x=>x!=null))};});
  const key=x=>lbS==='mean'?x.mean:(x.v[lbS]??Infinity);rows.sort((a,b)=>key(a)-key(b)||a.pm-b.pm);
  const th=(j,l)=>`<th data-j="${j}" class="c${lbS===j?' sorted':''}">${l}</th>`;
  let h=`<thead><tr><th class="grp" colspan="2"></th><th class="grp" colspan="${ms.length+1}">${mr?'Mean rank':'Place'} · lower is better</th></tr><tr><th class="l" style="cursor:default"></th><th class="l" style="cursor:default">Model</th>`+
    ms.map((m,j)=>th(j,`${m.toLocaleString()} rows <span style="color:var(--faint)">/ ${cells[j].field}</span>`)).join('')+th('mean','Mean')+'</tr></thead><tbody>';
  const cellH=(v,p,ours)=>{if(v==null||isNaN(v))return'<td class="h c na">—</td>';const a=tintR(p);const s=mr?v.toFixed(2):Number.isInteger(v)?v:v.toFixed(1);return`<td class="h c"><span style="background:rgba(${ours?'46,92,54':'20,20,20'},${a});color:${a>.4?'#f4f2ee':'#141414'}">${s}</span></td>`;};
  rows.forEach((x,k)=>{const o=x.id===OURS;h+=`<tr class="${o?'ours':''}"><td class="rk">${k+1}</td><td class="nm l">${name(x.id)}${sub(x.id)}</td>`+x.v.map((v,j)=>cellH(v,x.p[j],o)).join('')+cellH(x.mean,x.pm,o)+'</tr>';});
  tb.innerHTML=h+'</tbody>';markOverflow();tb.querySelectorAll('th[data-j]').forEach(t=>t.onclick=()=>{const j=t.dataset.j;lbS=j==='mean'?'mean':+j;lb(true);});if(anim)fadeRows(tb);}
seg('lbB',BENCH.map(b=>[b.k,b.l]),lbB,v=>{lbB=v;lbS='mean';lb(true);});
seg('lbT',taskOpts,lbT,v=>{lbT=v;lb(true);});
seg('lbV',[['place','Place'],['mr','Mean rank']],lbV,v=>{lbV=v;lb(true);});
lb(false);

/* ---- over all cells ---- */
let fAll=false;
function fieldTable(anim){const tb=document.getElementById('field');
  document.getElementById('fctx').textContent=`${EVERY.length} models ranked in all ${NC} cells`;
  const list=fAll?EVERY.concat(FEWER):EVERY.slice(0,15);
  let h=`<thead><tr><th class="l"></th><th class="l">Model</th><th>Mean place</th><th>Cells</th><th>First</th><th>Top 3</th><th>Best place</th><th>valli ahead</th></tr></thead><tbody>`;
  list.forEach((x,k)=>{const o=x.id===OURS;
    if(fAll&&k===EVERY.length)h+=`<tr class="sep"><td colspan="8">Ranked in fewer than all ${NC} cells; their mean place is over a different set of cells and does not compare with the rows above</td></tr>`;
    h+=`<tr class="${o?'ours':''}"><td class="rk">${k<EVERY.length?k+1:''}</td><td class="nm l">${name(x.id)}${sub(x.id)}</td><td>${x.mean.toFixed(2)}</td><td>${x.cells}</td><td>${x.firsts}</td><td>${x.top3}</td><td>${ord(x.best)}</td><td class="${o?'na':''}">${o?'—':`${x.ahead} of ${x.cells}`}</td></tr>`;});
  tb.innerHTML=h+'</tbody>';markOverflow();document.getElementById('fAll').textContent=fAll?'show top 15':`show all ${FIELD.length} models`;if(anim)fadeRows(tb);}
document.getElementById('fAll').onclick=()=>{fAll=!fAll;fieldTable(true);};
fieldTable(false);

/* ================= every cell ================= */
let gK='place';
const KEYS=[['place','Leaderboard metric'],['placeAcc','Accuracy'],['placeCal','Calibration']];
document.getElementById('gHead').textContent=`valli’s place in each of the ${NC} cells, among the released models in that cell’s field.`;
function grid(anim){const tb=document.getElementById('grid'),tip=tipFor('wg'),lab=KEYS.find(k=>k[0]===gK)[1].toLowerCase();
  const n1=firstBy(gK),n3=CELLS.filter(c=>c.res[gK]<=3).length,all3=CELLS.filter(c=>c.res.place===1&&c.res.placeAcc===1&&c.res.placeCal===1).length;
  document.getElementById('gnote').textContent=`By the ${lab}: first in ${n1} of ${NC} cells, top 3 in ${n3}. First by all three (leaderboard metric, accuracy and calibration): ${all3}.`;
  let h=`<thead><tr><th class="l" style="cursor:default">Benchmark</th>${ALL_MS.map(m=>`<th class="c" style="cursor:default">${m}</th>`).join('')}<th class="c" style="cursor:default">First</th></tr></thead><tbody>`;
  const marks=[];
  BENCH.forEach(b=>['cla','reg'].forEach(t=>{const cs=ALL_MS.map(m=>cell(b.k,t,m));const live=cs.filter(Boolean);if(!live.length)return;
    h+=`<tr><td class="nm l">${b.l}<small>${TASK[t]} · ${tablesText(live)}</small></td>`;
    cs.forEach(c=>{if(!c){h+='<td class="e"></td>';return;}const p=c.res[gK],a=tintR(p)*(p>10?0:1);marks.push(c);
      h+=`<td class="h c" data-c="${marks.length-1}"><span style="background:rgba(46,92,54,${a});color:${a>.4?'#f4f2ee':'#141414'}">${p}</span></td>`;});
    h+=`<td class="c">${live.filter(c=>c.res[gK]===1).length} of ${live.length}</td></tr>`;}));
  tb.innerHTML=h+'</tbody>';
  tb.querySelectorAll('td[data-c]').forEach(td=>{const c=marks[+td.dataset.c],r=c.res;
    tip.on(td,`${BL(c.b)} · ${TASK[c.t]} · ${c.m} rows<br>place ${r.place} of ${c.field} by the leaderboard metric · accuracy ${ord(r.placeAcc)} · calibration ${ord(r.placeCal)}<br>vs best released (${name(r.best)}): ${pct(r.vsBest,2)}, ${fmtP(r.pBest,r.tables)}<br>vs Kumo-small: ${pct(r.vsBase,2)}, ${fmtP(r.pBase,r.tables)}`);});
  markOverflow();if(anim)fadeRows(tb);}
seg('gK',KEYS,gK,v=>{gK=v;grid(true);});
grid(false);

/* ================= loss against reference models ================= */
let lR='best',lT='all',lastCW=0;
const REF={best:{k:'vsBest',p:'pBest',l:'the best released model'},base:{k:'vsBase',p:'pBase',l:'plain Kumo-small'}};
document.getElementById('lkey').innerHTML=FAMILIES.map(([,l,c])=>`<span><i class="swatch" style="background:${c}"></i>${l}</span>`).join('')+
  `<span><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" fill="${MID}"/></svg>classification</span><span><svg width="12" height="12"><rect x="1.5" y="1.5" width="9" height="9" fill="${MID}"/></svg>regression</span>`+
  `<span><svg width="28" height="10"><line x1="1" y1="5" x2="27" y2="5" stroke="${GR}" stroke-width="2.6"/></svg>median over the cells shown</span>`;
const r2=lazy('s2',anim=>{const svg=document.getElementById('s2');svg.innerHTML='';svg.classList.remove('go');
  const ref=REF[lR],cs=CELLS.filter(c=>lT==='all'||c.t===lT),tip=tipFor('w2');
  const meds=ALL_MS.map(m=>median(cs.filter(c=>c.m===m).map(c=>c.res[ref.k])));
  document.getElementById('mednote').textContent=`Median loss change against ${ref.l}, ${lT==='all'?'both tasks':TASK[lT]}: ${ALL_MS.map((m,j)=>isNaN(meds[j])?null:`${pct(meds[j])} at ${m}`).filter(Boolean).join(', ')}.`;
  const cw=svg.parentNode.clientWidth||1000,px=cw<900,nar=cw<600;lastCW=cw;
  const W=px?Math.round(cw):1000,H=nar?Math.round(Math.max(320,cw*1.0)):px?Math.round(Math.max(340,cw*.52)):440;
  const X0=nar?44:84,X1=nar?W-14:W-40,Y0=nar?34:20,Y1=nar?H-46:H-60;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const vals=cs.map(c=>c.res[ref.k]),step=5;
  const lo=Math.floor(Math.min(0,...vals)/step)*step,hi=Math.ceil(Math.max(0,...vals)/step)*step||step;
  const xs=logX(ALL_MS,X0+18,X1-18),ys=v=>Y0+(hi-v)/(hi-lo)*(Y1-Y0);
  const tf=nar?{'font-size':10.5}:{};
  ALL_MS.forEach(m=>{const x=xs(m);S('line',{x1:x,y1:Y0,x2:x,y2:Y1,stroke:RULE},svg);T(svg,x,Y1+(nar?17:22),m.toLocaleString(),{'text-anchor':'middle',...tf});});
  for(let v=lo;v<=hi+1e-9;v+=step){const y=ys(v);S('line',{x1:X0,y1:y,x2:X1,y2:y,stroke:v===0?INK:RULE,'stroke-width':v===0?1.2:.8},svg);T(svg,X0-(nar?6:10),y+4,v===0?'0':pct(v,0),{'text-anchor':'end',fill:v===0?INK:MID,...tf});}
  S('path',{d:`M${X0} ${Y0} V${Y1} H${X1}`,stroke:MID,fill:'none'},svg);
  T(svg,(X0+X1)/2,Y1+(nar?38:50),'LABELLED ROWS · log scale',{'text-anchor':'middle','font-size':nar?9.5:10.5,'letter-spacing':1.2,fill:INK});
  const title=`LOSS vs ${lR==='best'?'BEST RELEASED':'KUMO-SMALL'} · ↓ better`;
  if(nar)T(svg,0,14,title,{'text-anchor':'start','font-size':9.5,'letter-spacing':1.1,fill:INK});
  else T(svg,0,0,title,{'text-anchor':'middle','font-size':10.5,'letter-spacing':1.2,fill:INK,transform:`translate(${X0-62} ${(Y0+Y1)/2}) rotate(-90)`});
  // median line first, marks on top
  const mpts=ALL_MS.map((m,j)=>isNaN(meds[j])?null:[xs(m),ys(meds[j])]).filter(Boolean);
  if(mpts.length>1)drawLine(S('path',{d:mpts.map((p,j)=>(j?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(''),fill:'none',stroke:GR,'stroke-width':2.8,'stroke-linejoin':'round',opacity:.9},svg),1.2,.5);
  const fi=f=>FAMILIES.findIndex(x=>x[0]===f),col=f=>FAMILIES[fi(f)][2],dx=nar?2.5:4;
  cs.forEach((c,k)=>{const v=c.res[ref.k],p=c.res[ref.p],x=xs(c.m)+(fi(FAM(c.b))-1.5)*dx*2+(c.t==='reg'?dx*.5:-dx*.5),y=ys(v),cl=col(FAM(c.b)),sig=p!=null&&p<.05,r=nar?3.6:4.6;
    let el;
    if(p==null){el=S('path',{d:`M${x-r} ${y-r}L${x+r} ${y+r}M${x-r} ${y+r}L${x+r} ${y-r}`,stroke:cl,'stroke-width':1.8,class:'pop'},svg);}
    else if(c.t==='cla')el=S('circle',{cx:x,cy:y,r,fill:sig?cl:PANEL,stroke:cl,'stroke-width':1.5,class:'pop'},svg);
    else el=S('rect',{x:x-r*.9,y:y-r*.9,width:r*1.8,height:r*1.8,fill:sig?cl:PANEL,stroke:cl,'stroke-width':1.5,class:'pop'},svg);
    D(el,.3+k*.012);
    const extra=lR==='best'?`best released: ${name(c.res.best)} · valli better on ${c.res.better} of ${c.res.tables} tables`:`valli’s place ${c.res.place} of ${c.field}`;
    const hz=S('circle',{cx:x,cy:y,r:9,fill:'transparent'},svg);
    tip.on(hz,`${BL(c.b)} · ${TASK[c.t]} · ${c.m} rows<br>vs ${ref.l}: ${pct(v,2)} · ${fmtP(p,c.res.tables)}<br>${extra}`);});
  mpts.forEach((p,j)=>D(S('circle',{cx:p[0],cy:p[1],r:3,fill:GR,class:'pop'},svg),1+j*.05));
  if(anim)go(svg);});
seg('lR',[['best','Best released model'],['base','Kumo-small (valli’s base)']],lR,v=>{lR=v;r2();});
seg('lT',[['all','Both'],...taskOpts],lT,v=>{lT=v;r2();resTable(true);});
function resTable(anim){const tb=document.getElementById('res'),cs=CELLS.filter(c=>lT==='all'||c.t===lT);
  document.getElementById('t2ctx').textContent=`${cs.length} cells · ${lT==='all'?'both tasks':TASK[lT]}`;
  const cls=(v,p)=>p!=null&&p<.05?(v<0?'good':'bad'):'';
  let h=`<thead><tr><th class="l">Benchmark</th><th class="l">Task</th><th>Rows</th><th>Place</th><th class="l">Best released</th><th>vs best</th><th>p</th><th>Better on</th><th>vs Kumo-small</th><th>p</th></tr></thead><tbody>`;
  BENCH.forEach(b=>cs.filter(c=>c.b===b.k).sort((x,y)=>(x.t>y.t)-(x.t<y.t)||x.m-y.m).forEach(c=>{const r=c.res;
    h+=`<tr><td class="nm l">${b.l}</td><td class="l sub">${TASK[c.t]}</td><td>${c.m}</td><td>${r.place} / ${c.field}</td><td class="l">${name(r.best)}</td><td class="${cls(r.vsBest,r.pBest)}">${pct(r.vsBest,2)}</td><td class="sub">${r.pBest==null?'no test':r.pBest<0.001?'&lt;0.001':r.pBest.toFixed(3)}</td><td>${r.better} / ${r.tables}</td><td class="${cls(r.vsBase,r.pBase)}">${pct(r.vsBase,2)}</td><td class="sub">${r.pBase==null?'no test':r.pBase<0.001?'&lt;0.001':r.pBase.toFixed(3)}</td></tr>`;}));
  tb.innerHTML=h+'</tbody>';markOverflow();if(anim)fadeRows(tb);}
resTable(false);
// The charts are drawn at their container's width below 900px. A hidden slide measures 0 and is drawn at 1000 until
// it is shown; then (and on a resize) a chart whose width changed is drawn again.
let lastCW4=0;
const fit=()=>{markOverflow();const c2=document.getElementById('w2').clientWidth,c4=document.getElementById('w4').clientWidth;
  if(c2&&(c2<900||lastCW<900)&&Math.abs(c2-lastCW)>24)r2();
  if(c4&&(c4<900||lastCW4<900)&&Math.abs(c4-lastCW4)>24)r4();};
const ro=new ResizeObserver(fit);ro.observe(host);

/* ================= choices ================= */
let cV='kind',cB='all',chAll=false;
const CH=data.choices,CFAM=[['all','All tables'],...FAMILIES.map(([k,l])=>[k,l])].filter(([k])=>k==='all'||CH.some(c=>c.bench===k));
document.getElementById('cHead').textContent=`The one model valli built for each of the ${CH.length} benchmark tables: where it came from, and how strongly its fine-tuning is applied. The low-context benchmarks use the same tables.`;
document.getElementById('cnote').innerHTML=KINDS.map(([,l,c,d])=>`<li><i class="swatch" style="background:${c}"></i> ${l}: ${d}.</li>`).join('')+`<li>Strength: n0 = ${STRENGTHS.slice(0,3).map(s=>s[1]).join(', ')} rows, or full (no mixing).</li>`;
const r4=lazy('s4',anim=>{const svg=document.getElementById('s4');svg.innerHTML='';svg.classList.remove('go');const tip=tipFor('w4');
  const cw=svg.parentNode.clientWidth||1000,nar=cw<600,W=cw<900?Math.round(cw):1000;lastCW4=cw;
  const cats=cV==='kind'?KINDS.map(([k,l,c])=>({l,c,f:x=>x.kind===k})):STRENGTHS.map(([n,l,c])=>({l:`n0 ${l}`,c,f:x=>x.n0===n}));
  const rowsL=CFAM.map(([k,l])=>{const list=CH.filter(c=>k==='all'||c.bench===k);return{l,n:list.length,seg:cats.map(cat=>({...cat,n:list.filter(cat.f).length}))};});
  const LW=nar?96:170,BH=nar?24:30,G=nar?14:18,X0=LW,X1=W-(nar?34:56),Y0=nar?26:30,H=Y0+rowsL.length*(BH+G)+(nar?8:10);svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  // legend
  let lx=0;cats.forEach(cat=>{S('rect',{x:lx,y:2,width:11,height:11,fill:cat.c},svg);const t=T(svg,lx+16,12,cat.l,{'font-family':SANS,'font-size':nar?11:12.5,fill:INK});lx+=t.getComputedTextLength()+(nar?28:34);});
  if(lx>W){svg.querySelectorAll('rect,text').forEach(e=>e.remove());}   // no room for a legend line: the notes below name the colours
  rowsL.forEach((r,i)=>{const y=Y0+i*(BH+G);T(svg,0,y+BH/2+4.5,r.l,{'font-family':SANS,'font-size':nar?12:14,fill:INK,'font-weight':i===0?600:400});
    T(svg,X1+8,y+BH/2+4,`${r.n}`,{'font-size':nar?10.5:11.5,fill:MID});
    let x=X0;r.seg.forEach(sg=>{if(!sg.n)return;const w=(X1-X0)*sg.n/r.n;
      const rc=D(S('rect',{x,y,width:Math.max(0,w-1),height:BH,fill:sg.c,class:'fade'},svg),.1+i*.08);
      const dark=['#2e5c36','#6d6a64','#141414','#6f9472'].includes(sg.c);
      if(w>(nar?18:24))D(T(svg,x+w/2,y+BH/2+4,`${sg.n}`,{'text-anchor':'middle','font-size':nar?10.5:12,'font-weight':600,fill:dark?'#f4f2ee':INK,class:'fade'}),.3+i*.08);
      tip.on(rc,`${r.l}: ${sg.l}<br>${sg.n} of ${r.n} tables (${Math.round(100*sg.n/r.n)}%)`);x+=w;});});
  if(anim)go(svg);});
seg('cV',[['kind','Source'],['n0','Strength n0']],cV,v=>{cV=v;r4();});
const KL=Object.fromEntries(KINDS.map(([k,l])=>[k,l]));
function chTable(anim){const tb=document.getElementById('ch'),list=CH.filter(c=>cB==='all'||c.bench===cB),show=chAll?list:list.slice(0,20);
  const BLc=Object.fromEntries(FAMILIES.map(([k,l])=>[k,l]));
  document.getElementById('chctx').textContent=`${CFAM.find(([k])=>k===cB)[1]} · ${list.length} tables`;
  let h=`<thead><tr><th class="l">Table</th><th class="l">Benchmark</th><th class="l">Chosen</th><th class="l">Source</th><th>Strength n0</th><th>Fine-tuning steps</th></tr></thead><tbody>`;
  show.forEach(c=>{h+=`<tr><td class="nm l">${c.table.replace(/_/g,' ')}</td><td class="l sub">${BLc[c.bench]||c.bench}</td><td class="l">${c.chosen}</td><td class="l sub">${KL[c.kind]||c.kind}</td><td>${c.n0==null?'full':c.n0.toLocaleString()}</td><td>${c.steps.toLocaleString()}</td></tr>`;});
  tb.innerHTML=h+'</tbody>';markOverflow();const b=document.getElementById('chAll');b.style.display=list.length>20?'':'none';b.textContent=chAll?'show 20':`show all ${list.length} tables`;if(anim)fadeRows(tb);}
seg('cB',CFAM,cB,v=>{cB=v;chTable(true);});
document.getElementById('chAll').onclick=()=>{chAll=!chAll;chTable(true);};
chTable(false);

/* ================= carousel: the page's tabs call show(); slides and their control bars swap in place ================= */
const slides=[...host.querySelectorAll('.bx-slide')],bars=[...host.querySelectorAll('.bx-ctrls')];
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
let page=-1;
const show=(i,dir=0)=>{i=Math.max(0,Math.min(slides.length-1,i|0));if(i===page)return;page=i;
  const enter=(el,dx,ms)=>{if(!dir||still())return;el.animate([{opacity:0,transform:`translateX(${dir*dx}px)`},{opacity:1,transform:'none'}],{duration:ms,easing:'cubic-bezier(.2,.7,.2,1)'});};
  slides.forEach(el=>{const on=+el.dataset.p===i;el.hidden=!on;if(on)enter(el,64,560);});
  bars.forEach(el=>{const on=+el.dataset.p===i;el.hidden=!on;if(on)enter(el,28,420);});
  fit();};
show(opt.page);

  const api = host.__bx = {
    show,
    destroy() { ro.disconnect(); observers.forEach(o => o.disconnect()); host.innerHTML = ''; host.classList.remove('vxb'); delete host.dataset.mounted; delete host.__bx; },
  };
  return api;
}
