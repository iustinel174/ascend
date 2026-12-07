import { PATH_BY_ID, PATHS, stageOf, type PathId, type Stage } from './skillPaths';
import type { AppState, Assessment, DayMode, ExerciseLog, PainArea, WorkoutLog } from './types';
import { addDays, diffDays, startOfWeek, weekday, type ISODate } from '../lib/dates';

// ---------- skill state ----------

export function stageIndex(state: AppState, path: PathId): number {
  return state.skills[path]?.stageIndex ?? 0;
}

export function requirementMet(state: AppState, stage: Stage): boolean {
  if (!stage.requires) return true;
  if (stage.requires === 'pullupBar') return state.settings.equipment.pullupBar;
  if (stage.requires === 'rowStation') return state.settings.equipment.stableRowStation && state.settings.equipment.dipBars;
  return true;
}

export function prereqsMet(state: AppState, stage: Stage): { met: boolean; missing: string[] } {
  const missing: string[] = [];
  for (const p of stage.prereq ?? []) {
    if (stageIndex(state, p.path) < p.stage) missing.push(`${PATH_BY_ID[p.path].name}: ${PATH_BY_ID[p.path].stages[p.stage].name}`);
  }
  if (!requirementMet(state, stage)) missing.push(stage.requires === 'pullupBar' ? 'A pull-up bar' : 'A dip station confirmed stable enough to row under');
  return { met: missing.length === 0, missing };
}

/** Is the path usable right now (current stage's equipment available)? */
export function pathAvailable(state: AppState, path: PathId): boolean {
  return requirementMet(state, stageOf(path, stageIndex(state, path)));
}

export interface UnlockStatus {
  qualifyingSessions: ISODate[];
  needed: number;
  ready: boolean; // standard met in enough separate sessions
  nextStage?: Stage;
  nextBlocked: string[]; // prerequisites for next stage not met
  isLast: boolean;
}

/** A session qualifies when enough sets reach the target with clean technique and at least 1 rep/second in reserve. */
export function sessionQualifies(ex: ExerciseLog, stage: Stage): boolean {
  const good = ex.sets.filter((s) => s.value >= stage.unlock.target && s.technique === 'clean' && s.rir >= 1);
  return good.length >= stage.unlock.sets;
}

export function unlockStatus(state: AppState, path: PathId): UnlockStatus {
  const idx = stageIndex(state, path);
  const p = PATH_BY_ID[path];
  const stage = p.stages[idx];
  const sinceDate = state.skills[path]?.history.at(-1)?.date ?? '0000-00-00';
  const days = new Set<ISODate>();
  for (const w of state.workouts) {
    if (w.date < sinceDate) continue;
    for (const ex of w.exercises) if (ex.pathId === path && ex.stageIndex === idx && sessionQualifies(ex, stage)) days.add(w.date);
  }
  const isLast = idx >= p.stages.length - 1;
  const nextStage = isLast ? undefined : p.stages[idx + 1];
  const nextBlocked = nextStage ? prereqsMet(state, nextStage).missing : [];
  const qualifyingSessions = [...days].sort();
  return { qualifyingSessions, needed: stage.unlock.sessions, ready: qualifyingSessions.length >= stage.unlock.sessions, nextStage, nextBlocked, isLast };
}

// ---------- targets (conservative double progression) ----------

export function lastLogFor(state: AppState, path: PathId, stage: number): ExerciseLog | undefined {
  for (let i = state.workouts.length - 1; i >= 0; i--) {
    const ex = state.workouts[i].exercises.find((e) => e.pathId === path && e.stageIndex === stage);
    if (ex && ex.sets.length) return ex;
  }
  return undefined;
}

export interface Target { low: number; high: number; text: string; reason: string }

