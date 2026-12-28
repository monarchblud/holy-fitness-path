import type {
  MovementBodyArea,
  MovementRoutine,
  MovementSessionLog,
} from '../types/models';
import { addDays } from './dates';
import {
  MOVEMENT_ACTIVITIES,
  MOVEMENT_CATEGORY_LABELS,
  type MovementActivity,
  type MovementCategory,
} from './movement';

export const BODY_AREA_LABELS: Record<MovementBodyArea, string> = {
  neck: 'Neck',
  shoulders: 'Shoulders',
  'upper-back': 'Upper back',
  spine: 'Spine',
  'balance-core': 'Balance & core',
  legs: 'Legs & hips',
  'full-body': 'Full body',
  recovery: 'Rest & recovery',
};

export const ACTIVITY_BODY_AREAS: Record<string, MovementBodyArea[]> = {
  'gentle-neck-turns': ['neck'],
  'gentle-neck-tilt': ['neck', 'shoulders'],
  'shoulder-blade-squeeze': ['shoulders', 'upper-back'],
  'standing-t-raise': ['shoulders', 'upper-back'],
  'scapular-wall-glide': ['shoulders', 'upper-back'],
  'scapular-incline-pushup': ['shoulders', 'balance-core'],
  'cat-cow-quadruped': ['spine', 'upper-back'],
  'cat-cow-seated': ['spine', 'upper-back'],
  'chest-upper-back-stretch': ['upper-back', 'shoulders'],
  'upper-back-stretch': ['upper-back', 'shoulders'],
  'gentle-warm-up': ['full-body', 'balance-core'],
  'nhs-balance-class': ['balance-core', 'legs'],
  'bird-dog-gentle': ['balance-core', 'spine'],
  'supported-sit-to-stand': ['legs', 'full-body'],
  'wall-push-ups': ['shoulders', 'full-body'],
  'beginner-squat': ['legs', 'balance-core'],
  'seated-10min-routine': ['full-body', 'recovery'],
  'calf-stretch': ['legs', 'recovery'],
  'comfortable-walk': ['full-body', 'legs', 'recovery'],
  'childs-pose-recovery': ['spine', 'recovery'],
  'rest-recovery': ['recovery'],
};

export const DEFAULT_MOVEMENT_PLAYER_PREFS = {
  defaultRestSeconds: 20,
  audioCuesEnabled: true,
  spokenCuesEnabled: false,
};

/**
 * 5 calm, beginner-friendly guided routines built strictly from our 21 original exercises.
 * Low reps, comfortable holds, optional wall/chair variations, zero 100-rep sets.
 */
