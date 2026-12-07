import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { WEEKDAYS_SHORT, isValidTime, fmtShort } from '../lib/dates';
import { MODULE_NAMES } from '../domain/tasks';
import { goalBedtime } from '../domain/sleep';
import { AI_PROVIDER_INFO } from '../domain/critique';
import type { ModuleId } from '../domain/types';
import { allBlobKeys, blobToDataURL, clearBlobs, dataURLToBlob, getBlob, putBlob } from '../lib/idb';
import { useStore } from '../store/store';
import { Field, Note, Screen, Section, Stepper, TopBar } from '../ui/ui';

const ORDER = [1, 2, 3, 4, 5, 6, 0];

function DayPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  return (
    <div className="options" style={{ gap: 6 }}>
      {ORDER.map((d) => (
        <button key={d} className={`opt${value.includes(d) ? ' on' : ''}`} style={{ minWidth: 44, padding: '0 8px' }} aria-pressed={value.includes(d)}
          onClick={() => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort())}>{WEEKDAYS_SHORT[d]}</button>
      ))}
    </div>
  );
}

function adjacent(days: number[]) {
  return days.some((d) => days.includes((d + 1) % 7));
}

export default function Settings() {
  const { state, update, importText, reset, toast, today } = useStore();
  const s = state.settings;
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [wake, setWake] = useState(s.wakeTarget);

  const exportData = async (withMedia: boolean) => {
    setBusy(true);
    try {
      const media: Record<string, string> = {};
      if (withMedia) {
        for (const k of await allBlobKeys()) {
          const b = await getBlob(String(k));
          if (b) media[String(k)] = await blobToDataURL(b);
        }
      }
      const payload = JSON.stringify({ app: 'ascend', exportedAt: new Date().toISOString(), state, media: withMedia ? media : undefined });
      const blob = new Blob([payload], { type: 'application/json' });
      const name = `ascend-backup-${today}.json`;
      const f = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], title: 'Ascend backup' }).catch(() => undefined);
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
      update((d) => { d.meta.lastExport = today; });
      toast('Backup created.');
    } catch {
      toast('Export failed.');
    } finally { setBusy(false); }
  };

  const importData = async (f: File) => {
    setBusy(true);
    try {
      const text = await f.text();
      if (!confirm('Replace all current data with this backup?')) return;
      const err = importText(text);
      if (err) { toast(`Import failed: ${err}`); return; }
      const parsed = JSON.parse(text);
      if (parsed.media && typeof parsed.media === 'object') {
        for (const [k, v] of Object.entries(parsed.media)) if (typeof v === 'string' && v.startsWith('data:')) await putBlob(k, await dataURLToBlob(v));
      }
      toast('Backup restored.');
    } catch {
      toast('Could not read that file.');
    } finally { setBusy(false); }
  };

  const modules: ModuleId[] = ['posture', 'voice', 'confidence'];

  return (
    <Screen>
      <TopBar title="Settings" backTo="/" />
      <div className="stack">
        <Section title="Profile">
          <div className="card stack">
            <Field label="Name (for the greeting, optional)"><input className="input" maxLength={30} value={state.profile.name} onChange={(e) => update((d) => { d.profile.name = e.target.value; })} /></Field>
            <div className="grid2">
              <Field label="Height (cm)"><Stepper label="height" value={state.profile.heightCm} min={120} max={220} onChange={(v) => update((d) => { d.profile.heightCm = v; })} /></Field>
              <Field label="Weight (kg)"><Stepper label="weight" value={state.profile.weightKg} min={30} max={150} step={0.5} onChange={(v) => update((d) => { d.profile.weightKg = v; })} /></Field>
            </div>
            <div className="tiny faint">A snapshot only — no BMI, no targets. Discuss growth with a parent and pediatrician using a growth chart. Started {fmtShort(state.profile.startDate)}.</div>
            <Field label="Foods you dislike (comma separated)"><input className="input" maxLength={120} value={state.profile.dislikedFoods.join(', ')} onChange={(e) => update((d) => { d.profile.dislikedFoods = e.target.value.split(',').map((x) => x.trim()).filter(Boolean); })} /></Field>
          </div>
        </Section>

        <Section title="Training days">
          <div className="card stack-sm">
            <DayPicker value={s.trainingDays} onChange={(v) => update((d) => { d.settings.trainingDays = v.slice(0, 5); })} />
            {s.trainingDays.length < 2 && <div className="err-text">Pick at least 2 days.</div>}
            {s.trainingDays.length > 3 && state.phase < 2 && <div className="tiny warn">Phase 1 is designed for 3 days. More can wait until consistency is solid.</div>}
            {adjacent(s.trainingDays) && <div className="tiny warn">Two training days in a row: both sessions train the upper body. Leave a rest day between them if possible.</div>}
            <div className="tiny faint">Recommended: Mon / Wed / Fri, or whichever days have the least homework.</div>
          </div>
        </Section>

        <Section title="Sleep">
          <div className="card stack">
            <Field label="Wake-up time on school days" error={!isValidTime(wake) ? 'Enter a valid time.' : null}>
              <input className="input" type="time" value={wake} onChange={(e) => { setWake(e.target.value); if (isValidTime(e.target.value)) update((d) => { d.settings.wakeTarget = e.target.value; }); }} />
            </Field>
            <Field label="Sleep goal (hours)"><Stepper label="sleep goal" value={s.sleepGoalHours} min={8} max={10} step={0.5} onChange={(v) => update((d) => { d.settings.sleepGoalHours = v; })} /></Field>
            <div className="tiny faint">Goal bedtime: {goalBedtime(state)}. Tonight's step: {state.sleep.stepBed}. Teens need 8–10 hours.</div>
          </div>
        </Section>

        <Section title="Voice practice days">
          <div className="card"><DayPicker value={s.voiceDays} onChange={(v) => update((d) => { d.settings.voiceDays = v; })} /><div className="tiny faint mt8">Best on rest days.</div></div>
        </Section>

        <Section title="Equipment">
          <div className="card stack-sm">
            {([['parallettes', 'Parallettes'], ['dipBars', 'Dip bars'], ['stableRowStation', 'Dip station is stable enough to row under'], ['pullupBar', 'Pull-up bar'], ['bands', 'Resistance bands']] as const).map(([k, l]) => (
              <label key={k} className="row-between" style={{ cursor: 'pointer', minHeight: 40 }}>
                <span className="small">{l}</span>
                <input type="checkbox" checked={s.equipment[k]} onChange={() => update((d) => { d.settings.equipment[k] = !d.settings.equipment[k]; })} style={{ width: 22, height: 22, accentColor: 'var(--accent-strong)' }} />
              </label>
            ))}
            <div className="tiny faint">Exercises needing equipment you don't have are never programmed. A pull-up bar unlocks the pull-up path.</div>
          </div>
        </Section>

        <Section title="Modules">
          <div className="card stack-sm">
            {modules.map((m) => (
              <div key={m} className="row-between" style={{ minHeight: 44 }}>
                <span className="small">{MODULE_NAMES[m]}</span>
                <div className="row" style={{ gap: 6 }}>
                  <button className={`opt${s.earlyModules[m] ? ' on' : ''}`} style={{ minHeight: 34 }} onClick={() => update((d) => { d.settings.earlyModules[m] = !d.settings.earlyModules[m]; })}>Start early</button>
                  <button className={`opt${s.pausedModules[m] ? ' on' : ''}`} style={{ minHeight: 34 }} onClick={() => update((d) => { d.settings.pausedModules[m] = !d.settings.pausedModules[m]; })}>Pause</button>
                </div>
              </div>
            ))}
            <div className="tiny faint">Pausing is not quitting. It keeps the plan realistic during busy periods.</div>
          </div>
        </Section>

        <Section title="Your data">
          <div className="card stack">
            <p className="small muted">Everything is stored only on this device (no account, no server). Back up regularly — especially before clearing browser data or changing phones. Last backup: {state.meta.lastExport ? fmtShort(state.meta.lastExport) : 'never'}.</p>
            <div className="grid2">
              <button className="btn" disabled={busy} onClick={() => exportData(false)}><Download size={16} /> Data only</button>
              <button className="btn" disabled={busy} onClick={() => exportData(true)}><Download size={16} /> With photos</button>
            </div>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) importData(f); }} />
            <button className="btn block" disabled={busy} onClick={() => file.current?.click()}><Upload size={16} /> Restore from backup</button>
            <button className="btn danger block" onClick={async () => {
              if (!confirm('Erase ALL Ascend data on this device, including photos and recordings? This cannot be undone.')) return;
              if (!confirm('Are you sure? Consider exporting a backup first.')) return;
              await clearBlobs().catch(() => undefined);
              reset();
              toast('All data erased.');
            }}>Erase all data</button>
          </div>
        </Section>

        <Section title="AI features">
          <Note>{AI_PROVIDER_INFO.note} The code exposes a CritiqueProvider interface so a provider can be connected later.</Note>
        </Section>

        <Section title="Install on iPhone">
          <div className="card small muted stack-sm">
            <p>Open Ascend in Safari → Share → <b>Add to Home Screen</b>. It then opens full-screen like an app, and its storage is kept separate from Safari's (Safari may clear website data after 7 days of not visiting; the Home Screen app does not).</p>
          </div>
        </Section>
        <p className="tiny faint center">Ascend v1.0 · built for consistency over intensity</p>
      </div>
    </Screen>
  );
}
