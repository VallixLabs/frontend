/**
 * place-heatmap (from the valli team's results.html, Per table page: valli's place on every table at every number of
 * labelled rows). A grid of cells shaded on one green ramp, darker = better; each cell prints its value and can say
 * "of n". A click selects a cell (`onSelect`), and the selected one is outlined. "–" = no result.
 */
import { heat } from './theme';
import { type Chart, mount } from './core';

export type HeatCell = {
  /** what the cell prints, e.g. "3" */
  text: string; of?: string;
  /** 0 = best … 1 = worst: the shade */
  f: number;
  tip?: string[];
} | null;
export type HeatmapSpec = {
  rows: { id: string; label: string }[];
  cols: { key: string; label: string }[];
  cells: Record<string, Record<string, HeatCell>>;
  rowHeader?: string;
  /** the scale's two ends, e.g. ["1st", "last"] */
  scale?: [string, string];
  selected?: { row: string; col: string };
  onSelect?: (row: string, col: string) => void;
};

export function heatmap(host: HTMLElement, spec: HeatmapSpec): Chart<HeatmapSpec> {
  return mount(host, spec, ({ el, tip }, s) => {
    if (s.scale) {
      const k = document.createElement('div'); k.className = 'vxc-legend';
      const sp = document.createElement('span'), bar = document.createElement('i');
      bar.style.cssText = `display:inline-block;width:120px;height:10px;border-radius:2px;background:linear-gradient(90deg,${[0, 0.25, 0.5, 0.75, 1].map((f) => heat(f).bg).join(',')})`;
      sp.append(document.createTextNode(s.scale[0]), bar, document.createTextNode(s.scale[1]));
      k.appendChild(sp); el.appendChild(k);
    }
    const tw = document.createElement('div'); tw.className = 'vxc-tw';
    const table = document.createElement('table'), hr = table.createTHead().insertRow(), tb = table.createTBody();
    const th0 = document.createElement('th'); th0.className = 'l'; th0.textContent = s.rowHeader ?? 'Table'; hr.appendChild(th0);
    for (const c of s.cols) { const th = document.createElement('th'); th.className = 'c'; th.textContent = c.label; hr.appendChild(th); }
    for (const r of s.rows) {
      const tr = tb.insertRow(), nm = tr.insertCell(); nm.className = 'nm l'; nm.textContent = r.label;
      for (const c of s.cols) {
        const x = s.cells[r.id]?.[c.key], td = tr.insertCell();
        if (!x) { td.className = 'c na'; td.textContent = '–'; continue; }
        const h = heat(x.f);
        td.className = 'heat' + (s.selected?.row === r.id && s.selected?.col === c.key ? ' on' : '');
        td.style.background = h.bg; td.style.color = h.fg;
        td.textContent = x.text;
        if (x.of) { const sm = document.createElement('small'); sm.textContent = '/' + x.of; td.appendChild(sm); }
        if (x.tip) tip.on(td, { title: `${r.label} · ${c.label}`, lines: x.tip });
        if (s.onSelect) td.onclick = () => s.onSelect!(r.id, c.key);
        else td.style.cursor = 'default';
      }
    }
    tw.appendChild(table); el.appendChild(tw);
  });
}
