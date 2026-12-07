import { addDays, diffDays, fromSleepClock, minToTime, timeToMin, toSleepClock, type ISODate } from '../lib/dates';
import type { AppState, SleepPlan } from './types';

/** Bedtime moves earlier in small steps (15 min) only after the current step is actually achieved. */
export const STEP_MIN = 15;
const TOLERANCE_MIN = 20;

export interface SleepNight { date: ISODate; bedtime: string; wake: string; hours: number }

export function nights(state: AppState, from?: ISODate): SleepNight[] {
  return Object.values(state.days)
    .filter((d) => d.checkin && (!from || d.date >= from))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({ date: d.date, bedtime: d.checkin!.bedtime, wake: d.checkin!.wake, hours: d.checkin!.sleepHours }));
}

/** The final goal bedtime from the school wake time and sleep goal (8–10 h). */
export function goalBedtime(state: AppState): string {
  const hours = Math.min(10, Math.max(8, state.settings.sleepGoalHours));
  return minToTime(timeToMin(state.settings.wakeTarget) - hours * 60);
}

export function initialSleepPlan(baselineBed: string, start: ISODate): SleepPlan {
  return { baselineBed, stepBed: fromSleepClock(toSleepClock(baselineBed) - STEP_MIN), lastAdjusted: start };
}

export interface SleepEvaluation { plan: SleepPlan; changed: boolean; message?: string }

/**
 * Re-evaluate the bedtime step. Needs at least 3 logged nights since the last change.
 * If at least 2 of the last 3 were within 20 minutes of the step, move 15 min earlier (never past the goal).
 * Never moves the target later on its own and never jumps more than one step.
 */
export function evaluateSleepPlan(state: AppState, today: ISODate): SleepEvaluation {
  const plan = state.sleep;
  if (plan.held) return { plan, changed: false };
  const goal = toSleepClock(goalBedtime(state));
  const step = toSleepClock(plan.stepBed);
  if (step <= goal) return { plan, changed: false };
  const recent = nights(state, addDays(plan.lastAdjusted, 1)).filter((n) => n.date <= today);
  if (recent.length < 3) return { plan, changed: false };
  const last3 = recent.slice(-3);
  const hits = last3.filter((n) => toSleepClock(n.bedtime) <= step + TOLERANCE_MIN).length;
  if (hits >= 2) {
    const next = Math.max(goal, step - STEP_MIN);
    return { plan: { ...plan, stepBed: fromSleepClock(next), lastAdjusted: today }, changed: true, message: `You hit your bedtime target ${hits} of the last 3 nights. New target: ${fromSleepClock(next)}.` };
  }
  return { plan, changed: false };
}

export function windDownTime(plan: SleepPlan): string {
  return fromSleepClock(toSleepClock(plan.stepBed) - 45);
}

export function screensOffTime(plan: SleepPlan): string {
  return fromSleepClock(toSleepClock(plan.stepBed) - 30);
}

export interface SleepStats {
  avgHours: number | null;
  avgBedtime: string | null;
  wakeSpreadMin: number | null; // how much wake time varies (max - min)
  nightsLogged: number;
  onTarget: number;
}

export function sleepStats(state: AppState, from: ISODate, to: ISODate): SleepStats {
  const list = nights(state, from).filter((n) => n.date <= to);
  if (!list.length) return { avgHours: null, avgBedtime: null, wakeSpreadMin: null, nightsLogged: 0, onTarget: 0 };
  const avgHours = Math.round((list.reduce((a, n) => a + n.hours, 0) / list.length) * 10) / 10;
  const avgBed = list.reduce((a, n) => a + toSleepClock(n.bedtime), 0) / list.length;
  const wakes = list.map((n) => timeToMin(n.wake));
  const step = toSleepClock(state.sleep.stepBed);
  return {
    avgHours,
    avgBedtime: fromSleepClock(Math.round(avgBed / 5) * 5),
    wakeSpreadMin: Math.max(...wakes) - Math.min(...wakes),
    nightsLogged: list.length,
    onTarget: list.filter((n) => toSleepClock(n.bedtime) <= step + TOLERANCE_MIN).length,
  };
}

/** Rough count of steps left until the goal; deliberately not turned into a date. */
export function stepsRemaining(state: AppState): number {
  const diff = toSleepClock(state.sleep.stepBed) - toSleepClock(goalBedtime(state));
  return Math.max(0, Math.ceil(diff / STEP_MIN));
}

export function daysSinceAdjust(state: AppState, today: ISODate): number {
  return diffDays(today, state.sleep.lastAdjusted);
}