export function targetFor(state: AppState, path: PathId, stage: number, mode: DayMode): Target {
  const st = stageOf(path, stage);
  const [lo, hi] = st.range;
  const unit = st.metric === 'reps' ? (st.perSide ? ' reps/side' : ' reps') : (st.perSide ? 's/side' : 's');
  const last = lastLogFor(state, path, stage);
  let low = lo, high = Math.min(hi, lo + (st.metric === 'reps' ? 2 : 5));
  let reason = 'First time at this stage: start at the bottom of the range.';
  if (last) {
    const values = last.sets.map((s) => s.value);
    const minV = Math.min(...values);
    const avgRir = last.sets.reduce((a, s) => a + s.rir, 0) / last.sets.length;
    const poor = last.sets.some((s) => s.technique === 'poor');
    if (poor || avgRir < 1) {
      low = Math.max(lo, minV - (st.metric === 'reps' ? 1 : 5));
      high = Math.max(low, minV);
      reason = poor ? 'Technique slipped last time: same or slightly less, cleaner.' : 'Last session was close to failure: hold back a little.';
    } else if (avgRir >= 2) {
      const step = st.metric === 'reps' ? 1 : 5;
      low = Math.min(hi, minV + step);
      high = Math.min(hi, low + step);
      reason = 'Last session had reps in reserve: add a small amount.';
    } else {
      low = Math.min(hi, minV);
      high = Math.min(hi, minV + (st.metric === 'reps' ? 1 : 3));
      reason = 'Repeat and own it before adding more.';
    }
  }
  if (mode === 'low') {
    high = Math.max(lo, high - (st.metric === 'reps' ? 2 : 5));
    low = Math.min(low, high);
    reason = 'Low-energy day: lighter target. Leave 3+ in reserve.';
  }
  low = Math.max(lo, low);
  high = Math.max(low, high);
  return { low, high, text: low === high ? `${low}${unit}` : `${low}–${high}${unit}`, reason };
}

// ---------- workout generation ----------

export type TemplateId = 'A' | 'B' | 'express' | 'recovery';

export interface PlannedExercise {
  key: string;
  pathId: PathId | 'fixed';
  stageIndex: number;
  name: string;
  metric: 'reps' | 'hold';
  sets: number;
  target: Target;
  restSec: number;
  role: 'skill' | 'strength' | 'accessory';
  cues: string[];
}

export interface WarmupStep { name: string; seconds: number; detail: string }

export interface WorkoutPlan {
  template: TemplateId;
  title: string;
  subtitle: string;
  estMinutes: number;
  warmup: WarmupStep[];
  exercises: PlannedExercise[];
  notes: string[];
  skipped: string[];
}

export const WARMUP: WarmupStep[] = [
  { name: 'Wrist circles + rocks', seconds: 60, detail: 'Circles both ways, then gentle rocks forward/back on hands and knees.' },
  { name: 'Cat–cow', seconds: 40, detail: 'Slow spinal flexion and extension on hands and knees.' },
  { name: 'Scapular push-ups', seconds: 45, detail: 'Arms straight, move only the shoulder blades. 10 slow reps.' },
  { name: 'Chin tucks', seconds: 30, detail: 'Glide the head back to make a double chin, hold 2 s. 8 reps.' },
  { name: 'Wall slides', seconds: 45, detail: 'Back to the wall, slide arms up and down without arching. 8 reps.' },
  { name: 'Bodyweight squats', seconds: 30, detail: '10 easy reps to warm the legs.' },
];

export const RECOVERY_ROUTINE: WarmupStep[] = [
  { name: 'Easy walk or march on the spot', seconds: 120, detail: 'Just get warm. Nose breathing.' },
  { name: 'Cat–cow', seconds: 60, detail: 'Slow and comfortable.' },
  { name: 'Thoracic open books', seconds: 90, detail: 'Lying on your side, knees bent, rotate the top arm open. 6 per side.' },
  { name: 'Chin tucks', seconds: 45, detail: '10 slow reps.' },
  { name: 'Wall slides', seconds: 60, detail: 'Pain-free range only.' },
  { name: 'Doorway chest stretch', seconds: 60, detail: 'Gentle, 30 s per side. Never into pain.' },
  { name: 'Hip flexor stretch', seconds: 60, detail: 'Half-kneeling, 30 s per side.' },
  { name: 'Dead bugs (slow)', seconds: 60, detail: 'Easy pace, low back down.' },
  { name: 'Box breathing', seconds: 60, detail: 'In 4, hold 4, out 4, hold 4.' },
];

/** Which paths a pain area rules out for today. */
const PAIN_EXCLUDES: Record<PainArea, PathId[]> = {
  wrists: ['handstand', 'push', 'pike', 'lsit', 'dip'],
  shoulders: ['handstand', 'push', 'pike', 'dip', 'lsit', 'vpull'],
  elbows: ['push', 'dip', 'pike', 'vpull'],
  back: ['legs', 'row', 'handstand'],
  knees: ['legs'],
  other: [],
};

