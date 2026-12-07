import { useState } from 'react';
import { diffDays, fmtShort } from '../lib/dates';
import { APPEARANCE_QUESTIONS } from '../domain/content';
import { uid, useStore } from '../store/store';
import { go } from '../router';
import { Note, Screen, Seg, TopBar } from '../ui/ui';

type A = 'yes' | 'partly' | 'no';

export default function AppearanceCheckScreen() {
  const { state, today, update, toast } = useStore();
  const last = state.grooming.checks.at(-1);
  const [answers, setAnswers] = useState<Record<string, A>>(last?.answers ?? {});
  const [note, setNote] = useState('');
  const all = APPEARANCE_QUESTIONS.every((q) => answers[q.id]);
  const recent = last && diffDays(today, last.date) < 14;
  return (
    <Screen full>
      <TopBar title="Appearance self-check" backTo="/critique" />
      <div className="stack">
        <Note>You answer based on what you can observe — a mirror or a photo you take. Ascend does not analyze photos or rate looks. The goal is specific, fixable details, not judgement.</Note>
        {recent && <Note tone="warn">Your last check was on {fmtShort(last!.date)}. Checking more than about once a month rarely adds anything — appearance changes slowly.</Note>}
        {APPEARANCE_QUESTIONS.map((q, i) => (
          <div key={q.id} className="card stack-sm">
            <div className="small" style={{ fontWeight: 600 }}>{i + 1}. {q.q}</div>
            <Seg value={answers[q.id] ?? ('' as A)} onChange={(v) => setAnswers((x) => ({ ...x, [q.id]: v }))} options={[{ v: 'yes', l: 'Yes' }, { v: 'partly', l: 'Partly' }, { v: 'no', l: 'No' }]} />
            {answers[q.id] && answers[q.id] !== 'yes' && <div className="tiny faint">→ {q.fix}</div>}
          </div>
        ))}
        <textarea className="input" maxLength={400} placeholder="Anything else you noticed (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn primary block lg" disabled={!all} onClick={() => {
          update((d) => { d.grooming.checks.push({ id: uid(), date: today, answers, note: note.trim() || undefined }); });
          toast('Saved. See Grooming and Style in Critique.');
          go('/critique');
        }}>Save self-check</button>
        {!all && <div className="tiny faint center">Answer all {APPEARANCE_QUESTIONS.length} questions to save.</div>}
      </div>
    </Screen>
  );
}
