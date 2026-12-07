import { addDays, diffDays, type ISODate } from '../lib/dates';
import { sleepStats } from './sleep';
import { stageIndex } from './training';
import type { AppState } from './types';

export interface Criterion { label: string; met: boolean; detail: string }

export interface PhaseDef {
  id: number;
  name: string;
  focus: string;
  goals: string[];
  /** Criteria to move to the next phase. Progress depends on readiness, never on a date. */
  criteria: (s: AppState, today: ISODate) => Criterion[];
}

function phaseStart(s: AppState): ISODate {
  return s.phaseHistory.filter((p) => p.phase === s.phase).at(-1)?.date ?? s.profile.startDate;
}

function workoutsBetween(s: AppState, from: ISODate, to: ISODate) {
  return s.workouts.filter((w) => w.date >= from && w.date <= to && w.template !== 'assessment').length;
}

export const PHASES: PhaseDef[] = [
  {
    id: 1, name: 'Foundation', focus: 'Show up. Build basic consistency and healthy routines.',
    goals: ['3 workouts most weeks', 'Morning + evening hygiene on most days', 'Bedtime moving earlier step by step', 'Regular meals', 'Complete the initial assessment'],
    criteria: (s, t) => {
      const days = diffDays(t, phaseStart(s));
      const w = workoutsBetween(s, addDays(t, -27), t);
      const sl = sleepStats(s, addDays(t, -27), t);
      return [
        { label: 'At least 4 weeks in Foundation', met: days >= 28, detail: `${Math.max(0, days)} days so far` },
        { label: '8+ workouts in the last 4 weeks', met: w >= 8, detail: `${w} logged` },
        { label: 'Sleep logged on 14+ nights in 4 weeks', met: sl.nightsLogged >= 14, detail: `${sl.nightsLogged} nights` },
        { label: 'Initial assessment done', met: s.assessments.length > 0, detail: s.assessments.length ? 'Done' : 'Not yet' },
        { label: '2+ weekly reviews completed', met: s.reviews.weekly.length >= 2, detail: `${s.reviews.weekly.length} done` },
      ];
    },
  },
  {
    id: 2, name: 'Development', focus: 'Improve strength, sleep, nutrition, grooming and communication.',
    goals: ['Push-ups and rows progressing stage by stage', 'Sleep closer to 8–10 h', 'Voice and confidence practice running', 'Dental check-up and a skincare routine you stick to'],
    criteria: (s, t) => {
      const days = diffDays(t, phaseStart(s));
      const w = workoutsBetween(s, addDays(t, -27), t);
      const sl = sleepStats(s, addDays(t, -13), t);
      return [
        { label: 'At least 8 weeks in Development', met: days >= 56, detail: `${Math.max(0, days)} days so far` },
        { label: '9+ workouts in the last 4 weeks', met: w >= 9, detail: `${w} logged` },
        { label: 'Handstand: elevated pike hold reached', met: stageIndex(s, 'handstand') >= 2, detail: `Stage ${stageIndex(s, 'handstand') + 1}` },
        { label: 'Average sleep 7.5 h+ (last 2 weeks)', met: (sl.avgHours ?? 0) >= 7.5, detail: sl.avgHours ? `${sl.avgHours} h` : 'No data' },
        { label: 'Confidence challenges started', met: s.confidence.entries.length >= 3, detail: `${s.confidence.entries.length} logged` },
      ];
    },
  },
  {
    id: 3, name: 'Skill building', focus: 'Develop calisthenics skills and physical capabilities.',
    goals: ['Chest-to-wall handstand', 'Tuck L-sit and beyond', 'Dips and harder push variations', 'Optional 4th training day if recovery allows'],
    criteria: (s, t) => {
      const days = diffDays(t, phaseStart(s));
      const w = workoutsBetween(s, addDays(t, -27), t);
      return [
        { label: 'At least 12 weeks in Skill building', met: days >= 84, detail: `${Math.max(0, days)} days so far` },
        { label: 'Chest-to-wall handstand reached', met: stageIndex(s, 'handstand') >= 4, detail: `Stage ${stageIndex(s, 'handstand') + 1}` },
        { label: 'L-sit: tuck or beyond', met: stageIndex(s, 'lsit') >= 2, detail: `Stage ${stageIndex(s, 'lsit') + 1}` },
        { label: '10+ workouts in the last 4 weeks', met: w >= 10, detail: `${w} logged` },
      ];
    },
  },
  {
    id: 4, name: 'Optimization', focus: 'Refine routines, find weak points, become efficient.',
    goals: ['Fix the weakest area from Critique', 'Routines take less effort and time', 'Balance strength across push, pull and legs'],
    criteria: (s, t) => {
      const days = diffDays(t, phaseStart(s));
      return [
        { label: 'At least 12 weeks in Optimization', met: days >= 84, detail: `${Math.max(0, days)} days so far` },
        { label: 'Freestanding kick-up stage reached', met: stageIndex(s, 'handstand') >= 6, detail: `Stage ${stageIndex(s, 'handstand') + 1}` },
        { label: '3 monthly reviews completed', met: s.reviews.monthly.length >= 3, detail: `${s.reviews.monthly.length} done` },
      ];
    },
  },
  {
    id: 5, name: 'Advanced development', focus: 'Keep progressing toward advanced skills and your own goals.',
    goals: ['Freestanding handstand', 'Full L-sit', 'Pull-up progression once you have a bar', 'Set your own next goals'],
    criteria: () => [],
  },
];

export function currentPhase(s: AppState): PhaseDef {
  return PHASES[Math.max(0, Math.min(PHASES.length - 1, s.phase - 1))];
}

export function readyToAdvance(s: AppState, t: ISODate): boolean {
  const c = currentPhase(s).criteria(s, t);
  return c.length > 0 && c.every((x) => x.met);
}

/** A 4th training day is only suggested from Phase 2, with good consistency and no recent pain. */
export function fourthDaySuggestion(s: AppState, t: ISODate): { suggest: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (s.settings.trainingDays.length >= 4) return { suggest: false, reasons: ['Already training 4 days.'] };
  if (s.phase < 2) reasons.push('Available from Phase 2.');
  const w = workoutsBetween(s, addDays(t, -27), t);
  if (w < 11) reasons.push(`Needs 11+ of 12 workouts in the last 4 weeks (you have ${w}).`);
  const pain = Object.values(s.days).some((d) => d.date >= addDays(t, -14) && (d.checkin?.pain.length ?? 0) > 0);
  if (pain) reasons.push('Pain reported in the last 2 weeks.');
  const heavy = Object.values(s.days).filter((d) => d.date >= addDays(t, -14) && d.checkin?.homework === 'heavy').length;
  if (heavy >= 4) reasons.push('School load has been heavy recently.');
  return { suggest: reasons.length === 0, reasons };
}
