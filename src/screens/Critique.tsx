import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Cpu, ScanFace } from 'lucide-react';
import { AI_PROVIDER_INFO, localCritique, type AreaReport } from '../domain/critique';
import { useStore } from '../store/store';
import { go } from '../router';
import { Note, Screen, Section, Seg, TopBar } from '../ui/ui';

const STATUS: Record<AreaReport['status'], { label: string; cls: string }> = {
  strong: { label: 'Strong', cls: 'good' }, steady: { label: 'Steady', cls: 'accent' }, 'needs-work': { label: 'Needs work', cls: 'warn' }, 'no-data': { label: 'No data yet', cls: '' },
};

export default function Critique() {
  const { state, today } = useStore();
  const [win, setWin] = useState<14 | 30>(14);
  const reports = useMemo(() => localCritique(state, today, win), [state, today, win]);
  const [open, setOpen] = useState<string | null>(reports[0]?.area ?? null);
  const focus = reports.find((r) => r.status === 'needs-work') ?? reports.find((r) => r.status === 'no-data');

  return (
    <Screen>
      <TopBar large title="Critique" />
      <div className="stack">
        <div className="row-between">
          <span className="badge-local"><Cpu size={12} /> Local rules engine · not AI</span>
          <div style={{ width: 150 }}><Seg value={win} onChange={setWin} options={[{ v: 14, l: '14 d' }, { v: 30, l: '30 d' }]} /></div>
        </div>
        <p className="small muted" style={{ padding: '0 2px' }}>Honest, specific feedback from your own logs. If something is good, it says so. If data is missing, it says that instead of guessing.</p>

        {focus && (
          <div className="card navy stack-sm">
            <div className="eyebrow">Highest-impact next action</div>
            <div className="title-md">{focus.title}</div>
            <div className="small">{focus.nextAction}</div>
          </div>
        )}

        <div className="stack-sm">
          {reports.map((r) => {
            const s = STATUS[r.status];
            const isOpen = open === r.area;
            return (
              <div key={r.area} className="card tight">
                <div className="row-between" style={{ cursor: 'pointer' }} onClick={() => setOpen(isOpen ? null : r.area)}>
                  <div className="title-sm">{r.title}</div>
                  <span className={`chip ${s.cls}`}>{s.label}</span>
                </div>
                {isOpen && (
                  <div className="stack mt12">
                    {r.flags?.map((f) => <div key={f} className="row small warn" style={{ alignItems: 'flex-start' }}><AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />{f}</div>)}
                    {r.going.length > 0 && <Block title="Going well" items={r.going} />}
                    {r.improve.length > 0 && <Block title="Needs improvement" items={r.improve} />}
                    <Block title="Holding you back" items={[r.holdingBack]} />
                    <div className="card tight" style={{ background: 'var(--surface-2)' }}>
                      <div className="eyebrow">Next action</div>
                      <div className="small mt8">{r.nextAction}</div>
                    </div>
                    <Block title="How to measure it" items={[r.measure]} />
                    <div className="tiny faint">Based on: {r.basis}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <Section title="Appearance feedback">
          <div className="card stack">
            <div className="row"><ScanFace size={20} color="var(--text-2)" /><div className="title-sm">Appearance self-check</div></div>
            <p className="small muted">Ten observable questions about fit, grooming, glasses and posture. Feeds the Grooming and Style sections above. Monthly is enough.</p>
            <button className="btn block" onClick={() => go('/critique/appearance')}>Start self-check <ArrowRight size={16} /></button>
          </div>
        </Section>

        <Note>{AI_PROVIDER_INFO.note} No attractiveness scores, no comparisons with other people, and no guesses about health or personality — ever.</Note>
      </div>
    </Screen>
  );
}

function Block({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <div className="small" style={{ fontWeight: 600 }}>{title}</div>
      <ul className="clean small" style={{ marginTop: 4 }}>{items.map((i) => <li key={i}>{i}</li>)}</ul>
    </div>
  );
}
