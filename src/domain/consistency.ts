import { addDays, diffDays, rangeDays, startOfWeek, type ISODate } from '../lib/dates';
import type { AppState, DayRecord } from './types';

/** A day "counts" when you showed up: at least two planned things done, or a workout logged. No perfection required. */
export function showedUp(state: AppState, rec: DayRecord | undefined, date: ISODate): boolean {
  const workout = state.workouts.some((w) => w.date === date);
  if (workout) return true;
  if (!rec) return false;
  const done = Object.values(rec.done).filter(Boolean).length;
  return done >= 2;
}

export function activeDay(state: AppState, date: ISODate): boolean {
  const rec = state.days[date];
  return !!rec?.checkin || Object.values(rec?.done ?? {}).some(Boolean) || state.workouts.some((w) => w.date === date);
}

export function lastActiveDate(state: AppState, before: ISODate): ISODate | undefined {
  const dates = new Set<ISODate>();
  for (const d of Object.keys(state.days)) if (d < before && activeDay(state, d)) dates.add(d);
  for (const w of state.workouts) if (w.date < before) dates.add(w.date);
  return [...dates].sort().at(-1);
}

/** Full days missed between the last active day and today. */
export function gapDays(state: AppState, todayDate: ISODate): number {
  const last = lastActiveDate(state, todayDate);
  if (!last) return 0;
  return Math.max(0, diffDays(todayDate, last) - 1);
}

export function needsComeback(state: AppState, todayDate: ISODate): boolean {
  if (state.comeback?.active) return false;
  if (state.comebackDismissed === todayDate) return false;
  if (activeDay(state, todayDate)) return false;
  return gapDays(state, todayDate) >= 3;
}

/** 0 = not in comeback, 1 = first 3 days (minimum version), 2 = days 4–7 (reduced), then normal. */
export function comebackStage(state: AppState, date: ISODate): 0 | 1 | 2 {
  const cb = state.comeback;
  if (!cb?.active) return 0;
  const d = diffDays(date, cb.started);
  if (d < 0) return 0;
  if (d < 3) return 1;
  if (d < 7) return 2;
  return 0;
}

export function daysShowedUp(state: AppState, from: ISODate, to: ISODate): number {
  return rangeDays(from, to).filter((d) => showedUp(state, state.days[d], d)).length;
}

export function totalShowedUp(state: AppState, upTo: ISODate): number {
  const dates = new Set<ISODate>([...Object.keys(state.days), ...state.workouts.map((w) => w.date)]);
  return [...dates].filter((d) => d <= upTo && showedUp(state, state.days[d], d)).length;
}

/** Days since start (inclusive), capped for "x of last N". */
export function daysSinceStart(state: AppState, date: ISODate): number {
  return diffDays(date, state.profile.startDate) + 1;
}

export interface CategoryRate { done: number; total: number }

/** Completion of tracked task ids over a range of days, grouped by prefix (skin, teeth, ...). */
export function taskRate(state: AppState, from: ISODate, to: ISODate, ids: string[]): CategoryRate {
  let done = 0, total = 0;
  for (const d of rangeDays(from, to)) {
    const rec = state.days[d];
    if (!rec) continue;
    if (!rec.summary && !Object.keys(rec.done).length) continue;
    for (const id of ids) {
      total++;
      if (rec.done[id]) done++;
    }
  }
  return { done, total };
}

export function weekRange(date: ISODate): [ISODate, ISODate] {
  const s = startOfWeek(date);
  return [s, addDays(s, 6)];
}

export function pct(r: CategoryRate): number | null {
  return r.total ? Math.round((r.done / r.total) * 100) : null;
}

/** Day-by-day completion ratio for heatmaps. null = no plan/data that day. */
export function dayRatio(state: AppState, date: ISODate): number | null {
  const rec = state.days[date];
  if (!rec?.summary || !rec.summary.total) return state.workouts.some((w) => w.date === date) ? 1 : null;
  const s = rec.summary;
  const nonOptTotal = Math.max(1, s.total);
  return Math.min(1, s.done / nonOptTotal);
}
