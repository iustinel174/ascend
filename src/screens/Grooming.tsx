import { useState } from 'react';
import { Columns2, Plus, Trash2 } from 'lucide-react';
import { diffDays, fmtShort, today as todayFn } from '../lib/dates';
import { GLASSES_GUIDE, HAIRCARE, STYLE_PRINCIPLES, WARDROBE_BASICS } from '../domain/content';
import type { HaircutIdea } from '../domain/types';
import { deleteBlob } from '../lib/idb';
import { uid, useStore } from '../store/store';
import { PhotoAdd, PhotoThumb } from '../ui/media';
import { Empty, Field, Note, Screen, Section, Seg, Sheet, TopBar } from '../ui/ui';

const PALETTE = [{ c: '#0b0d12', n: 'Black' }, { c: '#1c2d5c', n: 'Navy' }, { c: '#4b5160', n: 'Charcoal' }, { c: '#9aa1ad', n: 'Grey' }, { c: '#f2f3f5', n: 'White' }];

export default function Grooming() {
  const { state, update, toast } = useStore();
  const g = state.grooming;
  const [edit, setEdit] = useState<HaircutIdea | null>(null);
  const [compare, setCompare] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const owned = WARDROBE_BASICS.filter((w) => g.wardrobe[w.id]).length;

  return (
    <Screen>
      <TopBar title="Hair, glasses & style" backTo="/life" />
      <div className="stack">
        <Section title="Haircut ideas" action={<button className="btn sm" onClick={() => setEdit({ id: uid(), name: '', photoIds: [], notes: '', pros: '', cons: '', status: 'idea', created: todayFn() })}><Plus size={15} /> Add</button>}>
          <div className="stack-sm">
            <Note>Ascend cannot pick "the perfect haircut" — face shape, hair type, growth pattern and how you style it all matter. Save references, shortlist 2–3, and ask a barber which will work with your hair.</Note>
            {!g.haircuts.length ? <Empty>Save reference photos of cuts you like (screenshots work).</Empty> : (
              <>
                <div className="stack-sm">{g.haircuts.map((h) => (
                  <div key={h.id} className="card tight row" style={{ alignItems: 'stretch' }}>
                    <div style={{ width: 64, flexShrink: 0 }}>{h.photoIds[0] ? <PhotoThumb id={h.photoIds[0]} /> : <div className="photo" />}</div>
                    <div className="grow" onClick={() => setEdit(h)} style={{ cursor: 'pointer' }}>
                      <div className="title-sm">{h.name}</div>
                      <div className="small faint">{h.status} · {h.photoIds.length} photo{h.photoIds.length === 1 ? '' : 's'}</div>
                      {h.notes && <div className="small muted" style={{ marginTop: 2 }}>{h.notes.slice(0, 80)}</div>}
                    </div>
                    <label className="row tiny faint" style={{ flexDirection: 'column', justifyContent: 'center', gap: 2 }}>
                      <input type="checkbox" checked={compare.includes(h.id)} onChange={() => setCompare((c) => c.includes(h.id) ? c.filter((x) => x !== h.id) : [...c, h.id].slice(-2))} style={{ width: 20, height: 20, accentColor: 'var(--accent-strong)' }} />
                      compare
                    </label>
                  </div>
                ))}</div>
                <button className="btn block" disabled={compare.length !== 2} onClick={() => setCompareOpen(true)}><Columns2 size={16} /> Compare {compare.length}/2</button>
              </>
            )}
            <div className="card tight row-between">
              <div><div className="title-sm">Last haircut</div><div className="small faint">{g.lastHaircut ? `${fmtShort(g.lastHaircut)} · ${diffDays(todayFn(), g.lastHaircut)} days ago` : 'Not set'}</div></div>
              <input className="input" type="date" style={{ width: 150 }} value={g.lastHaircut ?? ''} max={todayFn()} onChange={(e) => update((d) => { d.grooming.lastHaircut = e.target.value || undefined; })} aria-label="Last haircut date" />
            </div>
          </div>
        </Section>

        <Section title="Haircare">
          <div className="card"><ul className="clean small">{HAIRCARE.map((h) => <li key={h}>{h}</li>)}</ul></div>
        </Section>

        <Section title="Glasses">
          <div className="card stack-sm">
            <ul className="clean small">{GLASSES_GUIDE.map((h) => <li key={h}>{h}</li>)}</ul>
            <textarea className="input" maxLength={800} placeholder="Frame preferences: shapes, colours, models you tried…" value={g.framesNotes} onChange={(e) => update((d) => { d.grooming.framesNotes = e.target.value; })} />
          </div>
        </Section>

        <Section title="Style">
          <div className="card stack">
            <div className="row" style={{ gap: 8 }}>{PALETTE.map((p) => (
              <div key={p.n} className="grow center"><div style={{ height: 40, borderRadius: 10, background: p.c, border: '1px solid var(--border-2)' }} /><div className="tiny faint mt8">{p.n}</div></div>
            ))}</div>
            <ul className="clean small">{STYLE_PRINCIPLES.map((s) => <li key={s}>{s}</li>)}</ul>
            <textarea className="input" maxLength={800} placeholder="Style notes, outfits that worked, things to buy…" value={g.styleNotes} onChange={(e) => update((d) => { d.grooming.styleNotes = e.target.value; })} />
          </div>
        </Section>

        <Section title={`Wardrobe basics · ${owned}/${WARDROBE_BASICS.length}`}>
          <div className="card stack-sm">
            {WARDROBE_BASICS.map((w) => (
              <label key={w.id} className="row small" style={{ cursor: 'pointer', alignItems: 'flex-start' }}>
                <input type="checkbox" checked={!!g.wardrobe[w.id]} onChange={() => update((d) => { d.grooming.wardrobe[w.id] = !d.grooming.wardrobe[w.id]; })} style={{ width: 20, height: 20, accentColor: 'var(--accent-strong)', marginTop: 1 }} />
                {w.label}
              </label>
            ))}
            <div className="tiny faint mt8">Buy slowly, one well-fitting item at a time. Fit matters more than price or brand.</div>
          </div>
        </Section>
      </div>

      {edit && <HaircutSheet idea={edit} onClose={() => setEdit(null)} onSave={(h) => {
        update((d) => { const i = d.grooming.haircuts.findIndex((x) => x.id === h.id); if (i >= 0) d.grooming.haircuts[i] = h; else d.grooming.haircuts.push(h); });
        setEdit(null); toast('Saved.');
      }} onDelete={(h) => {
        h.photoIds.forEach((p) => deleteBlob(p).catch(() => undefined));
        update((d) => { d.grooming.haircuts = d.grooming.haircuts.filter((x) => x.id !== h.id); });
        setCompare((c) => c.filter((x) => x !== h.id)); setEdit(null);
      }} />}
      <Sheet open={compareOpen} onClose={() => setCompareOpen(false)} title="Compare">
        <div className="grid2">
          {compare.map((id) => {
            const h = g.haircuts.find((x) => x.id === id);
            if (!h) return null;
            return (
              <div key={id} className="stack-sm">
                {h.photoIds[0] ? <PhotoThumb id={h.photoIds[0]} /> : <div className="photo" />}
                <div className="title-sm">{h.name}</div>
                {h.pros && <div className="small"><span className="good">+</span> {h.pros}</div>}
                {h.cons && <div className="small"><span className="bad">−</span> {h.cons}</div>}
                {h.notes && <div className="tiny faint">{h.notes}</div>}
              </div>
            );
          })}
        </div>
      </Sheet>
    </Screen>
  );
}

