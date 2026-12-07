// Critique: structured, honest feedback per area.
// The built-in provider is a LOCAL RULES ENGINE over your logged data. It is not AI and it does not
// look at photos. An AI provider can be plugged in later through the CritiqueProvider interface.
import { addDays, diffDays, rangeDays, type ISODate } from '../lib/dates';
import { APPEARANCE_QUESTIONS } from './content';
import { daysShowedUp } from './consistency';
import { PATH_BY_ID, type PathId } from './skillPaths';
import { sleepStats, goalBedtime } from './sleep';
import { unlockStatus } from './training';
import type { AppState } from './types';
import { toSleepClock } from '../lib/dates';

export type AreaId = 'training' | 'posture' | 'grooming' | 'skincare' | 'dental' | 'style' | 'communication' | 'confidence' | 'sleep' | 'overall';

export interface AreaReport {
  area: AreaId;
  title: string;
  status: 'strong' | 'steady' | 'needs-work' | 'no-data';
  going: string[];
  improve: string[];
  holdingBack: string;
  nextAction: string;
  measure: string;
  basis: string; // what data the report is based on
  flags?: string[]; // professional-advice flags
}

export interface CritiqueInput { state: AppState; today: ISODate; windowDays: number }

export interface CritiqueProvider {
  id: string;
  label: string;
  isAI: boolean;
  analyze(input: CritiqueInput): Promise<AreaReport[]>;
}

/** Placeholder describing how an AI provider would be wired in. Not connected — never pretends to analyze. */
export const AI_PROVIDER_INFO = {
  connected: false,
  note: 'No AI provider is connected. All feedback comes from the local rules engine using your own logs. Photo analysis needs an AI provider and is not performed.',
};

// ---------- helpers ----------

function plannedRate(s: AppState, from: ISODate, to: ISODate, ids: string[]) {
  let done = 0, total = 0;
  for (const d of rangeDays(from, to)) {
    const rec = s.days[d];
    if (!rec?.planned) continue;
    for (const id of ids) {
      if (!rec.planned.includes(id)) continue;
      total++;
      if (rec.done[id]) done++;
    }
  }
  return { done, total, pct: total ? Math.round((done / total) * 100) : null as number | null };
}

function lastCheck(s: AppState) {
  return s.grooming.checks.at(-1);
}

function statusFrom(pct: number | null, strong = 80, steady = 55): AreaReport['status'] {
  if (pct === null) return 'no-data';
  return pct >= strong ? 'strong' : pct >= steady ? 'steady' : 'needs-work';
}

// ---------- areas ----------

function training(s: AppState, t: ISODate, n: number): AreaReport {
  const from = addDays(t, -(n - 1));
  const ws = s.workouts.filter((w) => w.date >= from && w.date <= t && w.template !== 'assessment');
  const scheduled = rangeDays(from, t).filter((d) => s.settings.trainingDays.includes(new Date(d + 'T12:00').getDay())).length;
  const pct = scheduled ? Math.min(100, Math.round((ws.length / scheduled) * 100)) : null;
  const sets = ws.flatMap((w) => w.exercises.flatMap((e) => e.sets));
  const nearFail = sets.filter((x) => x.rir === 0).length;
  const poor = sets.filter((x) => x.technique === 'poor').length;
  const ready = (Object.keys(PATH_BY_ID) as PathId[]).filter((p) => unlockStatus(s, p).ready && !unlockStatus(s, p).isLast);
  const going: string[] = [], improve: string[] = [];
  if (!ws.length) {
    return { area: 'training', title: 'Physical training', status: 'no-data', going: [], improve: ['No workouts logged in this period.'], holdingBack: s.assessments.length ? 'Getting the first sessions done.' : 'The initial assessment has not been done yet.', nextAction: s.assessments.length ? 'Do the next scheduled workout, even the express version.' : 'Do the 20-minute initial assessment on your next training day.', measure: 'Workouts logged per week (target: 3).', basis: `Last ${n} days` };
  }
  going.push(`${ws.length} of ${scheduled} scheduled sessions done (${pct}%).`);
  if (sets.length && nearFail / sets.length < 0.15) going.push('Most sets stopped with reps in reserve — that is the right intensity.');
  if (ready.length) going.push(`Ready to advance: ${ready.map((p) => PATH_BY_ID[p].name).join(', ')}.`);
  if (pct !== null && pct < 70) improve.push('Attendance is below 70%. Use the express session on busy days instead of skipping.');
  if (sets.length && nearFail / sets.length >= 0.15) improve.push(`${nearFail} sets went to failure (0 in reserve). That slows recovery and progress.`);
  if (poor) improve.push(`${poor} sets were logged with poor technique. Drop a level or reduce reps until clean.`);
  if (!improve.length) improve.push('Keep logging technique honestly so stage advances stay earned.');
  return {
    area: 'training', title: 'Physical training', status: statusFrom(pct),
    going, improve,
    holdingBack: pct !== null && pct < 70 ? 'Missed sessions, not the program itself.' : nearFail ? 'Training too close to failure on some sets.' : 'Nothing major. Progress now comes from patience.',
    nextAction: ready.length ? `Open ${PATH_BY_ID[ready[0]].name} and confirm the technique checklist to advance.` : pct !== null && pct < 70 ? 'Schedule your sessions on the days you have the most free time (Settings).' : 'Keep the same three days and add a rep only when last session had 2+ in reserve.',
    measure: 'Sessions per week, and best clean set per exercise in Progress.',
    basis: `${ws.length} workouts, ${sets.length} sets, last ${n} days`,
  };
}

