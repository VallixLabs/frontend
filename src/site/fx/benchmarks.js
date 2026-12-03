// The Benchmarks page's content, from the design's benchmarks.js (Benchmarks.dc.html): styles scoped under .vxb.
// The design's layout (three slides, Leaderboard / Accuracy / Calibration, that swap in place, one sticky control bar
// per slide; the page draws the tabs and calls show()) and figure types, with what the valli team asks these pages to
// show for the 8-1,024-row grid (data/benchmarks/grid/FRONTEND.source.md): per benchmark (overall, TabArena, real
// scientific, real business, synthetic) and task (classification, regression, both), among the in-context models or
// all models:
//   Leaderboard  models × numbers of labelled rows, each cell the model's place by average rank (or its Elo); a click
//                on a column sorts by it; hover gives the Elo and its 95% interval
//   Accuracy     bars of ROC-AUC, accuracy, log loss (classification) or R², RMSE, CRPS (regression) at one number of
//                rows, valli green, the rest grey, 95% intervals as whiskers
//   Calibration  the same for ECE and Brier score, or quantile calibration error and 90% coverage, and valli's
//                calibration curves next to the best-placed in-context models'
// The numbers are the team's files (data/benchmarks/grid/*.csv, parsed by ../benchdata.ts); nothing is computed here
// beyond choosing, sorting and formatting rows, and numbering places from average ranks as the team defines them.
// The page as it rendered earlier benchmarks is kept, not imported, in benchmarks.v1.js and benchmarks.v0.js.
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

const CSS_V2 = `
.vxb table.t tr.unr td{color:var(--faint)}
.vxb table.t tr.unr td.nm{font-style:italic}
.vxb table.t tr.cur td{font-weight:600;background:rgba(46,92,54,.06)}
.vxb table.t td.nr{color:var(--mid);font-family:var(--sans);font-size:13px}
.vxb table.t th[data-s]{cursor:pointer}
.vxb table.t th:not([data-s]){cursor:default}
.vxb .grow{transform:scaleX(0);transform-box:fill-box;transform-origin:0 50%;transition:transform .7s cubic-bezier(.2,.7,.2,1)}
.vxb .grow.neg{transform-origin:100% 50%}
.vxb .go .grow{transform:none}
@media (prefers-reduced-motion: reduce){.vxb .grow{transition:none}}
.vxb .diag{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:var(--rule)}
.vxb .diag > div{background:var(--panel);min-width:0}
.vxb .diag .qh{padding:12px 14px 0;display:flex;justify-content:space-between;gap:8px}
.vxb .diag .qh span{font-weight:500;letter-spacing:.06em;color:var(--mid);text-transform:none;font-size:11.5px}
.vxb .diag .qh.ours{color:#2e5c36}
@media(max-width:900px){.vxb .diag{grid-template-columns:1fr 1fr}}
@media(max-width:560px){.vxb .diag{grid-template-columns:1fr}}
.vxb .loading{padding:48px 18px;text-align:center;color:var(--mid);font-size:14.5px}
.vxb .kpis div.nr b{color:var(--mid)}
`;

const CSS_V3 = `
.vxb table.t.lbg{min-width:0}
.vxb table.t.lbg th.c{min-width:58px;text-align:center;vertical-align:bottom;line-height:1.25}
.vxb table.t.lbg th.c small{display:block;font-size:9px;letter-spacing:.04em;text-transform:none;color:var(--faint);font-weight:500;margin-top:2px}
.vxb table.t.lbg th.c.sorted small{color:var(--mid)}
.vxb table.t.lbg th.c.sorted::after{content:""}
.vxb table.t.lbg th.c.sorted b::after{content:" ↓"}
.vxb table.t.lbg th.c b{font-weight:600}
.vxb table.t.lbg td.c{text-align:center}
.vxb table.t.lbg td.sc{background:rgba(20,20,20,.035)}
.vxb table.t.lbg tr.ours td.sc{background:rgba(46,92,54,.1)}
.vxb table.t.lbg td.na{color:var(--faint)}
.vxb table.t.lbg td.nm small{display:block;margin:1px 0 0;line-height:1.2}
.vxb table.t.lbg td.nm{min-width:170px}
@media(max-width:760px){.vxb table.t.lbg th.c{min-width:40px;padding:8px 4px}.vxb table.t.lbg td.c{padding:0 4px}.vxb table.t.lbg td.nm{min-width:112px}}
`;

// One control bar per slide (the design's); its option rows are rebuilt from what the data has for the choice.
const SEGS = [
  [['bench', 'Benchmark'], ['task', 'Task'], ['field', 'Models'], ['show', 'Cells show']],
  [['bench', 'Benchmark'], ['task', 'Task'], ['m', 'Labelled rows'], ['field', 'Models'], ['measure', 'Measure']],
  [['bench', 'Benchmark'], ['task', 'Task'], ['m', 'Labelled rows'], ['field', 'Models'], ['measure', 'Measure']],
];
const BAR = p => `<div class="bx-ctrls" data-p="${p}" role="group" aria-label="${['Leaderboard', 'Accuracy', 'Calibration'][p]} options"${p ? ' hidden' : ''}>`
  + SEGS[p].map(([k, l]) => `<div class="seg" data-k="${k}"><span class="lab">${l}</span><div class="pills"></div></div>`).join('') + '</div>';