/** Alternate A/B by number of completed structured workouts, so a missed day never skips a session type. */
export function nextTemplate(state: AppState): 'A' | 'B' {
  const n = state.workouts.filter((w) => w.template === 'A' || w.template === 'B').length;
  return n % 2 === 0 ? 'A' : 'B';
}

function plan(state: AppState, path: PathId, sets: number, mode: DayMode, role: PlannedExercise['role']): PlannedExercise {
  const idx = stageIndex(state, path);
  const st = stageOf(path, idx);
  return {
    key: `${path}-${idx}`,
    pathId: path,
    stageIndex: idx,
    name: st.name,
    metric: st.metric,
    sets,
    target: targetFor(state, path, idx, mode),
    restSec: st.restSec,
    role,
    cues: st.cues,
  };
}

/** Pick the best available pulling path (vertical pull once a bar exists, otherwise rows). */
function pullPath(state: AppState): PathId {
  return state.settings.equipment.pullupBar ? 'vpull' : 'row';
}

export function estimateMinutes(warmup: WarmupStep[], ex: PlannedExercise[]): number {
  const w = warmup.reduce((a, s) => a + s.seconds, 0);
  const work = ex.reduce((a, e) => a + e.sets * ((e.metric === 'hold' ? 30 : 40) + e.restSec), 0);
  return Math.round((w + work) / 60 + ex.length * 0.5);
}

export function buildWorkout(state: AppState, mode: DayMode, pain: PainArea[], opts?: { forceTemplate?: TemplateId; martialToday?: boolean }): WorkoutPlan {
  const excluded = new Set<PathId>(pain.flatMap((p) => PAIN_EXCLUDES[p]));
  const notes: string[] = [];
  const skipped: string[] = [];
  let template: TemplateId = opts?.forceTemplate ?? nextTemplate(state);

  if (!opts?.forceTemplate) {
    if (mode === 'recovery' || mode === 'minimum') template = 'recovery';
    else if (mode === 'busy' || opts?.martialToday) template = 'express';
  }
  if (pain.length) notes.push('Pain reported: affected movements are removed today. Sharp pain, swelling, or pain lasting more than a few days → tell a parent and see a doctor or physio.');
  if (pain.includes('other')) notes.push('You marked "other" discomfort. Skip anything that hurts. Recovery is a valid choice.');

  if (template === 'recovery') {
    return {
      template, title: 'Recovery & mobility', subtitle: 'Gentle movement. No strength work today.',
      estMinutes: Math.round(RECOVERY_ROUTINE.reduce((a, s) => a + s.seconds, 0) / 60),
      warmup: RECOVERY_ROUTINE, exercises: [], notes: [...notes, 'Recovery days still count. Your progress is not lost.'], skipped,
    };
  }

  const base = nextTemplate(state);
  const low = mode === 'low';
  const s = (n: number) => Math.max(1, low ? n - 1 : n);
  const list: [PathId, number, PlannedExercise['role']][] = [];
  const pull = pullPath(state);

  if (template === 'express') {
    list.push(['handstand', 2, 'skill'], [base === 'A' ? 'push' : 'pike', 2, 'strength'], [pull, 2, 'strength'], ['core', 1, 'accessory']);
    notes.push(opts?.martialToday ? 'Martial arts class today: short session so you are fresh for class.' : 'Busy day: express session. Same quality, less volume.');
  } else if (base === 'A') {
    list.push(['handstand', s(3), 'skill'], ['push', s(3), 'strength'], [pull, s(3), 'strength'], ['dip', s(2), 'strength'], ['legs', s(2), 'accessory'], ['core', s(2), 'accessory']);
  } else {
    list.push(['handstand', s(3), 'skill'], ['pike', s(3), 'strength'], [pull, s(3), 'strength'], ['lsit', s(3), 'skill'], ['legs', s(2), 'accessory'], ['core', s(2), 'accessory']);
  }
  if (low) notes.push('Low energy: one set less per exercise. Stop every set with 3+ reps in reserve.');

  const exercises: PlannedExercise[] = [];
  for (const [path, sets, role] of list) {
    if (excluded.has(path)) { skipped.push(PATH_BY_ID[path].name); continue; }
    if (!pathAvailable(state, path)) { skipped.push(`${PATH_BY_ID[path].name} (equipment)`); continue; }
    exercises.push(plan(state, path, sets, mode, role));
  }
  // Fixed accessory on B days.
  if (template !== 'express' && base === 'B' && !excluded.has('core')) {
    exercises.push({
      key: 'plank', pathId: 'fixed', stageIndex: 0, name: 'Plank', metric: 'hold', sets: low ? 1 : 2,
      target: { low: 20, high: 40, text: '20–40s', reason: 'Accessory: stop before shaking breaks your form.' },
      restSec: 45, role: 'accessory', cues: ['Elbows under shoulders', 'Straight line, glutes tight', 'Breathe normally'],
    });
  }
  if (exercises.length === 0) {
    return { template: 'recovery', title: 'Recovery & mobility', subtitle: 'Everything today would aggravate what hurts.', estMinutes: 10, warmup: RECOVERY_ROUTINE, exercises: [], notes, skipped };
  }
  const warmup = template === 'express' ? WARMUP.slice(0, 4) : WARMUP;
  const title = template === 'express' ? 'Express session' : `Workout ${base}`;
  const subtitle = template === 'express' ? 'Short version, ~20 min' : base === 'A' ? 'Handstand · push-ups · rows · dips · legs · core' : 'Handstand · pike push-ups · rows · L-sit · legs · core';
  return { template: template === 'express' ? 'express' : base, title, subtitle, estMinutes: estimateMinutes(warmup, exercises), warmup, exercises, notes, skipped };
}