function HaircutSheet({ idea, onClose, onSave, onDelete }: { idea: HaircutIdea; onClose: () => void; onSave: (h: HaircutIdea) => void; onDelete: (h: HaircutIdea) => void }) {
  const { state } = useStore();
  const [h, setH] = useState(idea);
  const exists = state.grooming.haircuts.some((x) => x.id === idea.id);
  return (
    <Sheet open onClose={onClose} title={exists ? h.name || 'Haircut idea' : 'New haircut idea'}>
      <div className="stack">
        <Field label="Name" error={!h.name.trim() ? 'Required' : null}><input className="input" maxLength={60} value={h.name} placeholder="e.g. Textured crop, short sides" onChange={(e) => setH({ ...h, name: e.target.value })} /></Field>
        <div className="photo-grid">
          {h.photoIds.map((p) => (
            <div key={p} style={{ position: 'relative' }}>
              <PhotoThumb id={p} />
              <button className="icon-btn" aria-label="Remove photo" style={{ position: 'absolute', top: 2, right: 2, width: 32, height: 32, background: 'rgba(0,0,0,.6)' }} onClick={() => { deleteBlob(p).catch(() => undefined); setH({ ...h, photoIds: h.photoIds.filter((x) => x !== p) }); }}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        <PhotoAdd label="Add reference photo" onAdded={(id) => setH((x) => ({ ...x, photoIds: [...x.photoIds, id] }))} />
        <Field label="Status"><Seg value={h.status} onChange={(v) => setH({ ...h, status: v })} options={[{ v: 'idea', l: 'Idea' }, { v: 'shortlist', l: 'Shortlist' }, { v: 'tried', l: 'Tried' }, { v: 'rejected', l: 'No' }]} /></Field>
        <Field label="Pros"><input className="input" maxLength={120} value={h.pros} onChange={(e) => setH({ ...h, pros: e.target.value })} placeholder="Low maintenance, works with glasses…" /></Field>
        <Field label="Cons"><input className="input" maxLength={120} value={h.cons} onChange={(e) => setH({ ...h, cons: e.target.value })} placeholder="Needs product daily…" /></Field>
        <textarea className="input" maxLength={500} placeholder="Notes / what the barber said" value={h.notes} onChange={(e) => setH({ ...h, notes: e.target.value })} />
        <button className="btn primary block" disabled={!h.name.trim()} onClick={() => onSave({ ...h, name: h.name.trim() })}>Save</button>
        {exists && <button className="btn danger block" onClick={() => confirm('Delete this idea and its photos?') && onDelete(h)}><Trash2 size={15} /> Delete</button>}
      </div>
    </Sheet>
  );
}
