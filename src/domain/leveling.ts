import type {
  AccentId,
  CompletionEvent,
  ConfirmedFocusSession,
  PracticeProject,
  Quest,
  QuestCategory,
  QuizSessionRecord,
} from '../types/models';
import { getPastNDays } from './dates';
import { getPracticeXpForDate, getTotalPracticeXp } from './practiceJournal';

/**
 * Single source of truth for Daily Path's gentle leveling system.
 * Rest and reflection count equally with study or movement.
 * Appearance is never a source of XP.
 */
export const LEVELING_CONFIG = {
  xpPerUniqueQuest: 10,
  dailyXpCap: 30,
  xpPerLevel: 100,
} as const;

export interface RankTier {
  minLevel: number;
  title: string;
  subtitle: string;
}

/**
 * Fictional, nonviolent progression ranks inspired by scholar & fantasy stories.
 * Never implies real-world status or personal worth.
 */
export const FICTIONAL_RANKS: RankTier[] = [
  { minLevel: 1, title: 'Novice', subtitle: 'Taking unhurried first steps' },
  { minLevel: 2, title: 'Initiate', subtitle: 'Building gentle rhythm' },
  { minLevel: 3, title: 'Scholar', subtitle: 'Curiosity over perfection' },
  { minLevel: 4, title: 'Wayfarer', subtitle: 'Steady across calm and busy days' },
  { minLevel: 5, title: 'Archivist', subtitle: 'Keeping what matters in focus' },
  { minLevel: 6, title: 'Sage', subtitle: 'Balanced in effort and rest' },
];

export function getRankForLevel(level: number): RankTier {
  let current = FICTIONAL_RANKS[0];
  for (const tier of FICTIONAL_RANKS) {
    if (level >= tier.minLevel) current = tier;
  }
  return current;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  icon: 'compass' | 'book' | 'timer' | 'cloud' | 'sparkles' | 'leaf' | 'sun' | 'lantern';
  hint: string;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-step',
    title: 'First Path Step',
    description: 'Completed your first planned activity at your own pace.',
    icon: 'compass',
    hint: 'Complete 1 planned quest or rest option.',
  },
  {
    id: 'curious-reader',
    title: 'Curious Reader',
    description: 'Made room for reading or exploring an idea.',
    icon: 'book',
    hint: 'Complete 1 learning or reading activity.',
  },
  {
    id: 'focused-session',
    title: 'Focused Session',
    description: 'Confirmed a focus timer session when you felt done.',
    icon: 'timer',
    hint: 'Confirm 1 completed focus session.',
  },
  {
    id: 'rest-taker',
    title: 'Rest Taker',
    description: 'Honored rest or quiet reflection as a valid choice.',
    icon: 'cloud',
    hint: 'Complete 1 rest or reflection activity.',
  },
  {
    id: 'joyful-pause',
    title: 'Joyful Pause',
    description: 'Protected time for something you simply enjoy.',
    icon: 'sparkles',
    hint: 'Complete 1 entertainment or hobby activity.',
  },
  {
    id: 'steady-mover',
    title: 'Steady Mover',
    description: 'Chose gentle, comfortable movement that fit your day.',
    icon: 'leaf',
    hint: 'Complete 1 gentle movement activity.',
  },
  {
    id: 'meadow-walker',
    title: 'Meadow Walker',
    description: 'Reached Level 2 through sustainable small steps.',
    icon: 'sun',
    hint: `Earn ${LEVELING_CONFIG.xpPerLevel} total XP (optional).`,
  },
  {
    id: 'quiet-lantern',
    title: 'Quiet Lantern',
    description: 'Reached Level 3 — unhurried and steady.',
    icon: 'lantern',
    hint: `Earn ${LEVELING_CONFIG.xpPerLevel * 2} total XP (optional).`,
  },
];

export interface UnlockableAccent {
  id: AccentId;
  label: string;
  requiredXp: number;
  swatch: string;
  description: string;
}

