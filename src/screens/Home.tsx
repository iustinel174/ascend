import { useMemo, useState } from 'react';
import { ArrowRight, BedDouble, ChevronRight, Droplets, RotateCcw, Settings as SettingsIcon, Sunrise, Moon, Sun } from 'lucide-react';
import { addDays, diffDays, fmtLong, fmtHours, toSleepClock, WEEKDAYS_SHORT, weekday } from '../lib/dates';
import { useDayPlan, useStore, ensureDay } from '../store/store';
import { completionPct, isDone, remainingMinutes, MODE_EXPLAIN, type Task } from '../domain/tasks';
import { currentPhase } from '../domain/phases';
import { needsComeback, showedUp, totalShowedUp, gapDays } from '../domain/consistency';
import { goalBedtime, stepsRemaining } from '../domain/sleep';
import { PATH_BY_ID } from '../domain/skillPaths';
import { stageIndex, workoutOn } from '../domain/training';
import { go } from '../router';
import { Bar, CAT_COLOR, CAT_ICON, CAT_LABEL, CheckBox, Ring, Screen, Section, Sheet, Stepper } from '../ui/ui';

function greeting(name: string) {
  const h = new Date().getHours();
  const g = h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return name ? `${g}, ${name}` : g;
}

export default function Home() {
  const { state, today, update } = useStore();
  const plan = useDayPlan(today);
  const rec = state.days[today];
  const [open, setOpen] = useState<Task | null>(null);
  const pct = completionPct(plan, rec);
  const left = remainingMinutes(plan, rec);
  const phase = currentPhase(state);
  const week = Math.floor(diffDays(today, state.profile.startDate) / 7) + 1;
  const comeback = needsComeback(state, today);
  const checkin = rec?.checkin;

  const toggle = (id: string) => update((d) => {
    const r = ensureDay(d, today);
    r.done[id] = !r.done[id];
  });

  const groups = useMemo(() => {
    const visible = plan.tasks.filter((t) => t.priority !== 'optional');
    const optional = plan.tasks.filter((t) => t.priority === 'optional');
    return {
      morning: visible.filter((t) => t.when === 'morning'),
      day: visible.filter((t) => t.when === 'day'),
      evening: visible.filter((t) => t.when === 'evening'),
      optional,
    };
  }, [plan]);

  const start = () => {
    if (!checkin) return go('/checkin');
    const m = plan.mainMission;
    if (m?.route) go(m.route.replace('#', ''));
  };

  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const shown7 = last7.filter((d) => showedUp(state, state.days[d], d)).length;
  const total = totalShowedUp(state, today);
  const hsIdx = stageIndex(state, 'handstand');
  const hs = PATH_BY_ID.handstand;
  const logged = workoutOn(state, today);

  const renderTask = (t: Task) => {
    const done = isDone(rec, t);
    const Icon = CAT_ICON[t.category];
    return (
      <div key={t.id} className={`task${done ? ' done' : ''}`}>
        <CheckBox on={done} onToggle={() => toggle(t.id)} label={`Mark ${t.title} ${done ? 'not done' : 'done'}`} />
        <div className="task-body" onClick={() => setOpen(t)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(t)}>
          <div className="task-title">{t.title}</div>
          <div className="task-meta">
            <Icon size={12} style={{ verticalAlign: -1, marginRight: 4, color: CAT_COLOR[t.category] }} />
            {CAT_LABEL[t.category]}{t.minutes ? ` · ${t.minutes} min` : ''}{t.detail ? ` · ${t.detail}` : ''}
          </div>
        </div>
        <ChevronRight size={18} color="var(--text-3)" onClick={() => setOpen(t)} style={{ cursor: 'pointer', flexShrink: 0 }} />
      </div>
    );
  };

  const group = (title: string, icon: React.ReactNode, list: Task[]) => {
    if (!list.length) return null;
    const doneN = list.filter((t) => isDone(rec, t)).length;
    return (
      <div className="stack-sm">
        <div className="row small faint" style={{ margin: '6px 2px 0' }}>{icon}<span style={{ fontWeight: 600 }}>{title}</span><span className="grow" /><span className="num">{doneN}/{list.length}</span></div>
        {list.map(renderTask)}
      </div>
    );
  };

  return (
    <Screen>
      <header className="row-between" style={{ marginBottom: 14 }}>
        <div>
          <div className="eyebrow">{fmtLong(today)}</div>
          <h1 className="title-xl" style={{ marginTop: 4 }}>{greeting(state.profile.name)}</h1>
          <div className="row mt8 wrap">
            <span className="chip accent" onClick={() => go('/progress/roadmap')} style={{ cursor: 'pointer' }}>Phase {phase.id} · {phase.name}</span>
            <span className="chip">Week {week}</span>
            {checkin && <span className="chip">{plan.modeLabel}</span>}
          </div>
        </div>
        <button className="icon-btn" aria-label="Settings" onClick={() => go('/settings')} style={{ alignSelf: 'flex-start' }}><SettingsIcon size={21} /></button>
      </header>

      <div className="stack">
        {comeback && (
          <div className="card navy press" onClick={() => go('/comeback')}>
            <div className="row">
              <RotateCcw size={20} color="var(--accent)" />
              <div className="grow">
                <div className="title-sm">Welcome back.</div>
                <div className="small muted">It has been {gapDays(state, today)} days. Nothing is lost. Let's restart small.</div>
              </div>
              <ArrowRight size={18} />
            </div>
          </div>
        )}

        {/* Hero */}
        <div className="card">
          <div className="row" style={{ gap: 16, alignItems: 'center' }}>
            <Ring value={pct / 100} size={84}>
              <div><div className="num" style={{ fontSize: 22, fontWeight: 700 }}>{pct}%</div><div className="tiny faint">done</div></div>
            </Ring>
            <div className="grow">
              <div className="eyebrow">Main mission</div>
              <div className="title-md" style={{ marginTop: 3 }}>{plan.mainMission ? plan.mainMission.title : 'Everything done today'}</div>
              <div className="small muted" style={{ marginTop: 2 }}>
                {plan.mainMission ? plan.mainMission.why.split('.')[0] + '.' : 'That counts. Rest well tonight.'}
              </div>
              <div className="small faint mt8 num">{left > 0 ? `~${left} min left today` : 'Nothing required left'}{plan.minutes.training ? ` · training ~${plan.minutes.training}` : ''}</div>
            </div>
          </div>
          <button className="btn primary block lg mt16" onClick={start}>
            {checkin ? <>Continue <ArrowRight size={18} /></> : <>Start today <ArrowRight size={18} /></>}
          </button>
          {!checkin && <div className="tiny faint center mt8">1-minute check-in · adapts today to your sleep, time and energy</div>}
        </div>

        {checkin && (
          <div className="card tight">
            <div className="row-between">
              <div>
                <div className="title-sm">{plan.modeLabel}</div>
                <div className="small muted">{MODE_EXPLAIN[plan.mode]}</div>
              </div>
              <button className="btn sm ghost" onClick={() => go('/checkin')}>Edit</button>
            </div>
            <div className="row small faint mt8 wrap" style={{ gap: 14 }}>
              <span className="row" style={{ gap: 5 }}><BedDouble size={14} /> {fmtHours(checkin.sleepHours)} · {checkin.bedtime}–{checkin.wake}</span>
              {checkin.pain.length > 0 && <span className="warn">Pain: {checkin.pain.join(', ')}</span>}
            </div>
            {plan.trimmed.length > 0 && <div className="tiny faint mt8">Trimmed today: {plan.trimmed.join(', ')}</div>}
          </div>
        )}

        {plan.banners.map((b) => <div key={b} className="card tight warnbox small">{b}</div>)}

        {/* Training status */}
        <div className="card tight press" onClick={() => go('/train')}>
          <div className="row">
            <div className="icon-tile navy"><CAT_ICON.training size={18} /></div>
            <div className="grow">
              <div className="title-sm">{logged ? (logged.template === 'assessment' ? 'Assessment done' : 'Workout logged') : plan.trainingDay ? (plan.workout?.title ?? 'Initial assessment') : 'Rest day'}</div>
              <div className="small faint">
                {logged ? (logged.template === 'assessment' ? 'Starting levels set' : `${logged.exercises.length} exercises · effort ${logged.effort}/10`) : plan.trainingDay ? (plan.workout ? `${plan.workout.subtitle}` : 'Safe baseline test before your first workout') : plan.makeUpAvailable ? 'Missed a session this week? You can do it today.' : 'Recovery is when you get stronger.'}
              </div>
            </div>
            <ChevronRight size={18} color="var(--text-3)" />
          </div>
        </div>
      </div>

      <Section title="Today" action={<span className="small faint num">{plan.tasks.filter((t) => t.priority !== 'optional').filter((t) => isDone(rec, t)).length}/{plan.tasks.filter((t) => t.priority !== 'optional').length}</span>}>
        <div className="stack">
          {group('Morning', <Sunrise size={14} />, groups.morning)}
          {group('During the day', <Sun size={14} />, groups.day)}
          {group('Evening', <Moon size={14} />, groups.evening)}
          {groups.optional.length > 0 && (
            <details className="disclose">
              <summary>Optional · {groups.optional.length}</summary>
              <div className="stack-sm mt8">{groups.optional.map(renderTask)}</div>
            </details>
          )}
        </div>
      </Section>

      <Section title="Fuel">
        <div className="card tight">
          <div className="row-between">
            <div className="row"><Droplets size={16} color="var(--text-3)" /><span className="small muted">Meals, snacks and water</span></div>
            <button className="btn sm ghost" onClick={() => go('/life/nutrition')}>Ideas</button>
          </div>
          <div className="grid3 mt8">
            {(['meals', 'snacks', 'water'] as const).map((k) => (
              <div key={k} className="stack-sm">
                <div className="tiny faint center" style={{ textTransform: 'capitalize' }}>{k === 'water' ? 'Glasses' : k}</div>
                <Stepper compact label={k} value={rec?.nutrition?.[k] ?? 0} min={0} max={k === 'water' ? 15 : 6} onChange={(v) => update((d) => { const r = ensureDay(d, today); r.nutrition = { meals: 0, snacks: 0, water: 0, ...r.nutrition, [k]: v }; })} />
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Progress" action={<button className="btn sm ghost" onClick={() => go('/progress')}>All</button>}>
        <div className="stack">
          <div className="card">
            <div className="row-between">
              <div className="stat"><span className="v">{shown7}<span className="faint" style={{ fontSize: 15 }}>/7</span></span><span className="l">days showed up this week</span></div>
              <div className="stat" style={{ textAlign: 'right' }}><span className="v">{total}</span><span className="l">total days (never resets)</span></div>
            </div>
            <div className="row mt12" style={{ gap: 6 }}>
              {last7.map((d) => {
                const on = showedUp(state, state.days[d], d);
                return (
                  <div key={d} className="grow center">
                    <div style={{ height: 28, borderRadius: 8, background: on ? 'var(--accent-strong)' : d === today ? 'var(--surface-3)' : 'var(--surface-2)', border: d === today ? '1px solid var(--border-2)' : '1px solid transparent' }} />
                    <div className="tiny faint mt8">{WEEKDAYS_SHORT[weekday(d)][0]}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="grid2">
            <div className="card tight press" onClick={() => go('/train/skill/handstand')}>
              <div className="eyebrow">Handstand</div>
              <div className="title-sm mt8" style={{ minHeight: 40 }}>{hs.stages[hsIdx].name}</div>
              <div className="stage-line mt8">{hs.stages.map((_, i) => <span key={i} className={i < hsIdx ? 'on' : i === hsIdx ? 'cur' : ''} />)}</div>
              <div className="tiny faint mt8">Stage {hsIdx + 1} of {hs.stages.length}</div>
            </div>
            <div className="card tight press" onClick={() => go('/life/sleep')}>
              <div className="eyebrow">Sleep</div>
              <div className="title-sm mt8" style={{ minHeight: 40 }}>Lights out {state.sleep.stepBed}</div>
              <Bar value={countStepsDone(state) / Math.max(1, countStepsDone(state) + stepsRemaining(state))} />
              <div className="tiny faint mt8">Goal {goalBedtime(state)} · {stepsRemaining(state)} steps left</div>
            </div>
          </div>
        </div>
      </Section>

      <TaskSheet task={open} onClose={() => setOpen(null)} />
    </Screen>
  );
}

function countStepsDone(state: ReturnType<typeof useStore>['state']) {
  return Math.max(0, Math.round((toSleepClock(state.sleep.baselineBed) - toSleepClock(state.sleep.stepBed)) / 15));
}

function TaskSheet({ task, onClose }: { task: Task | null; onClose: () => void }) {
  const { state, today, update } = useStore();
  const rec = state.days[today];
  if (!task) return null;
  const done = isDone(rec, task);
  const note = rec?.notes[task.id] ?? '';
  return (
    <Sheet open={!!task} onClose={onClose} title={task.title}>
      <div className="stack">
        <div className="row wrap">
          <span className="chip" style={{ color: CAT_COLOR[task.category] }}>{CAT_LABEL[task.category]}</span>
          {task.minutes > 0 && <span className="chip">{task.minutes} min</span>}
          <span className={`chip${task.priority === 'core' ? ' accent' : ''}`}>{task.priority === 'core' ? 'Core' : task.priority === 'important' ? 'Important' : 'Optional'}</span>
        </div>
        {task.detail && <p className="muted">{task.detail}</p>}
        <div className="card tight" style={{ background: 'var(--surface-2)' }}>
          <div className="eyebrow">Why it matters</div>
          <p className="small mt8" style={{ color: 'var(--text)' }}>{task.why}</p>
        </div>
        <div className="field">
          <label htmlFor="task-note">Note (optional)</label>
          <textarea id="task-note" className="input" maxLength={500} value={note} placeholder="Anything worth remembering…" onChange={(e) => update((d) => { ensureDay(d, today).notes[task.id] = e.target.value; })} />
        </div>
        <div className="grid2">
          {task.route ? <button className="btn" onClick={() => { onClose(); go(task.route!.replace('#', '')); }}>Open</button> : <span />}
          <button className={`btn ${done ? '' : 'primary'}`} onClick={() => { update((d) => { const r = ensureDay(d, today); r.done[task.id] = !done; }); onClose(); }}>{done ? 'Mark not done' : 'Mark done'}</button>
        </div>
      </div>
    </Sheet>
  );
}
