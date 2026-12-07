import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { addDays, diffDays, fmtShort, today as todayFn } from '../lib/dates';
import { SKIN_FACTS } from '../domain/content';
import type { AcneObservation, AreaTrend, SkinProduct } from '../domain/types';
import { uid, useStore, ensureDay } from '../store/store';
import { go } from '../router';
import { Empty, Field, Note, Screen, Section, Seg, Sheet, TopBar } from '../ui/ui';

const KIND_LABEL: Record<SkinProduct['kind'], string> = { cleanser: 'Cleanser', moisturizer: 'Moisturizer', spf: 'SPF', treatment: 'Acne treatment', other: 'Other' };

export default function Skin() {
  const { state, today, update, toast } = useStore();
  const [addOpen, setAddOpen] = useState(false);
  const [obsOpen, setObsOpen] = useState(false);
  const active = state.skin.products.filter((p) => p.active);
  const am = active.filter((p) => p.when !== 'pm');
  const pm = active.filter((p) => p.when !== 'am');
  const latest = state.skin.observations.at(-1);
  const from = addDays(today, -13);
  let done = 0, total = 0;
  for (const [d, r] of Object.entries(state.days)) {
    if (d < from || !r.planned) continue;
    for (const id of ['skin-am', 'skin-pm']) if (r.planned.includes(id)) { total++; if (r.done[id]) done++; }
  }
  const proFlags = [
    latest?.painful && 'Painful spots',
    latest?.marks && 'Leaving marks or scars',
    state.skin.observations.slice(-3).length === 3 && state.skin.observations.slice(-3).every((o) => Object.values(o.areas).includes('worse')) && 'Worse 3 weeks in a row',
    latest && (latest.irritation === 'moderate' || latest.irritation === 'severe') && `${latest.irritation} irritation`,
  ].filter(Boolean) as string[];

  return (
    <Screen>
      <TopBar title="Skin" backTo="/life" />
      <div className="stack">
        {proFlags.length > 0 && (
          <Note tone="warn"><b>Consider a professional:</b> {proFlags.join(', ')}. A doctor or dermatologist can offer treatments that work much better than trial and error. Bring this app's notes.</Note>
        )}
        <div className="grid2">
          <div className="card tight stat"><span className="l">Routine (14 days)</span><span className="v">{total ? Math.round((done / total) * 100) + '%' : '–'}</span></div>
          <div className="card tight stat"><span className="l">Last skin check</span><span className="v" style={{ fontSize: 18 }}>{latest ? fmtShort(latest.date) : 'None'}</span></div>
        </div>

        <Section title="Your routine">
          <div className="card stack">
            {(['am', 'pm'] as const).map((when) => {
              const steps: [SkinProduct['kind'], string][] = when === 'am'
                ? [['cleanser', 'gentle cleanser'], ['moisturizer', 'moisturizer'], ['spf', 'SPF 30–50']]
                : [['cleanser', 'gentle cleanser'], ['treatment', 'treatment (only if chosen with a pharmacist/dermatologist)'], ['moisturizer', 'moisturizer']];
              const list = when === 'am' ? am : pm;
              return (
                <div key={when}>
                  <div className="title-sm">{when === 'am' ? 'Morning' : 'Evening'}</div>
                  <div className="small">
                    {steps.map(([kind, generic], i) => {
                      const p = list.find((x) => x.kind === kind);
                      if (!p && kind === 'treatment') return null;
                      return <span key={kind}>{i > 0 && <span className="faint"> → </span>}{p ? <span>{p.name}</span> : <span className="faint">{generic}</span>}</span>;
                    })}
                  </div>
                </div>
              );
            })}
            {!state.skin.products.some((p) => p.kind === 'spf' && p.active) && <div className="tiny warn">No SPF saved yet. Daily SPF also prevents dark marks after spots heal.</div>}
          </div>
        </Section>

        <Section title="Products" action={<button className="btn sm" onClick={() => setAddOpen(true)}><Plus size={15} /> Add</button>}>
          {!state.skin.products.length ? <Empty>No products saved. Add what you use so changes can be linked to products.</Empty> : (
            <div className="card" style={{ padding: '4px 14px' }}>
              {state.skin.products.map((p) => (
                <div key={p.id} className="list-item" style={{ cursor: 'default' }}>
                  <div className="grow">
                    <div className="title-sm" style={{ opacity: p.active ? 1 : 0.5 }}>{p.name}</div>
                    <div className="small faint">{KIND_LABEL[p.kind]} · {p.when === 'both' ? 'AM + PM' : p.when.toUpperCase()} · since {fmtShort(p.started)} ({diffDays(today, p.started)}d){p.advisedBy && p.advisedBy !== 'self' ? ` · advised by ${p.advisedBy}` : ''}</div>
                  </div>
                  <button className="btn sm ghost" onClick={() => update((d) => { const x = d.skin.products.find((y) => y.id === p.id); if (x) x.active = !x.active; })}>{p.active ? 'Stop' : 'Resume'}</button>
                  <button className="icon-btn" aria-label="Delete product" onClick={() => confirm(`Delete ${p.name}?`) && update((d) => { d.skin.products = d.skin.products.filter((y) => y.id !== p.id); })}><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section title="Weekly skin check" action={<button className="btn sm" onClick={() => setObsOpen(true)}><Plus size={15} /> Log</button>}>
          {!state.skin.observations.length ? <Empty>Once a week, note whether each area is better, the same or worse. No daily mirror checks needed.</Empty> : (
            <div className="stack-sm">
              {[...state.skin.observations].reverse().slice(0, 8).map((o) => (
                <div key={o.id} className="card tight">
                  <div className="row-between"><span className="title-sm">{fmtShort(o.date)}</span><span className="small faint">irritation: {o.irritation}</span></div>
                  <div className="row wrap mt8">
                    {Object.entries(o.areas).map(([a, v]) => <span key={a} className={`chip ${v === 'better' ? 'good' : v === 'worse' ? 'bad' : ''}`}>{a}: {v}</span>)}
                    {o.painful && <span className="chip warn">painful</span>}
                    {o.marks && <span className="chip warn">marks</span>}
                  </div>
                  {o.note && <div className="small muted mt8">{o.note}</div>}
                </div>
              ))}
            </div>
          )}
        </Section>

        <button className="btn block" onClick={() => go('/progress/photos')}>Monthly photos (same light, same spot)</button>
        <Note>Ascend does not diagnose skin from photos. Photos are only for your own month-to-month comparison and stay on this device.</Note>

        <Section title="Guidance">
          <div className="stack-sm">{SKIN_FACTS.map((f) => (
            <details key={f.title} className="card tight disclose"><summary>{f.title}</summary><p className="small muted mt8">{f.body}</p></details>
          ))}</div>
        </Section>
      </div>

      <AddProduct open={addOpen} onClose={() => setAddOpen(false)} onSave={(p) => { update((d) => { d.skin.products.push(p); }); toast('Product saved.'); setAddOpen(false); }} />
      <ObsSheet open={obsOpen} areas={state.profile.acneAreas.length ? state.profile.acneAreas : ['forehead', 'cheeks', 'chin']} onClose={() => setObsOpen(false)} onSave={(o) => {
        update((d) => { d.skin.observations.push(o); ensureDay(d, today).done['acne-week'] = true; });
        toast('Skin check saved.'); setObsOpen(false);
      }} />
    </Screen>
  );
}

function AddProduct({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (p: SkinProduct) => void }) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<SkinProduct['kind']>('cleanser');
  const [when, setWhen] = useState<SkinProduct['when']>('both');
  const [by, setBy] = useState<NonNullable<SkinProduct['advisedBy']>>('self');
  const [started, setStarted] = useState(todayFn());
  const err = name.trim().length < 2 ? 'Enter a product name.' : null;
  return (
    <Sheet open={open} onClose={onClose} title="Add product">
      <div className="stack">
        <Field label="Name" error={name && err}><input className="input" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. CeraVe Foaming Cleanser" /></Field>
        <Field label="Type">
          <select className="input" value={kind} onChange={(e) => setKind(e.target.value as SkinProduct['kind'])}>
            {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        {kind === 'treatment' && <Note tone="warn">Choose acne treatments with a pharmacist or dermatologist, start slowly (e.g. every other night) and stop if irritation is strong.</Note>}
        <Field label="When"><Seg value={when} onChange={setWhen} options={[{ v: 'am', l: 'Morning' }, { v: 'pm', l: 'Evening' }, { v: 'both', l: 'Both' }]} /></Field>
        <Field label="Recommended by"><Seg value={by} onChange={setBy} options={[{ v: 'self', l: 'Me' }, { v: 'pharmacist', l: 'Pharmacist' }, { v: 'dermatologist', l: 'Derm.' }, { v: 'doctor', l: 'Doctor' }]} /></Field>
        <Field label="Started"><input className="input" type="date" value={started} max={todayFn()} onChange={(e) => setStarted(e.target.value || todayFn())} /></Field>
        <button className="btn primary block" disabled={!!err} onClick={() => { onSave({ id: uid(), name: name.trim(), kind, when, advisedBy: by, started, active: true }); setName(''); }}>Save product</button>
      </div>
    </Sheet>
  );
}

function ObsSheet({ open, onClose, onSave, areas }: { open: boolean; onClose: () => void; onSave: (o: AcneObservation) => void; areas: string[] }) {
  const [vals, setVals] = useState<Record<string, AreaTrend>>(() => Object.fromEntries(areas.map((a) => [a, 'same'])));
  const [painful, setPainful] = useState(false);
  const [marks, setMarks] = useState(false);
  const [irr, setIrr] = useState<AcneObservation['irritation']>('none');
  const [note, setNote] = useState('');
  return (
    <Sheet open={open} onClose={onClose} title="Weekly skin check">
      <div className="stack">
        <p className="small muted">Compared with last week:</p>
        {areas.map((a) => (
          <Field key={a} label={a[0].toUpperCase() + a.slice(1)}>
            <Seg value={vals[a] ?? 'same'} onChange={(v) => setVals((x) => ({ ...x, [a]: v }))} options={[{ v: 'better', l: 'Better' }, { v: 'same', l: 'Same' }, { v: 'worse', l: 'Worse' }]} />
          </Field>
        ))}
        <Field label="Any painful, deep spots?"><Seg value={painful ? 'y' : 'n'} onChange={(v) => setPainful(v === 'y')} options={[{ v: 'n', l: 'No' }, { v: 'y', l: 'Yes' }]} /></Field>
        <Field label="Leaving marks or scars?"><Seg value={marks ? 'y' : 'n'} onChange={(v) => setMarks(v === 'y')} options={[{ v: 'n', l: 'No' }, { v: 'y', l: 'Yes' }]} /></Field>
        <Field label="Irritation (dryness, burning, redness from products)">
          <Seg value={irr} onChange={setIrr} options={[{ v: 'none', l: 'None' }, { v: 'mild', l: 'Mild' }, { v: 'moderate', l: 'Moderate' }, { v: 'severe', l: 'Severe' }]} />
        </Field>
        <textarea className="input" maxLength={300} placeholder="Notes (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn primary block" onClick={() => onSave({ id: uid(), date: todayFn(), areas: vals, painful, marks, irritation: irr, note: note.trim() || undefined })}>Save check</button>
      </div>
    </Sheet>
  );
}
