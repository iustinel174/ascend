import { diffDays, startOfMonth, startOfWeek, addDays, weekday, type ISODate } from '../lib/dates';
import { CHALLENGES } from './content';
import { comebackStage } from './consistency';
import { screensOffTime, windDownTime } from './sleep';
import { buildWorkout, canMakeUp, isTrainingDay, workoutOn, type WorkoutPlan } from './training';
import type { AppState, Category, CheckIn, DayMode, DayRecord, DaySummary, ModuleId, Priority } from './types';

export interface Task {
  id: string;
  title: string;
  detail: string;
  category: Category;
  minutes: number;
  priority: Priority;
  why: string;
  when: 'morning' | 'day' | 'evening';
  route?: string;
  /** Counted in the time budget. External activities (a class) are not. */
  budget: boolean;
}

export interface DayPlan {
  date: ISODate;
  mode: DayMode;
  modeLabel: string;
  comeback: 0 | 1 | 2;
  tasks: Task[];
  trimmed: string[];
  mainMission?: Task;
  workout?: WorkoutPlan;
  trainingDay: boolean;
  makeUpAvailable: boolean;
  banners: string[];
  minutes: { training: number; other: number };
}

// ---------- modules introduced gradually ----------

/** Week (0-based from start) in which each module joins the daily plan. */
export const MODULE_INTRO_WEEK: Record<ModuleId, number> = { posture: 1, voice: 2, confidence: 3, martial: 0 };
export const MODULE_NAMES: Record<ModuleId, string> = { posture: 'Posture', voice: 'Voice', confidence: 'Confidence', martial: 'Martial arts' };

export function moduleActive(state: AppState, id: ModuleId, date: ISODate): boolean {
  if (state.settings.pausedModules[id]) return false;
  if (state.settings.earlyModules[id]) return true;
  const week = Math.floor(diffDays(date, state.profile.startDate) / 7);
  return week >= MODULE_INTRO_WEEK[id];
}

export function moduleStartsOn(state: AppState, id: ModuleId): ISODate {
  return addDays(state.profile.startDate, MODULE_INTRO_WEEK[id] * 7);
}

// ---------- check-in → day mode ----------

export function computeMode(c: Pick<CheckIn, 'sleepHours' | 'energy' | 'freeTime' | 'homework' | 'pain'>): DayMode {
  const tired = c.energy === 'low' || c.sleepHours < 6;
  const busy = c.freeTime === 'little' || c.homework === 'heavy';
  if (c.pain.length >= 2 || c.pain.includes('back')) return 'recovery';
  if (tired && busy) return 'minimum';
  if (busy) return 'busy';
  if (tired) return 'low';
  return 'normal';
}

export const MODE_LABEL: Record<DayMode, string> = {
  normal: 'Normal day',
  busy: 'Busy day',
  low: 'Low-energy day',
  minimum: 'Minimum day',
  recovery: 'Recovery day',
};

export const MODE_EXPLAIN: Record<DayMode, string> = {
  normal: 'Full plan for today.',
  busy: 'Only what matters most. Homework and sleep come first.',
  low: 'Lighter training. Hygiene and sleep stay.',
  minimum: 'The smallest version that still counts. Rest is part of the plan.',
  recovery: 'No strength work today. Gentle mobility only.',
};

// ---------- weekly challenge ----------

export function weekChallenge(state: AppState, date: ISODate) {
  const ws = startOfWeek(date);
  const wc = state.confidence.weekChallenge;
  if (wc && wc.weekStart === ws) return CHALLENGES.find((c) => c.id === wc.challengeId) ?? null;
  // Deterministic default: first challenge at the current level that has not been done most recently.
  const pool = CHALLENGES.filter((c) => c.level === state.confidence.level);
  const doneIds = new Set(state.confidence.entries.filter((e) => e.outcome === 'done').map((e) => e.challengeId));
  return pool.find((c) => !doneIds.has(c.id)) ?? pool[Math.floor(diffDays(ws, state.profile.startDate) / 7) % pool.length] ?? null;
}

export function challengeDoneThisWeek(state: AppState, date: ISODate): boolean {
  const ws = startOfWeek(date);
  return state.confidence.entries.some((e) => e.date >= ws && e.date <= addDays(ws, 6) && e.outcome !== 'skipped');
}

