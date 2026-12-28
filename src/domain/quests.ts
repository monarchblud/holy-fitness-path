import type {
  CompletionEvent,
  PracticeProject,
  Quest,
  QuestCategory,
  QuestDifficulty,
  QuestRecurrence,
  QuizSessionRecord,
  TimeSlot,
} from '../types/models';
import { isQuestScheduledOnDate, toLocalDateKey } from './dates';
import { computeXpAwardForDate, getActiveCompletions } from './leveling';

export const QUEST_CATEGORY_LABELS: Record<QuestCategory, string> = {
  learning: 'Learning',
  reading: 'Reading',
  movement: 'Movement',
  'self-care': 'Self-care',
  reflection: 'Reflection',
  entertainment: 'Entertainment',
};

export const QUEST_DIFFICULTY_LABELS: Record<QuestDifficulty, string> = {
  gentle: 'Gentle',
  steady: 'Steady',
  focused: 'Focused',
};

export const QUEST_RECURRENCE_LABELS: Record<QuestRecurrence, string> = {
  once: 'Once',
  daily: 'Every day',
  weekdays: 'Weekdays',
  weekends: 'Weekends',
  weekly: 'Weekly',
};

export const TIME_SLOT_LABELS: Record<TimeSlot, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  anytime: 'Whenever fits',
};

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export interface QuestInput {
  title: string;
  category: QuestCategory;
  description: string;
  durationMinutes?: number;
  difficulty: QuestDifficulty;
  recurrence: QuestRecurrence;
  scheduledDate: string;
  timeSlot?: TimeSlot;
  isRestOption?: boolean;
}

