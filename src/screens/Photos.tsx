import { useState } from 'react';
import { Columns2, Trash2 } from 'lucide-react';
import { fmtMonth, fmtShort, startOfMonth } from '../lib/dates';
import type { PhotoMeta } from '../domain/types';
import { deleteBlob } from '../lib/idb';
import { ensureDay, useStore } from '../store/store';
import { PhotoAdd, PhotoThumb } from '../ui/media';
import { Empty, Note, Screen, Section, Seg, Sheet, TopBar } from '../ui/ui';

const KIND_LABEL: Record<PhotoMeta['kind'], string> = { 'progress-front': 'Front', 'progress-side': 'Side', skin: 'Skin', haircut: 'Haircut', style: 'Outfit', other: 'Other' };

export default function Photos() {
  const { state, today, update, toast } = useStore();
  const [kind, setKind] = useState<PhotoMeta['kind']>('progress-front');
  const [view, setView] = useState<PhotoMeta | null>(null);
  const [cmp, setCmp] = useState<string[]>([]);
  const [cmpOpen, setCmpOpen] = useState(false);
  const takenThisMonth = state.photos.some((p) => p.date >= startOfMonth(today) && p.kind === kind);
  const byMonth = new Map<string, PhotoMeta[]>();
  [...state.photos].reverse().forEach((p) => { const k = p.date.slice(0, 7); byMonth.set(k, [...(byMonth.get(k) ?? []), p]); });

  return (
    <Screen>
      <TopBar title="Progress photos" backTo="/progress" />
      <div className="stack">
        <Note>Once a month is enough: same spot, same light, same distance, relaxed posture. Photos stay in this device's storage and are never uploaded or analyzed. They are for your own comparison only.</Note>
        <div className="card stack">
          <Seg value={kind} onChange={setKind} options={[{ v: 'progress-front', l: 'Front' }, { v: 'progress-side', l: 'Side' }, { v: 'skin', l: 'Skin' }, { v: 'style', l: 'Outfit' }]} />
          {takenThisMonth && <div className="tiny faint">You already have a {KIND_LABEL[kind].toLowerCase()} photo this month. More frequent checking rarely helps.</div>}
          <PhotoAdd label={`Add ${KIND_LABEL[kind].toLowerCase()} photo`} onAdded={(id) => {
            update((d) => { d.photos.push({ id, date: today, kind }); if (kind.startsWith('progress')) ensureDay(d, today).done['photo-month'] = true; });
            toast('Photo saved privately.');
          }} />
        </div>
        {state.photos.length >= 2 && <button className="btn block" disabled={cmp.length !== 2} onClick={() => setCmpOpen(true)}><Columns2 size={16} /> Compare selected {cmp.length}/2</button>}
        {!state.photos.length ? <Empty>No photos yet.</Empty> : [...byMonth.entries()].map(([m, list]) => (
          <Section key={m} title={fmtMonth(m + '-01')}>
            <div className="photo-grid">
              {list.map((p) => (
                <div key={p.id} style={{ position: 'relative', outline: cmp.includes(p.id) ? '2px solid var(--accent)' : 'none', borderRadius: 12 }}>
                  <PhotoThumb id={p.id} caption={`${KIND_LABEL[p.kind]} · ${fmtShort(p.date)}`} onClick={() => setView(p)} />
                  <button className="check-hit" aria-label="Select for comparison" style={{ position: 'absolute', top: 10, right: 10 }} onClick={() => setCmp((c) => c.includes(p.id) ? c.filter((x) => x !== p.id) : [...c, p.id].slice(-2))}>
                    <span className={`check${cmp.includes(p.id) ? ' on' : ''}`} style={{ width: 22, height: 22, background: cmp.includes(p.id) ? undefined : 'rgba(0,0,0,.5)' }} />
                  </button>
                </div>
              ))}
            </div>
          </Section>
        ))}
      </div>
      <Sheet open={!!view} onClose={() => setView(null)} title={view ? `${KIND_LABEL[view.kind]} · ${fmtShort(view.date)}` : ''}>
        {view && (
          <div className="stack">
            <PhotoThumb id={view.id} />
            <button className="btn danger block" onClick={() => {
              if (!confirm('Delete this photo permanently? This cannot be undone.')) return;
              deleteBlob(view.id).catch(() => undefined);
              update((d) => { d.photos = d.photos.filter((x) => x.id !== view.id); });
              setView(null);
            }}><Trash2 size={15} /> Delete photo</button>
          </div>
        )}
      </Sheet>
      <Sheet open={cmpOpen} onClose={() => setCmpOpen(false)} title="Side by side">
        <div className="grid2">{cmp.map((id) => { const p = state.photos.find((x) => x.id === id); return p ? <div key={id} className="stack-sm"><PhotoThumb id={id} /><div className="small faint center">{fmtShort(p.date)}</div></div> : null; })}</div>
        <p className="tiny faint mt12">Look for trends over months, not flaws. Lighting and angle change a photo more than a few weeks of progress.</p>
      </Sheet>
    </Screen>
  );
}