// ---------- the engine ----------

function worse(a: DayMode, b: DayMode): DayMode {
  const order: DayMode[] = ['normal', 'low', 'busy', 'minimum', 'recovery'];
  return order.indexOf(a) >= order.indexOf(b) ? a : b;
}

export function buildDayPlan(state: AppState, date: ISODate): DayPlan {
  const rec: DayRecord | undefined = state.days[date];
  const c = rec?.checkin;
  const cb = comebackStage(state, date);
  let mode: DayMode = c?.mode ?? 'normal';
  if (cb === 1) mode = worse(mode, 'minimum');
  if (cb === 2) mode = worse(mode, 'busy');

  const tasks: Task[] = [];
  const trimmed: string[] = [];
  const banners: string[] = [];
  const wd = weekday(date);
  const reduced = mode === 'busy' || mode === 'minimum';

  // Morning
  tasks.push({ id: 'skin-am', title: 'Morning skincare', detail: 'Cleanser · moisturizer · SPF 30–50', category: 'skin', minutes: 2, priority: 'core', when: 'morning', budget: true, route: '#/life/skin', why: 'Consistency is what clears skin. SPF also stops healing spots from darkening into marks.' });
  tasks.push({ id: 'teeth-am', title: 'Brush teeth', detail: '2 minutes · fluoride toothpaste', category: 'dental', minutes: 2, priority: 'core', when: 'morning', budget: true, route: '#/life/dental', why: 'Removes plaque that builds overnight; plaque and tartar are a common cause of yellow-looking teeth.' });
  tasks.push({ id: 'light', title: 'Morning daylight', detail: 'A few minutes outside or by a bright window', category: 'sleep', minutes: 3, priority: mode === 'minimum' ? 'optional' : 'important', when: 'morning', budget: true, route: '#/life/sleep', why: 'Morning light is the strongest signal for your body clock. It makes falling asleep earlier much easier.' });

  // Training
  const trainingDay = isTrainingDay(state, date) || !!rec?.trainToday;
  const logged = workoutOn(state, date);
  const martialToday = state.settings.martialDays.includes(wd);
  let workout: WorkoutPlan | undefined;
  if (trainingDay) {
    if (!state.assessments.length && !logged) {
      const lowDay = mode !== 'normal' && mode !== 'low';
      tasks.push({ id: 'workout', title: 'Initial assessment', detail: lowDay ? 'Do it on a day with more time · ~20 min' : 'Safe baseline test · ~20 min', category: 'training', minutes: 20, priority: lowDay ? 'optional' : 'core', when: 'day', budget: false, route: '#/train/assessment', why: 'A short, safe test so every exercise starts at the right level. No max-effort grinding.' });
    } else {
      // In comeback mode the workout is the short express version (unless the check-in itself asks for recovery).
      const own = c?.mode ?? 'normal';
      const trainMode: DayMode = cb && (own === 'normal' || own === 'low' || own === 'busy') ? 'busy' : mode;
      workout = buildWorkout(state, trainMode, c?.pain ?? [], { martialToday });
      tasks.push({
        id: 'workout', title: logged ? (logged.template === 'assessment' ? 'Assessment · done' : `${workout.title} · logged`) : workout.title, detail: `${workout.subtitle} · ~${workout.estMinutes} min`,
        category: 'training', minutes: workout.estMinutes, priority: 'core', when: 'day', budget: false, route: '#/train/session',
        why: workout.template === 'recovery' ? 'Recovery keeps the habit alive without risking injury. Showing up matters more than intensity.' : 'Three focused sessions per week build strength and your handstand. Each set ends with 2–3 reps in reserve.',
      });
    }
  }

  // Posture: on rest days (training days include it in the warm-up)
  if (moduleActive(state, 'posture', date)) {
    if (trainingDay && workout && workout.template !== 'recovery') {
      // covered by warm-up
    } else if (mode === 'minimum') {
      trimmed.push('Posture routine');
    } else {
      tasks.push({ id: 'posture', title: 'Posture routine', detail: 'Chin tucks · wall slides · thoracic · chest', category: 'posture', minutes: 6, priority: reduced ? 'optional' : 'important', when: 'day', budget: true, route: '#/routine/posture', why: 'Hours of sitting pull the head forward and round the shoulders. Six minutes of the right drills counteracts it. It will not change your height, but it changes how you carry yourself.' });
    }
  }

  // Voice
  if (moduleActive(state, 'voice', date) && state.settings.voiceDays.includes(wd)) {
    if (mode === 'minimum' || cb) trimmed.push('Voice practice');
    else tasks.push({ id: 'voice', title: 'Voice practice', detail: 'Read aloud · diction · speak freely', category: 'voice', minutes: 5, priority: reduced || mode === 'low' ? 'optional' : 'important', when: 'day', budget: true, route: '#/life/voice', why: 'Clear, steady speech is a skill like any other: short, regular practice beats occasional long sessions.' });
  }

  // Confidence: one real-world challenge per week
  if (moduleActive(state, 'confidence', date) && !challengeDoneThisWeek(state, date)) {
    const ch = weekChallenge(state, date);
    if (ch) {
      if (mode === 'minimum' || cb === 1) trimmed.push('Weekly confidence challenge');
      else tasks.push({ id: 'confidence', title: `Challenge: ${ch.title}`, detail: 'Any day this week', category: 'confidence', minutes: 5, priority: wd >= 4 || wd === 0 ? 'important' : 'optional', when: 'day', budget: true, route: '#/life/confidence', why: 'Confidence is built by doing slightly uncomfortable things and surviving them. One per week, gradually harder.' });
    }
  }

  // Martial arts class (external)
  if (martialToday && moduleActive(state, 'martial', date)) {
    tasks.push({ id: 'martial', title: 'Martial arts class', detail: 'Log what you learned afterwards', category: 'martial', minutes: 60, priority: mode === 'recovery' ? 'optional' : 'important', when: 'day', budget: false, route: '#/life/martial', why: 'Supervised training builds coordination, fitness and calm under pressure.' });
  }

  // Nutrition
  tasks.push({ id: 'nutrition', title: 'Eat 3 meals + snacks', detail: 'Protein food in each meal · water through the day', category: 'nutrition', minutes: 0, priority: 'core', when: 'day', budget: true, route: '#/life/nutrition', why: 'Regular meals are the foundation for energy, growth and getting stronger. No counting needed.' });

  // Evening
  const wind = windDownTime(state.sleep);
  tasks.push({ id: 'winddown', title: `Wind-down at ${wind}`, detail: `Screens away by ${screensOffTime(state.sleep)} · lights out ${state.sleep.stepBed}`, category: 'sleep', minutes: 0, priority: 'core', when: 'evening', budget: true, route: '#/life/sleep', why: 'Sleep is the biggest lever you have: recovery, skin, mood, focus and appetite all depend on it. Bedtime moves earlier in small steps only after you hit it.' });
  tasks.push({ id: 'teeth-pm', title: 'Brush + floss', detail: '2 minutes + floss', category: 'dental', minutes: 3, priority: 'core', when: 'evening', budget: true, route: '#/life/dental', why: 'Night brushing matters most: saliva drops during sleep. Floss cleans the 30% of surfaces a brush misses.' });
  tasks.push({ id: 'skin-pm', title: 'Evening skincare', detail: hasTreatment(state) ? 'Cleanser · treatment · moisturizer' : 'Cleanser · moisturizer', category: 'skin', minutes: 3, priority: 'core', when: 'evening', budget: true, route: '#/life/skin', why: 'Removes sunscreen, oil and sweat from the day. If you use an acne treatment, night is when it goes on.' });

  // Weekly & monthly
  const ws = startOfWeek(date);
  const lastWeekStart = addDays(ws, -7);
  const reviewedThisWeek = state.reviews.weekly.some((r) => r.weekStart === ws);
  const reviewedLastWeek = state.reviews.weekly.some((r) => r.weekStart === lastWeekStart);
  const started = diffDays(date, state.profile.startDate) >= 6;
  if (started && ((wd === 0 && !reviewedThisWeek) || (wd === 1 && !reviewedLastWeek && diffDays(date, state.profile.startDate) >= 7))) {
    tasks.push({ id: 'review-week', title: 'Weekly review', detail: '3 minutes · what worked, what to change', category: 'review', minutes: 3, priority: 'important', when: 'evening', budget: true, route: '#/review/weekly', why: 'The review is how the plan adapts to your real life instead of you forcing yourself into the plan.' });
  }
  if (wd === 0 && !state.skin.observations.some((o) => o.date >= addDays(date, -6))) {
    tasks.push({ id: 'acne-week', title: 'Weekly skin check', detail: 'Better · same · worse, per area', category: 'skin', minutes: 1, priority: 'optional', when: 'evening', budget: true, route: '#/life/skin', why: 'Skin changes slowly. A weekly note shows real trends instead of day-to-day noise.' });
  }
  const monthStart = startOfMonth(date);
  if (diffDays(date, monthStart) < 7 && diffDays(date, state.profile.startDate) >= 0 && !state.photos.some((p) => p.date >= monthStart && p.kind.startsWith('progress'))) {
    tasks.push({ id: 'photo-month', title: 'Monthly progress photo', detail: 'Same spot, same light · private to this device', category: 'grooming', minutes: 2, priority: 'optional', when: 'day', budget: true, route: '#/progress/photos', why: 'Monthly photos show change you cannot see day to day. Once a month only, to avoid obsessive checking.' });
  }
  if (wd === 6 && !state.appointments.some((a) => a.kind === 'dental-checkup' || a.kind === 'dental-cleaning')) {
    tasks.push({ id: 'dental-book', title: 'Ask a parent to book a dental check-up', detail: 'Then add it in Dental', category: 'dental', minutes: 2, priority: 'optional', when: 'day', budget: true, route: '#/life/dental', why: 'A dentist can tell if the yellow tone is removable deposits or natural shade, and a cleaning often helps a lot.' });
  }

  // Banners
  if (c && c.sleepHours < 6) banners.push(`You slept ${c.sleepHours}h. Tonight, sleep beats everything optional.`);
  if (c?.homework === 'heavy') banners.push('Heavy homework: ASCEND trimmed today. Homework first.');
  if (cb === 1) banners.push('Comeback mode: just the essentials for a few days.');
  if (cb === 2) banners.push('Comeback mode: building back up. Reduced plan this week.');

  const mainMission = pickMain(tasks, rec);
  const minutes = {
    training: tasks.filter((t) => t.category === 'training').reduce((a, t) => a + t.minutes, 0),
    other: tasks.filter((t) => t.budget && t.priority !== 'optional').reduce((a, t) => a + t.minutes, 0),
  };
  return {
    date, mode, modeLabel: MODE_LABEL[mode], comeback: cb, tasks, trimmed, mainMission, workout, trainingDay,
    makeUpAvailable: !trainingDay && canMakeUp(state, date), banners, minutes,
  };
}

