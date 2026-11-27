// The Benchmarks page's content, from the design's benchmarks.js (Benchmarks.dc.html): styles scoped under .vxb.
// The design's layout (three slides, Leaderboard / Accuracy / Calibration, that swap in place, one sticky control bar
// per slide; the page draws the tabs and calls show()) and figure types, with what the valli team asked these pages
// to show (data/benchmarks/v2/README.source.md, "What we want shown"): per benchmark and task, at 50 labelled rows by
// default and any other context size in the data, among the in-context models or all models: the leaderboard (place,
// win rate, accuracy or R², calibration error) and the overall one, valli at every context size, accuracy and
// calibration-error bars with 95% intervals, and reliability diagrams / quantile calibration plots.
// The numbers are the team's files (data/benchmarks/v2/*.csv, parsed by ../benchdata.ts); nothing is computed here
// beyond choosing, sorting and formatting rows. The page as it rendered the earlier benchmarks is kept, not
// imported, in benchmarks.v1.js and benchmarks.v0.js.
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

// One control bar per slide (the design's); the four option rows are rebuilt from what the data has for the choice.
const BAR = p => `<div class="bx-ctrls" data-p="${p}" role="group" aria-label="${['Leaderboard', 'Accuracy', 'Calibration'][p]} options"${p ? ' hidden' : ''}>`
  + [['bench', 'Benchmark'], ['task', 'Task'], ['m', 'Labelled rows'], ['field', 'Models']].map(([k, l]) => `<div class="seg" data-k="${k}"><span class="lab">${l}</span><div class="pills"></div></div>`).join('') + '</div>';