function posture(s: AppState, t: ISODate, n: number): AreaReport {
  const from = addDays(t, -(n - 1));
  const r = plannedRate(s, from, t, ['posture']);
  const logs = s.postureLog.filter((p) => p.date >= from);
  const pain = logs.filter((p) => p.comfort === 'pain').length;
  const tension = logs.filter((p) => p.comfort === 'tension').length;
  const check = lastCheck(s)?.answers['stance'];
  if (r.total === 0 && !logs.length) {
    return { area: 'posture', title: 'Posture', status: 'no-data', going: [], improve: ['No posture routines planned or logged yet (it joins in week 2, or start it early in Life → Posture).'], holdingBack: 'Not started yet.', nextAction: 'Do the 6-minute posture routine once to learn the drills.', measure: 'Routines per week and how comfortable they feel.', basis: `Last ${n} days` };
  }
  const going: string[] = [], improve: string[] = [];
  if (r.pct !== null) (r.pct >= 70 ? going : improve).push(`Posture routine done ${r.done}/${r.total} planned times (${r.pct}%).`);
  going.push('Warm-ups on training days include chin tucks and wall slides, so training days count too.');
  if (check === 'yes') going.push('Your last self-check: ears roughly above shoulders in a side photo.');
  if (check === 'no' || check === 'partly') improve.push('Last self-check: head sits forward of the shoulders in a side view.');
  if (pain) improve.push(`${pain} sessions felt painful. Skip painful drills and mention it to a parent/doctor if it continues.`);
  if (tension) improve.push(`${tension} sessions had tension: move slower and stay in comfortable range.`);
  return {
    area: 'posture', title: 'Posture', status: pain ? 'needs-work' : statusFrom(r.pct, 75, 50), going, improve,
    holdingBack: 'Sitting for long periods (school, desk, phone) between sessions.',
    nextAction: 'Every time you sit down to study, do 5 chin tucks first. Tie it to an existing habit.',
    measure: 'Routine consistency and comfort (good / tension / pain). Not a posture score.',
    basis: `${logs.length} routines logged, last ${n} days`,
    flags: pain >= 2 ? ['Pain during gentle mobility work is worth checking with a doctor or physio.'] : undefined,
  };
}

