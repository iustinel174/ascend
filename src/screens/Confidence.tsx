import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { fmtShort, startOfWeek } from '../lib/dates';
import { CHALLENGES, CONFIDENCE_GUIDES, CONFIDENCE_LEVELS } from '../domain/content';
import { challengeDoneThisWeek, weekChallenge } from '../domain/tasks';
import type { ConfidenceEntry } from '../domain/types';
import { ensureDay, uid, useStore } from '../store/store';
import { ModuleGate } from '../ui/module';
import { Empty, Field, Screen, Section, Seg, Sheet, Stepper, TopBar } from '../ui/ui';

export default function Confidence() {
  const { state, today, update, toast } = useStore();
  const [log, setLog] = useState(false);
  const [swap, setSwap] = useState(false);
  const ch = weekChallenge(state, today);
  const doneWeek = challengeDoneThisWeek(state, today);
  const lvl = state.confidence.level;
  const atLevel = state.confidence.entries.filter((e) => e.level === lvl && e.outcome === 'done');
  const avgAfter = atLevel.length ? atLevel.reduce((a, e) => a + e.after, 0) / atLevel.length : 5;
  const canLevelUp = lvl < 6 && atLevel.length >= 3 && avgAfter <= 3;

  return (
    <Screen>
      <TopBar title="Confidence" backTo="/life" />
      <div className="stack">
        <ModuleGate id="confidence" />
        <div className="card">
          <div className="row-between"><span className="eyebrow">Level {lvl} of 6</span><span className="small faint">{CONFIDENCE_LEVELS[lvl - 1]}</span></div>
          <div className="stage-line mt12">{CONFIDENCE_LEVELS.map((_, i) => <span key={i} className={i < lvl - 1 ? 'on' : i === lvl - 1 ? 'cur' : ''} />)}</div>
          <div className="tiny faint mt12">Move up after 3 completed challenges at a level, once nervousness afterwards is usually 3/5 or lower. Your pace.</div>
        </div>

        {ch && (
          <div className="card navy stack">
            <div className="row-between"><span className="eyebrow">This week's challenge</span>{doneWeek ? <span className="chip good">Done</span> : <span className="chip">{ch.skill}</span>}</div>
            <div className="title-lg">{ch.title}</div>
            <p className="small muted">{ch.detail}</p>
            <div className="grid2">
              <button className="btn" onClick={() => setSwap(true)}><RefreshCw size={15} /> Swap</button>
              <button className="btn primary" onClick={() => setLog(true)}>Log it</button>
            </div>
          </div>
        )}

        {canLevelUp && (
          <div className="card stack">
            <div className="title-sm">Ready for level {lvl + 1}?</div>
            <p className="small muted">{atLevel.length} challenges done at this level and they are getting easier.</p>
            <button className="btn accent block" onClick={() => { update((d) => { d.confidence.level = lvl + 1; d.confidence.weekChallenge = undefined; }); toast(`Level ${lvl + 1}: ${CONFIDENCE_LEVELS[lvl]}`); }}>Move up</button>
          </div>
        )}

        <Section title="Guides">
          <div className="stack-sm">{CONFIDENCE_GUIDES.map((g) => (
            <details key={g.title} className="card tight disclose"><summary>{g.title}</summary><ul className="clean small mt8">{g.points.map((p) => <li key={p}>{p}</li>)}</ul></details>
          ))}</div>
        </Section>

        <Section title="History">
          {!state.confidence.entries.length ? <Empty>Your logged challenges will show here, with how nervous you felt before and after.</Empty> : (
            <div className="stack-sm">
              {[...state.confidence.entries].reverse().map((e) => {
                const c = CHALLENGES.find((x) => x.id === e.challengeId);
                return (
                  <div key={e.id} className="card tight">
                    <div className="row-between"><span className="title-sm">{c?.title ?? 'Challenge'}</span><span className={`chip ${e.outcome === 'done' ? 'good' : e.outcome === 'partial' ? '' : 'warn'}`}>{e.outcome}</span></div>
                    <div className="small faint mt8">{fmtShort(e.date)} · nervous {e.before}/5 → {e.after}/5</div>
                    {e.reflection && <div className="small muted mt8">{e.reflection}</div>}
                  </div>
                );
              })}
            </div>
          )}
        </Section>
        {lvl > 1 && <button className="btn ghost block" onClick={() => update((d) => { d.confidence.level = lvl - 1; d.confidence.weekChallenge = undefined; })}>Go back a level (no shame in that)</button>}
      </div>

      <Sheet open={swap} onClose={() => setSwap(false)} title={`Level ${lvl} challenges`}>
        <div className="stack-sm">
          {CHALLENGES.filter((c) => c.level === lvl || c.level === lvl - 1).map((c) => (
            <button key={c.id} className="card tight press" style={{ textAlign: 'left', width: '100%' }} onClick={() => { update((d) => { d.confidence.weekChallenge = { weekStart: startOfWeek(today), challengeId: c.id }; }); setSwap(false); }}>
              <div className="title-sm">{c.title} <span className="tiny faint">· L{c.level}</span></div>
              <div className="small muted">{c.detail}</div>
            </button>
          ))}
        </div>
      </Sheet>
      {ch && <LogSheet open={log} onClose={() => setLog(false)} onSave={(e) => {
        update((d) => { d.confidence.entries.push({ ...e, id: uid(), date: today, challengeId: ch.id, level: lvl }); d.confidence.weekChallenge = { weekStart: startOfWeek(today), challengeId: ch.id }; if (e.outcome !== 'skipped') ensureDay(d, today).done.confidence = true; });
        toast(e.outcome === 'skipped' ? 'Logged. Try an easier one next — that still counts as progress.' : 'Logged. That took courage.');
        setLog(false);
      }} />}
    </Screen>
  );
}

function LogSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (e: Pick<ConfidenceEntry, 'before' | 'after' | 'outcome' | 'reflection'>) => void }) {
  const [before, setBefore] = useState(3);
  const [after, setAfter] = useState(2);
  const [outcome, setOutcome] = useState<ConfidenceEntry['outcome']>('done');
  const [reflection, setReflection] = useState('');
  return (
    <Sheet open={open} onClose={onClose} title="Log challenge">
      <div className="stack">
        <Field label="Outcome"><Seg value={outcome} onChange={setOutcome} options={[{ v: 'done', l: 'Did it' }, { v: 'partial', l: 'Partly' }, { v: 'skipped', l: 'Skipped' }]} /></Field>
        <div className="grid2">
          <Field label="Nervous before (1–5)"><Stepper label="before" value={before} min={1} max={5} onChange={setBefore} /></Field>
          <Field label="Nervous after (1–5)"><Stepper label="after" value={after} min={1} max={5} onChange={setAfter} /></Field>
        </div>
        <textarea className="input" maxLength={500} placeholder="What happened? What would you do differently? (optional)" value={reflection} onChange={(e) => setReflection(e.target.value)} />
        <button className="btn primary block" onClick={() => onSave({ before, after, outcome, reflection: reflection.trim() || undefined })}>Save</button>
      </div>
    </Sheet>
  );
}
