import { addDays, fmtShort, fromSleepClock, toSleepClock } from '../lib/dates';
import { SLEEP_FACTS, WIND_DOWN } from '../domain/content';
import { goalBedtime, nights, screensOffTime, sleepStats, stepsRemaining, windDownTime, STEP_MIN } from '../domain/sleep';
import { useStore } from '../store/store';
import { go } from '../router';
import { LineChart, Note, Screen, Section, TopBar } from '../ui/ui';

export default function Sleep() {
  const { state, today, update, toast } = useStore();
  const p = state.sleep;
  const st = sleepStats(state, addDays(today, -13), today);
  const list = nights(state, addDays(today, -29));
  const goal = goalBedtime(state);

  return (
    <Screen>
      <TopBar title="Sleep" backTo="/life" />
      <div className="stack">
        <div className="card navy stack">
          <div className="eyebrow">Tonight</div>
          <div className="grid3">
            <div className="stat"><span className="l">Wind-down</span><span className="v" style={{ fontSize: 20 }}>{windDownTime(p)}</span></div>
            <div className="stat"><span className="l">Screens away</span><span className="v" style={{ fontSize: 20 }}>{screensOffTime(p)}</span></div>
            <div className="stat"><span className="l">Lights out</span><span className="v" style={{ fontSize: 20 }}>{p.stepBed}</span></div>
          </div>
          <div className="small muted">Final goal: lights out around <b>{goal}</b> for ~{state.settings.sleepGoalHours} h before your {state.settings.wakeTarget} wake-up. {stepsRemaining(state) > 0 ? `${stepsRemaining(state)} small steps of ${STEP_MIN} min to go.` : 'You have reached the goal bedtime.'}</div>
          <div className="tiny faint">The target moves {STEP_MIN} min earlier only after you hit it on 2 of 3 nights. It never jumps or punishes a late night.</div>
        </div>

        <div className="grid3">
          <div className="card tight stat"><span className="l">Avg sleep (14d)</span><span className="v" style={{ fontSize: 19 }}>{st.avgHours ?? '–'}{st.avgHours ? 'h' : ''}</span></div>
          <div className="card tight stat"><span className="l">Avg bedtime</span><span className="v" style={{ fontSize: 19 }}>{st.avgBedtime ?? '–'}</span></div>
          <div className="card tight stat"><span className="l">On target</span><span className="v" style={{ fontSize: 19 }}>{st.nightsLogged ? `${st.onTarget}/${st.nightsLogged}` : '–'}</span></div>
        </div>

        <Section title="Hours slept (30 days)">
          <div className="card"><LineChart points={list.map((n) => ({ x: fmtShort(n.date), y: n.hours }))} goal={8} fmt={(n) => `${Math.round(n)}h`} /></div>
        </Section>
        <Section title="Bedtime trend (higher = earlier)">
          <div className="card"><LineChart points={list.map((n) => ({ x: fmtShort(n.date), y: toSleepClock(n.bedtime) }))} invert goal={toSleepClock(p.stepBed)} fmt={(n) => fromSleepClock(Math.round(n / 15) * 15)} /></div>
        </Section>
        {!list.length && <Note>Sleep is logged in the daily check-in. <a onClick={() => go('/checkin')} style={{ cursor: 'pointer' }}>Do today's check-in</a>.</Note>}

        <Section title="Wind-down routine">
          <div className="card"><ul className="clean small">{WIND_DOWN.map((w) => <li key={w}>{w}</li>)}</ul></div>
        </Section>

        <Section title="Adjust">
          <div className="card stack">
            <label className="row-between" style={{ cursor: 'pointer' }}>
              <div><div className="title-sm">Hold current step</div><div className="small faint">Pause automatic moves (exams, holidays).</div></div>
              <input type="checkbox" checked={!!p.held} onChange={() => update((d) => { d.sleep.held = !d.sleep.held; })} style={{ width: 22, height: 22, accentColor: 'var(--accent-strong)' }} />
            </label>
            <button className="btn block" onClick={() => {
              update((d) => { d.sleep.stepBed = fromSleepClock(toSleepClock(d.sleep.stepBed) + STEP_MIN); d.sleep.lastAdjusted = today; });
              toast(`Target eased to ${fromSleepClock(toSleepClock(p.stepBed) + STEP_MIN)}. That's fine — consistency first.`);
            }}>This step is too hard: ease by {STEP_MIN} min</button>
            <button className="btn ghost block" onClick={() => go('/settings')}>Change wake time or sleep goal</button>
          </div>
        </Section>

        <Section title="Why it works">
          <div className="stack-sm">{SLEEP_FACTS.map((f) => (
            <details key={f.title} className="card tight disclose"><summary>{f.title}</summary><p className="small muted mt8">{f.body}</p></details>
          ))}</div>
        </Section>
      </div>
    </Screen>
  );
}