function skincare(s: AppState, t: ISODate, n: number): AreaReport {
  const from = addDays(t, -(n - 1));
  const am = plannedRate(s, from, t, ['skin-am']);
  const pm = plannedRate(s, from, t, ['skin-pm']);
  const total = am.total + pm.total;
  const pct = total ? Math.round(((am.done + pm.done) / total) * 100) : null;
  const obs = s.skin.observations.slice(-4);
  const latest = obs.at(-1);
  const flags: string[] = [];
  if (latest?.painful) flags.push('Painful acne: worth seeing a doctor or dermatologist. Effective treatments exist.');
  if (latest?.marks) flags.push('Acne leaving marks or scars: see a dermatologist early; marks are easier to prevent than treat.');
  const worseCount = obs.filter((o) => Object.values(o.areas).includes('worse')).length;
  if (worseCount >= 3) flags.push('Worse for 3 checks in a row: discuss with a pharmacist or dermatologist rather than adding products yourself.');
  if (latest && (latest.irritation === 'moderate' || latest.irritation === 'severe')) flags.push('Moderate/severe irritation: pause the treatment product and ask a pharmacist.');
  const going: string[] = [], improve: string[] = [];
  if (pct === null) return { area: 'skincare', title: 'Skincare', status: 'no-data', going: [], improve: ['No skincare data yet.'], holdingBack: 'Not tracked yet.', nextAction: 'Add your products in Life → Skin, then tick morning and evening skincare daily.', measure: 'Routine completion % and weekly better/same/worse notes.', basis: `Last ${n} days`, flags };
  (pct >= 80 ? going : improve).push(`Routine done ${am.done + pm.done}/${total} times (${pct}%). Morning ${am.pct ?? 0}%, evening ${pm.pct ?? 0}%.`);
  if (am.pct !== null && pm.pct !== null && Math.abs(am.pct - pm.pct) >= 20) improve.push(`${am.pct < pm.pct ? 'Morning' : 'Evening'} routine is the weak one.`);
  if (!s.skin.products.some((p) => p.kind === 'spf' && p.active)) improve.push('No SPF product saved. Daily SPF 30–50 protects healing spots from turning into dark marks.');
  if (!s.skin.products.length) improve.push('No products saved, so changes cannot be linked to what you use.');
  if (latest) going.push(`Latest weekly check (${latest.date}): ${Object.entries(latest.areas).map(([a, v]) => `${a} ${v}`).join(', ')}.`);
  else improve.push('No weekly skin checks yet. Do one on Sunday.');
  const newest = s.skin.products.filter((p) => p.active).map((p) => diffDays(t, p.started)).sort((a, b) => a - b)[0];
  if (newest !== undefined && newest < 56) going.push(`Newest product started ${newest} days ago; judge it after ~8–12 weeks.`);
  return {
    area: 'skincare', title: 'Skincare', status: flags.length ? 'needs-work' : statusFrom(pct), going, improve,
    holdingBack: pct < 70 ? 'Skipped routines. Consistency matters more than products.' : 'Time: skin needs 8–12 weeks per change to judge.',
    nextAction: pct < 70 ? 'Put cleanser and moisturizer next to your toothbrush so they happen together.' : 'Keep the same products; avoid adding new ones for at least 8 weeks.',
    measure: 'Routine completion and weekly per-area trend. Monthly photo in the same light.',
    basis: `${total} planned routines, ${obs.length} recent skin checks`, flags: flags.length ? flags : undefined,
  };
}

function dental(s: AppState, t: ISODate, n: number): AreaReport {
  const from = addDays(t, -(n - 1));
  const am = plannedRate(s, from, t, ['teeth-am']);
  const pm = plannedRate(s, from, t, ['teeth-pm']);
  const total = am.total + pm.total;
  const pct = total ? Math.round(((am.done + pm.done) / total) * 100) : null;
  const appt = s.appointments.filter((a) => a.kind.startsWith('dental')).sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = appt.find((a) => !a.done && a.date >= t);
  const lastDone = appt.filter((a) => a.done).at(-1);
  const going: string[] = [], improve: string[] = [];
  if (pct !== null) (pct >= 85 ? going : improve).push(`Brushing done ${am.done + pm.done}/${total} times (${pct}%). Night routine (with floss): ${pm.pct ?? 0}%.`);
  if (upcoming) going.push(`Dental appointment booked for ${upcoming.date}.`);
  else if (lastDone) going.push(`Last dental visit: ${lastDone.date}.`);
  else improve.push('No dental check-up recorded. A dentist can tell if the yellow tone is deposits (removable) or natural shade.');
  return {
    area: 'dental', title: 'Dental hygiene', status: pct === null ? 'no-data' : !upcoming && !lastDone ? (pct >= 85 ? 'steady' : 'needs-work') : statusFrom(pct, 85, 65),
    going, improve: improve.length ? improve : ['Nothing major. Keep flossing daily.'],
    holdingBack: !upcoming && !lastDone ? 'Not knowing the cause of the yellow tone.' : pct !== null && pct < 85 ? 'Missed evening brushing/flossing.' : 'Nothing major.',
    nextAction: !upcoming && !lastDone ? 'Ask a parent to book a dental check-up and cleaning, then add it in Life → Dental.' : 'Keep floss next to your toothbrush so it is never skipped.',
    measure: 'Brushing and flossing completion; dentist feedback at check-ups.',
    basis: `${total} planned brushings, ${appt.length} appointments recorded`,
  };
}

