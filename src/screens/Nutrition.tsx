import { addDays, WEEKDAYS_SHORT, weekday } from '../lib/dates';
import { FOOD_IDEAS, MEAL_STRUCTURE, NUTRITION_PRINCIPLES, PROTEIN_FOODS } from '../domain/content';
import { useStore } from '../store/store';
import { BarChart, Note, Screen, Section, TopBar } from '../ui/ui';

export default function Nutrition() {
  const { state, today } = useStore();
  const disliked = state.profile.dislikedFoods.map((f) => f.toLowerCase());
  const ok = (s: string) => !disliked.some((d) => d && s.toLowerCase().includes(d));
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (
    <Screen>
      <TopBar title="Nutrition" backTo="/life" />
      <div className="stack">
        <Note>No calorie targets and no weight goals here. As a teenager, growth and weight should be looked at on a pediatric growth chart. If gaining weight feels hard, talk with a parent and your pediatrician.</Note>

        <Section title="Meals per day (7 days)">
          <div className="card">
            <BarChart goal={3} max={5} bars={days.map((d) => ({ label: WEEKDAYS_SHORT[weekday(d)][0], value: (state.days[d]?.nutrition?.meals ?? 0) }))} />
            <div className="tiny faint">Log meals on the Today screen. The dashed line is 3 meals.</div>
          </div>
        </Section>

        <Section title="Simple structure">
          <div className="card" style={{ padding: '4px 14px' }}>
            {MEAL_STRUCTURE.map((m, i) => (
              <div key={i} className="list-item" style={{ cursor: 'default' }}>
                <div className="grow"><div className="title-sm">{m.name} <span className="faint small">· {m.time}</span></div><div className="small muted">{m.note}</div></div>
              </div>
            ))}
          </div>
        </Section>

        {Object.entries(FOOD_IDEAS).map(([k, list]) => (
          <Section key={k} title={`${k} ideas`}>
            <div className="card"><ul className="clean small">{list.filter(ok).map((x) => <li key={x}>{x}</li>)}</ul></div>
          </Section>
        ))}

        <Section title="Protein foods">
          <div className="card"><div className="row wrap">{PROTEIN_FOODS.filter(ok).map((p) => <span key={p} className="chip">{p}</span>)}</div>
            <div className="tiny faint mt12">{state.profile.dislikedFoods.length ? `Left out because you don't like them: ${state.profile.dislikedFoods.join(', ')}. Nothing here is required.` : 'Add foods you dislike in Settings and they are left out of these ideas.'}</div>
          </div>
        </Section>

        <Section title="Principles">
          <div className="card"><ul className="clean small">{NUTRITION_PRINCIPLES.map((p) => <li key={p}>{p}</li>)}</ul></div>
        </Section>
      </div>
    </Screen>
  );
}
