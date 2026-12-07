import { useMemo, useState } from 'react';
import { addDays, diffDays, fmtMonth, fmtShort, rangeDays, startOfMonth, startOfWeek } from '../lib/dates';
import { daysShowedUp } from '../domain/consistency';
import { sleepStats } from '../domain/sleep';
import { buildDayPlan, isDone } from '../domain/tasks';
import { localCritique } from '../domain/critique';
import { ensureDay, uid, useStore } from '../store/store';
import { go } from '../router';
import { CAT_LABEL, Empty, Field, Options, Screen, Section, TopBar } from '../ui/ui';
import type { Category } from '../domain/types';

const OBSTACLES = ['School / exams', 'Too tired', 'Forgot', 'Plan felt too big', 'Sick or sore', 'Phone / games', 'Schedule changed', 'Lost motivation'];
const CHANGES = ['Keep everything the same', 'Make the plan smaller', 'Move training days', 'Hold the bedtime step', 'Start a module early', 'Pause a module'];

export function WeeklyReviewScreen() {
  const { state, today, update, toast } = useStore();
  // Review the current week from Sunday; on Monday–Saturday before Sunday, review last week if it's not done.
  const ws = startOfWeek(today);
  const lastWs = addDays(ws, -7);
  const target = new Date().getDay() === 0 || state.reviews.weekly.some((r) => r.weekStart === lastWs) ? ws : lastWs;
  const we = addDays(target, 6);
  const existing = state.reviews.weekly.find((r) => r.weekStart === target);
  const [worked, setWorked] = useState(existing?.workedWell ?? '');
  const [obs, setObs] = useState<string[]>(existing?.obstacles ?? []);
  const [obsNote, setObsNote] = useState(existing?.obstacleNote ?? '');
  const [changes, setChanges] = useState<string[]>(existing?.changes ?? []);
  const [change, setChange] = useState(existing?.change ?? '');
  const [rating, setRating] = useState(existing?.rating ?? 3);

  const stats = useMemo(() => {
    const byCat: Partial<Record<Category, { done: number; total: number }>> = {};
    const missed: string[] = [];
    for (const d of rangeDays(target, we)) {
      if (d > today || d < state.profile.startDate) continue;
      const plan = buildDayPlan(state, d);
      const rec = state.days[d];
      for (const t of plan.tasks.filter((x) => x.priority !== 'optional')) {
        const c = (byCat[t.category] ??= { done: 0, total: 0 });
        c.total++;
        if (isDone(rec, t)) c.done++; else if (rec) missed.push(`${fmtShort(d)}: ${t.title}`);
      }
    }
    return {
      byCat,
      missed,
      workouts: state.workouts.filter((w) => w.date >= target && w.date <= we && w.template !== 'assessment').length,
      showed: daysShowedUp(state, target, we > today ? today : we),
      sleep: sleepStats(state, target, we),
    };
  }, [state, target, we, today]);

  const save = () => {
    update((d) => {
      d.reviews.weekly = d.reviews.weekly.filter((r) => r.weekStart !== target);
      d.reviews.weekly.push({ id: existing?.id ?? uid(), weekStart: target, completedAt: today, workedWell: worked.trim(), obstacles: obs, obstacleNote: obsNote.trim(), change: change.trim(), changes, rating });
      ensureDay(d, today).done['review-week'] = true;
      if (changes.includes('Hold the bedtime step')) d.sleep.held = true;
    });
    toast('Review saved. Next week adapts to it.');
    if (changes.includes('Move training days') || changes.includes('Pause a module') || changes.includes('Make the plan smaller')) go('/settings');
    else go('/');
  };

  return (
    <Screen>
      <TopBar title="Weekly review" />
      <div className="stack">
        <div className="small muted" style={{ padding: '0 2px' }}>Week of {fmtShort(target)} – {fmtShort(we)} · about 3 minutes</div>
        <div className="grid3">
          <div className="card tight stat"><span className="l">Days showed up</span><span className="v">{stats.showed}</span></div>
          <div className="card tight stat"><span className="l">Workouts</span><span className="v">{stats.workouts}</span></div>
          <div className="card tight stat"><span className="l">Avg sleep</span><span className="v">{stats.sleep.avgHours ?? '–'}{stats.sleep.avgHours ? 'h' : ''}</span></div>
        </div>
        <Section title="What you completed">
          <div className="card stack-sm">
            {Object.entries(stats.byCat).map(([c, v]) => (
              <div key={c} className="row-between small"><span className="muted">{CAT_LABEL[c as Category]}</span><span className="num">{v!.done}/{v!.total}</span></div>
            ))}
            {!Object.keys(stats.byCat).length && <Empty>No plan data for this week yet.</Empty>}
          </div>
        </Section>
        {stats.missed.length > 0 && (
          <details className="card tight disclose"><summary>What you missed · {stats.missed.length}</summary><ul className="clean small mt8">{stats.missed.slice(0, 20).map((m) => <li key={m}>{m}</li>)}</ul></details>
        )}
        <Field label="What worked this week?"><textarea className="input" maxLength={500} value={worked} onChange={(e) => setWorked(e.target.value)} placeholder="Even small things: did the morning routine 5 times…" /></Field>
        <Field label="What got in the way? (pick any)"><Options multi value={obs} options={OBSTACLES.map((o) => ({ v: o, l: o }))} onToggle={(v) => setObs((x) => x.includes(v) ? x.filter((y) => y !== v) : [...x, v])} /></Field>
        {obs.length > 0 && <textarea className="input" maxLength={300} value={obsNote} onChange={(e) => setObsNote(e.target.value)} placeholder="Why, in one sentence (optional)" />}
        <Field label="What should change next week?"><Options multi value={changes} options={CHANGES.map((o) => ({ v: o, l: o }))} onToggle={(v) => setChanges((x) => x.includes(v) ? x.filter((y) => y !== v) : [...x, v])} /></Field>
        <textarea className="input" maxLength={300} value={change} onChange={(e) => setChange(e.target.value)} placeholder="One specific change (optional)" />
        <Field label="How did the week feel overall?"><Options value={[String(rating)]} options={[1, 2, 3, 4, 5].map((n) => ({ v: String(n), l: ['Rough', 'Meh', 'OK', 'Good', 'Great'][n - 1] }))} onToggle={(v) => setRating(Number(v))} /></Field>
        <button className="btn primary block lg" onClick={save}>{existing ? 'Update review' : 'Save review'}</button>
        <PastWeekly />
      </div>
    </Screen>
  );
}