function sleep(s: AppState, t: ISODate, n: number): AreaReport {
  const from = addDays(t, -(n - 1));
  const st = sleepStats(s, from, t);
  const prev = sleepStats(s, addDays(from, -n), addDays(from, -1));
  if (!st.nightsLogged) return { area: 'sleep', title: 'Sleep', status: 'no-data', going: [], improve: ['No nights logged yet. The daily check-in records your sleep.'], holdingBack: 'No data.', nextAction: 'Do the 1-minute check-in each morning.', measure: 'Average hours, average bedtime, and wake-time consistency.', basis: `Last ${n} days` };
  const going: string[] = [], improve: string[] = [];
  const hours = st.avgHours ?? 0;
  (hours >= 8 ? going : improve).push(`Average sleep: ${hours} h (teen target 8–10 h).`);
  going.push(`Bedtime target hit on ${st.onTarget}/${st.nightsLogged} logged nights.`);
  if (prev.avgBedtime && st.avgBedtime) {
    const delta = toSleepClock(prev.avgBedtime) - toSleepClock(st.avgBedtime);
    if (delta >= 10) going.push(`Average bedtime moved ${delta} min earlier than the previous period.`);
    else if (delta <= -10) improve.push(`Average bedtime moved ${-delta} min later than the previous period.`);
  }
  if ((st.wakeSpreadMin ?? 0) > 120) improve.push(`Wake time varies by ${Math.round((st.wakeSpreadMin ?? 0) / 60 * 10) / 10} h. A steady wake time makes the earlier bedtime easier.`);
  const stepGap = toSleepClock(s.sleep.stepBed) - toSleepClock(goalBedtime(s));
  return {
    area: 'sleep', title: 'Sleep', status: hours >= 8 ? 'strong' : hours >= 7 ? 'steady' : 'needs-work', going, improve: improve.length ? improve : ['Keep the wind-down routine.'],
    holdingBack: (st.wakeSpreadMin ?? 0) > 120 ? 'Irregular wake times, especially weekends.' : hours < 7.5 ? 'Late bedtime (screens late at night are the usual cause).' : 'Nothing major.',
    nextAction: st.onTarget / st.nightsLogged < 0.6 ? `Phone out of reach at ${s.sleep.stepBed ? 'wind-down time' : 'night'}. Hit the current step (${s.sleep.stepBed}) before worrying about the final goal.` : stepGap > 0 ? `You are ${Math.ceil(stepGap / 15)} small steps from the goal bedtime. Keep hitting the current step.` : 'Hold this schedule, including weekends.',
    measure: 'Average hours, bedtime trend and wake-time spread in Progress.',
    basis: `${st.nightsLogged} nights logged`,
  };
}

