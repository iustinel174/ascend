import { BookOpen, Camera, Map } from 'lucide-react';
import { addDays, diffDays, fmtShort, rangeDays, startOfWeek } from '../lib/dates';
import { dayRatio, daysShowedUp, totalShowedUp } from '../domain/consistency';
import { PATHS } from '../domain/skillPaths';
import { sleepStats } from '../domain/sleep';
import { bestSeries, stageIndex } from '../domain/training';
import { currentPhase } from '../domain/phases';
import { useStore } from '../store/store';
import { go } from '../router';
import { BarChart, LineChart, NavRow, Screen, Section, Seg, TopBar } from '../ui/ui';
import { useState } from 'react';
import type { PathId } from '../domain/skillPaths';

export default function Progress() {
  const { state, today } = useStore();
  const [metric, setMetric] = useState<PathId>('push');
  const weeks = Array.from({ length: 8 }, (_, i) => startOfWeek(addDays(today, -7 * (7 - i))));
  const wlabel = (w: string) => fmtShort(w).split(' ')[0];
  const workoutsPerWeek = weeks.map((w) => ({ label: wlabel(w), value: state.workouts.filter((x) => x.date >= w && x.date <= addDays(w, 6) && x.template !== 'assessment').length }));
  const sleepPerWeek = weeks.map((w) => ({ label: wlabel(w), value: sleepStats(state, w, addDays(w, 6)).avgHours ?? 0 }));
  const habitsPerWeek = weeks.map((w) => {
    let done = 0, total = 0;
    for (const d of rangeDays(w, addDays(w, 6))) {
      const r = state.days[d];
      if (!r?.planned) continue;
      for (const id of ['skin-am', 'skin-pm', 'teeth-am', 'teeth-pm']) if (r.planned.includes(id)) { total++; if (r.done[id]) done++; }
    }
    return { label: wlabel(w), value: total ? Math.round((done / total) * 100) : 0 };
  });
  const personalPerWeek = weeks.map((w) => {
    const e = addDays(w, 6);
    return { label: wlabel(w), value: state.confidence.entries.filter((x) => x.date >= w && x.date <= e && x.outcome !== 'skipped').length + state.voice.sessions.filter((x) => x.date >= w && x.date <= e).length + state.martial.sessions.filter((x) => x.date >= w && x.date <= e).length };
  });
  const weeksSinceStart = Math.ceil((diffDays(today, startOfWeek(state.profile.startDate)) + 1) / 7);
  const heatStart = startOfWeek(addDays(today, -7 * (Math.min(8, Math.max(4, weeksSinceStart)) - 1)));
  const heat = rangeDays(heatStart, addDays(startOfWeek(today), 6));
  const series = bestSeries(state, metric).map((p) => ({ x: fmtShort(p.date), y: p.value }));
  const phase = currentPhase(state);
  const metricLabel = PATHS.find((p) => p.id === metric)!;
  const isHold = metricLabel.stages[stageIndex(state, metric)].metric === 'hold';

  return (
    <Screen>
      <TopBar large title="Progress" />
      <div className="stack">
        <div className="grid3">
          <div className="card tight stat"><span className="l">Total days</span><span className="v">{totalShowedUp(state, today)}</span></div>
          <div className="card tight stat"><span className="l">Last 28 days</span><span className="v">{daysShowedUp(state, addDays(today, -27), today)}</span></div>
          <div className="card tight stat"><span className="l">Workouts</span><span className="v">{state.workouts.filter((w) => w.template !== 'assessment').length}</span></div>
        </div>

        <div className="card" style={{ padding: '4px 14px' }}>
          <NavRow to="/progress/roadmap" icon={<Map size={18} />} tone="navy" title={`Roadmap · Phase ${phase.id}`} sub={phase.name} />
          <NavRow to="/review/weekly" icon={<BookOpen size={18} />} title="Weekly review" sub={`${state.reviews.weekly.length} completed`} />
          <NavRow to="/review/monthly" icon={<BookOpen size={18} />} title="Monthly review" sub={`${state.reviews.monthly.length} completed`} />
          <NavRow to="/progress/photos" icon={<Camera size={18} />} title="Progress photos" sub={`${state.photos.length} photos`} />
        </div>

        <Section title="Consistency">
          <div className="card">
            <div className="heat">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <div key={'h' + i} className="tiny faint center" style={{ background: 'none', aspectRatio: 'auto' }}>{d}</div>)}
              {heat.map((d) => {
                const r = d > today ? null : dayRatio(state, d);
                const bg = r === null ? 'var(--surface-2)' : r >= 0.8 ? 'var(--accent-strong)' : r >= 0.5 ? '#3554b8' : r > 0 ? 'var(--navy-2)' : 'var(--surface-3)';
                return <div key={d} title={d} style={{ background: bg, opacity: d > today ? 0.3 : 1, outline: d === today ? '1px solid var(--text-2)' : 'none' }} />;
              })}
            </div>
            <div className="tiny faint mt12">Darker blue = more of the day's plan done. Grey = no data. Missing days never erase earlier progress.</div>
          </div>
        </Section>

        <Section title="Workouts per week">
          <div className="card"><BarChart bars={workoutsPerWeek} goal={state.settings.trainingDays.length} /></div>
        </Section>

        <Section title="Strength & skills">
          <div className="card stack">
            <div style={{ overflowX: 'auto' }}>
              <Seg value={metric} onChange={setMetric} options={[{ v: 'push', l: 'Push' }, { v: 'row', l: 'Row' }, { v: 'core', l: 'Core' }, { v: 'handstand', l: 'HS' }, { v: 'lsit', l: 'L-sit' }]} />
            </div>
            <div className="small muted">Best clean set per session · {isHold ? 'seconds' : 'reps'} · a drop usually means you moved up a stage.</div>
            <LineChart points={series} />
          </div>
        </Section>

        <Section title="Skill paths">
          <div className="card stack">
            {PATHS.map((p) => {
              const idx = stageIndex(state, p.id);
              return (
                <div key={p.id} style={{ cursor: 'pointer' }} onClick={() => go(`/train/skill/${p.id}`)}>
                  <div className="row-between small"><span style={{ fontWeight: 600 }}>{p.name}</span><span className="faint">{idx + 1}/{p.stages.length} · {p.stages[idx].name}</span></div>
                  <div className="stage-line mt8">{p.stages.map((_, i) => <span key={i} className={i < idx ? 'on' : i === idx ? 'cur' : ''} />)}</div>
                </div>
              );
            })}
          </div>
        </Section>

        <Section title="Average sleep per week (h)">
          <div className="card"><BarChart bars={sleepPerWeek} goal={8} max={10} /></div>
        </Section>

        <Section title="Hygiene habits per week (%)">
          <div className="card"><BarChart bars={habitsPerWeek} goal={80} max={100} /><div className="tiny faint">Skincare and brushing, morning + evening.</div></div>
        </Section>

        <Section title="Personal development per week">
          <div className="card"><BarChart bars={personalPerWeek} /><div className="tiny faint">Voice sessions + confidence challenges + martial arts classes.</div></div>
        </Section>
      </div>
    </Screen>
  );
}
