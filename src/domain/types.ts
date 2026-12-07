import type { ISODate } from '../lib/dates';

export type Category =
  | 'training' | 'skin' | 'dental' | 'sleep' | 'posture' | 'voice'
  | 'confidence' | 'nutrition' | 'martial' | 'grooming' | 'review';

export type Priority = 'core' | 'important' | 'optional';
export type DayMode = 'normal' | 'busy' | 'low' | 'minimum' | 'recovery';
export type PainArea = 'wrists' | 'shoulders' | 'elbows' | 'back' | 'knees' | 'other';
export type Level3 = 'low' | 'ok' | 'high';

/** Modules that are introduced gradually (anti-quit: start small). */
export type ModuleId = 'posture' | 'voice' | 'confidence' | 'martial';

export interface Profile {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  startDate: ISODate;
  glasses: boolean;
  acneAreas: string[];
  dislikedFoods: string[];
  notes: string;
}

export interface Settings {
  /** Weekdays (0=Sun) for structured workouts. */
  trainingDays: number[];
  /** Weekdays with school. Used for the wake-time anchor. */
  schoolDays: number[];
  wakeTarget: string; // "HH:MM" on school days
  sleepGoalHours: number; // 8–10
  martialDays: number[];
  equipment: { parallettes: boolean; dipBars: boolean; pullupBar: boolean; bands: boolean; stableRowStation: boolean };
  /** Start a module before its scheduled introduction week. */
  earlyModules: Partial<Record<ModuleId, boolean>>;
  /** Modules the user paused on purpose (e.g. during exams or comeback). */
  pausedModules: Partial<Record<ModuleId, boolean>>;
  voiceDays: number[];
}

export interface CheckIn {
  bedtime: string;
  wake: string;
  sleepHours: number;
  freeTime: 'little' | 'some' | 'plenty';
  energy: Level3;
  homework: 'none' | 'some' | 'heavy';
  pain: PainArea[];
  painNote?: string;
  mode: DayMode;
  at: string;
}

export interface DaySummary {
  coreTotal: number;
  coreDone: number;
  total: number;
  done: number;
  minutesPlanned: number;
}

export interface DayRecord {
  date: ISODate;
  checkin?: CheckIn;
  done: Record<string, boolean>;
  notes: Record<string, string>;
  nutrition?: { meals: number; snacks: number; water: number };
  summary?: DaySummary;
  /** Task ids that were planned (non-optional) the last time the plan was computed. */
  planned?: string[];
  /** User chose to do a missed workout on a rest day. */
  trainToday?: boolean;
}

export interface SetLog {
  value: number; // reps or seconds
  rir: number; // reps in reserve: 0..4 (4 = 4+)
  technique: 'clean' | 'ok' | 'poor';
}

export interface ExerciseLog {
  pathId: string;
  stageIndex: number;
  name: string;
  metric: 'reps' | 'hold';
  sets: SetLog[];
  restSec: number;
  note?: string;
}

export interface WorkoutLog {
  id: string;
  date: ISODate;
  template: 'A' | 'B' | 'express' | 'recovery' | 'assessment';
  mode: DayMode;
  exercises: ExerciseLog[];
  durationMin: number;
  effort: number; // session RPE 1–10
  note?: string;
}

export interface SkillProgress {
  stageIndex: number;
  history: { date: ISODate; stageIndex: number }[];
}

export interface Assessment {
  date: ISODate;
  pushups: number;
  plankSec: number;
  supportHoldSec: number;
  squats: number;
  deadBugPerSide: number;
  wristComfort: 'fine' | 'stiff' | 'painful';
  pikeHoldSec: number;
}

export interface SleepPlan {
  baselineBed: string; // "HH:MM"
  stepBed: string; // tonight's lights-out target
  lastAdjusted: ISODate;
  held?: boolean; // user asked to hold the current step
}

export interface SkinProduct {
  id: string;
  name: string;
  kind: 'cleanser' | 'moisturizer' | 'spf' | 'treatment' | 'other';
  when: 'am' | 'pm' | 'both';
  started: ISODate;
  advisedBy?: 'pharmacist' | 'dermatologist' | 'doctor' | 'self';
  active: boolean;
  note?: string;
}

