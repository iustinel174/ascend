import { Play } from 'lucide-react';
import { addDays } from '../lib/dates';
import { POSTURE_ROUTINE } from '../domain/content';
import { useStore } from '../store/store';
import { go } from '../router';
import { ModuleGate } from '../ui/module';
import { Note, Screen, Section, TopBar } from '../ui/ui';

export default function Posture() {
  const { state, today } = useStore();
  const recent = state.postureLog.filter((p) => p.date >= addDays(today, -13));
  const c = (k: 'good' | 'tension' | 'pain') => recent.filter((p) => p.comfort === k).length;
  const mins = Math.round(POSTURE_ROUTINE.reduce((a, s) => a + s.seconds, 0) / 60);
  return (
    <Screen>
      <TopBar title="Posture" backTo="/life" />
      <div className="stack">
        <ModuleGate id="posture" />
        <div className="card stack">
          <div className="row-between"><div className="title-md">Daily posture routine</div><span className="chip">{mins} min</span></div>
          <p className="small muted">On rest days. On training days the warm-up already covers chin tucks, wall slides and scapular work.</p>
          <button className="btn primary block lg" onClick={() => go('/routine/posture')}><Play size={18} /> Start guided routine</button>
        </div>
        <div className="grid3">
          <div className="card tight stat"><span className="l">Sessions (14d)</span><span className="v">{recent.length}</span></div>
          <div className="card tight stat"><span className="l">Felt good</span><span className="v good">{c('good')}</span></div>
          <div className="card tight stat"><span className="l">Tension / pain</span><span className="v">{c('tension')}/{c('pain')}</span></div>
        </div>
        <Section title="The drills">
          <div className="stack-sm">{POSTURE_ROUTINE.map((s) => (
            <div key={s.name} className="card tight"><div className="row-between"><span className="title-sm">{s.name}</span><span className="tiny faint">{s.seconds}s</span></div><p className="small muted mt8">{s.detail}</p></div>
          ))}</div>
        </Section>
        <Note>Posture work helps you carry yourself taller and reduces stiffness. It does not change bone length or skeletal height. Skip anything that causes pain.</Note>
        <Note>Tracked: consistency and comfort. No posture scores.</Note>
      </div>
    </Screen>
  );
}
