import { useEffect, useRef, useState } from 'react';
import { Mic, Play, Square, Trash2 } from 'lucide-react';
import { addDays, diffDays, fmtShort } from '../lib/dates';
import { DICTION_DRILLS, SPEAKING_PROMPTS, VOICE_PASSAGES, VOICE_PRINCIPLES, VOICE_WARMUP } from '../domain/content';
import { deleteBlob, putBlob } from '../lib/idb';
import { ensureDay, uid, useStore } from '../store/store';
import { useBlobURL } from '../ui/media';
import { ModuleGate } from '../ui/module';
import { Empty, Field, Note, Screen, Section, Stepper, TopBar } from '../ui/ui';

function canRecord() {
  return typeof window !== 'undefined' && window.isSecureContext && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

function Recorder({ onSaved }: { onSaved: (id: string, seconds: number, mime: string) => void }) {
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [secs, setSecs] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const chunks = useRef<Blob[]>([]);
  const start = useRef(0);
  useEffect(() => {
    if (!rec) return;
    const iv = window.setInterval(() => {
      const s = Math.round((Date.now() - start.current) / 1000);
      setSecs(s);
      if (s >= 120) rec.stop(); // hard cap 2 minutes
    }, 250);
    return () => window.clearInterval(iv);
  }, [rec]);
  if (!canRecord()) return <Note>Recording needs a secure (HTTPS) connection and microphone support. It works on the installed/hosted version of Ascend or on localhost. Everything else on this page works without it.</Note>;
  const begin = async () => {
    setErr(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, { type: mr.mimeType || 'audio/mp4' });
        const id = 'rec_' + uid();
        try { await putBlob(id, blob); onSaved(id, Math.round((Date.now() - start.current) / 1000), blob.type); } catch { setErr('Could not save the recording.'); }
        setRec(null); setSecs(0);
      };
      start.current = Date.now();
      mr.start();
      setRec(mr);
    } catch {
      setErr('Microphone access was denied or is unavailable.');
    }
  };
  return (
    <div className="stack-sm">
      {rec ? (
        <button className="btn danger block lg" onClick={() => rec.stop()}><Square size={16} /> Stop · {secs}s</button>
      ) : (
        <button className="btn block lg" onClick={begin}><Mic size={18} /> Record (max 2 min)</button>
      )}
      {err && <div className="err-text">{err}</div>}
      <div className="tiny faint">Recordings stay on this device. They are never uploaded or analyzed.</div>
    </div>
  );
}

function RecordingRow({ id, label, date, seconds, onDelete }: { id: string; label: string; date: string; seconds: number; onDelete: () => void }) {
  const url = useBlobURL(id);
  const audio = useRef<HTMLAudioElement>(null);
  return (
    <div className="list-item" style={{ cursor: 'default' }}>
      <button className="icon-tile" aria-label="Play" onClick={() => audio.current?.play()} style={{ cursor: 'pointer' }}><Play size={16} /></button>
      <div className="grow"><div className="title-sm">{label}</div><div className="small faint">{fmtShort(date)} · {seconds}s</div></div>
      {url && <audio ref={audio} src={url} preload="none" />}
      <button className="icon-btn" aria-label="Delete recording" onClick={onDelete}><Trash2 size={16} /></button>
    </div>
  );
}

export default function Voice() {
  const { state, today, update, toast } = useStore();
  const dayN = Math.max(0, diffDays(today, state.profile.startDate));
  const passage = VOICE_PASSAGES[dayN % VOICE_PASSAGES.length];
  const drills = [DICTION_DRILLS[dayN % DICTION_DRILLS.length], DICTION_DRILLS[(dayN + 3) % DICTION_DRILLS.length]];
  const prompt = SPEAKING_PROMPTS[dayN % SPEAKING_PROMPTS.length];
  const [clarity, setClarity] = useState(3);
  const [pace, setPace] = useState(3);
  const [note, setNote] = useState('');
  const [recId, setRecId] = useState<string | undefined>();
  const doneToday = state.voice.sessions.some((v) => v.date === today);
  const recent = state.voice.sessions.filter((v) => v.date >= addDays(today, -13)).length;

  const save = () => {
    update((d) => {
      d.voice.sessions.push({ id: uid(), date: today, minutes: 5, passageId: passage.id, recordingId: recId, selfRating: { clarity, pace }, note: note.trim() || undefined });
      ensureDay(d, today).done.voice = true;
    });
    toast('Voice practice logged.');
    setNote(''); setRecId(undefined);
  };

  return (
    <Screen>
      <TopBar title="Voice & communication" backTo="/life" />
      <div className="stack">
        <ModuleGate id="voice" />
        <div className="row-between small"><span className="muted">Sessions in the last 14 days</span><span className="num" style={{ fontWeight: 650 }}>{recent}</span></div>

        <div className="card stack">
          <div className="row-between"><div className="title-md">Today's 5 minutes</div>{doneToday && <span className="chip good">Done</span>}</div>
          <div>
            <div className="eyebrow">1 · Warm-up · 1 min</div>
            <ul className="clean small mt8">{VOICE_WARMUP.map((w) => <li key={w.name}><b>{w.name}:</b> {w.detail}</li>)}</ul>
          </div>
          <div>
            <div className="eyebrow">2 · Read aloud · 2 min</div>
            <div className="card tight mt8" style={{ background: 'var(--surface-2)' }}>
              <div className="small faint">{passage.title}</div>
              <p style={{ fontSize: 16, lineHeight: 1.6, marginTop: 6 }}>{passage.text}</p>
            </div>
            <div className="tiny faint mt8">Read it twice: once normally, once a little slower with clear word endings.</div>
          </div>
          <div>
            <div className="eyebrow">3 · Diction · 1 min</div>
            <ul className="clean small mt8">{drills.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
          <div>
            <div className="eyebrow">4 · Speak freely · 1 min</div>
            <p className="small mt8">{prompt}</p>
          </div>
          <div className="divider" />
          <div className="title-sm">Optional recording</div>
          {recId ? <div className="small good">Recording saved ✓</div> : <Recorder onSaved={(id, seconds, mime) => { setRecId(id); update((d) => { d.voice.recordings.push({ id, date: today, seconds, mime, label: passage.title }); }); }} />}
          <div className="grid2">
            <Field label="Clarity (1–5)"><Stepper label="clarity" value={clarity} min={1} max={5} onChange={setClarity} /></Field>
            <Field label="Pace control (1–5)"><Stepper label="pace" value={pace} min={1} max={5} onChange={setPace} /></Field>
          </div>
          <textarea className="input" maxLength={300} placeholder="What did you notice? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn primary block" onClick={save}>{doneToday ? 'Log another session' : 'Log practice'}</button>
        </div>

        <Section title="Recordings">
          {!state.voice.recordings.length ? <Empty>No recordings yet. One per week or month is enough to hear progress.</Empty> : (
            <div className="card" style={{ padding: '4px 14px' }}>
              {[...state.voice.recordings].reverse().map((r) => (
                <RecordingRow key={r.id} id={r.id} label={r.label} date={r.date} seconds={r.seconds} onDelete={() => {
                  if (!confirm('Delete this recording permanently?')) return;
                  deleteBlob(r.id).catch(() => undefined);
                  update((d) => { d.voice.recordings = d.voice.recordings.filter((x) => x.id !== r.id); });
                }} />
              ))}
            </div>
          )}
        </Section>

        <Section title="Principles">
          <div className="card"><ul className="clean small">{VOICE_PRINCIPLES.map((p) => <li key={p}>{p}</li>)}</ul></div>
        </Section>
      </div>
    </Screen>
  );
}
