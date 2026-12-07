import { createInitialState } from '../domain/defaults';
import type { AppState } from '../domain/types';

export const STORAGE_KEY = 'ascend.state.v1';

function isObj(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/** Deep-merge saved data over defaults so new fields added in later versions get sane values. */
function mergeDefaults<T>(def: T, saved: unknown): T {
  if (!isObj(def) || !isObj(saved)) return (saved === undefined ? def : (saved as T));
  const out: Record<string, unknown> = { ...(def as Record<string, unknown>) };
  for (const [k, v] of Object.entries(saved)) {
    const d = (def as Record<string, unknown>)[k];
    out[k] = isObj(d) && isObj(v) && !isRecordMap(k) ? mergeDefaults(d, v) : v;
  }
  return out as T;
}

// Keyed maps whose keys are data (dates, ids) and should be taken as-is.
function isRecordMap(k: string) {
  return k === 'days' || k === 'done' || k === 'notes' || k === 'answers' || k === 'areas';
}

export interface ValidationResult { ok: boolean; state?: AppState; error?: string }

/** Validate an unknown object (from storage or a backup file) as AppState. */
export function validateState(raw: unknown): ValidationResult {
  if (!isObj(raw)) return { ok: false, error: 'Not an Ascend data object.' };
  if (raw.schema !== 1) return { ok: false, error: `Unsupported data version (${String(raw.schema)}).` };
  if (!isObj(raw.profile) || typeof (raw.profile as Record<string, unknown>).startDate !== 'string') return { ok: false, error: 'Profile is missing or broken.' };
  if (!isObj(raw.days)) return { ok: false, error: 'Daily records are missing.' };
  if (!Array.isArray(raw.workouts)) return { ok: false, error: 'Workout history is missing.' };
  const base = createInitialState((raw.profile as Record<string, string>).startDate);
  // Data saved before the setup screen existed counts as already set up.
  const meta = raw.meta as Record<string, unknown> | undefined;
  if (meta && meta.setupDone === undefined) meta.setupDone = true;
  const state = mergeDefaults(base, raw);
  state.phase = Math.min(5, Math.max(1, Number(state.phase) || 1));
  return { ok: true, state };
}

export function loadState(): { state: AppState; error?: string; fresh: boolean } {
  try {
    const txt = localStorage.getItem(STORAGE_KEY);
    if (!txt) return { state: createInitialState(), fresh: true };
    const v = validateState(JSON.parse(txt));
    if (v.ok && v.state) return { state: v.state, fresh: false };
    // Keep the broken copy so nothing is silently destroyed.
    localStorage.setItem(`${STORAGE_KEY}.broken.${Date.now()}`, txt);
    return { state: createInitialState(), error: v.error, fresh: true };
  } catch (e) {
    return { state: createInitialState(), error: e instanceof Error ? e.message : 'Could not read saved data.', fresh: true };
  }
}

export function saveState(s: AppState): string | null {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    return null;
  } catch (e) {
    return e instanceof Error && e.name === 'QuotaExceededError' ? 'Storage is full. Export a backup and remove old photos.' : 'Could not save your data.';
  }
}
