import { Clock } from 'lucide-react';
import { fmtShort } from '../lib/dates';
import { MODULE_NAMES, moduleActive, moduleStartsOn } from '../domain/tasks';
import type { ModuleId } from '../domain/types';
import { useStore } from '../store/store';
import { CAT_COLOR, CAT_ICON, NavRow, Screen, Section, TopBar } from '../ui/ui';

export default function Life() {
  const { state, today } = useStore();
  const intro = (id: ModuleId) => {
    if (moduleActive(state, id, today)) return undefined;
    if (state.settings.pausedModules[id]) return <span className="chip">Paused</span>;
    return <span className="chip"><Clock size={12} /> {fmtShort(moduleStartsOn(state, id))}</span>;
  };
  const I = (c: keyof typeof CAT_ICON) => { const Icon = CAT_ICON[c]; return <Icon size={18} color={CAT_COLOR[c]} />; };
  return (
    <Screen>
      <TopBar large title="Life" />
      <p className="small muted" style={{ margin: '-4px 2px 4px' }}>Everything outside the workout. Modules join your daily plan gradually so the routine never gets too big at once.</p>

      <Section title="Foundations">
        <div className="card" style={{ padding: '4px 14px' }}>
          <NavRow to="/life/sleep" icon={I('sleep')} title="Sleep" sub={`Lights out ${state.sleep.stepBed} · gradual plan`} />
          <NavRow to="/life/nutrition" icon={I('nutrition')} title="Nutrition" sub="Meal structure, ideas, hydration" />
          <NavRow to="/life/skin" icon={I('skin')} title="Skin" sub={`${state.skin.products.filter((p) => p.active).length} products · weekly checks`} />
          <NavRow to="/life/dental" icon={I('dental')} title="Dental" sub="Brushing, flossing, appointments" />
        </div>
      </Section>

      <Section title="Development">
        <div className="card" style={{ padding: '4px 14px' }}>
          <NavRow to="/life/posture" icon={I('posture')} title={MODULE_NAMES.posture} sub="6-minute routine" right={intro('posture')} />
          <NavRow to="/life/voice" icon={I('voice')} title={MODULE_NAMES.voice} sub="5-minute practice, recordings" right={intro('voice')} />
          <NavRow to="/life/confidence" icon={I('confidence')} title={MODULE_NAMES.confidence} sub={`Level ${state.confidence.level} · weekly real-world challenge`} right={intro('confidence')} />
          <NavRow to="/life/martial" icon={I('martial')} title="Self-defense & martial arts" sub="Find a gym, log classes" />
        </div>
      </Section>

      <Section title="Appearance">
        <div className="card" style={{ padding: '4px 14px' }}>
          <NavRow to="/life/grooming" icon={I('grooming')} title="Hair, glasses & style" sub="Haircut ideas, frames, wardrobe" />
          <NavRow to="/progress/photos" icon={<CAT_ICON.grooming size={18} color="var(--text-3)" />} title="Progress photos" sub="Monthly, private to this device" />
        </div>
      </Section>
    </Screen>
  );
}