const SWIPE = '<div class="swipe">Swipe the table for more columns →</div>';
const CHART = `<div class="card">
        <div class="chd"><span class="desc" data-r="ctx"></span><span class="mono" data-r="ctx2"></span></div>
        <div class="cb"><div class="pw" data-r="w"><svg data-r="svg"></svg><div class="tip"></div></div></div>
        <div class="cft"><div class="key" data-r="key"></div><ul class="stars" data-r="notes"></ul></div>
      </div>`;
const HTML = `<div class="bx">
  <div class="bx-bar"><div class="bx-bar-in">${BAR(0)}${BAR(1)}${BAR(2)}</div></div>

  <!-- ========== LEADERBOARD ========== -->
  <div class="bx-slide" data-p="0">
    <section class="sec" id="leaderboard">
      <div class="sh"><h2>Leaderboard</h2><p>Every model sees the same labelled rows of each table (the context) and predicts the same 256 held-out rows, 30 times per table, at 8 to 1,024 labelled rows. Each cell is a model’s place at that number of rows: the models ordered by average rank, 1 = best. In-context models predict from the context without training on the table; “All models” adds the baselines trained on each table and the training foundation models.</p></div>
      <div class="kpis" data-r="kpis"></div>
      <div class="card">
        <div class="chd"><span class="desc" data-r="ctx"></span><span class="mono" data-r="ctx2"></span></div>
        <div class="pw" data-r="w"><div class="tw"><table class="t lbg" data-r="lb"></table></div>${SWIPE}<div class="tip"></div></div>
        <div class="tfoot"><ul class="stars" data-r="notes"></ul></div>
      </div>
    </section>
  </div>

  <!-- ========== ACCURACY ========== -->
  <div class="bx-slide" data-p="1" hidden>
    <section class="sec" id="accuracy">
      <div class="sh"><h2>Accuracy</h2><p>How close the predictions are to the truth on the held-out rows: ROC-AUC, accuracy and log loss for classification; R², RMSE and CRPS for regression.</p></div>
      ${CHART}
    </section>
  </div>

  <!-- ========== CALIBRATION ========== -->
  <div class="bx-slide" data-p="2" hidden>
    <section class="sec" id="calibration">
      <div class="sh"><h2>Calibration</h2><p>Whether a model’s stated confidence matches how often it is right: expected calibration error and Brier score for classification; quantile calibration error and the coverage of the 90% interval for regression.</p></div>
      ${CHART}
      <div class="card">
        <div class="chd"><span class="desc" data-r="dctx"></span></div>
        <div class="pw" data-r="dw"><div class="diag" data-r="diag"></div><div class="tip"></div></div>
        <div class="cft"><div class="key" data-r="dkey"></div><ul class="stars" data-r="dnotes"></ul></div>
      </div>
    </section>
  </div>
</div>`;

/** Draw the benchmark into `host` on slide `opt.page` (0 Leaderboard, 1 Accuracy, 2 Calibration);
 *  returns { show(page, dir), destroy() }. */
