import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { today as getToday, type ISODate } from '../lib/dates';
import { evaluateSleepPlan } from '../domain/sleep';
import { comebackStage } from '../domain/consistency';
import { buildDayPlan, summarize, type DayPlan } from '../domain/tasks';
import type { AppState, DayRecord } from '../domain/types';
import { loadState, saveState, validateState } from './persist';
import { createInitialState } from '../domain/defaults';

interface Toast { id: number; text: string }

interface Store {
  state: AppState;
  today: ISODate;
  update: (fn: (draft: AppState) => void) => void;
  replace: (s: AppState) => void;
  importText: (text: string) => string | null;
  reset: () => void;
  saveError: string | null;
  loadError?: string;
  toast: (text: string) => void;
  toasts: Toast[];
}

const Ctx = createContext<Store | null>(null);

export function ensureDay(d: AppState, date: ISODate): DayRecord {
  if (!d.days[date]) d.days[date] = { date, done: {}, notes: {} };
  return d.days[date];
}

/** Daily housekeeping, run once per calendar day: sleep step evaluation, comeback expiry. */
function dailyMaintenance(s: AppState, date: ISODate): { state: AppState; messages: string[] } {
  if (s.meta.lastOpened === date) return { state: s, messages: [] };
  const d: AppState = structuredClone(s);
  const messages: string[] = [];
  const ev = evaluateSleepPlan(d, date);
  if (ev.changed) { d.sleep = ev.plan; if (ev.message) messages.push(ev.message); }
  if (d.comeback?.active && comebackStage(d, date) === 0) {
    d.comeback = { ...d.comeback, active: false };
    messages.push('Comeback complete. You are back on the normal plan.');
  }
  d.meta.lastOpened = date;
  return { state: d, messages };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => loadState(), []);
  const [today, setToday] = useState(getToday());
  const [state, setState] = useState<AppState>(() => dailyMaintenance(initial.state, getToday()).state);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timer = useRef<number | undefined>(undefined);

  const toast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  // Persist (debounced) and flush when the app goes to background.
  const latest = useRef(state);
  latest.current = state;
  useEffect(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaveError(saveState(state)), 250);
  }, [state]);
  useEffect(() => {
    const flush = () => setSaveError(saveState(latest.current));
    const onVis = () => {
      if (document.visibilityState === 'hidden') flush();
      else setToday(getToday());
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    const iv = window.setInterval(() => setToday(getToday()), 60_000);
    // Ask the browser not to evict our storage (best-effort).
    navigator.storage?.persist?.().catch(() => undefined);
    return () => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', flush); window.clearInterval(iv); };
  }, []);

  // New calendar day while open.
  useEffect(() => {
    setState((s) => {
      const r = dailyMaintenance(s, today);
      r.messages.forEach((m) => window.setTimeout(() => toast(m), 400));
      return r.state;
    });
  }, [today, toast]);

  const update = useCallback((fn: (draft: AppState) => void) => {
    setState((s) => {
      const d = structuredClone(s);
      fn(d);
      return d;
    });
  }, []);

  const replace = useCallback((s: AppState) => setState(s), []);

  const importText = useCallback((text: string) => {
    try {
      const raw = JSON.parse(text);
      const v = validateState(raw.state ?? raw);
      if (!v.ok || !v.state) return v.error ?? 'Invalid file.';
      setState(v.state);
      return null;
    } catch {
      return 'That file is not valid JSON.';
    }
  }, []);

  const reset = useCallback(() => setState(createInitialState(getToday())), []);

  const value: Store = { state, today, update, replace, importText, reset, saveError, loadError: initial.error, toast, toasts };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside provider');
  return s;
}

/** The plan for a day, keeping the stored summary in sync for history/metrics. */
export function useDayPlan(date: ISODate): DayPlan {
  const { state, update } = useStore();
  const plan = useMemo(() => buildDayPlan(state, date), [state, date]);
  const rec = state.days[date];
  useEffect(() => {
    const sum = summarize(plan, rec);
    const planned = plan.tasks.filter((t) => t.priority !== 'optional').map((t) => t.id);
    const same = rec?.summary && JSON.stringify(rec.summary) === JSON.stringify(sum) && JSON.stringify(rec.planned) === JSON.stringify(planned);
    if (same) return;
    // Only store once the day has been engaged with (avoids creating empty records just by browsing).
    if (!rec) return;
    update((d) => { const r = ensureDay(d, date); r.summary = sum; r.planned = planned; });
  }, [plan, rec, date, update]);
  return plan;
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
