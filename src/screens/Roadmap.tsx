import { Check, Circle } from 'lucide-react';
import { fmtShort } from '../lib/dates';
import { PHASES, currentPhase, fourthDaySuggestion, readyToAdvance } from '../domain/phases';
import { useStore } from '../store/store';
import { Note, Screen, Section, TopBar } from '../ui/ui';

export default function Roadmap() {
  const { state, today, update, toast } = useStore();
  const cur = currentPhase(state);
  const criteria = cur.criteria(state, today);
  const ready = readyToAdvance(state, today);
  const fourth = fourthDaySuggestion(state, today);
  return (
    <Screen>
      <TopBar title="Roadmap" backTo="/progress" />
      <div className="stack">
        <Note>This is a long-term system, not a 30-day challenge. Phases move forward when your consistency and performance show you are ready — never on a fixed date. No body changes or skill dates are promised.</Note>

        <div className="card navy stack">
          <div className="eyebrow">Current phase</div>
          <div className="title-lg">Phase {cur.id} · {cur.name}</div>
          <p className="small muted">{cur.focus}</p>
          <ul className="clean small">{cur.goals.map((g) => <li key={g}>{g}</li>)}</ul>
        </div>

        {criteria.length > 0 && (
          <Section title={`To move to Phase ${cur.id + 1}`}>
            <div className="card stack-sm">
              {criteria.map((c) => (
                <div key={c.label} className="row">
                  {c.met ? <Check size={18} color="var(--good)" /> : <Circle size={18} color="var(--text-3)" />}
                  <div className="grow small" style={{ color: c.met ? 'var(--text)' : 'var(--text-2)' }}>{c.label}</div>
                  <span className="tiny faint">{c.detail}</span>
                </div>
              ))}
              {ready && (
                <button className="btn accent block mt8" onClick={() => {
                  if (!confirm(`Move to Phase ${cur.id + 1}: ${PHASES[cur.id].name}? Workload grows only slightly.`)) return;
                  update((d) => { d.phase = Math.min(5, d.phase + 1); d.phaseHistory.push({ phase: d.phase, date: today }); });
                  toast(`Phase ${cur.id + 1}: ${PHASES[cur.id].name}`);
                }}>Advance to Phase {cur.id + 1}</button>
              )}
            </div>
          </Section>
        )}

        <Section title="4th training day">
          <div className="card small">
            {fourth.suggest ? <p className="good">You qualify. Add a 4th day in Settings if school and recovery allow. Optional.</p> : (
              <><p className="muted">Not yet. Conditions:</p><ul className="clean mt8">{fourth.reasons.map((r) => <li key={r}>{r}</li>)}</ul></>
            )}
          </div>
        </Section>

        <Section title="All phases">
          <div className="stack-sm">
            {PHASES.map((p) => {
              const hist = state.phaseHistory.find((h) => h.phase === p.id);
              const isCur = p.id === cur.id;
              return (
                <div key={p.id} className="card tight" style={isCur ? { borderColor: 'rgba(107,140,255,.4)' } : p.id > cur.id ? { opacity: 0.7 } : undefined}>
                  <div className="row-between"><span className="title-sm">{p.id}. {p.name}</span><span className="tiny faint">{p.id < cur.id ? 'Complete' : isCur ? `Since ${hist ? fmtShort(hist.date) : ''}` : 'Later'}</span></div>
                  <div className="small muted mt8">{p.focus}</div>
                </div>
              );
            })}
          </div>
        </Section>
      </div>
    </Screen>
  );
}
