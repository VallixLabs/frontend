/**
 * The sortable table behind two named charts (both from the valli team's results.html):
 *   rank-table    the leaderboard: one column per number of labelled rows, each cell a place, Elo or average rank
 *   metric-table  one column per measure, the best value in each column in bold
 * Click a header to sort by it (again to reverse); a cell's tooltip can carry more numbers; "–" = no result. On phones
 * the name column stays put while the table scrolls sideways.
 */
import { THEME } from './theme';
import { type Chart, type Better, mount, bestFirst } from './core';

export type TableColumn = {
  key: string; label: string; sub?: string;
  /** numeric columns: which way is better (sets the first sort direction and the bold best value) */
  better?: Better;
  /** bold the best value of the column */
  markBest?: boolean;
  align?: 'l' | 'r' | 'c';
};
export type TableCell = { text: string; v?: number | null; tip?: string[] } | null;
export type TableRow = { id: string; label: string; ours?: boolean; sub?: string; cells: Record<string, TableCell> };
export type SortTableSpec = {
  columns: TableColumn[]; rows: TableRow[];
  /** the first sort: a column key, or "label" */
  sort?: string;
  nameHeader?: string;
  /** a header row over the value columns, e.g. "Labelled rows" */
  group?: string;
};

export function sortTable(host: HTMLElement, spec: SortTableSpec): Chart<SortTableSpec> {
  let sortKey = spec.sort ?? 'label', dir = 1, lastSpec = spec;
  const chart: Chart<SortTableSpec> = mount(host, spec, ({ el, tip }, s) => {
    if (s !== lastSpec) { lastSpec = s; sortKey = s.sort ?? 'label'; dir = 1; }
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
    const tw = document.createElement('div'); tw.className = 'vxc-tw';
    const table = document.createElement('table'), thead = table.createTHead(), tbody = table.createTBody();
    if (s.group) {
      const g = thead.insertRow(); g.insertCell().outerHTML = '<th style="border-bottom:0"></th>';
      const th = document.createElement('th'); th.colSpan = s.columns.length; th.textContent = s.group;
      th.style.cssText = `text-align:center;border-bottom:1px solid ${THEME.rule};color:${THEME.faint};padding-bottom:6px;cursor:default`;
      g.appendChild(th);
    }
    const hr = thead.insertRow();
    const head = (k: string, label: string, sub: string | undefined, align: string) => {
      const th = document.createElement('th'); th.dataset.k = k; th.className = align + (sortKey === k ? ' sorted' + (dir < 0 ? ' up' : '') : '');
      const b = document.createElement('b'); b.textContent = label; th.appendChild(b);
      if (sub) { const sm = document.createElement('small'); sm.textContent = sub; th.appendChild(sm); }
      th.onclick = () => { if (sortKey === k) dir = -dir; else { sortKey = k; dir = 1; } chart.update(s); };
      // a header is a sort button: focusable, and Enter or Space sorts too
      th.tabIndex = 0; th.title = `Sort by ${label}`;
      // best first is ascending for "lower is better" columns and the name, descending for "higher is better"
      const up = (k === 'label' || s.columns.find((c) => c.key === k)?.better !== 'higher') === dir > 0;
      th.setAttribute('aria-sort', sortKey === k ? (up ? 'ascending' : 'descending') : 'none');
      th.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); th.click(); } };
      hr.appendChild(th);
    };
    head('label', s.nameHeader ?? 'Model', undefined, 'l');
    for (const c of s.columns) head(c.key, c.label, c.sub, c.align ?? 'r');
    for (const r of rows) {
      const tr = tbody.insertRow(); if (r.ours) tr.className = 'ours';
      const nm = tr.insertCell(); nm.className = 'nm l'; nm.textContent = r.label;
      if (r.sub) { const sm = document.createElement('small'); sm.textContent = r.sub; nm.appendChild(sm); }
      for (const c of s.columns) {
        const x = r.cells[c.key], td = tr.insertCell();
        td.className = [c.align ?? 'r', sortKey === c.key ? 'sc' : '', !x ? 'na' : '', x && x.v != null && best[c.key] === x.v ? 'best' : ''].filter(Boolean).join(' ');
        td.textContent = x ? x.text : '–';
        if (x?.tip) { td.dataset.t = '1'; tip.on(td, { title: r.label, lines: x.tip }); }
      }
    }
    tw.appendChild(table); el.appendChild(tw);
  });
  // a click re-sorts by calling update with the same spec object, which keeps the sort state; a new spec resets it
  return chart;
}
