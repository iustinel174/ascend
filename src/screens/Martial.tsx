import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { addDays, fmtShort, startOfMonth, WEEKDAYS_SHORT } from '../lib/dates';
import { DISCIPLINES, GYM_CHECKS, SAFETY_PRINCIPLES } from '../domain/content';
import type { GymCandidate, MartialSession, Level3 } from '../domain/types';
import { ensureDay, uid, useStore } from '../store/store';
import { Empty, Field, Note, Screen, Section, Seg, Sheet, Stepper, TopBar } from '../ui/ui';

const DISC_LABEL: Record<MartialSession['discipline'], string> = { boxing: 'Boxing', 'muay-thai': 'Muay Thai', bjj: 'BJJ', mixed: 'Mixed' };

export default function Martial() {
  const { state, today, update, toast } = useStore();
  const [gymOpen, setGymOpen] = useState<GymCandidate | null>(null);
  const [sessOpen, setSessOpen] = useState(false);
  const month = state.martial.sessions.filter((s) => s.date >= startOfMonth(today)).length;
  const injured = state.martial.sessions.filter((s) => s.date >= addDays(today, -7) && s.soreness === 'injured').length;

  return (
    <Screen>
      <TopBar title="Self-defense" backTo="/life" />
      <div className="stack">
        <Note>Ascend helps you find good supervised training and track it. It is not a fighting guide. As a minor, train with a qualified coach in an age-appropriate class, with a parent's agreement.</Note>
        {injured > 0 && <Note tone="warn">You logged an injury this week. Rest it, tell your coach and a parent, and see a doctor if it does not improve. Calisthenics will adapt if you report pain in the check-in.</Note>}

        <Section title="Safety first">
          <div className="stack-sm">{SAFETY_PRINCIPLES.map((p) => (
            <details key={p.title} className="card tight disclose"><summary>{p.title}</summary><p className="small muted mt8">{p.body}</p></details>
          ))}</div>
        </Section>

        <Section title="Disciplines">
          <div className="stack-sm">{DISCIPLINES.map((d) => (
            <div key={d.id} className="card tight"><div className="title-sm">{d.name}</div><div className="small muted">{d.desc}</div></div>
          ))}</div>
        </Section>

        <Section title="Find a gym" action={<button className="btn sm" onClick={() => setGymOpen({ id: uid(), name: '', discipline: 'boxing', checks: {}, status: 'researching' })}><Plus size={15} /> Add</button>}>
          {!state.martial.gyms.length ? <Empty>Add gyms you are considering and check them against the safety checklist. A trial class is the best test.</Empty> : (
            <div className="card" style={{ padding: '4px 14px' }}>
              {state.martial.gyms.map((g) => {
                const n = GYM_CHECKS.filter((c) => g.checks[c.id]).length;
                return (
                  <div key={g.id} className="list-item" onClick={() => setGymOpen(g)}>
                    <div className="grow"><div className="title-sm">{g.name}</div><div className="small faint">{DISC_LABEL[g.discipline]} · {g.status.replace('-', ' ')} · {n}/{GYM_CHECKS.length} checks</div></div>
                  </div>
                );
              })}
            </div>
          )}
        </Section>

        <Section title="Class days">
          <div className="card stack-sm">
            <div className="options">
              {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
                <button key={wd} className={`opt${state.settings.martialDays.includes(wd) ? ' on' : ''}`} onClick={() => update((d) => { const s = d.settings.martialDays; d.settings.martialDays = s.includes(wd) ? s.filter((x) => x !== wd) : [...s, wd]; })}>{WEEKDAYS_SHORT[wd]}</button>
              ))}
            </div>
            <div className="tiny faint">On class days that are also training days, the workout switches to the short express version so you are not overloaded.</div>
          </div>
        </Section>

        <Section title="Training log" action={<button className="btn sm" onClick={() => setSessOpen(true)}><Plus size={15} /> Log class</button>}>
          <div className="row-between small" style={{ margin: '0 2px 8px' }}><span className="muted">Classes this month</span><span className="num" style={{ fontWeight: 650 }}>{month}</span></div>
          {!state.martial.sessions.length ? <Empty>No classes logged yet.</Empty> : (
            <div className="stack-sm">{[...state.martial.sessions].reverse().slice(0, 15).map((s) => (
              <div key={s.id} className="card tight">
                <div className="row-between"><span className="title-sm">{DISC_LABEL[s.discipline]} · {s.minutes} min</span><span className="small faint">{fmtShort(s.date)}</span></div>
                {s.learned && <div className="small muted mt8">{s.learned}</div>}
                <div className="row wrap mt8"><span className="chip">intensity {s.intensity}</span><span className={`chip ${s.soreness === 'injured' ? 'bad' : ''}`}>{s.soreness}</span></div>
              </div>
            ))}</div>
          )}
        </Section>
      </div>

      {gymOpen && <GymSheet gym={gymOpen} onClose={() => setGymOpen(null)} onSave={(g) => {
        update((d) => { const i = d.martial.gyms.findIndex((x) => x.id === g.id); if (i >= 0) d.martial.gyms[i] = g; else d.martial.gyms.push(g); });
        setGymOpen(null); toast('Saved.');
      }} onDelete={(id) => { update((d) => { d.martial.gyms = d.martial.gyms.filter((x) => x.id !== id); }); setGymOpen(null); }} />}
      <SessionSheet open={sessOpen} onClose={() => setSessOpen(false)} onSave={(s) => {
        update((d) => { d.martial.sessions.push(s); ensureDay(d, s.date).done.martial = true; });
        setSessOpen(false); toast('Class logged.');
      }} />
    </Screen>
  );
}