export const UNLOCKABLE_ACCENTS: UnlockableAccent[] = [
  {
    id: 'meadow',
    label: 'Astral Jade',
    requiredXp: 0,
    swatch: '#3da991',
    description: 'Default jade-and-violet accent.',
  },
  {
    id: 'jade',
    label: 'Misty Jade',
    requiredXp: 0,
    swatch: '#2f9d87',
    description: 'Serene mountain temple jade.',
  },
  {
    id: 'gold',
    label: 'Lantern Gold',
    requiredXp: 10,
    swatch: '#c8a35a',
    description: 'Muted antique gold lantern glow.',
  },
  {
    id: 'amber',
    label: 'Amber Leaf',
    requiredXp: 20,
    swatch: '#b8843f',
    description: 'Warm sunlit ochre accent.',
  },
  {
    id: 'harbor',
    label: 'Harbor Blue',
    requiredXp: 50,
    swatch: '#4c88b8',
    description: 'Quiet twilight blue accent.',
  },
  {
    id: 'lavender',
    label: 'Violet Mist',
    requiredXp: 100,
    swatch: '#8b73d6',
    description: 'Soft celestial violet (Level 2).',
  },
  {
    id: 'cedar',
    label: 'Cedar Path',
    requiredXp: 150,
    swatch: '#a56e5f',
    description: 'Grounding terracotta cedar.',
  },
];

export function getActiveCompletions(completions: CompletionEvent[]): CompletionEvent[] {
  return completions.filter((event) => !event.undoneAt);
}

export function getDailyXp(
  completions: CompletionEvent[],
  dateKey: string,
  quizSessions: QuizSessionRecord[] = [],
  practiceProjects: PracticeProject[] = [],
): number {
  const questXp = getActiveCompletions(completions)
    .filter((event) => event.dateKey === dateKey)
    .reduce((sum, event) => sum + Math.max(0, event.xpAwarded), 0);
  const quizXp = quizSessions
    .filter((s) => s.dateKey === dateKey)
    .reduce((sum, s) => sum + Math.max(0, s.xpAwarded), 0);
  const practiceXp = getPracticeXpForDate(practiceProjects, dateKey);
  return Math.min(LEVELING_CONFIG.dailyXpCap, questXp + quizXp + practiceXp);
}

export function getTotalXp(
  completions: CompletionEvent[],
  quizSessions: QuizSessionRecord[] = [],
  practiceProjects: PracticeProject[] = [],
): number {
  const questXp = getActiveCompletions(completions).reduce(
    (sum, event) => sum + Math.max(0, event.xpAwarded),
    0,
  );
  const quizXp = quizSessions.reduce((sum, s) => sum + Math.max(0, s.xpAwarded), 0);
  const practiceXp = getTotalPracticeXp(practiceProjects);
  return questXp + quizXp + practiceXp;
}

/**
 * Determines how much XP a completion earns for (questId, dateKey).
 * Guarantees zero duplicate awards and strict adherence to the daily cap.
 */
export function computeXpAwardForDate(
  completions: CompletionEvent[],
  questId: string,
  dateKey: string,
  quizSessions: QuizSessionRecord[] = [],
  practiceProjects: PracticeProject[] = [],
): number {
  const active = getActiveCompletions(completions);
  const alreadyCompleted = active.some(
    (event) => event.questId === questId && event.dateKey === dateKey,
  );
  if (alreadyCompleted) return 0;

  const currentDayXp = getDailyXp(completions, dateKey, quizSessions, practiceProjects);

  return Math.max(
    0,
    Math.min(LEVELING_CONFIG.xpPerUniqueQuest, LEVELING_CONFIG.dailyXpCap - currentDayXp),
  );
}

export function computeQuizXpAwardForDate(
  completions: CompletionEvent[],
  quizSessions: QuizSessionRecord[],
  dateKey: string,
  desiredXp = 10,
  practiceProjects: PracticeProject[] = [],
): number {
  const currentDayXp = getDailyXp(completions, dateKey, quizSessions, practiceProjects);
  return Math.max(0, Math.min(desiredXp, LEVELING_CONFIG.dailyXpCap - currentDayXp));
}

export function computePracticeXpAwardForDate(
  completions: CompletionEvent[],
  quizSessions: QuizSessionRecord[],
  practiceProjects: PracticeProject[],
  dateKey: string,
  desiredXp = 5,
): number {
  const currentDayXp = getDailyXp(completions, dateKey, quizSessions, practiceProjects);
  return Math.max(0, Math.min(desiredXp, LEVELING_CONFIG.dailyXpCap - currentDayXp));
}

export interface LevelSummary {
  totalXp: number;
  level: number;
  rankTitle: string;
  rankSubtitle: string;
  xpIntoLevel: number;
  xpToNextLevel: number;
  progressFraction: number;
  dailyXpCap: number;
  xpPerUniqueQuest: number;
  xpPerLevel: number;
  unlockedBadgeIds: string[];
  unlockedAccentIds: AccentId[];
}