function PastWeekly() {
  const { state } = useStore();
  if (!state.reviews.weekly.length) return null;
  return (
    <Section title="Past reviews">
      <div className="stack-sm">{[...state.reviews.weekly].reverse().slice(0, 8).map((r) => (
        <details key={r.id} className="card tight disclose">
          <summary>Week of {fmtShort(r.weekStart)} · {['Rough', 'Meh', 'OK', 'Good', 'Great'][r.rating - 1]}</summary>
          <div className="small muted stack-sm mt8">
            {r.workedWell && <p><b>Worked:</b> {r.workedWell}</p>}
            {r.obstacles.length > 0 && <p><b>Obstacles:</b> {r.obstacles.join(', ')}{r.obstacleNote ? ` — ${r.obstacleNote}` : ''}</p>}
            {(r.changes.length > 0 || r.change) && <p><b>Change:</b> {[...r.changes, r.change].filter(Boolean).join('; ')}</p>}
          </div>
        </details>
      ))}</div>
    </Section>
  );
}

export function MonthlyReviewScreen() {
  const { state, today, update, toast } = useStore();
  const month = (diffDays(today, startOfMonth(today)) < 7 ? addDays(startOfMonth(today), -1) : today).slice(0, 7);
  const existing = state.reviews.monthly.find((r) => r.month === month);
  const from = month + '-01';
  const to = addDays(startOfMonth(addDays(from, 32)), -1);
  const reports = useMemo(() => localCritique(state, to < today ? to : today, 30), [state, to, today]);
  const weakest = reports.filter((r) => r.status === 'needs-work').map((r) => r.title);
  const strongest = reports.filter((r) => r.status === 'strong').map((r) => r.title);
  const [proud, setProud] = useState(existing?.proudOf ?? '');
  const [weak, setWeak] = useState(existing?.weakest ?? weakest[0] ?? '');
  const [focus, setFocus] = useState(existing?.focusNext ?? '');
  const lastAssess = state.assessments.at(-1);
  const retest = lastAssess && diffDays(today, lastAssess.date) >= 42;
  return (
    <Screen>
      <TopBar title="Monthly review" />
      <div className="stack">
        <div className="title-md" style={{ padding: '0 2px' }}>{fmtMonth(from)}</div>
        <div className="grid2">
          <div className="card tight stat"><span className="l">Days showed up</span><span className="v">{daysShowedUp(state, from, to < today ? to : today)}</span></div>
          <div className="card tight stat"><span className="l">Workouts</span><span className="v">{state.workouts.filter((w) => w.date >= from && w.date <= to && w.template !== 'assessment').length}</span></div>
        </div>
        <div className="card stack-sm small">
          <div><b className="good">Strong:</b> <span className="muted">{strongest.join(', ') || '—'}</span></div>
          <div><b className="warn">Needs work:</b> <span className="muted">{weakest.join(', ') || '—'}</span></div>
          <div className="tiny faint">From the local rules engine (Critique tab has details).</div>
        </div>
        <div className="grid2">
          <button className="btn" onClick={() => go('/progress/photos')}>Monthly photo</button>
          <button className="btn" onClick={() => go('/critique/appearance')}>Appearance check</button>
        </div>
        {retest && <button className="btn block" onClick={() => go('/train/assessment')}>Re-test (last assessment was 6+ weeks ago)</button>}
        <Field label="What are you proud of this month?"><textarea className="input" maxLength={500} value={proud} onChange={(e) => setProud(e.target.value)} /></Field>
        <Field label="Weakest area right now"><input className="input" maxLength={120} value={weak} onChange={(e) => setWeak(e.target.value)} /></Field>
        <Field label="One focus for next month"><textarea className="input" maxLength={300} value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="Keep it to one thing." /></Field>
        <button className="btn primary block lg" onClick={() => {
          update((d) => { d.reviews.monthly = d.reviews.monthly.filter((r) => r.month !== month); d.reviews.monthly.push({ id: existing?.id ?? uid(), month, completedAt: today, proudOf: proud.trim(), weakest: weak.trim(), focusNext: focus.trim() }); });
          toast('Monthly review saved.'); go('/progress');
        }}>{existing ? 'Update' : 'Save'} monthly review</button>
        {state.reviews.monthly.length > 0 && (
          <Section title="Past months">
            <div className="stack-sm">{[...state.reviews.monthly].reverse().map((r) => (
              <div key={r.id} className="card tight small"><div className="title-sm">{fmtMonth(r.month + '-01')}</div>{r.focusNext && <div className="muted mt8">Focus: {r.focusNext}</div>}</div>
            ))}</div>
          </Section>
        )}
      </div>
    </Screen>
  );
}