function GymSheet({ gym, onClose, onSave, onDelete }: { gym: GymCandidate; onClose: () => void; onSave: (g: GymCandidate) => void; onDelete: (id: string) => void }) {
  const [g, setG] = useState(gym);
  const exists = !!gym.name;
  return (
    <Sheet open onClose={onClose} title={exists ? gym.name : 'Add gym'}>
      <div className="stack">
        <Field label="Name" error={!g.name.trim() ? 'Required' : null}><input className="input" maxLength={60} value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} /></Field>
        <Field label="Discipline"><Seg value={g.discipline} onChange={(v) => setG({ ...g, discipline: v })} options={[{ v: 'boxing', l: 'Boxing' }, { v: 'muay-thai', l: 'Muay Thai' }, { v: 'bjj', l: 'BJJ' }, { v: 'mixed', l: 'Mixed' }]} /></Field>
        <Field label="Status">
          <select className="input" value={g.status} onChange={(e) => setG({ ...g, status: e.target.value as GymCandidate['status'] })}>
            <option value="researching">Researching</option><option value="trial-booked">Trial booked</option><option value="tried">Tried</option><option value="joined">Joined</option><option value="rejected">Not for me</option>
          </select>
        </Field>
        <div className="stack-sm">
          <div className="label">Checklist</div>
          {GYM_CHECKS.map((c) => (
            <label key={c.id} className="row small" style={{ cursor: 'pointer' }}>
              <input type="checkbox" checked={!!g.checks[c.id]} onChange={() => setG({ ...g, checks: { ...g.checks, [c.id]: !g.checks[c.id] } })} style={{ width: 20, height: 20, accentColor: 'var(--accent-strong)' }} />
              {c.label}
            </label>
          ))}
        </div>
        <textarea className="input" maxLength={500} placeholder="Notes: price, times, impressions…" value={g.note ?? ''} onChange={(e) => setG({ ...g, note: e.target.value })} />
        <button className="btn primary block" disabled={!g.name.trim()} onClick={() => onSave({ ...g, name: g.name.trim() })}>Save</button>
        {exists && <button className="btn danger block" onClick={() => confirm('Delete this gym?') && onDelete(g.id)}><Trash2 size={15} /> Delete</button>}
      </div>
    </Sheet>
  );
}

function SessionSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (s: MartialSession) => void }) {
  const { today } = useStore();
  const [discipline, setD] = useState<MartialSession['discipline']>('boxing');
  const [minutes, setMin] = useState(60);
  const [learned, setLearned] = useState('');
  const [intensity, setInt] = useState<Level3>('ok');
  const [soreness, setSore] = useState<MartialSession['soreness']>('none');
  const [date, setDate] = useState(today);
  return (
    <Sheet open={open} onClose={onClose} title="Log class">
      <div className="stack">
        <Field label="Discipline"><Seg value={discipline} onChange={setD} options={[{ v: 'boxing', l: 'Boxing' }, { v: 'muay-thai', l: 'Muay Thai' }, { v: 'bjj', l: 'BJJ' }, { v: 'mixed', l: 'Mixed' }]} /></Field>
        <div className="grid2">
          <Field label="Date"><input className="input" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value || today)} /></Field>
          <Field label="Minutes"><Stepper label="minutes" value={minutes} min={15} max={180} step={15} onChange={setMin} /></Field>
        </div>
        <Field label="What did you learn?"><textarea className="input" maxLength={500} value={learned} onChange={(e) => setLearned(e.target.value)} placeholder="e.g. jab–cross footwork, guard retention…" /></Field>
        <Field label="Intensity"><Seg value={intensity} onChange={setInt} options={[{ v: 'low', l: 'Light' }, { v: 'ok', l: 'Medium' }, { v: 'high', l: 'Hard' }]} /></Field>
        <Field label="How does your body feel?"><Seg value={soreness} onChange={setSore} options={[{ v: 'none', l: 'Fine' }, { v: 'mild', l: 'Mild' }, { v: 'sore', l: 'Sore' }, { v: 'injured', l: 'Hurt' }]} /></Field>
        <button className="btn primary block" onClick={() => { onSave({ id: uid(), date, discipline, minutes, learned: learned.trim(), intensity, soreness }); setLearned(''); }}>Save</button>
      </div>
    </Sheet>
  );
}