export const BUILTIN_MOVEMENT_ROUTINES: MovementRoutine[] = [
  {
    id: 'routine-desk-reset',
    title: '5-Min Desk Neck & Shoulder Reset',
    description: 'Calm mobility break after studying or sitting at a screen — no mat required.',
    targetAreaLabel: 'Neck, shoulders & upper back',
    difficulty: 'gentle',
    restSeconds: 15,
    steps: [
      { activityId: 'gentle-neck-turns', durationSeconds: 45, repsHint: '3–4 slow turns per side' },
      { activityId: 'shoulder-blade-squeeze', durationSeconds: 45, repsHint: '5 calm squeezes' },
      { activityId: 'standing-t-raise', durationSeconds: 45, repsHint: '5–6 slow raises' },
      { activityId: 'cat-cow-seated', durationSeconds: 45, repsHint: '4–5 breaths' },
      { activityId: 'rest-recovery', durationSeconds: 30, repsHint: 'Soft breaths' },
    ],
  },
  {
    id: 'routine-morning-mobility',
    title: '7-Min Gentle Morning Mobility',
    description: 'Unhurried spinal, shoulder, and chest mobility to wake up comfortably.',
    targetAreaLabel: 'Spine & upper body',
    difficulty: 'gentle',
    restSeconds: 20,
    steps: [
      { activityId: 'gentle-neck-tilt', durationSeconds: 45, repsHint: '2–3 breaths per side' },
      { activityId: 'cat-cow-quadruped', durationSeconds: 60, repsHint: '5–6 slow cycles' },
      { activityId: 'chest-upper-back-stretch', durationSeconds: 45, repsHint: 'Easy open chest' },
      { activityId: 'upper-back-stretch', durationSeconds: 45, repsHint: 'Gentle reach' },
      { activityId: 'childs-pose-recovery', durationSeconds: 60, repsHint: 'Restful breathing' },
    ],
  },
  {
    id: 'routine-balance-flow',
    title: '8-Min Balance & Coordination Flow',
    description: 'Light rhythm, controlled weight shifts, and slow opposite-limb reach.',
    targetAreaLabel: 'Balance, core & legs',
    difficulty: 'beginner',
    restSeconds: 25,
    steps: [
      { activityId: 'gentle-warm-up', durationSeconds: 60, repsHint: 'Easy rhythm' },
      { activityId: 'nhs-balance-class', durationSeconds: 60, repsHint: 'Hold chair support if helpful' },
      { activityId: 'bird-dog-gentle', durationSeconds: 60, repsHint: '3–4 slow reaches per side' },
      { activityId: 'calf-stretch', durationSeconds: 45, repsHint: '20s per side' },
      { activityId: 'rest-recovery', durationSeconds: 30, repsHint: 'Slow settle' },
    ],
  },
  {
    id: 'routine-beginner-foundations',
    title: '10-Min Beginner Bodyweight Foundations',
    description: 'Gentle wall and chair-friendly strength basics with generous rest intervals.',
    targetAreaLabel: 'Full body (low-impact)',
    difficulty: 'beginner',
    restSeconds: 30,
    steps: [
      { activityId: 'gentle-warm-up', durationSeconds: 60, repsHint: 'Warm up comfortably' },
      { activityId: 'scapular-wall-glide', durationSeconds: 50, repsHint: '6–8 slow glides' },
      { activityId: 'wall-push-ups', durationSeconds: 50, repsHint: '6–8 smooth reps' },
      { activityId: 'supported-sit-to-stand', durationSeconds: 55, repsHint: '5–8 controlled reps' },
      { activityId: 'upper-back-stretch', durationSeconds: 45, repsHint: 'Easy cool-down' },
      { activityId: 'rest-recovery', durationSeconds: 30, repsHint: 'Hydrate & breathe' },
    ],
  },
  {
    id: 'routine-evening-wind-down',
    title: '5-Min Evening Wind-Down & Recovery',
    description: 'Slow, quiet movements to unwind tension before rest. Counts equally with practice.',
    targetAreaLabel: 'Recovery & relaxation',
    difficulty: 'gentle',
    restSeconds: 15,
    steps: [
      { activityId: 'seated-10min-routine', durationSeconds: 50, repsHint: 'Easy seated range' },
      { activityId: 'cat-cow-seated', durationSeconds: 45, repsHint: 'Slow exhale' },
      { activityId: 'childs-pose-recovery', durationSeconds: 60, repsHint: 'Supported cushion option' },
      { activityId: 'rest-recovery', durationSeconds: 60, repsHint: 'Quiet breathing' },
    ],
  },
];

export function estimateRoutineMinutes(routine: MovementRoutine): number {
  const workSec = routine.steps.reduce((acc, s) => acc + Math.max(0, s.durationSeconds), 0);
  const restSec = Math.max(0, routine.steps.length - 1) * Math.max(0, routine.restSeconds);
  return Math.max(1, Math.round((workSec + restSec) / 60));
}

export function getActivityById(activityId: string): MovementActivity | undefined {
  return MOVEMENT_ACTIVITIES.find((a) => a.id === activityId);
}

export interface DayActivityBucket {
  dateKey: string;
  label: string;
  practiceCount: number;
  restCount: number;
  minutes: number;
}

export interface CategoryBalanceItem {
  category: MovementCategory;
  label: string;
  count: number;
}

export interface ExerciseHistorySummary {
  activityId: string;
  count: number;
  lastDateKey: string;
  lastEffort?: MovementSessionLog['effort'];
}

