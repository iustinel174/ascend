import { useState } from 'react';
import { stagesFromAssessment } from '../domain/training';
import { PATH_BY_ID, type PathId } from '../domain/skillPaths';
import type { Assessment } from '../domain/types';
import { ensureDay, uid, useStore } from '../store/store';
import { go } from '../router';
import { Note, Screen, Seg, Stepper, TopBar } from '../ui/ui';

const TESTS = [
  { key: 'pushups', name: 'Push-ups', how: 'Full range, chest close to the floor, body straight. Stop at the first rep that is not clean — do not grind.', unit: 'reps', max: 60, step: 1 },
  { key: 'plankSec', name: 'Straight-arm plank', how: 'Hands under shoulders, arms locked, body straight. Stop when hips sag. Cap at 60 s.', unit: 'sec', max: 60, step: 5 },
  { key: 'pikeHoldSec', name: 'Pike hold', how: 'Hands on floor, hips high, arms by ears. Stop when arms bend or shoulders ache. Cap at 45 s. Skip (0) if wrists hurt.', unit: 'sec', max: 45, step: 5 },
  { key: 'supportHoldSec', name: 'Dip-bar support hold', how: 'Arms locked at the top, shoulders pushed down. Cap at 45 s.', unit: 'sec', max: 45, step: 5 },
  { key: 'squats', name: 'Bodyweight squats', how: 'Full depth, heels down. Stop at 25 even if you could do more.', unit: 'reps', max: 25, step: 1 },
  { key: 'deadBugPerSide', name: 'Dead bugs', how: 'Slow, low back pressed to the floor. Count reps per side until the back lifts. Cap at 15.', unit: 'reps/side', max: 15, step: 1 },
] as const;

type NumKey = typeof TESTS[number]['key'];

export default function AssessmentScreen() {
  const { state, today, update, toast } = useStore();
  const [vals, setVals] = useState<Record<NumKey, number>>({ pushups: 10, plankSec: 30, pikeHoldSec: 20, supportHoldSec: 15, squats: 15, deadBugPerSide: 8 });
  const [wrist, setWrist] = useState<Assessment['wristComfort']>('fine');
  const [station, setStation] = useState<'yes' | 'no' | 'unsure'>(state.settings.equipment.stableRowStation ? 'yes' : 'unsure');

  const a: Assessment = { date: today, wristComfort: wrist, ...vals };
  const stages = stagesFromAssessment(a, station === 'yes');

  const save = () => {
    update((d) => {
      d.assessments.push(a);
      d.settings.equipment.stableRowStation = station === 'yes';
      for (const [p, s] of Object.entries(stages) as [PathId, number][]) {
        d.skills[p] = { stageIndex: s, history: [...(d.skills[p]?.history ?? []), { date: today, stageIndex: s }] };
      }
      d.workouts.push({ id: uid(), date: today, template: 'assessment', mode: 'normal', exercises: [], durationMin: 20, effort: 6, note: 'Initial assessment' });
      d.workouts.sort((x, y) => x.date.localeCompare(y.date));
      ensureDay(d, today).done.workout = true;
    });
    toast('Assessment saved. Your starting levels are set.');
    go('/train');
  };

  return (
    <Screen full>
      <TopBar title="Initial assessment" backTo="/train" />
      <div className="stack">
        <Note>Warm up first (wrist circles, cat–cow, a few easy squats). Rest 2 minutes between tests. These are <b>clean-rep</b> tests, not max-effort tests: stop when form breaks. If anything hurts, stop and enter what you managed.</Note>

        {TESTS.map((t, i) => (
          <div key={t.key} className="card stack">
            <div className="row-between"><div className="title-sm">{i + 1}. {t.name}</div><span className="faint small">{t.unit}</span></div>
            <p className="small muted">{t.how}</p>
            <Stepper label={t.name} value={vals[t.key]} min={0} max={t.max} step={t.step} onChange={(v) => setVals((x) => ({ ...x, [t.key]: v }))} />
          </div>
        ))}

        <div className="card stack">
          <div className="title-sm">7. Wrists during the tests</div>
          <Seg ariaLabel="Wrist comfort" value={wrist} onChange={setWrist} options={[{ v: 'fine', l: 'Fine' }, { v: 'stiff', l: 'Stiff' }, { v: 'painful', l: 'Painful' }]} />
          {wrist === 'painful' && <div className="tiny warn">Handstand work will start with wrist preparation only. If wrist pain continues, tell a parent and see a doctor.</div>}
        </div>

        <div className="card stack">
          <div className="title-sm">8. Can you row under your dip station safely?</div>
          <p className="small muted">Lean back holding the bars with your full weight. If the station tips, slides or rocks, the answer is no.</p>
          <Seg ariaLabel="Row station" value={station} onChange={setStation} options={[{ v: 'yes', l: 'Stable' }, { v: 'no', l: 'Not stable' }, { v: 'unsure', l: 'Not sure' }]} />
          {station !== 'yes' && <div className="tiny faint">Pulling will use floor exercises (Y-T-W raises, swimmers) until rows are safe.</div>}
        </div>

        <div className="card navy stack-sm">
          <div className="eyebrow">Your starting stages</div>
          {(Object.entries(stages) as [PathId, number][]).map(([p, s]) => (
            <div key={p} className="row-between small"><span className="muted">{PATH_BY_ID[p].name}</span><span>{PATH_BY_ID[p].stages[s].name}</span></div>
          ))}
          <div className="tiny faint mt8">Conservative on purpose. Starting slightly easy builds the habit; the app moves you up as soon as your logs show you are ready.</div>
        </div>

        <button className="btn primary block lg" onClick={save}>Save assessment</button>
      </div>
    </Screen>
  );
}
