import { today, type ISODate } from '../lib/dates';
import { initialSleepPlan } from './sleep';
import type { AppState } from './types';

/**
 * A blank starting state. No personal details live in the code: the first-launch setup screen
 * asks for them and they are stored only on the device.
 */
export function createInitialState(start: ISODate = today(), baselineBed = '23:30'): AppState {
  return {
    schema: 1,
    profile: {
      name: '',
      age: 0,
      heightCm: 0,
      weightKg: 0,
      startDate: start,
      glasses: false,
      acneAreas: [],
      dislikedFoods: [],
      notes: '',
    },
    settings: {
      trainingDays: [1, 3, 5],
      schoolDays: [1, 2, 3, 4, 5],
      wakeTarget: '07:00',
      sleepGoalHours: 9,
      martialDays: [],
      equipment: { parallettes: true, dipBars: true, pullupBar: false, bands: false, stableRowStation: false },
      earlyModules: {},
      pausedModules: {},
      voiceDays: [2, 4, 6],
    },
    phase: 1,
    phaseHistory: [{ phase: 1, date: start }],
    days: {},
    workouts: [],
    // Everything starts at stage 0 until the initial assessment sets the real starting levels.
    skills: {
      handstand: { stageIndex: 0, history: [{ date: start, stageIndex: 0 }] },
      lsit: { stageIndex: 0, history: [{ date: start, stageIndex: 0 }] },
      push: { stageIndex: 0, history: [{ date: start, stageIndex: 0 }] },
      pike: { stageIndex: 0, history: [{ date: start, stageIndex: 0 }] },
      dip: { stageIndex: 0, history: [{ date: start, stageIndex: 0 }] },
      row: { stageIndex: 0, history: [{ date: start, stageIndex: 0 }] },
      vpull: { stageIndex: 0, history: [{ date: start, stageIndex: 0 }] },
      legs: { stageIndex: 0, history: [{ date: start, stageIndex: 0 }] },
      core: { stageIndex: 0, history: [{ date: start, stageIndex: 0 }] },
    },
    assessments: [],
    sleep: initialSleepPlan(baselineBed, start),
    skin: { products: [], observations: [] },
    appointments: [],
    voice: { sessions: [], recordings: [] },
    confidence: { level: 1, entries: [] },
    martial: { gyms: [], sessions: [] },
    grooming: { haircuts: [], framesNotes: '', styleNotes: '', wardrobe: {}, checks: [] },
    photos: [],
    reviews: { weekly: [], monthly: [] },
    comeback: null,
    postureLog: [],
    meta: { created: new Date().toISOString(), lastOpened: start, setupDone: false },
  };
}