function communication(s: AppState, t: ISODate, n: number): AreaReport {
  const from = addDays(t, -(n - 1));
  const sessions = s.voice.sessions.filter((v) => v.date >= from);
  const r = plannedRate(s, from, t, ['voice']);
  const recs = s.voice.recordings.length;
  if (!sessions.length && r.total === 0) return { area: 'communication', title: 'Voice & communication', status: 'no-data', going: [], improve: ['No voice practice yet (it joins in week 3, or start early in Life → Voice).'], holdingBack: 'Not started.', nextAction: 'Record one 60-second baseline: read a passage aloud. It is private and only for comparison later.', measure: 'Sessions per week and a monthly recording comparison.', basis: `Last ${n} days` };
  const going: string[] = [], improve: string[] = [];
  going.push(`${sessions.length} voice sessions in the last ${n} days.`);
  if (r.pct !== null && r.pct < 60) improve.push(`Only ${r.done}/${r.total} planned sessions done.`);
  const rated = sessions.filter((v) => v.selfRating);
  if (rated.length >= 2) {
    const first = rated[0].selfRating!, last = rated.at(-1)!.selfRating!;
    if (last.clarity > first.clarity) going.push('Your clarity self-rating went up.');
    if (last.pace < first.pace) improve.push('Pace self-rating went down: slow down and pause between sentences.');
  }
  if (recs < 1) improve.push('No recordings yet. Without a baseline, progress is hard to hear.');
  return {
    area: 'communication', title: 'Voice & communication', status: statusFrom(r.pct, 75, 50), going, improve: improve.length ? improve : ['Keep the same short routine.'],
    holdingBack: recs < 1 ? 'No baseline recording to compare against.' : 'Few chances to speak in real conversations — combine with confidence challenges.',
    nextAction: recs < 1 ? 'Record a 60-second reading today.' : 'Re-record the same passage monthly and compare pace, clarity and filler words.',
    measure: 'Sessions/week, monthly recording comparison, fewer "um"s per minute.',
    basis: `${sessions.length} sessions, ${recs} recordings`,
  };
}

function confidence(s: AppState, t: ISODate, n: number): AreaReport {
  const from = addDays(t, -Math.max(n, 28));
  const e = s.confidence.entries.filter((x) => x.date >= from);
  if (!e.length) return { area: 'confidence', title: 'Confidence & social', status: 'no-data', going: [], improve: ['No challenges logged yet (they join in week 4, or start early).'], holdingBack: 'Not started.', nextAction: 'Pick this week\'s Level 1 challenge in Life → Confidence.', measure: 'Challenges completed and nervousness before vs after.', basis: 'Last 4 weeks' };
  const done = e.filter((x) => x.outcome === 'done');
  const avgDrop = done.length ? Math.round((done.reduce((a, x) => a + (x.before - x.after), 0) / done.length) * 10) / 10 : 0;
  const going: string[] = [`${done.length} challenges completed in the last 4 weeks (level ${s.confidence.level}).`];
  const improve: string[] = [];
  if (avgDrop > 0) going.push(`On average your nervousness dropped by ${avgDrop} points after doing it — the fear is bigger than the event.`);
  const skipped = e.filter((x) => x.outcome === 'skipped').length;
  if (skipped >= 2) improve.push(`${skipped} challenges skipped. Try an easier one from the same level rather than skipping.`);
  if (done.length >= 3 && avgDrop >= 1) improve.push('You may be ready for the next level.');
  return {
    area: 'confidence', title: 'Confidence & social', status: done.length >= 3 ? 'strong' : done.length >= 1 ? 'steady' : 'needs-work', going, improve: improve.length ? improve : ['Keep one challenge per week.'],
    holdingBack: skipped >= 2 ? 'Challenges that feel too big right now.' : 'Not much — the key is doing them regularly.',
    nextAction: 'Do this week\'s challenge early in the week so it does not pile up.',
    measure: 'Challenges/week and nervousness before vs after.',
    basis: `${e.length} entries, last 4 weeks`,
  };
}

