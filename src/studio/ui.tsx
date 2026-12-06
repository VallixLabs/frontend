/** Small pieces both Studio playgrounds (Tvarita, Anvayah) use. */
import type { Raw } from './raw';

export const Arrow = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" /></svg>;
export const Dots = () => <span className="st-dots" aria-hidden="true"><i /><i /><i /></span>;

/** The file as it is, dulled (the stage's raw layer; see raw.ts). `ext` names the file type when there is no raw view. */
export function RawView({ raw, name, ext }: { raw: Raw; name: string; ext: string }) {
  return (
    <div className="st-raw" role="region" aria-label={'Raw view of ' + name}>
      {raw.kind === 'loading' && <div className="st-rawmsg" role="status"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><Dots /><span>Opening the file…</span></span></div>}
      {raw.kind === 'text' && (
        <div className={'st-rawtext st-dull' + (raw.wrap ? ' st-wrap' : '')}>
          {raw.lines.map((l, i) => <div key={i} className="st-ln"><span className="st-lno">{i + 1}</span><span className="st-ltx">{l === '' ? ' ' : l}</span></div>)}
        </div>
      )}
      {raw.kind === 'pdf' && (
        <div className="st-pages st-dull"><img className="st-page" src={raw.src} width={raw.w} height={raw.h} alt={`Page ${raw.page} of ${name}`} /></div>
      )}
      {raw.kind === 'none' && (
        <div className="st-rawmsg"><div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, maxWidth: '42ch' }}>
          <span style={{ display: 'grid', placeItems: 'center', width: 64, height: 64, border: '1.5px dashed #b9b5ae', fontSize: 13, textTransform: 'uppercase', color: '#6c6963' }} className="st-mono">{ext}</span>
          <span>{raw.note}</span>
        </div></div>
      )}
    </div>
  );
}
