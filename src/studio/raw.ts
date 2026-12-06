/**
 * The file as it is, before Anvayah reads it: the Studio shows it dulled, and the parsed table sweeps in over it
 * (Studio.dc.html's stage; `studio-api.js` rawPreview). Everything here runs in the browser; nothing is uploaded.
 *
 *   text  CSV, TSV and JSON: the first lines, numbered
 *   pdf   one page drawn with pdf.js (loaded on first use, so it is not part of the page's first load); the page
 *         shown is the one Anvayah will read
 *   none  any other file (Excel, spreadsheets): no raw view
 */

export type Raw =
  | { kind: 'loading' }
  | { kind: 'text'; wrap: boolean; lines: string[]; shown: number; total: number | null }
  | { kind: 'pdf'; total: number; page: number; src: string; w: number; h: number }
  | { kind: 'none'; note: string };

const TEXT_BYTES = 600_000;
const TEXT_LINES = 150;
const LINE_CHARS = 400;
const PAGE_WIDTH = 1100;           // px a page is drawn at (shown at most 760 px wide: sharp on dense screens)

/** The first lines of a text file. */
export async function rawText(file: File, wrap: boolean): Promise<Raw> {
  const text = (await file.slice(0, TEXT_BYTES).text()).replace(/^﻿/, '');
  const all = text.split(/\r?\n/);
  if (all.length && all[all.length - 1] === '') all.pop();
  return {
    kind: 'text', wrap,
    lines: all.slice(0, TEXT_LINES).map((l) => (l.length > LINE_CHARS ? l.slice(0, LINE_CHARS) + ' …' : l)),
    shown: Math.min(TEXT_LINES, all.length),
    total: file.size <= TEXT_BYTES ? all.length : null,
  };
}

/** An opened PDF: draws pages on request. `destroy` frees it (call it when the file is replaced). */
export type PdfView = { total: number; render: (page: number) => Promise<Raw>; destroy: () => void };

export async function openPdf(file: File): Promise<PdfView> {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;
  return {
    total: doc.numPages,
    destroy: () => void task.destroy(),
    render: async (n) => {
      if (n < 1 || n > doc.numPages) return { kind: 'none', note: `This PDF has ${doc.numPages} page${doc.numPages === 1 ? '' : 's'}.` };
      const page = await doc.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: PAGE_WIDTH / base.width });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vp.width);
      canvas.height = Math.round(vp.height);
      await page.render({ canvas, viewport: vp }).promise;
      return { kind: 'pdf', total: doc.numPages, page: n, src: canvas.toDataURL('image/jpeg', 0.82), w: canvas.width, h: canvas.height };
    },
  };
}