export function createQuest(input: QuestInput, nowIso = new Date().toISOString()): Quest {
  return {
    id: createId('quest'),
    title: input.title.trim(),
    category: input.category,
    description: input.description.trim(),
    durationMinutes:
      typeof input.durationMinutes === 'number' && input.durationMinutes > 0
        ? Math.min(240, Math.round(input.durationMinutes))
        : undefined,
    difficulty: input.difficulty,
    recurrence: input.recurrence,
    scheduledDate: input.scheduledDate || toLocalDateKey(),
    timeSlot: input.timeSlot ?? 'anytime',
    status: 'active',
    isRestOption: Boolean(input.isRestOption),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function getActiveCompletionForQuestOnDate(
  completions: CompletionEvent[],
  questId: string,
  dateKey: string,
): CompletionEvent | undefined {
  return getActiveCompletions(completions).find(
    (event) => event.questId === questId && event.dateKey === dateKey,
  );
}

/**
 * Completes a quest for dateKey once. Repeated calls return the existing state unchanged
 * so double clicks or refreshes can never duplicate completion events or XP.
 */
export function completeQuestForDate(
  quests: Quest[],
  completions: CompletionEvent[],
  questId: string,
  dateKey: string,
  note?: string,
  nowIso = new Date().toISOString(),
  quizSessions: QuizSessionRecord[] = [],
  practiceProjects: PracticeProject[] = [],
): { quests: Quest[]; completions: CompletionEvent[]; event: CompletionEvent | null; awardedXp: number } {
  const quest = quests.find((q) => q.id === questId);
  if (!quest) {
    return { quests, completions, event: null, awardedXp: 0 };
  }

  const existing = getActiveCompletionForQuestOnDate(completions, questId, dateKey);
  if (existing) {
    return { quests, completions, event: existing, awardedXp: 0 };
  }

  const xpAwarded = computeXpAwardForDate(
    completions,
    questId,
    dateKey,
    quizSessions,
    practiceProjects,
  );
  const event: CompletionEvent = {
    id: createId('cmp'),
    questId: quest.id,
    questTitle: quest.title,
    category: quest.category,
    isRestOption: quest.isRestOption,
    dateKey,
    completedAt: nowIso,
    xpAwarded,
    note: note?.trim() || undefined,
  };

  const nextQuests = quests.map((q) =>
    q.id === questId
      ? {
          ...q,
          completionNote: note?.trim() || q.completionNote,
          skippedDates: q.skippedDates?.filter((d) => d !== dateKey),
          updatedAt: nowIso,
        }
      : q,
  );

  return {
    quests: nextQuests,
    completions: [...completions, event],
    event,
    awardedXp: xpAwarded,
  };
}

/**
 * Reverses completion of a quest on dateKey and removes its awarded XP.
 */
export function undoQuestCompletionForDate(
  completions: CompletionEvent[],
  questId: string,
  dateKey: string,
  nowIso = new Date().toISOString(),
): { completions: CompletionEvent[]; removedXp: number } {
  let removedXp = 0;
  const nextCompletions = completions.map((event) => {
    if (!event.undoneAt && event.questId === questId && event.dateKey === dateKey) {
      removedXp += Math.max(0, event.xpAwarded);
      return { ...event, undoneAt: nowIso };
    }
    return event;
  });
  return { completions: nextCompletions, removedXp };
}

export function skipQuestForDate(quests: Quest[], questId: string, dateKey: string): Quest[] {
  return quests.map((quest) => {
    if (quest.id !== questId) return quest;
    const skipped = new Set(quest.skippedDates ?? []);
    skipped.add(dateKey);
    const extraDates = quest.extraDates?.filter((d) => d !== dateKey);
    return {
      ...quest,
      skippedDates: Array.from(skipped),
      extraDates: extraDates && extraDates.length > 0 ? extraDates : undefined,
      updatedAt: new Date().toISOString(),
    };
  });
}

export function unskipQuestForDate(quests: Quest[], questId: string, dateKey: string): Quest[] {
  return quests.map((quest) => {
    if (quest.id !== questId) return quest;
    const skipped = (quest.skippedDates ?? []).filter((d) => d !== dateKey);
    return {
      ...quest,
      skippedDates: skipped.length > 0 ? skipped : undefined,
      updatedAt: new Date().toISOString(),
    };
  });
}

export function rescheduleQuest(
  quests: Quest[],
  questId: string,
  fromDateKey: string,
  toDateKey: string,
): Quest[] {
  if (fromDateKey === toDateKey) return quests;
  return quests.map((quest) => {
    if (quest.id !== questId) return quest;
    if (quest.recurrence === 'once') {
      return {
        ...quest,
        scheduledDate: toDateKey,
        skippedDates: quest.skippedDates?.filter((d) => d !== toDateKey),
        updatedAt: new Date().toISOString(),
      };
    }
    const skipped = new Set(quest.skippedDates ?? []);
    skipped.add(fromDateKey);
    skipped.delete(toDateKey);
    const extras = new Set(quest.extraDates ?? []);
    extras.add(toDateKey);
    return {
      ...quest,
      skippedDates: Array.from(skipped),
      extraDates: Array.from(extras),
      updatedAt: new Date().toISOString(),
    };
  });
}

/**
 * Picks at most 3 gentle suggested quests for Today:
 * aims for 1 study/reading, 1 movement or rest, and 1 hobby/reflection/self-care.
 * Always honors explicit user swaps recorded for the day.
 */
export function getSuggestedQuestsForToday(
  quests: Quest[],
  _completions: CompletionEvent[],
  dateKey: string,
  options?: { maxCount?: number; preferredIds?: string[] },
): Quest[] {
  const maxCount = Math.min(3, Math.max(1, options?.maxCount ?? 3));
  const active = quests.filter((q) => q.status === 'active');

  if (options?.preferredIds && options.preferredIds.length > 0) {
    const byId = new Map(active.map((q) => [q.id, q]));
    const pinned = options.preferredIds
      .map((id) => byId.get(id))
      .filter((q): q is Quest => Boolean(q))
      .slice(0, maxCount);
    if (pinned.length > 0) {
      return pinned;
    }
  }

  const scheduled = active.filter((q) => isQuestScheduledOnDate(q, dateKey));
  const pool = scheduled.length > 0 ? scheduled : active;

  // Keep Today's 3 stable after completion so completed cards stay visible with Undo (-10 XP)
  // and the user isn't nudged into endlessly chasing extra quests.
  const ranked = [...pool].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const picked: Quest[] = [];
  const pickFirst = (predicate: (q: Quest) => boolean) => {
    const match = ranked.find((q) => !picked.includes(q) && predicate(q));
    if (match && picked.length < maxCount) picked.push(match);
  };

  // Slot 1: learning or reading
  pickFirst((q) => q.category === 'learning' || q.category === 'reading');
  // Slot 2: gentle movement or rest option
  pickFirst((q) => q.category === 'movement' || Boolean(q.isRestOption));
  // Slot 3: chosen hobby, reflection, or comfort self-care
  pickFirst(
    (q) =>
      q.category === 'entertainment' ||
      q.category === 'reflection' ||
      q.category === 'self-care',
  );

  for (const q of ranked) {
    if (picked.length >= maxCount) break;
    if (!picked.includes(q)) picked.push(q);
  }

  return picked;
}

export function groupQuestsByTimeSlot(quests: Quest[]): Record<TimeSlot, Quest[]> {
  const groups: Record<TimeSlot, Quest[]> = {
    morning: [],
    afternoon: [],
    evening: [],
    anytime: [],
  };
  for (const q of quests) {
    const slot = q.timeSlot ?? 'anytime';
    groups[slot].push(q);
  }
  return groups;
}
