import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { MORNING_ROUTINE, POSTURE_ROUTINE, VOICE_WARMUP } from '../domain/content';
import { RECOVERY_ROUTINE, type WarmupStep } from '../domain/training';
import { ensureDay, useStore } from '../store/store';
import { go } from '../router';
import { Ring, Screen, Seg, TopBar } from '../ui/ui';

const ROUTINES: Record<string, { title: string; steps: WarmupStep[]; tasks: string[]; back: string }> = {
  posture: { title: 'Posture routine', steps: POSTURE_ROUTINE, tasks: ['posture'], back: '/life/posture' },
  morning: { title: 'Morning routine', steps: MORNING_ROUTINE, tasks: ['skin-am', 'teeth-am', 'light'], back: '/' },
  recovery: { title: 'Recovery mobility', steps: RECOVERY_ROUTINE, tasks: [], back: '/train' },
  voice: { title: 'Voice warm-up', steps: VOICE_WARMUP, tasks: [], back: '/life/voice' },
};

export default function Routine({ id }: { id: string }) {
  const r = ROUTINES[id] ?? ROUTINES.posture;
  const { today, update, toast } = useStore();
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(r.steps[0].seconds);
  const [running, setRunning] = useState(true);
  const [finished, setFinished] = useState(false);
  const [comfort, setComfort] = useState<'good' | 'tension' | 'pain'>('good');
  const step = r.steps[i];

  const goTo = (n: number) => { setI(n); setLeft(r.steps[n].seconds); };
  useEffect(() => {
    if (!running || finished) return;
    const iv = window.setInterval(() => setLeft((l) => l - 1), 1000);
    return () => window.clearInterval(iv);
  }, [running, finished]);
  useEffect(() => {
    if (left > 0) return;
    if (i < r.steps.length - 1) goTo(i + 1);
    else setFinished(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const complete = () => {
    update((d) => {
      const rec = ensureDay(d, today);
      r.tasks.forEach((t) => (rec.done[t] = true));
      if (id === 'posture') d.postureLog.push({ date: today, comfort });
    });
    toast(comfort === 'pain' && id === 'posture' ? 'Logged. Skip drills that hurt; if pain continues, tell a parent and see a doctor.' : 'Done. That counts.');
    go(r.back);
  };

  if (finished) {
    return (
      <Screen full>
        <TopBar title={r.title} backTo={r.back} />
        <div className="stack" style={{ marginTop: 24 }}>
          <div className="center"><div className="title-xl">Done</div><p className="muted mt8">{Math.round(r.steps.reduce((a, s) => a + s.seconds, 0) / 60)} minutes well spent.</p></div>
          {id === 'posture' && (
            <div className="card stack">
              <div className="title-sm">How did it feel?</div>
              <Seg value={comfort} onChange={setComfort} options={[{ v: 'good', l: 'Good' }, { v: 'tension', l: 'Some tension' }, { v: 'pain', l: 'Painful' }]} />
            </div>
          )}
          <button className="btn primary block lg" onClick={complete}>{r.tasks.length ? 'Save and mark done' : 'Finish'}</button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen full>
      <TopBar title={r.title} backTo={r.back} />
      <div className="stack-lg" style={{ marginTop: 12 }}>
        <div className="dots">{r.steps.map((_, j) => <span key={j} className={j <= i ? 'on' : ''} />)}</div>
        <div className="center">
          <div className="eyebrow">Step {i + 1} of {r.steps.length}</div>
          <div className="title-lg mt8">{step.name}</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Ring value={left / step.seconds} size={190} stroke={9}>
            <div className="timer-big" style={{ fontSize: 52 }}>{Math.max(0, left)}</div>
          </Ring>
        </div>
        <p className="muted center" style={{ minHeight: 66, padding: '0 8px' }}>{step.detail}</p>
        <div className="row" style={{ justifyContent: 'center', gap: 16 }}>
          <button className="btn" aria-label="Previous step" disabled={i === 0} onClick={() => goTo(i - 1)}><ChevronLeft size={20} /></button>
          <button className="btn primary lg" style={{ minWidth: 120 }} onClick={() => setRunning(!running)}>{running ? <><Pause size={18} /> Pause</> : <><Play size={18} /> Resume</>}</button>
          <button className="btn" aria-label="Next step" onClick={() => (i < r.steps.length - 1 ? goTo(i + 1) : setFinished(true))}><ChevronRight size={20} /></button>
        </div>
        <div className="center tiny faint">Next: {r.steps[i + 1]?.name ?? 'finish'}</div>
      </div>
    </Screen>
  );
}
