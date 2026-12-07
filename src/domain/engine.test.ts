import { describe, expect, it } from 'vitest';
import { createInitialState } from './defaults';

/** Test fixture: a profile that starts on standard push-ups and falls asleep around 03:00. */
function fixture() {
  const s = createInitialState('2026-12-07', '03:00');
  s.skills.push = { stageIndex: 1, history: [{ date: '2026-12-07', stageIndex: 1 }] };
  return s;
}
import { buildDayPlan, computeMode, summarize } from './tasks';
import { buildWorkout, unlockStatus, targetFor, canMakeUp } from './training';
import { evaluateSleepPlan } from './sleep';
import { comebackStage, gapDays, needsComeback } from './consistency';
import { localCritique } from './critique';
import { validateState } from '../store/persist';
import type { AppState, CheckIn } from './types';

const MON = '2026-12-07';
const TUE = '2026-12-08';

function withCheckin(s: AppState, date: string, c: Partial<CheckIn>) {
  s.days[date] = { date, done: {}, notes: {}, checkin: { bedtime: '01:00', wake: '08:00', sleepHours: 7, freeTime: 'some', energy: 'ok', homework: 'some', pain: [], mode: 'normal', at: '', ...c } };
  s.days[date].checkin!.mode = computeMode(s.days[date].checkin!);
}

describe('day modes', () => {
  it('maps check-ins to modes', () => {
    const base = { sleepHours: 8, energy: 'ok' as const, freeTime: 'some' as const, homework: 'some' as const, pain: [] };
    expect(computeMode(base)).toBe('normal');
    expect(computeMode({ ...base, homework: 'heavy' })).toBe('busy');
    expect(computeMode({ ...base, sleepHours: 5 })).toBe('low');
    expect(computeMode({ ...base, sleepHours: 5, freeTime: 'little' })).toBe('minimum');
    expect(computeMode({ ...base, pain: ['back'] })).toBe('recovery');
  });
});

describe('daily plan', () => {
  it('first training day asks for the assessment', () => {
    const s = fixture();
    const p = buildDayPlan(s, MON);
    expect(p.trainingDay).toBe(true);
    expect(p.tasks.find((t) => t.id === 'workout')?.title).toBe('Initial assessment');
  });

  it('rest day has no workout and stays small', () => {
    const s = fixture();
    const p = buildDayPlan(s, TUE);
    expect(p.trainingDay).toBe(false);
    expect(p.tasks.some((t) => t.id === 'workout')).toBe(false);
    expect(p.minutes.other).toBeLessThanOrEqual(15);
  });

  it('busy day uses an express workout and trims voice', () => {
    const s = fixture();
    s.assessments.push({ date: MON, pushups: 10, plankSec: 30, supportHoldSec: 20, squats: 15, deadBugPerSide: 8, wristComfort: 'fine', pikeHoldSec: 20 });
    s.settings.earlyModules.voice = true;
    s.settings.voiceDays = [3];
    withCheckin(s, '2026-12-09', { homework: 'heavy' });
    const p = buildDayPlan(s, '2026-12-09');
    expect(p.mode).toBe('busy');
    expect(p.workout?.template).toBe('express');
    expect(p.workout!.estMinutes).toBeLessThanOrEqual(25);
    const voice = p.tasks.find((t) => t.id === 'voice');
    expect(voice?.priority).toBe('optional');
  });

  it('normal workout is 30-40 minutes', () => {
    const s = fixture();
    s.assessments.push({ date: MON, pushups: 10, plankSec: 30, supportHoldSec: 20, squats: 15, deadBugPerSide: 8, wristComfort: 'fine', pikeHoldSec: 20 });
    const w = buildWorkout(s, 'normal', []);
    expect(w.estMinutes).toBeGreaterThanOrEqual(25);
    expect(w.estMinutes).toBeLessThanOrEqual(42);
  });

  it('wrist pain removes wrist-loaded exercises', () => {
    const s = fixture();
    const w = buildWorkout(s, 'normal', ['wrists']);
    expect(w.exercises.some((e) => e.pathId === 'handstand' || e.pathId === 'push')).toBe(false);
  });

  it('missed days never add extra work', () => {
    const s = fixture();
    const a = buildDayPlan(s, '2026-12-11');
    expect(a.tasks.filter((t) => t.id === 'workout').length).toBe(1);
  });

  it('summary counts only non-optional tasks', () => {
    const s = fixture();
    const p = buildDayPlan(s, TUE);
    const sum = summarize(p, { date: TUE, done: { 'skin-am': true }, notes: {} });
    expect(sum.done).toBe(1);
    expect(sum.total).toBe(p.tasks.filter((t) => t.priority !== 'optional').length);
  });
});

