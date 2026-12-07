import { ArrowRight, ClipboardCheck, History as HistoryIcon, Lock, Trophy } from 'lucide-react';
import { addDays, startOfWeek, weekday, WEEKDAYS_SHORT } from '../lib/dates';
import { PATHS } from '../domain/skillPaths';
import { isTrainingDay, pathAvailable, stageIndex, unlockStatus, workoutOn, workoutsInWeek, nextTemplate } from '../domain/training';
import { fourthDaySuggestion } from '../domain/phases';
import { ensureDay, useDayPlan, useStore } from '../store/store';
import { go } from '../router';
import { NavRow, Note, Screen, Section, TopBar } from '../ui/ui';

export default function Train() {
  const { state, today, update } = useStore();
  const plan = useDayPlan(today);
  const ws = startOfWeek(today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const done = workoutsInWeek(state, today);
  const logged = workoutOn(state, today);
  const fourth = fourthDaySuggestion(state, today);
  const w = plan.workout;

  return (
    <Screen>
      <TopBar large title="Train" right={<button className="icon-btn" aria-label="History" onClick={() => go('/train/history')}><HistoryIcon size={21} /></button>} />

      <div className="card">
        <div className="row-between">
          <div className="eyebrow">This week</div>
          <span className="small faint num">{done}/{state.settings.trainingDays.length} sessions</span>
        </div>
        <div className="row mt12" style={{ gap: 6 }}>
          {week.map((d) => {
            const has = state.workouts.some((x) => x.date === d && x.template !== 'assessment');
            const sched = isTrainingDay(state, d);
            return (
              <div key={d} className="grow center">
                <div className="tiny faint">{WEEKDAYS_SHORT[weekday(d)]}</div>
                <div style={{ height: 34, marginTop: 6, borderRadius: 10, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 600, background: has ? 'var(--accent-strong)' : sched ? 'var(--navy)' : 'var(--surface-2)', border: d === today ? '1px solid var(--text-2)' : '1px solid transparent', color: has ? 'white' : sched ? 'var(--accent)' : 'var(--text-3)' }}>
                  {has ? '✓' : sched ? '•' : ''}
                </div>
              </div>
            );
          })}
        </div>
        <div className="tiny faint mt12">Next structured session: Workout {nextTemplate(state)} · sessions alternate A/B so a missed day never skips one.</div>
      </div>

      <Section title="Today">
        {!state.assessments.length ? (
          <div className="card navy stack">
            <div className="row"><ClipboardCheck size={20} color="var(--accent)" /><div className="title-md">Initial assessment</div></div>
            <p className="small muted">A safe, ~20-minute baseline: push-ups, plank, support hold, squats, dead bugs and a wrist check. It sets the right starting level for each exercise. Do it on any day you feel fresh.</p>
            <button className="btn primary block" onClick={() => go('/train/assessment')}>Start assessment <ArrowRight size={18} /></button>
          </div>
        ) : logged ? (
          <div className="card stack">
            <div className="title-md">{logged.template === 'assessment' ? 'Assessment done ✓' : 'Done today ✓'}</div>
            <p className="small muted">{logged.template === 'assessment' ? 'Starting levels are set. Your first workout is on your next training day.' : `${logged.exercises.length} exercises · ${logged.durationMin} min · effort ${logged.effort}/10`}</p>
            <button className="btn block" onClick={() => go('/train/history')}>View log</button>
          </div>
        ) : w ? (
          <div className="card stack">
            <div className="row-between">
              <div>
                <div className="title-md">{w.title}</div>
                <div className="small muted">{w.subtitle}</div>
              </div>
              <span className="chip">~{w.estMinutes} min</span>
            </div>
            {w.exercises.length > 0 && (
              <div className="stack-sm">
                {w.exercises.map((e) => (
                  <div key={e.key} className="row-between small">
                    <span>{e.name}</span>
                    <span className="faint num">{e.sets} × {e.target.text}</span>
                  </div>
                ))}
              </div>
            )}
            {w.notes.map((n) => <div key={n} className="tiny faint">{n}</div>)}
            <button className="btn primary block lg" onClick={() => go('/train/session')}>Start workout <ArrowRight size={18} /></button>
          </div>
        ) : (
          <div className="card stack">
            <div className="title-md">Rest day</div>
            <p className="small muted">Muscles adapt between sessions, not during them. Easy movement, posture routine and good sleep are today's training.</p>
            {plan.makeUpAvailable && (
              <button className="btn block" onClick={() => update((d) => { ensureDay(d, today).trainToday = true; })}>Make up a missed session today</button>
            )}
          </div>
        )}
      </Section>

      {fourth.suggest && (
        <div className="mt12"><Note>You have earned the option of a 4th training day (Phase 2+, strong attendance, no recent pain). Add one in Settings → Training days if school allows. Optional.</Note></div>
      )}

      <Section title="Skill paths">
        <div className="card" style={{ padding: '4px 14px' }}>
          {PATHS.map((p) => {
            const idx = stageIndex(state, p.id);
            const st = unlockStatus(state, p.id);
            const avail = pathAvailable(state, p.id);
            return (
              <NavRow
                key={p.id}
                to={`/train/skill/${p.id}`}
                tone={p.primary ? 'navy' : undefined}
                icon={!avail ? <Lock size={17} /> : st.ready ? <Trophy size={17} color="var(--good)" /> : <span className="num" style={{ fontSize: 13, fontWeight: 700 }}>{idx + 1}</span>}
                title={`${p.name}${p.primary ? ' · primary' : ''}`}
                sub={!avail ? 'Needs equipment you do not have yet' : `${p.stages[idx].name} · ${st.ready ? 'ready to advance' : `${st.qualifyingSessions.length}/${st.needed} qualifying sessions`}`}
              />
            );
          })}
        </div>
      </Section>

      <Section title="How progression works">
        <div className="card small muted stack-sm">
          <p>• Every working set stops with <b>2–3 reps (or seconds) in reserve</b>. No training to failure, no daily max tests.</p>
          <p>• Targets rise slowly: only when your last session had reps in reserve and clean technique.</p>
          <p>• A stage is <b>learned</b> when you hit its standard with clean form in several separate sessions — not once.</p>
          <p>• Volume does not increase just because of a streak. It increases when your performance and recovery say so.</p>
        </div>
      </Section>
    </Screen>
  );
}
