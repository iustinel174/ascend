import { useState } from 'react';
import { initialSleepPlan } from '../domain/sleep';
import { useStore } from '../store/store';
import { Field, Note, Options, Screen, Seg, Stepper } from '../ui/ui';

const SKIN_AREAS = ['forehead', 'cheeks', 'chin', 'nose', 'jaw', 'back'] as const;

/** First launch: the personal details are asked for here and stored only on this device. */
export default function Setup() {
  const { today, update } = useStore();
  const [name, setName] = useState('');
  const [heightCm, setHeight] = useState(165);
  const [weightKg, setWeight] = useState(50);
  const [bed, setBed] = useState('23:30');
  const [wake, setWake] = useState('07:00');
  const [areas, setAreas] = useState<string[]>([]);
  const [glasses, setGlasses] = useState<'yes' | 'no'>('no');
  const [foods, setFoods] = useState('');

  const save = () => update((d) => {
    d.profile.name = name.trim();
    d.profile.heightCm = heightCm;
    d.profile.weightKg = weightKg;
    d.profile.acneAreas = areas;
    d.profile.glasses = glasses === 'yes';
    d.profile.dislikedFoods = foods.split(',').map((x) => x.trim()).filter(Boolean);
    d.settings.wakeTarget = wake || '07:00';
    d.sleep = initialSleepPlan(bed || '23:30', today);
    d.meta.setupDone = true;
  });

  return (
    <Screen full>
      <div className="stack" style={{ paddingTop: 24 }}>
        <div>
          <div className="eyebrow">Welcome to Ascend</div>
          <h1 className="title-lg mt8">Set up your starting point</h1>
        </div>
        <Note>Everything you enter stays on this phone only. Nothing is sent anywhere, and you can change it later in Settings.</Note>

        <Field label="Name (optional, for the greeting)"><input className="input" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <div className="grid2">
          <Field label="Height (cm)"><Stepper label="height" value={heightCm} min={120} max={220} onChange={setHeight} /></Field>
          <Field label="Weight (kg)"><Stepper label="weight" value={weightKg} min={30} max={150} step={0.5} onChange={setWeight} /></Field>
        </div>
        <div className="grid2">
          <Field label="Usually fall asleep" hint="Be honest: the plan moves it earlier slowly."><input className="input" type="time" value={bed} onChange={(e) => setBed(e.target.value)} /></Field>
          <Field label="School-day wake time"><input className="input" type="time" value={wake} onChange={(e) => setWake(e.target.value)} /></Field>
        </div>
        <Field label="Where do you get breakouts? (optional)">
          <Options multi value={areas} options={SKIN_AREAS.map((a) => ({ v: a, l: a[0].toUpperCase() + a.slice(1) }))} onToggle={(a) => setAreas((xs) => xs.includes(a) ? xs.filter((x) => x !== a) : [...xs, a])} />
        </Field>
        <Field label="Do you wear glasses?"><Seg value={glasses} onChange={setGlasses} options={[{ v: 'no', l: 'No' }, { v: 'yes', l: 'Yes' }]} /></Field>
        <Field label="Foods you dislike (comma separated, optional)"><input className="input" maxLength={120} placeholder="e.g. mushrooms, olives" value={foods} onChange={(e) => setFoods(e.target.value)} /></Field>

        <button className="btn primary block" onClick={save}>Start</button>
        <div className="tiny faint" style={{ textAlign: 'center' }}>Your training levels are set by the first assessment, on the Today screen.</div>
      </div>
    </Screen>
  );
}
