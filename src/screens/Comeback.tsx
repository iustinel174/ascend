import { useState } from 'react';
import { gapDays } from '../domain/consistency';
import { ensureDay, useStore } from '../store/store';
import { go } from '../router';
import { Options, Screen, TopBar } from '../ui/ui';

const OBSTACLES: { v: string; l: string; advice: string }[] = [
  { v: 'school', l: 'School / exams', advice: 'For the next 2 weeks, expect busy days. Use the check-in honestly — "little free time" automatically shrinks the plan.' },
  { v: 'tired', l: 'Too tired', advice: 'Sleep is the root. The bedtime step will hold for now; focus on wind-down and morning light first.' },
  { v: 'sick', l: 'Sick or injured', advice: 'Recover fully first. When symptom-free, start with a recovery session and report any pain in the check-in. If an injury lingers, tell a parent and see a doctor.' },
  { v: 'forgot', l: 'Forgot / no routine', advice: 'Anchor habits to things you already do: skincare right after brushing, posture drills when you sit down to study. Open Ascend once each morning.' },
  { v: 'toobig', l: 'Plan felt too big', advice: 'The plan will be smaller this week. Consider pausing Voice or Confidence for a while in Settings — the core habits matter most.' },
  { v: 'motivation', l: 'Lost motivation', advice: 'Motivation follows action, not the other way round. Aim for the minimum version for 3 days. Done beats perfect.' },
  { v: 'other', l: 'Something else', advice: 'Life happens. The plan adapts; your progress is still here.' },
];

export default function Comeback() {
  const { state, today, update, toast } = useStore();
  const [obs, setObs] = useState<string>('');
  const [note, setNote] = useState('');
  const gap = gapDays(state, today);
  const chosen = OBSTACLES.find((o) => o.v === obs);

  const start = () => {
    update((d) => {
      d.comeback = { active: true, started: today, gapDays: gap, obstacle: chosen?.l ?? 'Not specified', note: note.trim() || undefined };
      ensureDay(d, today);
      if (obs === 'tired') d.sleep.held = true;
      if (obs === 'toobig') { d.settings.pausedModules.voice = true; }
    });
    toast('Comeback mode on. Small steps this week.');
    go('/checkin');
  };

  return (
    <Screen full>
      <TopBar title="Comeback" backTo="/" />
      <div className="stack-lg">
        <div>
          <div className="title-xl">Welcome back.</div>
          <p className="muted mt8">You were away for {gap} day{gap === 1 ? '' : 's'}. That is normal and nothing is lost: every workout, skill stage and day you showed up is still counted. There is no catching up and no double workload.</p>
        </div>
        <div className="card stack">
          <div className="title-sm">What got in the way?</div>
          <Options value={obs ? [obs] : []} options={OBSTACLES.map((o) => ({ v: o.v, l: o.l }))} onToggle={(v) => setObs(v)} />
          {chosen && <p className="small muted">{chosen.advice}</p>}
          <textarea className="input" maxLength={300} placeholder="Anything else? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <div className="card navy stack-sm">
          <div className="eyebrow">Your comeback plan</div>
          <div className="small"><b>Days 1–3:</b> Minimum version — hygiene, meals, sleep wind-down, and a short express workout on training days.</div>
          <div className="small"><b>Days 4–7:</b> Reduced plan — normal habits back, workouts still shorter.</div>
          <div className="small"><b>Day 8:</b> Back to your normal plan automatically.</div>
        </div>
        <button className="btn primary block lg" onClick={start}>Start comeback</button>
        <button className="btn ghost block" onClick={() => { update((d) => { d.comebackDismissed = today; }); go('/'); }}>Skip — go straight to the normal plan</button>
      </div>
    </Screen>
  );
}
