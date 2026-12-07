import { useState } from 'react';
import { Check, Lock, Trophy } from 'lucide-react';
import { fmtShort } from '../lib/dates';
import { PATH_BY_ID, type PathId, type Stage } from '../domain/skillPaths';
import { bestSeries, prereqsMet, stageIndex, unlockStatus } from '../domain/training';
import { useStore } from '../store/store';
import { Bar, Empty, LineChart, Note, Screen, Section, TopBar } from '../ui/ui';

function unlockText(st: Stage) {
  const u = st.unlock;
  const unit = st.metric === 'reps' ? `rep${u.target > 1 ? 's' : ''}` : 's';
  return `${u.sets} sets of ${u.target}${st.metric === 'hold' ? 's' : ' ' + unit}${st.perSide ? ' per side' : ''}, clean technique, at least 1 left in reserve — in ${u.sessions} separate sessions.`;
}

export default function SkillDetail({ id }: { id: string }) {
  const { state, today, update, toast } = useStore();
  const path = PATH_BY_ID[id as PathId];
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState<number | null>(null);
  if (!path) return <Screen><TopBar title="Skill" backTo="/train" /><Empty>Unknown skill path.</Empty></Screen>;
  const idx = stageIndex(state, path.id);
  const stage = path.stages[idx];
  const status = unlockStatus(state, path.id);
  const reqs = prereqsMet(state, stage);
  const allChecked = stage.cues.every((c) => checks[c]);
  const series = bestSeries(state, path.id).filter((p) => p.stage === idx).map((p) => ({ x: fmtShort(p.date), y: p.value }));

  const advance = () => {
    update((d) => {
      const sp = d.skills[path.id] ?? { stageIndex: 0, history: [] };
      sp.stageIndex = Math.min(path.stages.length - 1, sp.stageIndex + 1);
      sp.history.push({ date: today, stageIndex: sp.stageIndex });
      d.skills[path.id] = sp;
    });
    setChecks({});
    toast(`Unlocked: ${path.stages[idx + 1].name}`);
  };
  const stepBack = () => {
    if (idx === 0) return;
    if (!confirm(`Move back to "${path.stages[idx - 1].name}"? Nothing is deleted; your history stays.`)) return;
    update((d) => {
      const sp = d.skills[path.id];
      sp.stageIndex = Math.max(0, sp.stageIndex - 1);
      sp.history.push({ date: today, stageIndex: sp.stageIndex });
    });
  };

  return (
    <Screen>
      <TopBar title={path.name} backTo="/train" />
      <div className="stack">
        <p className="small muted" style={{ padding: '0 2px' }}>{path.why}</p>

        {!reqs.met && (
          <Note tone="warn">This stage needs: {reqs.missing.join('; ')}. {stage.requires === 'rowStation' ? 'Confirm your dip station is stable in Settings → Equipment, or keep using the floor stages.' : stage.requires === 'pullupBar' ? 'Turn on "Pull-up bar" in Settings once you have one.' : ''}</Note>
        )}

        <div className="card navy stack">
          <div className="row-between">
            <span className="eyebrow">Current · stage {idx + 1}/{path.stages.length}</span>
            {status.ready && !status.isLast && <span className="chip good"><Trophy size={13} /> Standard met</span>}
          </div>
          <div className="title-lg">{stage.name}</div>
          <p className="small muted">{stage.summary}</p>
          <div className="grid2">
            <div className="stat"><span className="l">Working range</span><span className="v" style={{ fontSize: 18 }}>{stage.range[0]}–{stage.range[1]}{stage.metric === 'hold' ? 's' : ' reps'}{stage.perSide ? '/side' : ''}</span></div>
            <div className="stat"><span className="l">Rest</span><span className="v" style={{ fontSize: 18 }}>{stage.restSec}s</span></div>
          </div>
          <div>
            <div className="small" style={{ fontWeight: 600 }}>Unlock condition</div>
            <div className="small muted">{unlockText(stage)}</div>
          </div>
          <div>
            <div className="row-between small"><span className="muted">Qualifying sessions</span><span className="num">{status.qualifyingSessions.length}/{status.needed}</span></div>
            <div className="mt8"><Bar value={status.qualifyingSessions.length / status.needed} good={status.ready} /></div>
            {status.qualifyingSessions.length > 0 && <div className="tiny faint mt8">{status.qualifyingSessions.map(fmtShort).join(' · ')}</div>}
          </div>
        </div>

        <Section title="Technique checklist">
          <div className="card stack-sm">
            {stage.cues.map((c) => (
              <label key={c} className="row" style={{ cursor: 'pointer', alignItems: 'flex-start' }}>
                <input type="checkbox" checked={!!checks[c]} onChange={() => setChecks((x) => ({ ...x, [c]: !x[c] }))} style={{ width: 20, height: 20, marginTop: 1, accentColor: 'var(--accent-strong)' }} />
                <span className="small">{c}</span>
              </label>
            ))}
            <div className="tiny faint mt8">Tick these honestly when you confirm a stage (filming yourself from the side helps).</div>
          </div>
        </Section>

        {status.ready && !status.isLast && (
          <div className="card stack">
            <div className="title-sm">Ready to advance?</div>
            {status.nextBlocked.length > 0 ? (
              <p className="small warn">Next stage also needs: {status.nextBlocked.join('; ')}. Keep building — this is normal.</p>
            ) : (
              <p className="small muted">You met the standard in {status.qualifyingSessions.length} separate sessions. Confirm every technique point above to unlock "{status.nextStage?.name}".</p>
            )}
            <button className="btn accent block" disabled={!allChecked || status.nextBlocked.length > 0} onClick={advance}>Unlock next stage</button>
          </div>
        )}
        {status.isLast && status.ready && <Note>You have mastered the final stage of this path. Keep it as maintenance and pick your next goal.</Note>}

        <Section title="Common mistakes">
          <div className="card"><ul className="clean small">{stage.mistakes.map((m) => <li key={m}>{m}</li>)}</ul></div>
        </Section>

        <Section title="Safe testing">
          <div className="card small muted">{stage.test}</div>
        </Section>

        <Section title="Best clean set at this stage">
          <div className="card">{series.length ? <LineChart points={series} yLabel={stage.metric === 'reps' ? 'reps' : 'seconds'} goal={stage.unlock.target} /> : <Empty>Log a workout to see your progress here.</Empty>}</div>
        </Section>

        <Section title="All stages">
          <div className="card" style={{ padding: '4px 14px' }}>
            {path.stages.map((s, i) => {
              const learned = i < idx, cur = i === idx;
              const pre = prereqsMet(state, s);
              return (
                <div key={s.name} className="list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }} onClick={() => setExpanded(expanded === i ? null : i)}>
                  <div className="row">
                    <div className="icon-tile" style={learned ? { background: 'var(--accent-strong)', color: 'white' } : cur ? { borderColor: 'var(--text-2)', color: 'var(--text)' } : undefined}>
                      {learned ? <Check size={16} /> : !pre.met && !cur ? <Lock size={15} /> : <span className="num small" style={{ fontWeight: 700 }}>{i + 1}</span>}
                    </div>
                    <div className="grow">
                      <div className="title-sm" style={{ color: learned || cur ? 'var(--text)' : 'var(--text-2)' }}>{s.name}</div>
                      <div className="tiny faint">{learned ? 'Learned' : cur ? 'Current' : pre.met ? 'Next' : 'Locked'}</div>
                    </div>
                  </div>
                  {expanded === i && (
                    <div className="small muted stack-sm" style={{ paddingLeft: 50 }}>
                      <p>{s.summary}</p>
                      <p><b>Unlock:</b> {unlockText(s)}</p>
                      {s.prereq && <p><b>Prerequisites:</b> {s.prereq.map((p) => `${PATH_BY_ID[p.path].name} – ${PATH_BY_ID[p.path].stages[p.stage].name}`).join('; ')}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Section>

        {idx > 0 && <button className="btn ghost block" onClick={stepBack}>This stage is too hard — go back one</button>}
        <p className="tiny faint center">No dates are promised. You progress when your performance shows you are ready.</p>
      </div>
    </Screen>
  );
}