function hasTreatment(state: AppState) {
  return state.skin.products.some((p) => p.active && p.kind === 'treatment');
}

function pickMain(tasks: Task[], rec?: DayRecord): Task | undefined {
  const open = tasks.filter((t) => !rec?.done[t.id]);
  return open.find((t) => t.id === 'workout') ?? open.find((t) => t.id === 'review-week') ?? open.find((t) => t.priority === 'important' && t.category !== 'sleep') ?? open.find((t) => t.id === 'winddown') ?? open[0];
}

export function isDone(rec: DayRecord | undefined, t: Task): boolean {
  if (!rec) return false;
  if (rec.done[t.id]) return true;
  if (t.id === 'nutrition' && (rec.nutrition?.meals ?? 0) >= 3) return true;
  return false;
}

export function summarize(plan: DayPlan, rec: DayRecord | undefined): DaySummary {
  const counted = plan.tasks.filter((t) => t.priority !== 'optional');
  const core = plan.tasks.filter((t) => t.priority === 'core');
  return {
    coreTotal: core.length,
    coreDone: core.filter((t) => isDone(rec, t)).length,
    total: counted.length,
    done: counted.filter((t) => isDone(rec, t)).length,
    minutesPlanned: plan.minutes.training + plan.minutes.other,
  };
}

export function completionPct(plan: DayPlan, rec: DayRecord | undefined): number {
  const s = summarize(plan, rec);
  return s.total ? Math.round((s.done / s.total) * 100) : 0;
}

export function remainingMinutes(plan: DayPlan, rec: DayRecord | undefined): number {
  return plan.tasks.filter((t) => t.priority !== 'optional' && !isDone(rec, t) && (t.budget || t.category === 'training')).reduce((a, t) => a + t.minutes, 0);
}

