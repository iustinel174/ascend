import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Pause, Play, Timer } from 'lucide-react';
import { buildWorkout, type PlannedExercise } from '../domain/training';
import { buildDayPlan } from '../domain/tasks';
import type { ExerciseLog, SetLog, WorkoutLog } from '../domain/types';
import { ensureDay, uid, useStore } from '../store/store';
import { go } from '../router';
import { Note, Screen, Seg, Sheet, Stepper, TopBar } from '../ui/ui';

interface Draft { [key: string]: SetLog[] }

const DRAFT_KEY = 'ascend.session.draft';

export default function Session() {
  const { state, today, update, toast } = useStore();
  const rec = state.days[today];
  // Same workout the day plan shows (respects check-in, pain, comeback and class days). Frozen for the session.
  const plan = useMemo(() => buildDayPlan(state, today).workout ?? buildWorkout(state, rec?.checkin?.mode ?? 'normal', rec?.checkin?.pain ?? []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []);
  const [draft, setDraft] = useState<Draft>(() => {
    try { const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null'); if (d?.date === today && d.template === plan.template) return d.sets; } catch { /* ignore */ }
    return {};
  });
  const [warmDone, setWarmDone] = useState<boolean[]>(() => plan.warmup.map(() => false));
  const [open, setOpen] = useState<string | null>(plan.exercises[0]?.key ?? null);
  const [finish, setFinish] = useState(false);
  const [rest, setRest] = useState<{ until: number; total: number } | null>(null);
  const started = useRef(Date.now());

  useEffect(() => { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ date: today, template: plan.template, sets: draft })); }, [draft, today, plan.template]);

  const addSet = (ex: PlannedExercise, s: SetLog) => {
    setDraft((d) => ({ ...d, [ex.key]: [...(d[ex.key] ?? []), s] }));
    setRest({ until: Date.now() + ex.restSec * 1000, total: ex.restSec });
  };
  const removeSet = (key: string, i: number) => setDraft((d) => ({ ...d, [key]: (d[key] ?? []).filter((_, j) => j !== i) }));

  const isRecovery = plan.exercises.length === 0;
  const totalSets = plan.exercises.reduce((a, e) => a + e.sets, 0);
  const loggedSets = Object.values(draft).reduce((a, s) => a + s.length, 0);

  const save = (effort: number, note: string) => {
    const exercises: ExerciseLog[] = plan.exercises
      .filter((e) => (draft[e.key] ?? []).length > 0)
      .map((e) => ({ pathId: e.pathId, stageIndex: e.stageIndex, name: e.name, metric: e.metric, sets: draft[e.key], restSec: e.restSec }));
    const log: WorkoutLog = {
      id: uid(), date: today, template: plan.template, mode: rec?.checkin?.mode ?? 'normal', exercises,
      durationMin: Math.max(1, Math.round((Date.now() - started.current) / 60000)), effort, note: note.trim() || undefined,
    };
    update((d) => {
      d.workouts.push(log);
      d.workouts.sort((a, b) => a.date.localeCompare(b.date));
      const r = ensureDay(d, today);
      r.done.workout = true;
    });
    sessionStorage.removeItem(DRAFT_KEY);
    toast(isRecovery ? 'Recovery session logged.' : 'Workout logged. Nice work.');
    go('/train');
  };

  return (
    <Screen full>
      <TopBar title={plan.title} backTo="/train" right={<span className="small faint num" style={{ minWidth: 44, textAlign: 'right' }}>{isRecovery ? '' : `${loggedSets}/${totalSets}`}</span>} />
      <div className="stack">
        {plan.notes.map((n) => <Note key={n} tone={n.startsWith('Pain') ? 'warn' : 'info'}>{n}</Note>)}
        {plan.skipped.length > 0 && <div className="tiny faint">Removed today: {plan.skipped.join(', ')}</div>}

        <div className="card">
          <div className="row-between">
            <div className="title-sm">{isRecovery ? 'Routine' : 'Warm-up'}</div>
            <span className="small faint">{Math.round(plan.warmup.reduce((a, s) => a + s.seconds, 0) / 60)} min</span>
          </div>
          <div className="stack-sm mt12">
            {plan.warmup.map((w, i) => (
              <label key={w.name} className="row" style={{ alignItems: 'flex-start', cursor: 'pointer' }}>
                <input type="checkbox" checked={warmDone[i]} onChange={() => setWarmDone((x) => x.map((v, j) => j === i ? !v : v))} style={{ width: 20, height: 20, marginTop: 2, accentColor: 'var(--accent-strong)' }} />
                <div className="grow">
                  <div className="small" style={{ fontWeight: 600, opacity: warmDone[i] ? 0.5 : 1 }}>{w.name} <span className="faint num">· {w.seconds}s</span></div>
                  <div className="tiny faint">{w.detail}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {plan.exercises.map((ex, i) => (
          <ExerciseCard key={ex.key} index={i + 1} ex={ex} sets={draft[ex.key] ?? []} open={open === ex.key}
            onToggle={() => setOpen(open === ex.key ? null : ex.key)} onAdd={(s) => addSet(ex, s)} onRemove={(j) => removeSet(ex.key, j)}
            onDoneAll={() => { const next = plan.exercises[i + 1]; setOpen(next?.key ?? null); }} />
        ))}

        <button className="btn primary block lg" onClick={() => setFinish(true)} disabled={!isRecovery && loggedSets === 0}>
          {isRecovery ? 'Finish recovery session' : 'Finish workout'}
        </button>
        {!isRecovery && loggedSets === 0 && <div className="tiny faint center">Log at least one set to finish.</div>}
      </div>

      {rest && <div style={{ height: 90 }} />}
      {rest && <RestTimer rest={rest} onDone={() => setRest(null)} />}
      <FinishSheet open={finish} onClose={() => setFinish(false)} onSave={save} />
    </Screen>
  );
}

function ExerciseCard({ ex, index, sets, open, onToggle, onAdd, onRemove, onDoneAll }: {
  ex: PlannedExercise; index: number; sets: SetLog[]; open: boolean; onToggle: () => void; onAdd: (s: SetLog) => void; onRemove: (i: number) => void; onDoneAll: () => void;
}) {
  const [value, setValue] = useState(ex.target.low);
  const [rir, setRir] = useState(2);
  const [tech, setTech] = useState<SetLog['technique']>('clean');
  const complete = sets.length >= ex.sets;
  const unit = ex.metric === 'reps' ? 'reps' : 'sec';
  return (
    <div className="card" style={complete ? { borderColor: 'rgba(107,140,255,0.3)' } : undefined}>
      <div className="row" style={{ cursor: 'pointer' }} onClick={onToggle}>
        <div className="icon-tile" style={complete ? { background: 'var(--accent-strong)', color: 'white' } : undefined}>{complete ? <Check size={18} /> : <span className="num small" style={{ fontWeight: 700 }}>{index}</span>}</div>
        <div className="grow">
          <div className="title-sm">{ex.name}</div>
          <div className="small faint num">{ex.sets} × {ex.target.text} · rest {ex.restSec}s · {sets.length}/{ex.sets} logged</div>
        </div>
        {open ? <ChevronUp size={18} color="var(--text-3)" /> : <ChevronDown size={18} color="var(--text-3)" />}
      </div>
      {open && (
        <div className="stack mt12">
          <div className="tiny faint">{ex.target.reason}</div>
          <details className="disclose">
            <summary>Technique checklist</summary>
            <ul className="clean small mt8">{ex.cues.map((c) => <li key={c}>{c}</li>)}</ul>
          </details>
          {sets.length > 0 && (
            <div>
              {sets.map((s, i) => (
                <div key={i} className="set-row">
                  <span className="faint num small">#{i + 1}</span>
                  <span className="num">{s.value} {unit} · <span className="faint">{s.rir >= 4 ? '4+' : s.rir} in reserve · {s.technique}</span></span>
                  <button className="btn sm ghost" onClick={() => onRemove(i)} aria-label={`Remove set ${i + 1}`}>Undo</button>
                </div>
              ))}
            </div>
          )}
          {!complete || sets.length < ex.sets + 2 ? (
            <div className="stack" style={{ background: 'var(--surface-2)', borderRadius: 14, padding: 12 }}>
              <div className="field"><label>{ex.metric === 'reps' ? 'Reps' : 'Seconds held'}</label><Stepper label={unit} value={value} onChange={setValue} min={0} max={ex.metric === 'reps' ? 60 : 180} step={ex.metric === 'reps' ? 1 : 5} /></div>
              <div className="field">
                <label>{ex.metric === 'reps' ? 'How many more reps could you have done?' : 'How much was left in the tank? (0 = nothing)'}</label>
                <Seg ariaLabel="Reps in reserve" value={rir} onChange={setRir} options={[{ v: 0, l: '0' }, { v: 1, l: '1' }, { v: 2, l: '2' }, { v: 3, l: '3' }, { v: 4, l: '4+' }]} />
                {rir === 0 && <div className="tiny warn">That was failure. Next set, stop earlier (aim for 2–3 left).</div>}
              </div>
              <div className="field">
                <label>Technique</label>
                <Seg ariaLabel="Technique" value={tech} onChange={setTech} options={[{ v: 'clean', l: 'Clean' }, { v: 'ok', l: 'OK' }, { v: 'poor', l: 'Poor' }]} />
              </div>
              <button className="btn accent block" disabled={value <= 0} onClick={() => { onAdd({ value, rir, technique: tech }); if (sets.length + 1 >= ex.sets) onDoneAll(); }}>
                Log set {sets.length + 1}{sets.length >= ex.sets ? ' (extra)' : ''}
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

function RestTimer({ rest, onDone }: { rest: { until: number; total: number }; onDone: () => void }) {
  const [now, setNow] = useState(Date.now());
  const [endAt, setEndAt] = useState(rest.until);
  const [pausedLeft, setPausedLeft] = useState<number | null>(null);
  useEffect(() => { setEndAt(rest.until); setPausedLeft(null); }, [rest.until]);
  useEffect(() => {
    const iv = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(iv);
  }, []);
  const remainingMs = pausedLeft ?? Math.max(0, endAt - now);
  const remaining = Math.ceil(remainingMs / 1000);
  useEffect(() => {
    if (pausedLeft === null && remainingMs <= 0) {
      try { navigator.vibrate?.(200); } catch { /* not supported on iOS */ }
      onDone();
    }
  }, [remainingMs, pausedLeft, onDone]);
  const m = Math.floor(remaining / 60), sec = remaining % 60;
  return (
    <div style={{ position: 'fixed', left: 12, right: 12, bottom: 'calc(var(--safe-bottom) + 12px)', zIndex: 40, maxWidth: 536, margin: '0 auto' }}>
      <div className="card row" style={{ background: 'var(--surface-3)', borderColor: 'var(--border-2)', boxShadow: '0 12px 40px rgba(0,0,0,.5)' }}>
        <Timer size={20} color="var(--accent)" />
        <div className="grow">
          <div className="tiny faint">Rest</div>
          <div className="num" style={{ fontSize: 24, fontWeight: 700 }}>{m}:{String(sec).padStart(2, '0')}</div>
        </div>
        <button className="btn sm" onClick={() => (pausedLeft !== null ? setPausedLeft(pausedLeft + 15000) : setEndAt((u) => u + 15000))}>+15s</button>
        <button className="btn sm" aria-label={pausedLeft !== null ? 'Resume' : 'Pause'} onClick={() => {
          if (pausedLeft !== null) { setEndAt(Date.now() + pausedLeft); setPausedLeft(null); } else setPausedLeft(Math.max(0, endAt - Date.now()));
        }}>{pausedLeft !== null ? <Play size={16} /> : <Pause size={16} />}</button>
        <button className="btn sm ghost" onClick={onDone}>Skip</button>
      </div>
    </div>
  );
}

function FinishSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (effort: number, note: string) => void }) {
  const [effort, setEffort] = useState(6);
  const [note, setNote] = useState('');
  return (
    <Sheet open={open} onClose={onClose} title="How hard was the session?">
      <div className="stack">
        <p className="small muted">1 = very easy, 10 = absolute maximum. Most sessions should land around 6–7.</p>
        <Stepper label="effort" value={effort} onChange={setEffort} min={1} max={10} suffix="/ 10" />
        {effort >= 9 && <div className="tiny warn">Sessions this hard slow recovery. Next time stop sets a bit earlier.</div>}
        <textarea className="input" maxLength={500} placeholder="Notes: anything that felt off, a PR, how your wrists felt… (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn primary block lg" onClick={() => onSave(effort, note)}>Save workout</button>
      </div>
    </Sheet>
  );
}