export function computeLevelSummary(
  completions: CompletionEvent[],
  sessions: ConfirmedFocusSession[],
  quizSessions: QuizSessionRecord[] = [],
  practiceProjects: PracticeProject[] = [],
): LevelSummary {
  const active = getActiveCompletions(completions);
  const totalXp = getTotalXp(completions, quizSessions, practiceProjects);
  const level = Math.floor(totalXp / LEVELING_CONFIG.xpPerLevel) + 1;
  const xpIntoLevel = totalXp % LEVELING_CONFIG.xpPerLevel;
  const xpToNextLevel = LEVELING_CONFIG.xpPerLevel - xpIntoLevel;

  const unlockedBadgeIds: string[] = [];
  if (active.length >= 1) unlockedBadgeIds.push('first-step');
  if (active.some((e) => e.category === 'reading' || e.category === 'learning')) {
    unlockedBadgeIds.push('curious-reader');
  }
  if (sessions.length >= 1) unlockedBadgeIds.push('focused-session');
  if (active.some((e) => e.category === 'reflection' || e.isRestOption)) {
    unlockedBadgeIds.push('rest-taker');
  }
  if (active.some((e) => e.category === 'entertainment')) {
    unlockedBadgeIds.push('joyful-pause');
  }
  if (active.some((e) => e.category === 'movement')) {
    unlockedBadgeIds.push('steady-mover');
  }
  if (level >= 2) unlockedBadgeIds.push('meadow-walker');
  if (level >= 3) unlockedBadgeIds.push('quiet-lantern');

  const unlockedAccentIds = UNLOCKABLE_ACCENTS.filter((item) => totalXp >= item.requiredXp).map(
    (item) => item.id,
  );

  const rank = getRankForLevel(level);
  return {
    totalXp,
    level,
    rankTitle: rank.title,
    rankSubtitle: rank.subtitle,
    xpIntoLevel,
    xpToNextLevel,
    progressFraction: xpIntoLevel / LEVELING_CONFIG.xpPerLevel,
    dailyXpCap: LEVELING_CONFIG.dailyXpCap,
    xpPerUniqueQuest: LEVELING_CONFIG.xpPerUniqueQuest,
    xpPerLevel: LEVELING_CONFIG.xpPerLevel,
    unlockedBadgeIds,
    unlockedAccentIds,
  };
}

export interface WeeklyRecap {
  startDateKey: string;
  endDateKey: string;
  completedCount: number;
  activeDaysCount: number;
  restCount: number;
  focusSessionsCount: number;
  xpEarnedThisWeek: number;
  byCategory: Record<QuestCategory, number>;
  pausedQuestsCount: number;
  gentleNote: string;
}

export function buildWeeklyRecap(
  quests: Quest[],
  completions: CompletionEvent[],
  sessions: ConfirmedFocusSession[],
  endDateKey: string,
): WeeklyRecap {
  const days = getPastNDays(endDateKey, 7);
  const daySet = new Set(days);
  const weekEvents = getActiveCompletions(completions).filter((event) => daySet.has(event.dateKey));
  const weekSessions = sessions.filter((s) => daySet.has(s.dateKey));

  const byCategory: Record<QuestCategory, number> = {
    learning: 0,
    reading: 0,
    movement: 0,
    'self-care': 0,
    reflection: 0,
    entertainment: 0,
  };
  let restCount = 0;
  let xpEarnedThisWeek = 0;
  const activeDays = new Set<string>();

  for (const event of weekEvents) {
    byCategory[event.category] = (byCategory[event.category] ?? 0) + 1;
    if (event.isRestOption || event.category === 'reflection') restCount += 1;
    xpEarnedThisWeek += Math.max(0, event.xpAwarded);
    activeDays.add(event.dateKey);
  }
  for (const s of weekSessions) {
    activeDays.add(s.dateKey);
  }

  let gentleNote =
    'A quiet week is completely okay. You can trim your list, keep things light, or start fresh whenever you are ready.';
  if (weekEvents.length > 0 || weekSessions.length > 0) {
    gentleNote =
      'You made space for things that mattered to you this week. Any uncompleted days carry zero debt — adjust next week so it stays sustainable.';
  }

  return {
    startDateKey: days[0],
    endDateKey: days[days.length - 1],
    completedCount: weekEvents.length,
    activeDaysCount: activeDays.size,
    restCount,
    focusSessionsCount: weekSessions.length,
    xpEarnedThisWeek,
    byCategory,
    pausedQuestsCount: quests.filter((q) => q.status === 'paused').length,
    gentleNote,
  };
}
