/**
 * The sortable table behind two named charts (both from the valli team's results.html):
 *   rank-table    the leaderboard: one column per number of labelled rows, each cell a place, Elo or average rank
 *   metric-table  one column per measure, the best value in each column in bold
 * Click a header to sort by it (again to reverse); a cell's tooltip can carry more numbers; "–" = no result. On phones
 * the name column stays put while the table scrolls sideways (when it is the first column).
 */
import { THEME } from './theme';
import { type Chart, type Better, mount, bestFirst } from './core';

export type TableColumn = {
  key: string; label: string;
  /** small text under the label; "\n" starts a new line */
  sub?: string;
  /** numeric columns: which way is better (sets the first sort direction and the bold best value) */
  better?: Better;
  /** bold the best value of the column */
  markBest?: boolean;
  /** false: a column of text that does not sort (e.g. a model's group) */
  sortable?: boolean;
  /** 'muted': small grey words instead of numbers (e.g. a model's group) */
  look?: 'muted';
  align?: 'l' | 'r' | 'c';
};
/** `strong`: bold this cell (for a rule of your own, e.g. the model in first place) */
export type TableCell = { text: string; v?: number | null; tip?: string[]; strong?: boolean } | null;
export type TableRow = {
  id: string; label: string; ours?: boolean; sub?: string; cells: Record<string, TableCell>;
  /** tooltip lines on the name */
  tip?: string[];
};
export type SortTableSpec = {
  columns: TableColumn[]; rows: TableRow[];
  /** the first sort: a column key, or "label"; `dir` -1 reverses it */
  sort?: string; dir?: 1 | -1;
  nameHeader?: string;
  /** where the name column goes among the columns (default 0, first) */
  nameAt?: number;
  /** a header row over the value columns, e.g. "Labelled rows" */
  group?: string;
};

export function sortTable(host: HTMLElement, spec: SortTableSpec): Chart<SortTableSpec> {
  let sortKey = spec.sort ?? 'label', dir: number = spec.dir ?? 1, lastSpec = spec;
  const chart: Chart<SortTableSpec> = mount(host, spec, ({ el, tip }, s) => {
    if (s !== lastSpec) { lastSpec = s; sortKey = s.sort ?? 'label'; dir = s.dir ?? 1; }
    const col = s.columns.find((c) => c.key === sortKey);
    const key = (r: TableRow) => {
      const v = r.cells[sortKey]?.v;
      return v == null ? Infinity : col?.better ? bestFirst(col.better, v) : v;
    };
    const rows = [...s.rows].sort((a, b) => sortKey === 'label' ? dir * a.label.localeCompare(b.label) : (key(a) === Infinity || key(b) === Infinity ? key(a) - key(b) : dir * (key(a) - key(b))) || a.label.localeCompare(b.label));
    const best: Record<string, number | null> = {};
    for (const c of s.columns) {
      if (!c.markBest || !c.better) continue;
      const vs = s.rows.map((r) => r.cells[c.key]?.v).filter((v): v is number => v != null);
      best[c.key] = vs.length ? vs.reduce((p, q) => (bestFirst(c.better!, q) < bestFirst(c.better!, p) ? q : p)) : null;
    }
    // the columns in order, with the name column at `nameAt`
    type Col = TableColumn | 'name';
    const at = Math.max(0, Math.min(s.columns.length, s.nameAt ?? 0));
    const order: Col[] = [...s.columns.slice(0, at), 'name', ...s.columns.slice(at)];
    const tw = document.createElement('div'); tw.className = 'vxc-tw';
    const table = document.createElement('table'), thead = table.createTHead(), tbody = table.createTBody();
    if (s.group) {
      const g = thead.insertRow(); g.insertCell().outerHTML = '<th style="border-bottom:0"></th>';
      const th = document.createElement('th'); th.colSpan = s.columns.length; th.textContent = s.group;
      th.style.cssText = `text-align:center;border-bottom:1px solid ${THEME.rule};color:${THEME.faint};padding-bottom:6px;cursor:default`;
      g.appendChild(th);
    }
    const hr = thead.insertRow();
    const head = (k: string, label: string, sub: string | undefined, align: string, sortable: boolean) => {
      const th = document.createElement('th'); th.className = align;
      const b = document.createElement('b'); b.textContent = label; th.appendChild(b);
      if (sub) sub.split('\n').forEach((line) => { const sm = document.createElement('small'); sm.textContent = line; th.appendChild(sm); });
      hr.appendChild(th);
      if (!sortable) return;
      th.dataset.k = k; if (sortKey === k) th.classList.add('sorted', ...(dir < 0 ? ['up'] : []));
      th.onclick = () => { if (sortKey === k) dir = -dir; else { sortKey = k; dir = 1; } chart.update(s); };
      // a header is a sort button: focusable, and Enter or Space sorts too
      th.tabIndex = 0; th.title = `Sort by ${label}`;
      // best first is ascending for "lower is better" columns and the name, descending for "higher is better"
      const up = (k === 'label' || s.columns.find((c) => c.key === k)?.better !== 'higher') === dir > 0;
      th.setAttribute('aria-sort', sortKey === k ? (up ? 'ascending' : 'descending') : 'none');
      th.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); th.click(); } };
    };
    for (const c of order) {
      if (c === 'name') head('label', s.nameHeader ?? 'Model', undefined, 'l', true);
      else head(c.key, c.label, c.sub, c.align ?? 'r', c.sortable !== false);
    }
    for (const r of rows) {
      const tr = tbody.insertRow(); if (r.ours) tr.className = 'ours';
      for (const c of order) {
        if (c === 'name') {
          const nm = tr.insertCell(); nm.className = 'nm l'; nm.textContent = r.label;
          if (r.sub) { const sm = document.createElement('small'); sm.textContent = r.sub; nm.appendChild(sm); }
          if (r.tip) tip.on(nm, { title: r.label, lines: r.tip });
          continue;
        }
        const x = r.cells[c.key], td = tr.insertCell();
        const bold = x != null && (x.strong ?? (x.v != null && best[c.key] === x.v));
        td.className = [c.align ?? 'r', sortKey === c.key ? 'sc' : '', !x ? 'na' : '', bold ? 'best' : '', c.look === 'muted' ? 'muted' : ''].filter(Boolean).join(' ');
        td.textContent = x ? x.text : '–';
        if (x?.tip) { td.dataset.t = '1'; tip.on(td, { title: r.label, lines: x.tip }); }
      }
    }
    tw.appendChild(table); el.appendChild(tw);
  });
  // a click re-sorts by calling update with the same spec object, which keeps the sort state; a new spec resets it
  return chart;
}
