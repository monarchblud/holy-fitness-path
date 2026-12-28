import { describe, expect, it } from 'vitest';
import {
  buildWeeklyRecap,
  computeLevelSummary,
  getDailyXp,
  LEVELING_CONFIG,
} from '../domain/leveling';
import {
  completeQuestForDate,
  createQuest,
  getSuggestedQuestsForToday,
  undoQuestCompletionForDate,
} from '../domain/quests';
import type { CompletionEvent, Quest } from '../types/models';

function makeQuest(title: string, category: Quest['category'], isRestOption = false): Quest {
  return createQuest({
    title,
    category,
    description: 'Gentle step',
    difficulty: 'gentle',
    recurrence: 'daily',
    scheduledDate: '2026-12-21',
    isRestOption,
  });
}

describe('quests and gentle leveling', () => {
  it('awards fixed XP once per unique completed quest and prevents duplicates', () => {
    const q = makeQuest('Read 10 pages', 'reading');
    const first = completeQuestForDate([q], [], q.id, '2026-12-21', 'Enjoyed it');
    expect(first.awardedXp).toBe(LEVELING_CONFIG.xpPerUniqueQuest);
    expect(first.completions).toHaveLength(1);

    // Repeating completion on the same date must not duplicate event or XP
    const second = completeQuestForDate(first.quests, first.completions, q.id, '2026-12-21');
    expect(second.awardedXp).toBe(0);
    expect(second.completions).toHaveLength(1);
    expect(getDailyXp(second.completions, '2026-12-21')).toBe(10);
  });

  it('enforces the daily XP cap of 30 even when completing more than 3 quests', () => {
    const quests = [
      makeQuest('Study concept', 'learning'),
      makeQuest('Walk gently', 'movement'),
      makeQuest('Read manhwa', 'entertainment'),
      makeQuest('Evening rest', 'self-care', true),
    ];
    let completions: CompletionEvent[] = [];
    let currentQuests = quests;

    for (const q of quests) {
      const res = completeQuestForDate(currentQuests, completions, q.id, '2026-12-21');
      currentQuests = res.quests;
      completions = res.completions;
    }

    expect(completions).toHaveLength(4);
    expect(getDailyXp(completions, '2026-12-21')).toBe(LEVELING_CONFIG.dailyXpCap);
    expect(completions[3].xpAwarded).toBe(0);
  });

  it('removes the corresponding XP when a quest completion is undone', () => {
    const rest = makeQuest('Choose rest', 'self-care', true);
    const study = makeQuest('Practice math', 'learning');
    const step1 = completeQuestForDate([rest, study], [], rest.id, '2026-12-21');
    expect(step1.awardedXp).toBe(10); // rest counts equally!

    const step2 = completeQuestForDate(step1.quests, step1.completions, study.id, '2026-12-21');
    expect(getDailyXp(step2.completions, '2026-12-21')).toBe(20);

    const undone = undoQuestCompletionForDate(step2.completions, rest.id, '2026-12-21');
    expect(undone.removedXp).toBe(10);
    expect(getDailyXp(undone.completions, '2026-12-21')).toBe(10);

    // Re-completing after undo works cleanly once
    const redone = completeQuestForDate(step2.quests, undone.completions, rest.id, '2026-12-21');
    expect(redone.awardedXp).toBe(10);
    expect(getDailyXp(redone.completions, '2026-12-21')).toBe(20);
  });

  it('computes levels, badges, unlockable accents, and weekly recap accurately', () => {
    const quests = [
      makeQuest('Read chapter', 'reading'),
      makeQuest('Rest break', 'reflection', true),
      makeQuest('Hobby time', 'entertainment'),
    ];
    let completions: CompletionEvent[] = [];
    // 4 days * 30 XP = 120 XP -> Level 2
    for (const day of ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21']) {
      for (const q of quests) {
        completions = completeQuestForDate(quests, completions, q.id, day).completions;
      }
    }

    const summary = computeLevelSummary(completions, [
      {
        id: 'f1',
        dateKey: '2026-12-21',
        completedAt: '2026-12-21T10:00:00Z',
        plannedMinutes: 25,
        actualElapsedMinutes: 25,
      },
    ]);
    expect(summary.totalXp).toBe(120);
    expect(summary.level).toBe(2);
    expect(summary.unlockedBadgeIds).toContain('curious-reader');
    expect(summary.unlockedBadgeIds).toContain('focused-session');
    expect(summary.unlockedBadgeIds).toContain('rest-taker');
    expect(summary.unlockedBadgeIds).toContain('meadow-walker');
    expect(summary.unlockedAccentIds).toContain('lavender');

    const recap = buildWeeklyRecap(quests, completions, [], '2026-12-21');
    expect(recap.completedCount).toBe(12);
    expect(recap.activeDaysCount).toBe(4);
    expect(recap.restCount).toBe(4);
    expect(recap.xpEarnedThisWeek).toBe(120);
  });

  it('caps Today suggestions at most 3 items', () => {
    const quests = [
      makeQuest('A', 'learning'),
      makeQuest('B', 'movement'),
      makeQuest('C', 'entertainment'),
      makeQuest('D', 'reading'),
      makeQuest('E', 'reflection', true),
    ];
    const suggested = getSuggestedQuestsForToday(quests, [], '2026-12-21');
    expect(suggested).toHaveLength(3);

    // Completing one of Today's 3 keeps it in place so Undo stays right on Today
    const completed = completeQuestForDate(quests, [], suggested[0].id, '2026-12-21');
    const afterSuggested = getSuggestedQuestsForToday(
      completed.quests,
      completed.completions,
      '2026-12-21',
    );
    expect(afterSuggested.map((q) => q.id)).toEqual(suggested.map((q) => q.id));
  });
});