const SWIPE = '<div class="swipe">Swipe the table for more columns →</div>';
const HTML = `<div class="bx">
  <div class="bx-bar"><div class="bx-bar-in">${BAR(0)}${BAR(1)}${BAR(2)}</div></div>

  <!-- ========== LEADERBOARD ========== -->
  <div class="bx-slide" data-p="0">
    <section class="sec" id="leaderboard">
      <div class="sh"><h2>Leaderboard</h2><p>Every model sees the same labelled rows of each table (the context) and predicts the same held-out rows. Win rate is the share of head-to-head comparisons a model wins against the others on those rows. In-context models predict from the context without training on the table; “All models” adds foundation models that fine-tune on each table and classical models trained per table.</p></div>
      <div class="kpis" data-r="kpis"></div>
      <div class="card">
        <div class="chd"><span class="desc" data-r="ctx"></span><span class="mono" data-r="ctx2"></span></div>
        <div class="tw"><table class="t" data-r="lb"></table></div>${SWIPE}
        <div class="tfoot"><ul class="stars" data-r="notes"></ul></div>
      </div>
      <div class="card" data-r="bymCard">
        <div class="chd"><span class="desc" data-r="bymCtx"></span></div>
        <div class="tw"><table class="t" data-r="bym"></table></div>${SWIPE}
        <div class="tfoot"><ul class="stars" data-r="bymNotes"></ul></div>
      </div>
    </section>
  </div>

  <!-- ========== ACCURACY ========== -->
  <div class="bx-slide" data-p="1" hidden>
    <section class="sec" id="accuracy">
      <div class="sh"><h2>Accuracy</h2><p>Share of held-out rows classified correctly, and R² of the predictions for regression. Higher is better.</p></div>
      <div class="card">
        <div class="chd"><span class="desc" data-r="ctx"></span><span class="mono" data-r="ctx2"></span></div>
        <div class="cb"><div class="pw" data-r="w"><svg data-r="svg"></svg><div class="tip"></div></div></div>
        <div class="cft"><div class="key" data-r="key"></div><ul class="stars" data-r="notes"></ul></div>
      </div>
    </section>
  </div>

  <!-- ========== CALIBRATION ========== -->
  <div class="bx-slide" data-p="2" hidden>
    <section class="sec" id="calibration">
      <div class="sh"><h2>Calibration</h2><p>Whether a model’s stated confidence matches how often it is right: expected calibration error for classification, quantile calibration error for regression. Lower is better.</p></div>
      <div class="card">
        <div class="chd"><span class="desc" data-r="ctx"></span><span class="mono" data-r="ctx2"></span></div>
        <div class="cb"><div class="pw" data-r="w"><svg data-r="svg"></svg><div class="tip"></div></div></div>
        <div class="cft"><div class="key" data-r="key"></div><ul class="stars" data-r="notes"></ul></div>
      </div>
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
  if (!document.getElementById('vxb-style')) { const st = document.createElement('style'); st.id = 'vxb-style'; st.textContent = CSS + CSS_MORE + CSS_V1 + CSS_V2; document.head.appendChild(st); }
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
const D=(el,s)=>{el.style.transitionDelay=s+'s';return el;};
function go(svg){requestAnimationFrame(()=>requestAnimationFrame(()=>svg.classList.add('go')));}
function tipOn(w,el,h){const t=w.querySelector('.tip');el.addEventListener('mousemove',ev=>{const r=w.getBoundingClientRect();t.innerHTML=h;t.style.left=(ev.clientX-r.left)+'px';t.style.top=(ev.clientY-r.top)+'px';t.style.opacity=1;});el.addEventListener('mouseleave',()=>t.style.opacity=0);}
function markOverflow(){host.querySelectorAll('.tw').forEach(w=>w.classList.toggle('ovf',w.scrollWidth>w.clientWidth+2));}
function fadeRows(tb){[...tb.querySelectorAll('tbody tr')].forEach((r,i)=>{r.style.opacity=0;setTimeout(()=>r.style.opacity=1,10*i);});}

/* ================= data ================= */
const V='valli';
const BENCH=[['overall','Overall'],['tabarena','TabArena'],['scientific','Real scientific'],['business','Real business']];
const BL=k=>BENCH.find(b=>b[0]===k)[1];
const TASKS=[['classification','Classification'],['regression','Regression']];
const FIELDS=[['in_context','In-context models'],['all','All models']];
const KIND={'in-context foundation model':'in-context','fine-tuning foundation model':'fine-tunes on each table','classical (trained per table)':'trained per table',valli:''};
const SMALL=new Set(['scientific','business']);   // too few tables to resample: intervals are over repetitions
const cellRows=(b,t,m,f)=>data.lb.filter(r=>r.bench===b&&r.task===t&&r.m===m&&r.field===f);
const msOf=(b,t)=>b==='overall'?[...new Set(data.overall.map(r=>r.m))].sort((x,y)=>x-y):[...new Set(data.lb.filter(r=>r.bench===b&&(t==='both'||r.task===t)).map(r=>r.m))].sort((x,y)=>x-y);
const LOW=m=>m<25||m===32||m===64;                // the separate low-context run (8, 16, 32, 64 rows)
const VALLI_MAX=Math.max(...data.byM.filter(r=>r.ran).map(r=>r.m));
const accName=t=>t==='regression'?'R²':'accuracy';
const accF=t=>t==='regression'?f3:pct;
const calShort=t=>t==='regression'?'QCE':'ECE';
const nameOf=(r,b,f)=>{const k=f==='all'?KIND[r.kind]||'':'',n=(data.notes[r.model]||{})[b]||'';return `${esc(r.name)}${k&&r.model!==V?`<small>${esc(k)}</small>`:''}${n?`<small title="${esc(n)}">${esc(n)}</small>`:''}`;};
const intervalNote=b=>b==='overall'?'95% intervals: bootstrap over tables, resampled within each benchmark (1,000 draws).':SMALL.has(b)?`95% intervals here are over repetitions: ${BL(b)} has too few tables to resample them, so the interval shows the spread over repeated draws of the labelled rows, not across datasets.`:'95% intervals: bootstrap over tables (1,000 draws).';
const COMMON=[
  'valli’s one-time set-up uses up to 1,000 labelled rows of each table, set aside and never scored; the other models see only the context rows.',
  'Two more in-context models, Inpriora and LimiX-2-1016, are still being run and will be added; places and win rates may shift.',
];

/* ================= controls: one state per slide ================= */
const ST=[{bench:'overall',task:'both',m:50,field:'in_context'},{bench:'overall',task:'classification',m:50,field:'in_context'},{bench:'tabarena',task:'classification',m:50,field:'in_context'}];
const slides=[...host.querySelectorAll('.bx-slide')],bars=[...host.querySelectorAll('.bx-ctrls')];
const $=(p,k)=>slides[p].querySelector(`[data-r="${k}"]`);
function options(p){const s=ST[p];
  return {bench:BENCH.filter(([k])=>p<2||k!=='overall'),
    task:(p===0&&s.bench==='overall'?[['both','Both']]:[]).concat(TASKS),
    m:msOf(s.bench,s.task).map(m=>[m,m.toLocaleString()]),
    field:FIELDS};}
function normalize(p){const s=ST[p];
  if(s.task==='both'&&!(p===0&&s.bench==='overall'))s.task='classification';
  const ms=msOf(s.bench,s.task);
  if(!ms.includes(s.m))s.m=ms.includes(50)?50:ms.reduce((a,b)=>Math.abs(Math.log(b/s.m))<Math.abs(Math.log(a/s.m))?b:a);}
function renderBar(p){const o=options(p),s=ST[p];
  bars[p].querySelectorAll('.seg').forEach(seg=>{const k=seg.dataset.k,box=seg.querySelector('.pills');box.innerHTML='';
    o[k].forEach(([v,l])=>{const b=document.createElement('button');b.type='button';b.textContent=l;b.setAttribute('aria-pressed',v===s[k]?'true':'false');
      b.onclick=()=>{if(s[k]===v)return;s[k]=v;normalize(p);renderBar(p);draw(p,true);};box.appendChild(b);});});}

/* ================= leaderboard ================= */
let lbSort='place';
function kpis(p,items){$(p,'kpis').innerHTML=items.map(([b,s,cls])=>`<div class="${cls||''}"><b>${b}</b><span>${s}</span></div>`).join('');}
function drawLeaderboard(anim){const s=ST[0],tb=$(0,'lb'),notes=[];let h='',rows,valli,cols;
  const fieldTxt=s.field==='all'?'all models':'in-context models';
  if(s.bench==='overall'){
    if(s.task==='both'){
      rows=data.overall.filter(r=>r.m===s.m&&r.field===s.field).map(r=>({...r,ranked:true,winV:r.win.v}));
      cols=[['win','Win rate',r=>r.win.v,'max'],['mr','Mean rank',r=>r.meanRank,'min'],['ca','Clf. accuracy',r=>r.clfAcc,'max',pct],['cc','Clf. ECE',r=>r.clfCal,'min',f3],['ra','Reg. R²',r=>r.regAcc,'max',f3],['rc','Reg. QCE',r=>r.regCal,'min',f3],['cv','Reg. 90% coverage',r=>r.regCov90==null?null:-Math.abs(r.regCov90-.9),'max',null,r=>pct(r.regCov90)]];
      notes.push('All three benchmarks together: each counts one third, datasets count equally within a benchmark, classification and regression tables are pooled.',
        'The field: models with at least 95% of the tasks in all six benchmark × task cells, plus valli; models that only classify are absent.',
        'Accuracy and R² as in the benchmark tables; ECE: expected calibration error (classification); QCE: quantile calibration error (regression); 90% coverage: share of true values inside the predicted 90% interval (90% is ideal).');
    }else{
      rows=data.overallTask.filter(r=>r.m===s.m&&r.field===s.field&&r.task===s.task).map(r=>({...r,ranked:true}));
      cols=[['win','Win rate',r=>r.win.v,'max'],['acc',s.task==='regression'?'R²':'Accuracy',r=>r.acc.v,'max',accF(s.task)],['cal',calShort(s.task),r=>r.cal.v,'min',f3]];
      notes.push(`All three benchmarks together, ${s.task} tables only: each benchmark counts one third, datasets count equally within it. The field: models with at least 95% of the tasks in all three ${s.task} cells, plus valli.`);
    }
    $(0,'ctx').textContent=`Overall · ${s.task==='both'?'both tasks':s.task} · ${s.m} labelled rows`;
    $(0,'ctx2').textContent=`${rows.length} ${fieldTxt}`;
    notes.push(intervalNote('overall'));
  }else{
    rows=cellRows(s.bench,s.task,s.m,s.field);
    cols=[['win','Win rate',r=>r.win.v,'max'],['acc',s.task==='regression'?'R²':'Accuracy',r=>r.acc.v,'max',accF(s.task)],['cal',calShort(s.task),r=>r.cal.v,'min',f3]];
    if(s.task==='regression')cols.push(['cv','90% coverage',r=>r.cov90==null?null:-Math.abs(r.cov90-.9),'max',null,r=>pct(r.cov90)]);
    cols.push(['mr','Mean rank',r=>r.meanRank,'min',v=>v==null?'—':v.toFixed(2)]);
    const any=rows[0];
    $(0,'ctx').textContent=`${BL(s.bench)} · ${s.task} · ${s.m.toLocaleString()} labelled rows`;
    $(0,'ctx2').textContent=any?`${any.fieldSize} ranked ${fieldTxt} · ${any.fieldTables} tables · ${any.fieldTasks.toLocaleString()} tasks`:'';
    notes.push(`Win rate: per task, the share of head-to-head comparisons won against the other models shown (ties count one half), by ${s.task==='regression'?'CRPS divided by the target’s standard deviation':'log loss'}, averaged over the tasks every ranked model completed. Place: 1 + the number of models with a lower mean rank; mean rank orders the models the same way.`,
      `${s.task==='regression'?'R²: of the point predictions on the held-out rows. QCE: mean distance between the share of true values below each predicted quantile and that quantile’s level. 90% coverage: share of true values inside the predicted 90% interval; 90% is ideal.':'Accuracy: share of held-out rows whose most probable class is right. ECE: expected calibration error of the top-class probability (15 bins per task, averaged).'}`,
      intervalNote(s.bench));
    if(LOW(s.m))notes.push(`${s.m} labelled rows comes from a separate low-context run with 13 other models only.`);
    const unr=rows.filter(r=>!r.ranked).length;
    if(unr)notes.push(`${unr} model${unr>1?'s':''} completed fewer than 95% of the tasks (greyed, last): ${unr>1?'their':'its'} means cover only the tasks ${unr>1?'they':'it'} completed and do not compare.`);
  }
  valli=rows.find(r=>r.model===V);
  // sort: place by default, or a clicked column (best first); unranked rows always last
  const col=cols.find(c=>c[0]===lbSort),key=r=>{if(!col)return r.place??Infinity;const v=col[2](r);return v==null?Infinity:col[3]==='max'?-v:v;};
  const ranked=rows.filter(r=>r.ranked).sort((a,b)=>key(a)-key(b)||(a.place??0)-(b.place??0)),unranked=rows.filter(r=>!r.ranked);
  const best=cols.map(c=>{const vs=ranked.map(c[2]).filter(v=>v!=null);return vs.length?(c[3]==='max'?Math.max(...vs):Math.min(...vs)):null;});
  const fmt=(c,r)=>{if(c[5])return c[5](r);const v=c[2](r);if(c[0]==='win')return pct(v);return c[4]?c[4](v):(v==null?'—':v.toFixed(2));};
  h=`<thead><tr><th class="l" data-s="place">Place</th><th class="l">Model</th>${cols.map(c=>`<th data-s="${c[0]}"${lbSort===c[0]?' class="sorted"':''}>${c[1]}</th>`).join('')}</tr></thead><tbody>`;
  const line=r=>`<tr class="${r.model===V?'ours':''}${r.ranked?'':' unr'}"><td class="rk">${r.ranked&&r.place!=null?r.place:'—'}</td><td class="nm l">${nameOf(r,s.bench,s.field)}</td>`+
    cols.map((c,j)=>{const v=c[2](r),t=fmt(c,r),b=r.ranked&&v!=null&&v===best[j];const ci=c[0]==='win'&&r.win&&r.win.lo!=null?`<span class="ci">${(r.win.lo*100).toFixed(1)}–${(r.win.hi*100).toFixed(1)}</span>`:'';return `<td>${b?`<span class="best">${t}</span>`:t}${ci}</td>`;}).join('')+'</tr>';
  ranked.forEach(r=>h+=line(r));
  if(!valli&&s.bench!=='overall')h+=`<tr class="ours sep"><td class="rk">—</td><td class="nm l">valli</td><td class="nr" colspan="${cols.length}">not run: valli was run up to ${VALLI_MAX} labelled rows</td></tr>`;
  if(unranked.length){h+=`<tr class="sep"><td colspan="${cols.length+2}">Completed fewer than 95% of the tasks: means over the tasks they completed, not comparable</td></tr>`;unranked.forEach(r=>h+=line(r));}
  tb.innerHTML=h+'</tbody>';
  tb.querySelectorAll('th[data-s]').forEach(t=>t.onclick=()=>{lbSort=t.dataset.s;drawLeaderboard(true);});
  // headline numbers for this choice
  const others=ranked.filter(r=>r.model!==V).sort((a,b)=>(a.place??0)-(b.place??0)),next=others[0];
  const n=s.bench==='overall'?rows.length:(rows[0]||{}).fieldSize;
  if(valli&&valli.place!=null){
    kpis(0,[[`${ord(valli.place)} of ${n}`,`valli’s place among the ${fieldTxt}`],
      [pct(valli.win.v),`valli’s win rate${valli.win.lo!=null?` (95% interval ${pct(valli.win.lo)} to ${pct(valli.win.hi)})`:''}`],
      next?[pct(next.win.v),`${esc(next.name)}, the best other model (${ord(next.place)})`]:null].filter(Boolean));
  }else kpis(0,[['not run',`valli was run up to ${VALLI_MAX} labelled rows`,'nr'],next?[pct(next.win.v),`${esc(next.name)}’s win rate, first here`]:null].filter(Boolean));
  $(0,'notes').innerHTML=notes.concat(COMMON).map(t=>`<li>${esc(t)}</li>`).join('');
  drawByM(anim);markOverflow();if(anim)fadeRows(tb);}

// valli at every number of labelled rows, for the chosen benchmark, task and field
function drawByM(anim){const s=ST[0],card=$(0,'bymCard');
  if(s.bench==='overall'){card.hidden=true;return;}card.hidden=false;
  const rows=data.byM.filter(r=>r.bench===s.bench&&r.task===s.task&&r.field===s.field).sort((a,b)=>a.m-b.m),tb=$(0,'bym');
  $(0,'bymCtx').textContent=`valli at every number of labelled rows: ${BL(s.bench)}, ${s.task}, ${s.field==='all'?'all models':'in-context models'}`;
  let h=`<thead><tr><th class="l">Labelled rows</th><th class="l">valli’s place</th><th>Win rate</th><th>${s.task==='regression'?'R²':'Accuracy'}</th><th>${calShort(s.task)}</th><th class="l">Best other model</th><th>Its place</th><th>Its win rate</th></tr></thead><tbody>`;
  rows.forEach(r=>{const a=accF(s.task);
    h+=`<tr class="${r.m===s.m?'cur':''}"><td class="nm l">${r.m.toLocaleString()}</td>`+(r.ran
      ?`<td class="l" style="color:${GR}">${ord(r.place)} of ${r.fieldSize}</td><td>${pct(r.win)}</td><td>${a(r.acc)}</td><td>${f3(r.cal)}</td>`
      :`<td class="l nr" colspan="4">not run</td>`)+
      `<td class="l">${esc(r.best.name)}</td><td>${r.best.place==null?'—':r.best.place}</td><td>${pct(r.best.win)}</td></tr>`;});
  tb.innerHTML=h+'</tbody>';
  $(0,'bymNotes').innerHTML=[`Each row is its own field: the models that completed at least 95% of that setting’s tasks. 8, 16, 32 and 64 rows come from a separate low-context run with 13 other models only.`,`valli was run up to ${VALLI_MAX} labelled rows; “not run” above that. The current choice is highlighted.`].map(t=>`<li>${esc(t)}</li>`).join('');
  if(anim)fadeRows(tb);}

/* ================= horizontal bars (accuracy, calibration error) ================= */
// items: [{name, ours, v, lo, hi, tip}] in display order. Bars start at zero; whiskers are the 95% interval.
function hbars(p,items,{fmt,lowerBetter,axis}){const w=$(p,'w'),svg=$(p,'svg');svg.innerHTML='';svg.classList.remove('go');
  const cw=w.clientWidth||1000,nar=cw<600,W=Math.round(cw),RH=nar?21:24,LW=nar?118:200,VW=nar?44:62;
  const X0=LW,X1=W-VW,Y0=26,H=Y0+items.length*RH+30;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const vals=items.flatMap(i=>[i.v,i.lo,i.hi]).filter(v=>v!=null);
  let lo=Math.min(0,...vals),hi=Math.max(0,...vals);const span=hi-lo||1;
  const step=[.01,.02,.05,.1,.2,.25,.5,1].find(s=>span/s<=(nar?4:7))||1;lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;
  const xs=v=>X0+(v-lo)/(hi-lo)*(X1-X0),z=xs(0);
  for(let v=lo;v<=hi+1e-9;v+=step){const x=xs(v);S('line',{x1:x,y1:Y0-6,x2:x,y2:H-24,stroke:Math.abs(v)<1e-9?INK:RULE,'stroke-width':Math.abs(v)<1e-9?1.1:.8},svg);
    T(svg,x,H-8,axis(v),{'text-anchor':'middle','font-size':nar?10:11});}
  T(svg,X0,12,lowerBetter?'← lower is better':'higher is better →',{'font-family':SANS,'font-size':nar?10:11,'font-weight':600,'letter-spacing':.6,fill:INK,'text-anchor':lowerBetter?'start':'start'});
  items.forEach((it,k)=>{const y=Y0+k*RH,cy=y+RH/2,col=it.ours?GR:GREY;
    const nm=T(svg,X0-10,cy+4,it.name,{'font-family':SANS,'font-size':nar?12:13.5,'font-weight':it.ours?700:400,fill:it.ours?GR:INK,'text-anchor':'end'});
    for(let n=it.name.length;nm.getComputedTextLength()>X0-14&&n>4;)nm.textContent=it.name.slice(0,--n)+'…';   // the full name is in the tooltip
    if(it.v==null){T(svg,z+6,cy+4,'not run',{'font-family':SANS,'font-size':12.5,fill:MID});return;}
    const x=xs(it.v),neg=it.v<0;
    D(S('rect',{x:Math.min(x,z),y:y+RH*.2,width:Math.max(1,Math.abs(x-z)),height:RH*.6,fill:col,class:'grow'+(neg?' neg':'')},svg),.05+k*.018);
    if(it.lo!=null&&it.hi!=null){const g=D(S('g',{class:'fade',stroke:INK,'stroke-width':1.1,opacity:.75},svg),.5+k*.018);
      S('line',{x1:xs(it.lo),y1:cy,x2:xs(it.hi),y2:cy},g);S('line',{x1:xs(it.lo),y1:cy-4,x2:xs(it.lo),y2:cy+4},g);S('line',{x1:xs(it.hi),y1:cy-4,x2:xs(it.hi),y2:cy+4},g);}
    D(T(svg,Math.max(x,it.hi!=null?xs(it.hi):x,z)+6,cy+4,fmt(it.v),{'font-size':nar?10.5:11.5,fill:it.ours?GR:MID,'font-weight':it.ours?600:400,class:'fade'}),.5+k*.018);
    const hz=S('rect',{x:0,y,width:W,height:RH,fill:'transparent'},svg);tipOn(w,hz,it.tip);});
  return svg;}
function barKey(p){$(p,'key').innerHTML=`<span><i class="swatch" style="background:${GR}"></i>valli</span><span><i class="swatch" style="background:${GREY}"></i>other models</span><span><svg width="28" height="10"><line x1="2" y1="5" x2="26" y2="5" stroke="${INK}" stroke-width="1.2"/><line x1="2" y1="1" x2="2" y2="9" stroke="${INK}"/><line x1="26" y1="1" x2="26" y2="9" stroke="${INK}"/></svg>95% interval</span>`;}
// rows of one choice for a chart: [{model,name,kind,place,ranked,acc,cal,cov90}] (overall: per task)
function chartRows(s){return s.bench==='overall'?data.overallTask.filter(r=>r.m===s.m&&r.field===s.field&&r.task===s.task).map(r=>({...r,ranked:true})):cellRows(s.bench,s.task,s.m,s.field);}
function chartCtx(p,s,rows,what){const n=rows.filter(r=>r.ranked).length;
  $(p,'ctx').textContent=`${what} · ${s.bench==='overall'?'Overall':BL(s.bench)} · ${s.task} · ${s.m.toLocaleString()} labelled rows`;
  $(p,'ctx2').textContent=`${n} ${s.field==='all'?'models':'in-context models'}`;}
function chartNotes(p,s,rows,extra){const notes=[...extra,intervalNote(s.bench)],unr=rows.filter(r=>!r.ranked).length;
  if(!rows.some(r=>r.model===V))notes.unshift(`valli was run up to ${VALLI_MAX} labelled rows; it is not in this setting.`);
  if(unr)notes.push(`${unr} model${unr>1?'s':''} that completed fewer than 95% of the tasks ${unr>1?'are':'is'} left out.`);
  if(s.bench!=='overall'&&LOW(s.m))notes.push(`${s.m} labelled rows comes from a separate low-context run with 13 other models only.`);
  $(p,'notes').innerHTML=notes.map(t=>`<li>${esc(t)}</li>`).join('');}

function drawAccuracy(anim){const s=ST[1],rows=chartRows(s),a=accF(s.task);
  chartCtx(1,s,rows,s.task==='regression'?'R²':'Accuracy');
  const items=rows.filter(r=>r.ranked&&r.acc.v!=null).sort((x,y)=>y.acc.v-x.acc.v).map(r=>({name:r.name,ours:r.model===V,v:r.acc.v,lo:r.acc.lo,hi:r.acc.hi,
    tip:`<b>${esc(r.name)}</b><br>${accName(s.task)} ${a(r.acc.v)}${r.acc.lo!=null?` (95%: ${a(r.acc.lo)} to ${a(r.acc.hi)})`:''}<br>place ${r.place} by win rate`}));
  const svg=hbars(1,items,{fmt:a,lowerBetter:false,axis:s.task==='regression'?(v=>v.toFixed(Math.abs(v)<1&&v!==0?2:0)):(v=>Math.round(v*100)+'%')});
  barKey(1);chartNotes(1,s,rows,[s.task==='regression'?'R² of the point predictions on the held-out rows; 1 is perfect, 0 is no better than predicting the mean, and it can be negative.':'Share of held-out rows whose most probable class is right.','Sorted best first. Places come from the win rate (Leaderboard), which compares models task by task; accuracy is a mean over tasks.']);
  if(anim)go(svg);else svg.classList.add('go');}

/* ================= calibration ================= */
let CAL=null,calLoading=false;
function drawCalibration(anim){const s=ST[2],rows=chartRows(s);
  chartCtx(2,s,rows,s.task==='regression'?'Quantile calibration error':'Expected calibration error');
  const items=rows.filter(r=>r.ranked&&r.cal.v!=null).sort((x,y)=>x.cal.v-y.cal.v).map(r=>({name:r.name,ours:r.model===V,v:r.cal.v,lo:r.cal.lo,hi:r.cal.hi,
    tip:`<b>${esc(r.name)}</b><br>${calShort(s.task)} ${f3(r.cal.v)}${r.cal.lo!=null?` (95%: ${f3(r.cal.lo)} to ${f3(r.cal.hi)})`:''}${s.task==='regression'&&r.cov90!=null?`<br>90% interval covers ${pct(r.cov90)} of true values`:''}<br>place ${r.place} by win rate`}));
  const svg=hbars(2,items,{fmt:f3,lowerBetter:true,axis:v=>v.toFixed(2)});
  barKey(2);chartNotes(2,s,rows,[s.task==='regression'?'Quantile calibration error: for p = 0.05, 0.10, …, 0.95, the distance between the share of true values below the predicted p-quantile and p, averaged; per task, then over tasks. 0 is perfect.':'Expected calibration error of the top-class probability: 15 equal-width bins per task, then averaged over tasks. 0 is perfect.','Sorted best (lowest) first.']);
  if(anim)go(svg);else svg.classList.add('go');
  drawDiagrams(anim);}

// valli next to the best in-context models of this setting (by place), as small multiples
function drawDiagrams(anim){const s=ST[2],host2=$(2,'diag'),cls=s.task==='classification';
  if(!CAL){host2.innerHTML='<div class="loading" style="grid-column:1/-1">Loading the calibration curves…</div>';
    if(!calLoading){calLoading=true;data.calibration().then(c=>{CAL=c;if(alive)drawDiagrams(true);}).catch(e=>{console.error(e);host2.innerHTML='<div class="loading" style="grid-column:1/-1">The calibration curves could not be loaded.</div>';});}
    return;}
  const ic=cellRows(s.bench,s.task,s.m,'in_context').filter(r=>r.ranked).sort((a,b)=>a.place-b.place),hasV=ic.some(r=>r.model===V);
  const pick=(hasV?ic.filter(r=>r.model===V):[]).concat(ic.filter(r=>r.model!==V).slice(0,hasV?5:6));
  $(2,'dctx').textContent=`${cls?'Reliability diagrams':'Quantile calibration'} · ${BL(s.bench)} · ${s.m.toLocaleString()} labelled rows: ${hasV?'valli and the five':'the six'} best-placed in-context models`;
  host2.innerHTML='';const w=$(2,'dw');let tasks=0,pooled=0;
  pick.forEach((r,k)=>{const ours=r.model===V,col=ours?GR:INK,cell=document.createElement('div');host2.appendChild(cell);
    const pts=cls?CAL.rel.filter(b=>b.bench===s.bench&&b.m===s.m&&b.model===r.model).sort((a,b)=>a.lo-b.lo)
                 :CAL.qc.filter(q=>q.bench===s.bench&&q.m===s.m&&q.model===r.model).sort((a,b)=>a.level-b.level);
    const score=pts.length?(cls?pts[0].ece:pts[0].qce):null;if(pts.length){tasks=pts[0].tasks;pooled=pts[0].pooled;}
    cell.innerHTML=`<div class="qh${ours?' ours':''}">${esc(r.name)}<span>${score==null?'no curve':`pooled ${cls?'ECE':'error'} ${f3(score)}`}</span></div>`;
    const svg=S('svg',{viewBox:'0 0 260 262'},cell),x0=42,y0=12,Sz=200,px=v=>x0+v*Sz,py=v=>y0+Sz-v*Sz;
    [0,.25,.5,.75,1].forEach(v=>{S('line',{x1:px(v),y1:y0,x2:px(v),y2:y0+Sz,stroke:RULE,'stroke-width':v%.5?0.5:1},svg);S('line',{x1:x0,y1:py(v),x2:x0+Sz,y2:py(v),stroke:RULE,'stroke-width':v%.5?0.5:1},svg);
      if(v%.5===0){T(svg,px(v),y0+Sz+15,`${v*100}%`,{'text-anchor':'middle','font-size':9});T(svg,x0-6,py(v)+3.5,`${v*100}%`,{'text-anchor':'end','font-size':9});}});
    T(svg,x0+Sz/2,y0+Sz+34,cls?'CONFIDENCE':'QUANTILE LEVEL',{'text-anchor':'middle','font-size':8,'letter-spacing':1,fill:INK});
    T(svg,0,0,cls?'ACCURACY':'SHARE BELOW',{'text-anchor':'middle','font-size':8,'letter-spacing':1,fill:INK,transform:`translate(11 ${y0+Sz/2}) rotate(-90)`});
    S('line',{x1:px(0),y1:py(0),x2:px(1),y2:py(1),stroke:INK,'stroke-width':1,'stroke-dasharray':'3 3'},svg);
    // classification: bins with fewer than 20 rows are hidden (a row or two gives spikes to 0 or 1 that mean nothing)
    const use=cls?pts.filter(b=>b.rows>=20&&b.x!=null&&b.y!=null).map(b=>({x:b.x,y:b.y,tip:`<b>${esc(r.name)}</b><br>confidence ${pct(b.lo,0)}–${pct(b.hi,0)}: ${b.rows.toLocaleString()} rows<br>mean confidence ${pct(b.x)}, accuracy ${pct(b.y)}`}))
                 :pts.filter(q=>q.y!=null).map(q=>({x:q.level,y:q.y,tip:`<b>${esc(r.name)}</b><br>${pct(q.y)} of true values below the predicted ${Math.round(q.level*100)}% quantile`}));
    if(use.length>1)D(S('path',{d:use.map((q,j)=>(j?'L':'M')+px(q.x).toFixed(1)+' '+py(q.y).toFixed(1)).join(''),fill:'none',stroke:col,'stroke-width':ours?2.4:1.6,'stroke-linejoin':'round',class:'fade'},svg),.2+k*.06);
    use.forEach((q,j)=>{D(S('circle',{cx:px(q.x),cy:py(q.y),r:ours?3.4:2.8,fill:ours?GR:PANEL,stroke:col,'stroke-width':1.3,class:'pop'},svg),.3+k*.06+j*.02);
      const hz=S('circle',{cx:px(q.x),cy:py(q.y),r:9,fill:'transparent'},svg);tipOn(w,hz,q.tip);});
    if(!use.length)T(svg,x0+Sz/2,y0+Sz/2,'no saved predictions',{'text-anchor':'middle','font-family':SANS,'font-size':12,fill:MID});
    if(anim)go(svg);else svg.classList.add('go');});
  $(2,'dkey').innerHTML=`<span><svg width="28" height="10"><line x1="1" y1="5" x2="27" y2="5" stroke="${GR}" stroke-width="2.4"/></svg>valli</span><span><svg width="28" height="10"><line x1="1" y1="5" x2="27" y2="5" stroke="${INK}" stroke-width="1.6"/></svg>other models</span><span><svg width="28" height="10"><line x1="1" y1="5" x2="27" y2="5" stroke="${INK}" stroke-dasharray="3 3"/></svg>perfect calibration</span>`;
  $(2,'dnotes').innerHTML=[cls?'x: mean top-class probability in the bin; y: share of those rows predicted correctly. 10 equal-width bins; bins with fewer than 20 rows are not drawn.':'x: the predicted quantile’s level; y: share of true values at or below it, at the seven levels every run saved.',
    `Query rows pooled over the tasks behind the leaderboard (${tasks.toLocaleString()} tasks, ${pooled.toLocaleString()} rows per model), so the pooled ${cls?'ECE (10 bins)':'error (7 levels)'} differs from the per-task ${cls?'ECE':'error'} in the chart above.`,
    hasV?'':`valli was run up to ${VALLI_MAX} labelled rows; it is not in this setting.`].filter(Boolean).map(t=>`<li>${esc(t)}</li>`).join('');}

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