export function mountBenchmarks(host, data, opt = {}) {
  if (host.dataset.mounted) return host.__bx; host.dataset.mounted = '1';
  if (!document.getElementById('vxb-style')) { const st = document.createElement('style'); st.id = 'vxb-style'; st.textContent = CSS + CSS_MORE + CSS_V1 + CSS_V2 + CSS_V3; document.head.appendChild(st); }
  host.classList.add('vxb'); host.innerHTML = HTML;

/* ================= helpers ================= */
const NS='http://www.w3.org/2000/svg',GR='#2e5c36',INK='#141414',MID='#6d6a64',GREY='#b9b6ad',RULE='#dedbd4',PANEL='#f8f7f4';
const MONO='"IBM Plex Mono", ui-monospace, Menlo, monospace',SANS='"Source Sans 3", Arial, sans-serif';
function S(t,a={},p){const e=document.createElementNS(NS,t);for(const k in a)if(a[k]!=null)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
function T(p,x,y,s,a={}){const e=S('text',Object.assign({x,y,'font-family':MONO,'font-size':11.5,fill:MID},a),p);e.textContent=s;return e;}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ord=n=>{const v=n%100;return n+((v>10&&v<14)?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'));};
const pct=(v,d=1)=>v==null?'—':(v*100).toFixed(d)+'%';
const f3=v=>v==null?'—':v.toFixed(3);
const int=v=>v==null?'—':Math.round(v).toLocaleString('en-US');
const D=(el,s)=>{el.style.transitionDelay=s+'s';return el;};
function go(svg){requestAnimationFrame(()=>requestAnimationFrame(()=>svg.classList.add('go')));}
function tipAt(w,ev,h){const t=w.querySelector('.tip'),r=w.getBoundingClientRect();t.innerHTML=h;t.style.left=(ev.clientX-r.left)+'px';t.style.top=(ev.clientY-r.top)+'px';t.style.opacity=1;}
function tipOn(w,el,h){el.addEventListener('mousemove',ev=>tipAt(w,ev,h));el.addEventListener('mouseleave',()=>w.querySelector('.tip').style.opacity=0);}
function markOverflow(){host.querySelectorAll('.tw').forEach(w=>w.classList.toggle('ovf',w.scrollWidth>w.clientWidth+2));}
function fadeRows(tb){[...tb.querySelectorAll('tbody tr')].forEach((r,i)=>{r.style.opacity=0;setTimeout(()=>r.style.opacity=1,10*i);});}
const li=a=>a.filter(Boolean).map(t=>`<li>${esc(t)}</li>`).join('');

/* ================= data ================= */
const V=data.ours,MS=data.ms,M=data.models,nm=id=>(M[id]||{name:id}).name;
const BENCH=[['overall','Overall'],['tabarena','TabArena'],['scientific','Real scientific'],['business','Real business'],['synthetic','Synthetic']];
const BL=k=>BENCH.find(b=>b[0]===k)[1];
const TASKS=[['all','Both'],['classification','Classification'],['regression','Regression']];
const taskTxt=t=>t==='all'?'both tasks':t;
const FIELDS=[['in_context','In-context models'],['all','All models']];
const fieldTxt=f=>f==='all'?'all models':'in-context models',among=f=>f==='all'?'among all models':'among the in-context models';
const GROUP={'in-context foundation model':'in-context','gradient-based (trained per table)':'trained per table','other classical (trained per table)':'trained per table','training foundation model':'training foundation model','GP-like':'GP-like'};
// The measures (FRONTEND.source.md, pages 2 and 3), their direction and how they are written.
const MET={
  auc:{pill:'ROC-AUC',name:'ROC-AUC',task:'classification',dir:'max',fmt:f3,
    def:'ROC-AUC: area under the ROC curve of the predicted probabilities on the held-out rows; 0.5 is chance, 1 is perfect. It is the headline for classification because it is not fooled by tables where one class dominates.'},
  accuracy:{pill:'Accuracy',name:'Accuracy',task:'classification',dir:'max',fmt:pct,pctAxis:true,
    def:'Accuracy: share of held-out rows classified correctly.'},
  logloss:{pill:'Log loss',name:'Log loss',task:'classification',dir:'min',fmt:f3,
    def:'Log loss of the predicted probabilities on the held-out rows; lower is better. It is the measure behind Elo for classification.'},
  r2:{pill:'R²',name:'R²',task:'regression',dir:'max',fmt:f3,
    def:'R² of the point predictions on the held-out rows: 1 is perfect, 0 is no better than predicting the mean, and it can be negative.'},
  rmse_n:{pill:'RMSE',name:'RMSE ÷ standard deviation',task:'regression',dir:'min',fmt:f3,
    def:'RMSE of the point predictions as a fraction of the target’s standard deviation; lower is better.'},
  crps_n:{pill:'CRPS',name:'CRPS ÷ standard deviation',task:'regression',dir:'min',fmt:f3,
    def:'CRPS of the predicted distribution as a fraction of the target’s standard deviation; lower is better. It is the measure behind Elo for regression.'},
  ece:{pill:'ECE',name:'Expected calibration error',task:'classification',dir:'min',fmt:f3,
    def:'Expected calibration error of the top-class probability: how far the stated confidence is from the share of rows predicted correctly. 0 is perfect.'},
  brier:{pill:'Brier',name:'Brier score',task:'classification',dir:'min',fmt:f3,
    def:'Brier score: squared error of the predicted class probabilities; lower is better.'},
  cal_err:{pill:'Quantile error',name:'Quantile calibration error',task:'regression',dir:'min',fmt:f3,
    def:'Quantile calibration error: how far the share of true values below each predicted quantile is from that quantile’s level, averaged. 0 is perfect.'},
  cov90:{pill:'90% coverage',name:'Coverage of the 90% interval',task:'regression',dir:'target',target:.9,fmt:pct,pctAxis:true,
    def:'Coverage: share of true values inside the predicted 90% interval. 90% is ideal: below means the intervals are too narrow, above too wide. Sorted by the distance from 90%.'},
};
const MEASURES=[['auc','accuracy','logloss','r2','rmse_n','crps_n'],['ece','brier','cal_err','cov90']];
const cellOf=(s,m,metric,field=s.field)=>data.cell(m,s.bench,s.task,field,metric);
const better=(met,a,b)=>met.dir==='max'?b-a:met.dir==='min'?a-b:Math.abs(a-met.target)-Math.abs(b-met.target);

// Notes that depend on the benchmark and task shown (README.source.md, FRONTEND.source.md "Small print").
function scopeNotes(s,{clsShown=s.task!=='regression',accuracy=false}={}){return [
  s.bench==='overall'&&'Overall: TabArena, real scientific and real business together; each benchmark counts one third and each table counts equally within its benchmark. The business table “shoppers” is the same source data as TabArena’s “online_shoppers_intention”, so that data counts in two benchmarks.',
  s.bench==='synthetic'&&'Synthetic: 24 generated tables. Their generators come from the same family as those used to build valli (the exact tables were held out), so treat synthetic as a check, not a headline.',
  s.bench==='scientific'&&clsShown&&'Real scientific has a single classification table, so its classification results rest on one table.',
  s.bench==='business'&&clsShown&&accuracy&&'Real business: its classification tables are 84–95% one class, so plain accuracy is close to the majority rate for every model; ROC-AUC separates the models.',
];}
const INTERVALS='Whiskers and ranges: 95% intervals. Real scientific and real business have few tables, so their intervals are wide; a result that rests on one table has none.';
const SETUP='valli’s one-time set-up uses up to 1,000 labelled rows of each table, set aside and never scored; the other models see only the context rows.';
const SPLITS='Every model is scored on the same tables, the same labelled rows and the same 256 held-out rows, 30 times per table and number of rows. A table is used at every number of rows it can supply, so the largest sizes have fewer tables.';
const SHOWN='A model is shown for a benchmark and number of rows only if it scored at least 95% of the splits; the models shown are compared on the splits they all scored.';
// models.csv notes on how a model was run, for the models in view
function runNotes(ids){const by={};ids.forEach(id=>{const n=(M[id]||{}).note;if(n)(by[n]??=[]).push(nm(id));});return Object.entries(by).map(([n,names])=>`${names.join(', ')}: ${n}.`);}

/* ================= controls: one state per slide ================= */
// Defaults: the team's headline (32 labelled rows, the hero's), the in-context models, the headline measure of each page.
const ST=[{bench:'overall',task:'all',field:'in_context',show:'place'},{bench:'overall',task:'classification',m:32,field:'in_context',measure:'auc'},{bench:'overall',task:'classification',m:32,field:'in_context',measure:'ece'}];
const slides=[...host.querySelectorAll('.bx-slide')],bars=[...host.querySelectorAll('.bx-ctrls')];
const $=(p,k)=>slides[p].querySelector(`[data-r="${k}"]`);
const msOf=s=>MS.filter(m=>cellOf(s,m,'avg_rank','in_context'));
const measuresOf=(p,s)=>MEASURES[p-1].filter(k=>s.task==='all'||MET[k].task===s.task);
function options(p){const s=ST[p],o={bench:BENCH,task:TASKS,field:FIELDS};
  if(p===0)o.show=[['place','Place'],['elo','Elo']];
  else{o.m=msOf(s).map(m=>[m,m.toLocaleString()]);o.measure=measuresOf(p,s).map(k=>[k,MET[k].pill]);}
  return o;}
function normalize(p){const s=ST[p];if(!p)return;
  const ms=msOf(s);if(!ms.includes(s.m))s.m=ms.reduce((a,b)=>Math.abs(Math.log(b/s.m))<Math.abs(Math.log(a/s.m))?b:a);
  const me=measuresOf(p,s);if(!me.includes(s.measure))s.measure=me[0];}
function renderBar(p){const o=options(p),s=ST[p];
  bars[p].querySelectorAll('.seg').forEach(seg=>{const k=seg.dataset.k,box=seg.querySelector('.pills');box.innerHTML='';
    o[k].forEach(([v,l])=>{const b=document.createElement('button');b.type='button';b.textContent=l;b.setAttribute('aria-pressed',v===s[k]?'true':'false');
      b.onclick=()=>{if(s[k]===v)return;s[k]=v;normalize(p);renderBar(p);draw(p,true);};box.appendChild(b);});});}

/* ================= leaderboard: models × numbers of labelled rows ================= */
let lbSort=32;
function kpis(p,items){$(p,'kpis').innerHTML=items.map(([b,s,cls])=>`<div class="${cls||''}"><b>${b}</b><span>${s}</span></div>`).join('');}
function drawLeaderboard(anim){const s=ST[0],tb=$(0,'lb'),elo=s.show==='elo';
  const cols=MS.map(m=>{const ar=cellOf(s,m,'avg_rank'),el=cellOf(s,m,'elo');return ar&&{m,n:ar.fieldSize,tables:ar.nTables,pl:data.place(ar),elo:new Map((el?el.rows:[]).map(r=>[r.model,r]))};}).filter(Boolean);
  if(!cols.length){tb.innerHTML='';$(0,'ctx').textContent='No results for this choice';$(0,'ctx2').textContent='';kpis(0,[]);$(0,'notes').innerHTML='';return;}
  if(!cols.some(c=>c.m===lbSort))lbSort=(cols.find(c=>c.m===32)||cols[0]).m;
  const sc=cols.find(c=>c.m===lbSort),ids=[...new Set(cols.flatMap(c=>[...c.pl.keys()]))];
  const val=(c,id)=>elo?(c.elo.get(id)||{}).v??null:c.pl.get(id)??null;
  // sort by the chosen column, best first (place ascending, or Elo descending); models without a result there last
  const key=id=>{const v=val(sc,id);return v==null?Infinity:elo?-v:v;};
  ids.sort((a,b)=>key(a)-key(b)||nm(a).localeCompare(nm(b)));
  const best=cols.map(c=>{const vs=ids.map(id=>val(c,id)).filter(v=>v!=null);return vs.length?(elo?Math.max(...vs):Math.min(...vs)):null;});
  const anchor=s.field==='all'?'random forest = 1,000':'1,000 = the in-context models’ average';
  let h=`<thead><tr><th class="grp"></th><th class="grp" colspan="${cols.length}">Labelled rows</th></tr><tr><th class="l">Model</th>`+
    cols.map(c=>`<th class="c${c.m===lbSort?' sorted':''}" data-m="${c.m}" title="Sort by ${c.m.toLocaleString()} labelled rows"><b>${c.m.toLocaleString()}</b><small>${c.tables} tables</small></th>`).join('')+'</tr></thead><tbody>';
  ids.forEach(id=>{const g=s.field==='all'&&id!==V?GROUP[(M[id]||{}).group]||'':'';
    h+=`<tr class="${id===V?'ours':''}"><td class="nm l"${(M[id]||{}).note?` title="${esc(M[id].note)}"`:''}>${esc(nm(id))}${g?`<small>${esc(g)}</small>`:''}</td>`+
      cols.map((c,j)=>{const v=val(c,id),cls=`c${c.m===lbSort?' sc':''}`;if(v==null)return `<td class="${cls} na">–</td>`;
        const t=elo?int(v):v;return `<td class="${cls}" data-id="${esc(id)}" data-m="${c.m}">${v===best[j]?`<span class="best">${t}</span>`:t}</td>`;}).join('')+'</tr>';});
  tb.innerHTML=h+'</tbody>';
  tb.querySelectorAll('th[data-m]').forEach(t=>t.onclick=()=>{lbSort=+t.dataset.m;drawLeaderboard(true);});
  // hover over a cell: its place, and its Elo with the 95% interval (FRONTEND.source.md)
  const w=$(0,'w'),tip=w.querySelector('.tip');
  tb.onmousemove=ev=>{const td=ev.target.closest('td[data-id]');if(!td){tip.style.opacity=0;return;}
    const c=cols.find(x=>x.m===+td.dataset.m),id=td.dataset.id,e=c.elo.get(id);
    tipAt(w,ev,`<b>${esc(nm(id))}</b> · ${c.m.toLocaleString()} labelled rows<br>place ${c.pl.get(id)} of ${c.n}<br>Elo ${e?`${int(e.v)}${e.lo!=null?` (95%: ${int(e.lo)} to ${int(e.hi)})`:''}`:'—'}`);};
  tb.onmouseleave=()=>tip.style.opacity=0;
  $(0,'ctx').textContent=`${BL(s.bench)} · ${taskTxt(s.task)} · ${elo?`Elo (${anchor})`:'place by average rank'}`;
  $(0,'ctx2').textContent=`${sc.n} ${fieldTxt(s.field)} at ${lbSort.toLocaleString()} rows`;
  // headline numbers at the sorted column
  const vp=sc.pl.get(V),ve=sc.elo.get(V),first=ids.filter(id=>id!==V).sort((a,b)=>(sc.pl.get(a)??Infinity)-(sc.pl.get(b)??Infinity))[0],fe=first&&sc.elo.get(first);
  kpis(0,[vp!=null?[`${ord(vp)} of ${sc.n}`,`valli’s place ${among(s.field)} at ${lbSort.toLocaleString()} labelled rows`]:['not run',`valli has no result at ${lbSort.toLocaleString()} rows here`,'nr'],
    ve&&[int(ve.v),`valli’s Elo${ve.lo!=null?` (95% interval ${int(ve.lo)} to ${int(ve.hi)})`:''}; ${anchor}`],
    first&&[fe?int(fe.v):'—',`${esc(nm(first))}’s Elo, the best other model (${ord(sc.pl.get(first))})`]].filter(Boolean));
  $(0,'notes').innerHTML=li([
    'Place: on every held-out split each model is ranked among the models shown (1 = best); the ranks are averaged, and the models are numbered by that average (tied averages share a place). Click a column to sort by it.',
    `Elo: one rating per model from every head-to-head comparison on the same held-out rows (lower log loss or CRPS wins); ${anchor}. A 100-point gap means the higher model wins about 64% of the comparisons. Hover over a cell for its Elo and 95% interval.`,
    '–: no result at that number of rows: the model scored fewer than 95% of the splits there (for example a model that cannot run on so few rows). The models shown are compared on the splits they all scored.',
    ...scopeNotes(s),
    s.field==='all'&&'Rankings and Elo are computed within the models shown, so a model can have a different place among all models than among the in-context models.',
    s.field==='all'&&runNotes(ids).join(' '),
    SPLITS,
    'Elo values are not comparable with the public TabArena leaderboard, which gives each model the whole training fold, scores binary tasks by ROC-AUC and regression by RMSE, and compares a different set of models. Only orderings can be compared.',
    SETUP,
  ]);
  markOverflow();if(anim)fadeRows(tb);}

/* ================= horizontal bars (accuracy, calibration) ================= */
// items: [{name, ours, v, lo, hi, tip}] in display order. Bars start at zero; whiskers are the 95% interval;
// `target` draws a dashed line at the ideal value.
function hbars(p,items,met){const w=$(p,'w'),svg=$(p,'svg');svg.innerHTML='';svg.classList.remove('go');
  const cw=w.clientWidth||1000,nar=cw<600,W=Math.round(cw),RH=nar?21:24,LW=nar?118:200,VW=nar?50:66;
  const X0=LW,X1=W-VW,Y0=26,H=Y0+items.length*RH+30;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const vals=items.flatMap(i=>[i.v,i.lo,i.hi]).filter(v=>v!=null).concat(met.target!=null?[met.target]:[]);
  let lo=Math.min(0,...vals),hi=Math.max(0,...vals);const span=hi-lo||1;
  const step=[.01,.02,.05,.1,.2,.25,.5,1,2,5].find(s=>span/s<=(nar?4:7))||10;lo=Math.floor(lo/step+1e-9)*step;hi=Math.ceil(hi/step-1e-9)*step;
  const dec=Math.max(0,-Math.floor(Math.log10(step)+1e-9)),axis=met.pctAxis?(v=>Math.round(v*100)+'%'):(v=>v.toFixed(dec));
  const xs=v=>X0+(v-lo)/(hi-lo)*(X1-X0),z=xs(0);
  for(let k=0,v=lo;v<=hi+1e-9;v=lo+(++k)*step){const x=xs(v),zero=Math.abs(v)<1e-9;S('line',{x1:x,y1:Y0-6,x2:x,y2:H-24,stroke:zero?INK:RULE,'stroke-width':zero?1.1:.8},svg);
    T(svg,x,H-8,axis(v),{'text-anchor':'middle','font-size':nar?10:11});}
  if(met.target!=null){const x=xs(met.target);S('line',{x1:x,y1:Y0-6,x2:x,y2:H-24,stroke:INK,'stroke-width':1,'stroke-dasharray':'4 3'},svg);}
  T(svg,X0,12,met.dir==='min'?'← lower is better':met.dir==='max'?'higher is better →':`closest to ${pct(met.target,0)} is best (dashed)`,{'font-family':SANS,'font-size':nar?10:11,'font-weight':600,'letter-spacing':.6,fill:INK});
  items.forEach((it,k)=>{const y=Y0+k*RH,cy=y+RH/2,col=it.ours?GR:GREY;
    const nmEl=T(svg,X0-10,cy+4,it.name,{'font-family':SANS,'font-size':nar?12:13.5,'font-weight':it.ours?700:400,fill:it.ours?GR:INK,'text-anchor':'end'});
    for(let n=it.name.length;nmEl.getComputedTextLength()>X0-14&&n>4;)nmEl.textContent=it.name.slice(0,--n)+'…';   // the full name is in the tooltip
    const x=xs(it.v),neg=it.v<0;
    D(S('rect',{x:Math.min(x,z),y:y+RH*.2,width:Math.max(1,Math.abs(x-z)),height:RH*.6,fill:col,class:'grow'+(neg?' neg':'')},svg),.05+k*.018);
    if(it.lo!=null&&it.hi!=null&&it.hi>it.lo){const g=D(S('g',{class:'fade',stroke:INK,'stroke-width':1.1,opacity:.75},svg),.5+k*.018);
      S('line',{x1:xs(it.lo),y1:cy,x2:xs(it.hi),y2:cy},g);S('line',{x1:xs(it.lo),y1:cy-4,x2:xs(it.lo),y2:cy+4},g);S('line',{x1:xs(it.hi),y1:cy-4,x2:xs(it.hi),y2:cy+4},g);}
    D(T(svg,Math.max(x,it.hi!=null?xs(it.hi):x,z)+6,cy+4,met.fmt(it.v),{'font-size':nar?10.5:11.5,fill:it.ours?GR:MID,'font-weight':it.ours?600:400,class:'fade'}),.5+k*.018);
    const hz=S('rect',{x:0,y,width:W,height:RH,fill:'transparent'},svg);tipOn(w,hz,it.tip);});
  return svg;}
function barKey(p){$(p,'key').innerHTML=`<span><i class="swatch" style="background:${GR}"></i>valli</span><span><i class="swatch" style="background:${GREY}"></i>other models</span><span><svg width="28" height="10"><line x1="2" y1="5" x2="26" y2="5" stroke="${INK}" stroke-width="1.2"/><line x1="2" y1="1" x2="2" y2="9" stroke="${INK}"/><line x1="26" y1="1" x2="26" y2="9" stroke="${INK}"/></svg>95% interval</span>`;}

// one measure at one choice, as bars (accuracy and calibration slides)
function drawBars(p,anim,extra){const s=ST[p],met=MET[s.measure],cell=cellOf(s,s.m,s.measure),ar=cellOf(s,s.m,'avg_rank'),pl=data.place(ar);
  $(p,'ctx').textContent=`${met.name} · ${BL(s.bench)} · ${taskTxt(s.task)} · ${s.m.toLocaleString()} labelled rows`;
  $(p,'ctx2').textContent=cell?`${cell.rows.length} ${fieldTxt(s.field)} · ${cell.nTables} ${met.task} tables`:'';
  const rows=cell?[...cell.rows].sort((a,b)=>better(met,a.v,b.v)||nm(a.model).localeCompare(nm(b.model))):[];
  const items=rows.map(r=>({name:nm(r.model),ours:r.model===V,v:r.v,lo:r.lo,hi:r.hi,
    tip:`<b>${esc(nm(r.model))}</b><br>${esc(met.name)} ${met.fmt(r.v)}${r.lo!=null&&r.hi>r.lo?` (95%: ${met.fmt(r.lo)} to ${met.fmt(r.hi)})`:''}${pl.has(r.model)?`<br>place ${pl.get(r.model)} of ${ar.fieldSize} by average rank`:''}`}));
  const svg=hbars(p,items,met);barKey(p);
  $(p,'notes').innerHTML=li([met.def,
    met.dir!=='target'&&'Sorted best first.',
    !rows.some(r=>r.model===V)&&'valli has no result in this choice.',
    ...extra,
    ...scopeNotes(s,{clsShown:met.task==='classification',accuracy:p===1}),
    s.task==='all'&&`Both tasks: ${met.name} is a ${met.task} measure, so it covers the ${met.task} tables only.`,
    INTERVALS,SHOWN,
    s.field==='all'&&runNotes(rows.map(r=>r.model)).join(' ')]);
  if(anim)go(svg);else svg.classList.add('go');}

function drawAccuracy(anim){drawBars(1,anim,[]);}

/* ================= calibration ================= */
let CAL=null,calLoading=false;
function drawCalibration(anim){drawBars(2,anim,[]);drawDiagrams(anim);}

// valli next to the best-placed in-context models of this choice, as small multiples: reliability curves for a
// classification measure, quantile calibration curves for a regression one
function drawDiagrams(anim){const s=ST[2],cls=MET[s.measure].task==='classification',host2=$(2,'diag');
  if(!CAL){host2.innerHTML='<div class="loading" style="grid-column:1/-1">Loading the calibration curves…</div>';
    if(!calLoading){calLoading=true;data.calibration().then(c=>{CAL=c;if(alive&&page===2)drawDiagrams(true);}).catch(e=>{console.error(e);host2.innerHTML='<div class="loading" style="grid-column:1/-1">The calibration curves could not be loaded.</div>';});}
    return;}
  const ct=cls?'classification':'regression',ar=data.cell(s.m,s.bench,ct,'in_context','avg_rank'),pl=data.place(ar);
  const sc=data.cell(s.m,s.bench,ct,'in_context',cls?'ece':'cal_err'),scoreOf=id=>((sc?sc.rows:[]).find(r=>r.model===id)||{}).v;
  const ic=[...pl.keys()].sort((a,b)=>pl.get(a)-pl.get(b)),hasV=ic.includes(V);
  const pick=(hasV?[V]:[]).concat(ic.filter(id=>id!==V).slice(0,hasV?5:6));
  $(2,'dctx').textContent=`${cls?'Reliability curves':'Quantile calibration'} · ${BL(s.bench)} · ${s.m.toLocaleString()} labelled rows: ${hasV?'valli and the five':'the six'} best-placed in-context models (${ct})`;
  host2.innerHTML='';const w=$(2,'dw');
  pick.forEach((id,k)=>{const ours=id===V,col=ours?GR:INK,cell=document.createElement('div');host2.appendChild(cell);
    const score=scoreOf(id);
    cell.innerHTML=`<div class="qh${ours?' ours':''}">${esc(nm(id))}<span>${score==null?'':`${cls?'ECE':'quantile error'} ${f3(score)}`}</span></div>`;
    const svg=S('svg',{viewBox:'0 0 260 262'},cell),x0=42,y0=12,Sz=200,px=v=>x0+v*Sz,py=v=>y0+Sz-v*Sz;
    [0,.25,.5,.75,1].forEach(v=>{S('line',{x1:px(v),y1:y0,x2:px(v),y2:y0+Sz,stroke:RULE,'stroke-width':v%.5?0.5:1},svg);S('line',{x1:x0,y1:py(v),x2:x0+Sz,y2:py(v),stroke:RULE,'stroke-width':v%.5?0.5:1},svg);
      if(v%.5===0){T(svg,px(v),y0+Sz+15,`${v*100}%`,{'text-anchor':'middle','font-size':9});T(svg,x0-6,py(v)+3.5,`${v*100}%`,{'text-anchor':'end','font-size':9});}});
    T(svg,x0+Sz/2,y0+Sz+34,cls?'CONFIDENCE':'QUANTILE LEVEL',{'text-anchor':'middle','font-size':8,'letter-spacing':1,fill:INK});
    T(svg,0,0,cls?'ACCURACY':'SHARE BELOW',{'text-anchor':'middle','font-size':8,'letter-spacing':1,fill:INK,transform:`translate(11 ${y0+Sz/2}) rotate(-90)`});
    S('line',{x1:px(0),y1:py(0),x2:px(1),y2:py(1),stroke:INK,'stroke-width':1,'stroke-dasharray':'3 3'},svg);
    // classification: bins with under 0.1% of the model's predictions are not drawn (a handful of rows gives spikes)
    const use=cls?CAL.rel(s.m,s.bench,id).filter(b=>b.share>=.001&&b.x!=null&&b.y!=null).map(b=>({x:b.x,y:b.y,tip:`<b>${esc(nm(id))}</b><br>confidence ${pct(b.lo,0)}–${pct(b.hi,0)}: ${pct(b.share)} of predictions<br>mean confidence ${pct(b.x)}, accuracy ${pct(b.y)}`}))
                 :CAL.qc(s.m,s.bench,id).filter(q=>q.y!=null).map(q=>({x:q.level,y:q.y,tip:`<b>${esc(nm(id))}</b><br>${pct(q.y)} of true values below the predicted ${pct(q.level,1).replace('.0%','%')} quantile`}));
    if(use.length>1)D(S('path',{d:use.map((q,j)=>(j?'L':'M')+px(q.x).toFixed(1)+' '+py(q.y).toFixed(1)).join(''),fill:'none',stroke:col,'stroke-width':ours?2.4:1.6,'stroke-linejoin':'round',class:'fade'},svg),.2+k*.06);
    use.forEach((q,j)=>{D(S('circle',{cx:px(q.x),cy:py(q.y),r:ours?3.4:2.8,fill:ours?GR:PANEL,stroke:col,'stroke-width':1.3,class:'pop'},svg),.3+k*.06+j*.02);
      const hz=S('circle',{cx:px(q.x),cy:py(q.y),r:9,fill:'transparent'},svg);tipOn(w,hz,q.tip);});
    if(!use.length)T(svg,x0+Sz/2,y0+Sz/2,'no curve',{'text-anchor':'middle','font-family':SANS,'font-size':12,fill:MID});
    if(anim)go(svg);else svg.classList.add('go');});
  $(2,'dkey').innerHTML=`<span><svg width="28" height="10"><line x1="1" y1="5" x2="27" y2="5" stroke="${GR}" stroke-width="2.4"/></svg>valli</span><span><svg width="28" height="10"><line x1="1" y1="5" x2="27" y2="5" stroke="${INK}" stroke-width="1.6"/></svg>other models</span><span><svg width="28" height="10"><line x1="1" y1="5" x2="27" y2="5" stroke="${INK}" stroke-dasharray="3 3"/></svg>perfect calibration</span>`;
  $(2,'dnotes').innerHTML=li([
    cls?'x: mean top-class probability of the predictions in a bin; y: share of them predicted correctly. One point per confidence bin (15 equal-width bins); bins holding under 0.1% of a model’s predictions are not drawn, because a handful of rows gives spikes that mean nothing.'
       :'x: the level of a predicted quantile (2.5% to 97.5%); y: share of true values below it.',
    `The models are placed by average rank among the in-context models on the ${ct} tables; the number beside each name is its ${cls?'expected calibration error':'quantile calibration error'} from the same results. The curves use each model’s own scored splits.`,
    !hasV&&'valli has no result in this choice.',
  ]);}

/* ================= drawing, lazily per slide ================= */
const DRAW=[drawLeaderboard,drawAccuracy,drawCalibration],drawnW=[0,0,0];
let alive=true;
function draw(p,anim){if(!slides[p]||slides[p].hidden)return;drawnW[p]=slides[p].clientWidth;DRAW[p](anim);}
[0,1,2].forEach(p=>{normalize(p);renderBar(p);});

/* ================= carousel: the page's tabs call show(); slides and their control bars swap in place ================= */
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
let page=-1;
const show=(i,dir=0)=>{i=Math.max(0,Math.min(slides.length-1,i|0));if(i===page)return;page=i;
  const enter=(el,dx,ms)=>{if(!dir||still())return;el.animate([{opacity:0,transform:`translateX(${dir*dx}px)`},{opacity:1,transform:'none'}],{duration:ms,easing:'cubic-bezier(.2,.7,.2,1)'});};
  slides.forEach(el=>{const on=+el.dataset.p===i;el.hidden=!on;if(on)enter(el,64,560);});
  bars.forEach(el=>{const on=+el.dataset.p===i;el.hidden=!on;if(on)enter(el,28,420);});
  drawnW[i]=slides[i].clientWidth;DRAW[i](true);markOverflow();};
show(opt.page);
// charts are drawn at their container's width: redraw the shown slide when it changes
const ro=new ResizeObserver(()=>{markOverflow();if(page>0&&Math.abs(slides[page].clientWidth-drawnW[page])>24){drawnW[page]=slides[page].clientWidth;DRAW[page](false);}});ro.observe(host);

  const api = host.__bx = {
    show,
    destroy() { alive = false; ro.disconnect(); host.innerHTML = ''; host.classList.remove('vxb'); delete host.dataset.mounted; delete host.__bx; },
  };
  return api;
}