function appearanceArea(s: AppState, area: 'grooming' | 'style', t: ISODate): AreaReport {
  const check = lastCheck(s);
  const qs = APPEARANCE_QUESTIONS.filter((q) => q.area === area);
  const title = area === 'grooming' ? 'Grooming' : 'Clothing & style';
  if (!check) return { area, title, status: 'no-data', going: [], improve: ['No appearance self-check yet.'], holdingBack: 'No data.', nextAction: 'Do the 2-minute appearance self-check in Critique.', measure: 'Monthly self-check answers.', basis: 'Self-check' };
  const yes = qs.filter((q) => check.answers[q.id] === 'yes');
  const not = qs.filter((q) => check.answers[q.id] && check.answers[q.id] !== 'yes');
  const going = yes.map((q) => q.q.replace(/\?$/, '') + ' — yes.');
  const improve = not.map((q) => q.fix);
  const extra: string[] = [];
  if (area === 'grooming') {
    if (s.grooming.lastHaircut && diffDays(t, s.grooming.lastHaircut) > 49) extra.push(`Last haircut was ${diffDays(t, s.grooming.lastHaircut)} days ago.`);
    if (!s.grooming.haircuts.length) extra.push('No haircut ideas saved yet: save 2–3 reference photos to show a barber.');
  } else {
    const owned = Object.values(s.grooming.wardrobe).filter(Boolean).length;
    extra.push(`Wardrobe basics: ${owned}/8 checked.`);
  }
  const ratio = yes.length / Math.max(1, qs.length);
  return {
    area, title, status: ratio >= 0.8 ? 'strong' : ratio >= 0.5 ? 'steady' : 'needs-work', going, improve: [...improve, ...extra].length ? [...improve, ...extra] : ['Nothing major.'],
    holdingBack: not[0] ? not[0].q.replace(/\?$/, '').replace(/^(Do|Are|Is|Has|In a side photo, are) /i, '') : 'Nothing major.',
    nextAction: not[0]?.fix ?? (area === 'grooming' ? 'Keep a 4–6 week haircut rhythm.' : 'Replace one ill-fitting basic with a well-fitting one in your palette.'),
    measure: 'Monthly self-check: more "yes" answers over time.',
    basis: `Self-check from ${check.date}`,
  };
}

function overall(s: AppState, t: ISODate, n: number): AreaReport {
  const from = addDays(t, -(n - 1));
  const shown = daysShowedUp(s, from, t);
  const prevShown = daysShowedUp(s, addDays(from, -n), addDays(from, -1));
  const daysAvailable = Math.min(n, diffDays(t, s.profile.startDate) + 1);
  const ratio = daysAvailable ? shown / daysAvailable : 0;
  const going: string[] = [`Showed up on ${shown} of the last ${daysAvailable} days.`];
  const improve: string[] = [];
  if (prevShown && shown > prevShown) going.push(`Up from ${prevShown} days in the period before.`);
  if (prevShown && shown < prevShown) improve.push(`Down from ${prevShown} days in the period before.`);
  if (s.reviews.weekly.length === 0 && diffDays(t, s.profile.startDate) >= 7) improve.push('No weekly review yet. It is how the plan adjusts to your life.');
  if (ratio < 0.5) improve.push('Fewer than half the days had any activity. Use busy/minimum mode instead of skipping completely.');
  return {
    area: 'overall', title: 'Overall habits', status: ratio >= 0.8 ? 'strong' : ratio >= 0.55 ? 'steady' : daysAvailable ? 'needs-work' : 'no-data', going, improve: improve.length ? improve : ['Keep the plan the same size. Do not add more yet.'],
    holdingBack: ratio < 0.55 ? 'All-or-nothing days. A 5-minute minimum day still counts.' : 'Nothing major.',
    nextAction: ratio < 0.55 ? 'Tomorrow, aim only for the minimum version: hygiene + check-in.' : 'Do the weekly review on Sunday and keep the same workload.',
    measure: 'Days showed up per week (consistency, not perfection).',
    basis: `Last ${n} days`,
  };
}

/** Runs every area synchronously (the local engine needs no network). */
export function localCritique(s: AppState, t: ISODate, windowDays = 14): AreaReport[] {
  // Never look at days before the start date, so a new user is not judged on days that did not exist.
  const n = Math.max(1, Math.min(windowDays, diffDays(t, s.profile.startDate) + 1));
  const reports = [
    overall(s, t, n), training(s, t, n), sleep(s, t, n), skincare(s, t, n), dental(s, t, n), posture(s, t, n),
    communication(s, t, n), confidence(s, t, n), appearanceArea(s, 'grooming', t), appearanceArea(s, 'style', t),
  ];
  if (n < 7) {
    for (const r of reports) {
      if (r.status === 'strong') r.status = 'steady';
      if (r.status !== 'no-data') r.improve = [...r.improve, `Only ${n} day${n === 1 ? '' : 's'} of data so far — this gets more reliable after a week or two.`];
    }
  }
  return reports;
}

export const LocalRulesProvider: CritiqueProvider = {
  id: 'local-rules',
  label: 'Local rules engine',
  isAI: false,
  async analyze({ state, today, windowDays }) {
    return localCritique(state, today, windowDays);
  },
};
