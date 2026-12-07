import { useState } from 'react';
import { isValidTime, sleepHours, fmtHours, nowTime } from '../lib/dates';
import { computeMode, MODE_EXPLAIN, MODE_LABEL } from '../domain/tasks';
import type { CheckIn as CheckInT, Level3, PainArea } from '../domain/types';
import { ensureDay, useStore } from '../store/store';
import { go } from '../router';
import { Field, Options, Screen, Seg, TopBar } from '../ui/ui';

const PAIN: { v: PainArea; l: string }[] = [
  { v: 'wrists', l: 'Wrists' }, { v: 'shoulders', l: 'Shoulders' }, { v: 'elbows', l: 'Elbows' },
  { v: 'back', l: 'Back' }, { v: 'knees', l: 'Knees' }, { v: 'other', l: 'Other' },
];

export default function CheckIn() {
  const { state, today, update, toast } = useStore();
  const existing = state.days[today]?.checkin;
  const yesterday = Object.values(state.days).filter((d) => d.checkin && d.date < today).sort((a, b) => b.date.localeCompare(a.date))[0]?.checkin;
  const [bedtime, setBed] = useState(existing?.bedtime ?? yesterday?.bedtime ?? state.sleep.stepBed);
  const [wake, setWake] = useState(existing?.wake ?? (new Date().getHours() < 12 ? nowTime().slice(0, 3) + (Number(nowTime().slice(3)) < 30 ? '00' : '30') : state.settings.wakeTarget));
  const [freeTime, setFree] = useState<CheckInT['freeTime']>(existing?.freeTime ?? 'some');
  const [energy, setEnergy] = useState<Level3>(existing?.energy ?? 'ok');
  const [homework, setHw] = useState<CheckInT['homework']>(existing?.homework ?? 'some');
  const [pain, setPain] = useState<PainArea[]>(existing?.pain ?? []);
  const [noPain, setNoPain] = useState(existing ? existing.pain.length === 0 : true);
  const [painNote, setPainNote] = useState(existing?.painNote ?? '');

  const timesOk = isValidTime(bedtime) && isValidTime(wake);
  const hours = timesOk ? sleepHours(bedtime, wake) : 0;
  const hoursErr = !timesOk ? 'Enter both times.' : hours > 14 ? 'That is over 14 hours — check the times.' : hours < 1 ? 'Under 1 hour — check the times.' : null;
  const mode = computeMode({ sleepHours: hours, energy, freeTime, homework, pain: noPain ? [] : pain });

  const save = () => {
    if (hoursErr) return;
    const c: CheckInT = { bedtime, wake, sleepHours: hours, freeTime, energy, homework, pain: noPain ? [] : pain, painNote: noPain ? undefined : painNote.trim() || undefined, mode, at: new Date().toISOString() };
    update((d) => { ensureDay(d, today).checkin = c; });
    toast(`${MODE_LABEL[mode]}. Plan adjusted.`);
    go('/');
  };

  return (
    <Screen full>
      <TopBar title="Daily check-in" backTo="/" />
      <p className="muted small" style={{ margin: '0 2px 16px' }}>Five quick questions. Your answers shape today's plan.</p>
      <div className="stack-lg">
        <div className="card stack">
          <div className="title-sm">1 · How did you sleep?</div>
          <div className="grid2">
            <Field label="Fell asleep"><input className="input" type="time" value={bedtime} onChange={(e) => setBed(e.target.value)} aria-label="Fell asleep at" /></Field>
            <Field label="Woke up"><input className="input" type="time" value={wake} onChange={(e) => setWake(e.target.value)} aria-label="Woke up at" /></Field>
          </div>
          {hoursErr ? <div className="err-text">{hoursErr}</div> : (
            <div className="row-between small">
              <span className="muted">Sleep</span>
              <span className={`num ${hours >= 8 ? 'good' : hours >= 6.5 ? '' : 'warn'}`} style={{ fontWeight: 650 }}>{fmtHours(hours)}</span>
            </div>
          )}
        </div>

        <div className="card stack">
          <div className="title-sm">2 · Free time today?</div>
          <Seg ariaLabel="Free time" value={freeTime} onChange={setFree} options={[{ v: 'little', l: 'Little' }, { v: 'some', l: 'Some' }, { v: 'plenty', l: 'Plenty' }]} />
        </div>

        <div className="card stack">
          <div className="title-sm">3 · Energy?</div>
          <Seg ariaLabel="Energy" value={energy} onChange={setEnergy} options={[{ v: 'low', l: 'Low' }, { v: 'ok', l: 'OK' }, { v: 'high', l: 'Good' }]} />
        </div>

        <div className="card stack">
          <div className="title-sm">4 · Homework / school load?</div>
          <Seg ariaLabel="Homework" value={homework} onChange={setHw} options={[{ v: 'none', l: 'None' }, { v: 'some', l: 'Some' }, { v: 'heavy', l: 'A lot' }]} />
        </div>

        <div className="card stack">
          <div className="title-sm">5 · Anything painful or uncomfortable?</div>
          <div className="options">
            <button className={`opt${noPain ? ' on' : ''}`} onClick={() => { setNoPain(true); setPain([]); }}>No, all good</button>
          </div>
          <Options multi value={noPain ? [] : pain} options={PAIN} onToggle={(v) => { setNoPain(false); setPain((p) => p.includes(v) ? p.filter((x) => x !== v) : [...p, v]); }} />
          {!noPain && pain.length > 0 && (
            <textarea className="input" maxLength={300} placeholder="What does it feel like? (optional)" value={painNote} onChange={(e) => setPainNote(e.target.value)} />
          )}
          {!noPain && pain.length > 0 && <div className="tiny faint">Affected exercises will be removed today. Sharp or lasting pain → tell a parent and see a doctor.</div>}
        </div>

        <div className="card navy">
          <div className="eyebrow">Today will be</div>
          <div className="title-md mt8">{MODE_LABEL[mode]}</div>
          <div className="small muted">{MODE_EXPLAIN[mode]}</div>
        </div>

        <button className="btn primary block lg" disabled={!!hoursErr} onClick={save}>Save and plan my day</button>
      </div>
    </Screen>
  );
}