// ---------- schedule ----------

export function isTrainingDay(state: AppState, date: ISODate): boolean {
  return state.settings.trainingDays.includes(weekday(date));
}

/** Any session logged that day (an assessment counts as that day's training). */
export function workoutOn(state: AppState, date: ISODate): WorkoutLog | undefined {
  return state.workouts.find((w) => w.date === date);
}

export function lastWorkoutDate(state: AppState, before?: ISODate): ISODate | undefined {
  const list = state.workouts.filter((w) => w.template !== 'assessment' && w.template !== 'recovery' && (!before || w.date < before));
  return list.at(-1)?.date;
}

export function workoutsInWeek(state: AppState, date: ISODate): number {
  const ws = startOfWeek(date);
  const we = addDays(ws, 6);
  return state.workouts.filter((w) => w.date >= ws && w.date <= we && (w.template === 'A' || w.template === 'B' || w.template === 'express')).length;
}

/** On a rest day, can the user make up a missed session? Only if yesterday was not a demanding session. */
export function canMakeUp(state: AppState, date: ISODate): boolean {
  if (isTrainingDay(state, date)) return false;
  const last = lastWorkoutDate(state, date);
  const rested = !last || diffDays(date, last) >= 2;
  const ws = startOfWeek(date);
  const scheduledSoFar = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(ws, i)).filter((d) => d < date && isTrainingDay(state, d)).length;
  return rested && workoutsInWeek(state, date) < Math.min(scheduledSoFar, state.settings.trainingDays.length);
}

// ---------- assessment ----------

/** Map a safe beginner assessment onto starting stages. Conservative: when unsure, start lower. */
export function stagesFromAssessment(a: Assessment, rowStation: boolean): Partial<Record<PathId, number>> {
  const out: Partial<Record<PathId, number>> = {};
  out.push = a.pushups >= 8 ? 1 : 0;
  out.pike = 0;
  out.dip = a.supportHoldSec >= 30 ? 1 : 0;
  out.lsit = a.supportHoldSec >= 30 ? 1 : 0;
  out.legs = a.squats >= 20 ? 1 : 0;
  out.core = a.deadBugPerSide >= 10 ? 1 : 0;
  out.row = rowStation ? 2 : 0;
  out.handstand = a.wristComfort === 'fine' && a.plankSec >= 30 ? (a.pikeHoldSec >= 30 ? 2 : 1) : 0;
  return out;
}

export function allPaths() { return PATHS; }

// ---------- progress series for charts ----------

export function bestSeries(state: AppState, path: PathId): { date: ISODate; value: number; stage: number }[] {
  const out: { date: ISODate; value: number; stage: number }[] = [];
  for (const w of state.workouts) {
    for (const ex of w.exercises) {
      if (ex.pathId !== path || !ex.sets.length) continue;
      const best = Math.max(...ex.sets.filter((s) => s.technique !== 'poor').map((s) => s.value), 0);
      if (best > 0) out.push({ date: w.date, value: best, stage: ex.stageIndex });
    }
  }
  return out;
}