describe('progression', () => {
  it('requires clean sets in several separate sessions', () => {
    const s = fixture();
    const good = { pathId: 'push', stageIndex: 1, name: 'Push-up', metric: 'reps' as const, restSec: 90, sets: [12, 12, 12].map((v) => ({ value: v, rir: 2, technique: 'clean' as const })) };
    s.workouts.push({ id: 'a', date: '2026-12-09', template: 'A', mode: 'normal', exercises: [good], durationMin: 35, effort: 6 });
    expect(unlockStatus(s, 'push').ready).toBe(false);
    s.workouts.push({ id: 'b', date: '2026-12-11', template: 'B', mode: 'normal', exercises: [good], durationMin: 35, effort: 6 });
    expect(unlockStatus(s, 'push').ready).toBe(true);
  });

  it('poor technique does not count', () => {
    const s = fixture();
    const bad = { pathId: 'push', stageIndex: 1, name: 'Push-up', metric: 'reps' as const, restSec: 90, sets: [12, 12, 12].map((v) => ({ value: v, rir: 2, technique: 'poor' as const })) };
    s.workouts.push({ id: 'a', date: '2026-12-09', template: 'A', mode: 'normal', exercises: [bad], durationMin: 35, effort: 6 });
    s.workouts.push({ id: 'b', date: '2026-12-11', template: 'A', mode: 'normal', exercises: [bad], durationMin: 35, effort: 6 });
    expect(unlockStatus(s, 'push').ready).toBe(false);
  });

  it('targets rise only after reps in reserve', () => {
    const s = fixture();
    s.workouts.push({ id: 'a', date: '2026-12-09', template: 'A', mode: 'normal', durationMin: 35, effort: 6, exercises: [{ pathId: 'push', stageIndex: 1, name: 'Push-up', metric: 'reps', restSec: 90, sets: [8, 8, 8].map((v) => ({ value: v, rir: 3, technique: 'clean' as const })) }] });
    expect(targetFor(s, 'push', 1, 'normal').low).toBe(9);
    s.workouts[0].exercises[0].sets = [8, 8, 8].map((v) => ({ value: v, rir: 0, technique: 'clean' as const }));
    expect(targetFor(s, 'push', 1, 'normal').high).toBeLessThanOrEqual(8);
  });

  it('make-up session only after a rest day', () => {
    const s = fixture();
    s.workouts.push({ id: 'a', date: MON, template: 'A', mode: 'normal', exercises: [], durationMin: 35, effort: 6 });
    // Tuesday right after Monday: not allowed
    expect(canMakeUp(s, TUE)).toBe(false);
  });
});

describe('sleep', () => {
  it('moves bedtime 15 min earlier only after hitting it', () => {
    const s = fixture();
    expect(s.sleep.stepBed).toBe('02:45');
    for (const [d, bed] of [['2026-12-08', '02:50'], ['2026-12-09', '02:40'], ['2026-12-10', '03:30']] as const) withCheckin(s, d, { bedtime: bed });
    const ev = evaluateSleepPlan(s, '2026-12-10');
    expect(ev.changed).toBe(true);
    expect(ev.plan.stepBed).toBe('02:30');
  });
  it('holds when not achieved', () => {
    const s = fixture();
    for (const d of ['2026-12-08', '2026-12-09', '2026-12-10']) withCheckin(s, d, { bedtime: '03:40' });
    expect(evaluateSleepPlan(s, '2026-12-10').changed).toBe(false);
  });
});

describe('comeback', () => {
  it('detects a 3+ day gap and runs staged recovery', () => {
    const s = fixture();
    s.days[MON] = { date: MON, done: { 'skin-am': true }, notes: {} };
    expect(gapDays(s, '2026-12-12')).toBe(4);
    expect(needsComeback(s, '2026-12-12')).toBe(true);
    s.comeback = { active: true, started: '2026-12-12', gapDays: 4, obstacle: 'x' };
    expect(comebackStage(s, '2026-12-12')).toBe(1);
    expect(comebackStage(s, '2026-12-16')).toBe(2);
    expect(comebackStage(s, '2026-12-19')).toBe(0);
    expect(buildDayPlan(s, '2026-12-12').mode).toBe('minimum');
  });
});

describe('critique + persistence', () => {
  it('reports no-data honestly on a fresh profile', () => {
    const r = localCritique(fixture(), MON);
    expect(r.find((x) => x.area === 'training')?.status).toBe('no-data');
  });
  it('validates and rejects bad data', () => {
    expect(validateState({ foo: 1 }).ok).toBe(false);
    const ok = validateState(JSON.parse(JSON.stringify(fixture())));
    expect(ok.ok).toBe(true);
  });
});

describe('privacy: no personal defaults', () => {
  it('a new install is blank and asks for setup', () => {
    const s = createInitialState(MON);
    expect(s.meta.setupDone).toBe(false);
    expect(s.profile.heightCm).toBe(0);
    expect(s.profile.acneAreas).toEqual([]);
    expect(s.profile.dislikedFoods).toEqual([]);
  });
  it('data saved before the setup screen existed counts as set up', () => {
    const old = JSON.parse(JSON.stringify(createInitialState(MON)));
    delete old.meta.setupDone;
    const r = validateState(old);
    expect(r.state?.meta.setupDone).toBe(true);
  });
});
