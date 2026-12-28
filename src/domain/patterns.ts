import type { CompletionEvent, Quest, TimeSlot } from '../types/models';
import { getPastNDays, isQuestScheduledOnDate } from './dates';
import { getActiveCompletions } from './leveling';
import { TIME_SLOT_LABELS } from './quests';

export interface PatternObservation {
  id: string;
  kind: 'time-affinity' | 'heavy-day' | 'skip-pattern' | 'rest-balance';
  title: string;
  summary: string;
  evidenceDates: string[];
  evidenceCount: number;
  uncertaintyNote: string;
  suggestionAction?: {
    label: string;
    type: 'lighter-day' | 'reschedule-tomorrow';
    questId?: string;
    questTitle?: string;
  };
}

function getBucketFromIso(iso: string): TimeSlot {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return 'anytime';
  const hour = dt.getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

/**
 * Generates optional, evidence-backed observations from actual local records.
 * Avoids conclusions when data is sparse; never diagnoses or claims mind-reading.
 */
export function analyzePatterns(
  quests: Quest[],
  completions: CompletionEvent[],
  todayKey: string,
): PatternObservation[] {
  const observations: PatternObservation[] = [];
  const activeEvents = getActiveCompletions(completions);
  const recentDays = new Set(getPastNDays(todayKey, 21));
  const recentEvents = activeEvents.filter((e) => recentDays.has(e.dateKey));

  // 1. Study/reading time-of-day affinity (requires >= 3 real records to avoid thin conclusions)
  const studyEvents = recentEvents.filter(
    (e) => e.category === 'learning' || e.category === 'reading',
  );
  if (studyEvents.length >= 3) {
    const slotCounts: Record<TimeSlot, string[]> = {
      morning: [],
      afternoon: [],
      evening: [],
      anytime: [],
    };
    for (const event of studyEvents) {
      const bucket = getBucketFromIso(event.completedAt);
      slotCounts[bucket].push(event.dateKey);
    }
    const topEntry = (['morning', 'afternoon', 'evening'] as const)
      .map((slot) => ({ slot, dates: slotCounts[slot] }))
      .sort((a, b) => b.dates.length - a.dates.length)[0];

    if (topEntry && topEntry.dates.length >= 2 && topEntry.dates.length / studyEvents.length >= 0.6) {
      const uniqueDates = Array.from(new Set(topEntry.dates)).sort();
      observations.push({
        id: 'study-time-affinity',
        kind: 'time-affinity',
        title: `Study quests often finish in the ${TIME_SLOT_LABELS[topEntry.slot].toLowerCase()}`,
        summary: `In your last ${studyEvents.length} recorded study/reading completions, ${topEntry.dates.length} happened in the ${TIME_SLOT_LABELS[topEntry.slot].toLowerCase()}. That may simply reflect your class schedule — would you like to place one there?`,
        evidenceDates: uniqueDates,
        evidenceCount: topEntry.dates.length,
        uncertaintyNote: 'Based on a small window of completion timestamps; your routine may naturally change week to week.',
      });
    }
  }

  // 2. Heavy day check (>= 4 uncompleted planned quests remaining today)
  const plannedToday = quests.filter((q) => isQuestScheduledOnDate(q, todayKey));
  const completedIdsToday = new Set(
    activeEvents.filter((e) => e.dateKey === todayKey).map((e) => e.questId),
  );
  const remainingToday = plannedToday.filter((q) => !completedIdsToday.has(q.id));
  if (remainingToday.length >= 4) {
    observations.push({
      id: 'heavy-day-today',
      kind: 'heavy-day',
      title: 'Several quests are planned for today',
      summary: `There are ${remainingToday.length} uncompleted planned quests on ${todayKey}. If today feels crowded, we can keep one priority and gently move the rest to tomorrow with zero penalty.`,
      evidenceDates: [todayKey],
      evidenceCount: remainingToday.length,
      uncertaintyNote: 'Only you know how much energy and free time you have today.',
      suggestionAction: {
        label: 'Plan a lighter day',
        type: 'lighter-day',
      },
    });
  }

  // 3. Repeatedly skipped quest (requires >= 3 skips so one busy day isn't treated as a pattern)
  for (const quest of quests) {
    if (quest.status !== 'active') continue;
    const recentSkips = (quest.skippedDates ?? []).filter((d) => recentDays.has(d)).sort();
    if (recentSkips.length >= 3) {
      observations.push({
        id: `skip-pattern-${quest.id}`,
        kind: 'skip-pattern',
        title: `“${quest.title}” was skipped ${recentSkips.length} times recently`,
        summary: `Skipping carries no penalty. Would it feel lighter to pause it, shrink it, or move it to a different time?`,
        evidenceDates: recentSkips,
        evidenceCount: recentSkips.length,
        uncertaintyNote: 'Skips often just mean the timing or energy did not match — not a lack of effort.',
      });
    }
  }

  // 4. Rest & reflection balance
  const restEvents = recentEvents.filter((e) => e.isRestOption || e.category === 'reflection');
  if (restEvents.length >= 2) {
    observations.push({
      id: 'rest-balance',
      kind: 'rest-balance',
      title: 'You have made room for rest and reflection',
      summary: `Across recent days, you logged ${restEvents.length} rest or reflection pauses. Honoring recovery helps habits stay sustainable.`,
      evidenceDates: Array.from(new Set(restEvents.map((e) => e.dateKey))).sort(),
      evidenceCount: restEvents.length,
      uncertaintyNote: 'Reflects only what you chose to log in Daily Path.',
    });
  }

  return observations;
}