export interface MovementInsights {
  last7Days: DayActivityBucket[];
  sessionsThisWeek: number;
  restDaysThisWeek: number;
  minutesThisWeek: number;
  comfortableRatePct: number;
  totalLogs: number;
  categoryBalance: CategoryBalanceItem[];
  byExercise: Record<string, ExerciseHistorySummary>;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function computeMovementInsights(
  logs: MovementSessionLog[],
  todayKey: string,
): MovementInsights {
  const activityMap = new Map(MOVEMENT_ACTIVITIES.map((a) => [a.id, a]));
  const last7Keys: string[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    last7Keys.push(addDays(todayKey, offset));
  }
  const weekSet = new Set(last7Keys);

  const buckets = new Map<string, DayActivityBucket>(
    last7Keys.map((dk) => {
      const [y, m, d] = dk.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return [
        dk,
        {
          dateKey: dk,
          label: WEEKDAY_SHORT[dt.getDay()] ?? dk.slice(5),
          practiceCount: 0,
          restCount: 0,
          minutes: 0,
        },
      ];
    }),
  );

  const categoryCounts = new Map<MovementCategory, number>(
    (Object.keys(MOVEMENT_CATEGORY_LABELS) as MovementCategory[]).map((cat) => [cat, 0]),
  );

  const byExercise: Record<string, ExerciseHistorySummary> = {};
  let comfortableCount = 0;
  let sessionsThisWeek = 0;
  let restDaysThisWeek = 0;
  let secondsThisWeek = 0;
  const restDatesThisWeek = new Set<string>();

  for (const log of logs) {
    if (log.feltComfortable) comfortableCount += 1;
    const act = activityMap.get(log.activityId);
    const isRest = Boolean(log.isRest || act?.isRest || log.activityId === 'rest-recovery');
    const inferredCategory = (log.category || act?.category) as MovementCategory | undefined;
    if (inferredCategory && categoryCounts.has(inferredCategory)) {
      categoryCounts.set(inferredCategory, (categoryCounts.get(inferredCategory) ?? 0) + 1);
    }

    const durSec = log.durationSeconds ?? (isRest ? 300 : 120);
    if (weekSet.has(log.dateKey)) {
      const bucket = buckets.get(log.dateKey);
      if (bucket) {
        if (isRest) {
          bucket.restCount += 1;
          restDatesThisWeek.add(log.dateKey);
        } else {
          bucket.practiceCount += 1;
          sessionsThisWeek += 1;
          secondsThisWeek += durSec;
          bucket.minutes = Math.round((bucket.minutes * 60 + durSec) / 60);
        }
      }
    }

    if (log.activityId && log.activityId !== 'routine-summary') {
      const prev = byExercise[log.activityId];
      if (!prev) {
        byExercise[log.activityId] = {
          activityId: log.activityId,
          count: 1,
          lastDateKey: log.dateKey,
          lastEffort: log.effort,
        };
      } else {
        prev.count += 1;
        if (log.dateKey >= prev.lastDateKey) {
          prev.lastDateKey = log.dateKey;
          prev.lastEffort = log.effort ?? prev.lastEffort;
        }
      }
    }
  }

  restDaysThisWeek = restDatesThisWeek.size;

  const categoryBalance: CategoryBalanceItem[] = (
    Object.keys(MOVEMENT_CATEGORY_LABELS) as MovementCategory[]
  ).map((cat) => ({
    category: cat,
    label: MOVEMENT_CATEGORY_LABELS[cat],
    count: categoryCounts.get(cat) ?? 0,
  }));

  return {
    last7Days: last7Keys.map((k) => buckets.get(k)!),
    sessionsThisWeek,
    restDaysThisWeek,
    minutesThisWeek: Math.round(secondsThisWeek / 60),
    comfortableRatePct: logs.length > 0 ? Math.round((comfortableCount / logs.length) * 100) : 100,
    totalLogs: logs.length,
    categoryBalance,
    byExercise,
  };
}
