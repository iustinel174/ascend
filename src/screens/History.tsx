import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { fmtLong } from '../lib/dates';
import { useStore } from '../store/store';
import { Empty, Screen, TopBar } from '../ui/ui';

export default function History() {
  const { state, update, toast } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const list = [...state.workouts].reverse();
  return (
    <Screen>
      <TopBar title="Workout history" backTo="/train" />
      {!list.length ? <Empty>No workouts yet. Your first one will show up here.</Empty> : (
        <div className="stack-sm">
          {list.map((w) => (
            <div key={w.id} className="card tight">
              <div className="row-between" style={{ cursor: 'pointer' }} onClick={() => setOpen(open === w.id ? null : w.id)}>
                <div>
                  <div className="title-sm">{w.template === 'assessment' ? 'Assessment' : w.template === 'recovery' ? 'Recovery' : w.template === 'express' ? 'Express session' : `Workout ${w.template}`}</div>
                  <div className="small faint">{fmtLong(w.date)} · {w.durationMin} min · effort {w.effort}/10</div>
                </div>
                <span className="chip">{w.exercises.reduce((a, e) => a + e.sets.length, 0)} sets</span>
              </div>
              {open === w.id && (
                <div className="stack-sm mt12">
                  {w.exercises.map((e, i) => (
                    <div key={i} className="small">
                      <div style={{ fontWeight: 600 }}>{e.name}</div>
                      <div className="faint num">{e.sets.map((s) => `${s.value}${e.metric === 'hold' ? 's' : ''} (${s.rir >= 4 ? '4+' : s.rir} RIR, ${s.technique})`).join(' · ')}</div>
                    </div>
                  ))}
                  {w.note && <div className="small muted">“{w.note}”</div>}
                  <button className="btn sm danger" onClick={() => {
                    if (!confirm('Delete this workout log? This cannot be undone.')) return;
                    update((d) => { d.workouts = d.workouts.filter((x) => x.id !== w.id); if (d.days[w.date]) d.days[w.date].done.workout = false; });
                    toast('Workout deleted.');
                  }}><Trash2 size={14} /> Delete</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Screen>
  );
}