export type AreaTrend = 'better' | 'same' | 'worse';
export interface AcneObservation {
  id: string;
  date: ISODate;
  areas: Record<string, AreaTrend>;
  painful: boolean;
  marks: boolean;
  irritation: 'none' | 'mild' | 'moderate' | 'severe';
  note?: string;
}

export interface Appointment {
  id: string;
  date: ISODate;
  kind: 'dental-checkup' | 'dental-cleaning' | 'dermatologist' | 'pediatrician' | 'optician' | 'barber' | 'other';
  done: boolean;
  note?: string;
}

export interface VoiceSession { id: string; date: ISODate; minutes: number; passageId: string; recordingId?: string; selfRating?: { clarity: number; pace: number }; note?: string }

export interface ConfidenceEntry {
  id: string;
  date: ISODate;
  challengeId: string;
  level: number;
  before: number; // nervousness 1–5
  after: number;
  outcome: 'done' | 'partial' | 'skipped';
  reflection?: string;
}

export interface GymCandidate {
  id: string;
  name: string;
  discipline: 'boxing' | 'muay-thai' | 'bjj' | 'mixed';
  checks: Record<string, boolean>;
  note?: string;
  status: 'researching' | 'trial-booked' | 'tried' | 'joined' | 'rejected';
}

export interface MartialSession {
  id: string;
  date: ISODate;
  discipline: 'boxing' | 'muay-thai' | 'bjj' | 'mixed';
  minutes: number;
  learned: string;
  intensity: Level3;
  soreness: 'none' | 'mild' | 'sore' | 'injured';
}

export interface HaircutIdea { id: string; name: string; photoIds: string[]; notes: string; pros: string; cons: string; status: 'idea' | 'shortlist' | 'tried' | 'rejected'; created: ISODate }

export interface AppearanceCheck {
  id: string;
  date: ISODate;
  answers: Record<string, 'yes' | 'partly' | 'no'>;
  note?: string;
}

export interface PhotoMeta {
  id: string;
  date: ISODate;
  kind: 'progress-front' | 'progress-side' | 'skin' | 'haircut' | 'style' | 'other';
  note?: string;
}

export interface RecordingMeta { id: string; date: ISODate; seconds: number; mime: string; label: string }

export interface WeeklyReview {
  id: string;
  weekStart: ISODate;
  completedAt: ISODate;
  workedWell: string;
  obstacles: string[];
  obstacleNote: string;
  change: string;
  changes: string[];
  rating: number; // how did the week feel 1–5
}

export interface MonthlyReview {
  id: string;
  month: string; // YYYY-MM
  completedAt: ISODate;
  proudOf: string;
  weakest: string;
  focusNext: string;
}

export interface Comeback {
  active: boolean;
  started: ISODate;
  gapDays: number;
  obstacle: string;
  note?: string;
}

export interface AppState {
  schema: 1;
  profile: Profile;
  settings: Settings;
  phase: number; // 1..5
  phaseHistory: { phase: number; date: ISODate }[];
  days: Record<ISODate, DayRecord>;
  workouts: WorkoutLog[];
  skills: Record<string, SkillProgress>;
  assessments: Assessment[];
  sleep: SleepPlan;
  skin: { products: SkinProduct[]; observations: AcneObservation[] };
  appointments: Appointment[];
  voice: { sessions: VoiceSession[]; recordings: RecordingMeta[] };
  confidence: { level: number; entries: ConfidenceEntry[]; weekChallenge?: { weekStart: ISODate; challengeId: string } };
  martial: { gyms: GymCandidate[]; sessions: MartialSession[] };
  grooming: { haircuts: HaircutIdea[]; framesNotes: string; styleNotes: string; wardrobe: Record<string, boolean>; lastHaircut?: ISODate; checks: AppearanceCheck[] };
  photos: PhotoMeta[];
  reviews: { weekly: WeeklyReview[]; monthly: MonthlyReview[] };
  comeback: Comeback | null;
  comebackDismissed?: ISODate;
  postureLog: { date: ISODate; comfort: 'good' | 'tension' | 'pain' }[];
  meta: { created: string; lastOpened: ISODate; lastExport?: ISODate; setupDone?: boolean };
}
