import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { addDays, fmtLong, today as todayFn } from '../lib/dates';
import { DENTAL_FACTS } from '../domain/content';
import type { Appointment } from '../domain/types';
import { uid, useStore } from '../store/store';
import { Empty, Field, Note, Screen, Section, Sheet, TopBar } from '../ui/ui';

export const APPT_LABEL: Record<Appointment['kind'], string> = {
  'dental-checkup': 'Dental check-up', 'dental-cleaning': 'Dental cleaning', dermatologist: 'Dermatologist', pediatrician: 'Pediatrician', optician: 'Optician', barber: 'Haircut', other: 'Other',
};

export function AppointmentSheet({ open, onClose, kinds, defaultKind }: { open: boolean; onClose: () => void; kinds: Appointment['kind'][]; defaultKind: Appointment['kind'] }) {
  const { update, toast } = useStore();
  const [kind, setKind] = useState<Appointment['kind']>(defaultKind);
  const [date, setDate] = useState(addDays(todayFn(), 7));
  const [note, setNote] = useState('');
  return (
    <Sheet open={open} onClose={onClose} title="Add appointment">
      <div className="stack">
        <Field label="Type">
          <select className="input" value={kind} onChange={(e) => setKind(e.target.value as Appointment['kind'])}>
            {kinds.map((k) => <option key={k} value={k}>{APPT_LABEL[k]}</option>)}
          </select>
        </Field>
        <Field label="Date" error={!date ? 'Pick a date.' : null}><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <textarea className="input" maxLength={300} placeholder="Notes (questions to ask, results…)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn primary block" disabled={!date} onClick={() => {
          update((d) => { d.appointments.push({ id: uid(), kind, date, done: date < todayFn(), note: note.trim() || undefined }); d.appointments.sort((a, b) => a.date.localeCompare(b.date)); });
          toast('Appointment saved.'); setNote(''); onClose();
        }}>Save</button>
      </div>
    </Sheet>
  );
}

export function AppointmentList({ kinds }: { kinds: Appointment['kind'][] }) {
  const { state, update } = useStore();
  const list = state.appointments.filter((a) => kinds.includes(a.kind));
  if (!list.length) return <Empty>No appointments recorded.</Empty>;
  return (
    <div className="card" style={{ padding: '4px 14px' }}>
      {list.map((a) => (
        <div key={a.id} className="list-item" style={{ cursor: 'default' }}>
          <input type="checkbox" aria-label="Done" checked={a.done} onChange={() => update((d) => { const x = d.appointments.find((y) => y.id === a.id); if (x) x.done = !x.done; })} style={{ width: 20, height: 20, accentColor: 'var(--accent-strong)' }} />
          <div className="grow">
            <div className="title-sm">{APPT_LABEL[a.kind]}</div>
            <div className="small faint">{fmtLong(a.date)}{a.note ? ` · ${a.note}` : ''}</div>
          </div>
          <button className="icon-btn" aria-label="Delete appointment" onClick={() => confirm('Delete this appointment?') && update((d) => { d.appointments = d.appointments.filter((y) => y.id !== a.id); })}><Trash2 size={16} /></button>
        </div>
      ))}
    </div>
  );
}

export default function Dental() {
  const { state, today } = useStore();
  const [open, setOpen] = useState(false);
  const from = addDays(today, -13);
  let am = 0, pm = 0, amT = 0, pmT = 0;
  for (const [d, r] of Object.entries(state.days)) {
    if (d < from || !r.planned) continue;
    if (r.planned.includes('teeth-am')) { amT++; if (r.done['teeth-am']) am++; }
    if (r.planned.includes('teeth-pm')) { pmT++; if (r.done['teeth-pm']) pm++; }
  }
  const kinds: Appointment['kind'][] = ['dental-checkup', 'dental-cleaning'];
  const hasAppt = state.appointments.some((a) => kinds.includes(a.kind));
  return (
    <Screen>
      <TopBar title="Dental" backTo="/life" />
      <div className="stack">
        <div className="grid2">
          <div className="card tight stat"><span className="l">Morning brush (14d)</span><span className="v">{amT ? `${am}/${amT}` : '–'}</span></div>
          <div className="card tight stat"><span className="l">Night brush + floss</span><span className="v">{pmT ? `${pm}/${pmT}` : '–'}</span></div>
        </div>
        <div className="card stack-sm">
          <div className="title-sm">Daily standard</div>
          <ul className="clean small">
            <li>Brush twice a day for 2 full minutes</li>
            <li>Fluoride toothpaste (spit, don't rinse it all away)</li>
            <li>Floss once a day, usually at night</li>
            <li>Soft brush, replaced every ~3 months</li>
          </ul>
        </div>
        {!hasAppt && <Note>A dental check-up is the only reliable way to know if the yellow tone is removable build-up or your natural shade. Ask a parent to book one.</Note>}
        <Section title="Appointments" action={<button className="btn sm" onClick={() => setOpen(true)}><Plus size={15} /> Add</button>}>
          <AppointmentList kinds={kinds} />
        </Section>
        <Section title="About yellow teeth">
          <div className="stack-sm">{DENTAL_FACTS.map((f) => (
            <details key={f.title} className="card tight disclose"><summary>{f.title}</summary><p className="small muted mt8">{f.body}</p></details>
          ))}</div>
        </Section>
      </div>
      <AppointmentSheet open={open} onClose={() => setOpen(false)} kinds={kinds} defaultKind="dental-checkup" />
    </Screen>
  );
}
