import { describe, expect, it } from 'vitest';
import { addDays, isQuestScheduledOnDate } from '../domain/dates';
import { createQuest, rescheduleQuest, skipQuestForDate, unskipQuestForDate } from '../domain/quests';

describe('recurring dates, skipping, and rescheduling', () => {
  // 2026-12-21 is a Monday
  const monday = '2026-12-21';
  const saturday = '2026-12-26';
  const sunday = '2026-12-27';
  const nextMonday = '2026-12-28';

  it('matches weekday, weekend, weekly, daily, and once recurrences', () => {
    const weekdays = createQuest({
      title: 'Weekday study',
      category: 'learning',
      description: '',
      difficulty: 'steady',
      recurrence: 'weekdays',
      scheduledDate: monday,
    });
    expect(isQuestScheduledOnDate(weekdays, monday)).toBe(true);
    expect(isQuestScheduledOnDate(weekdays, addDays(monday, -1))).toBe(false);
    expect(isQuestScheduledOnDate(weekdays, saturday)).toBe(false);
    expect(isQuestScheduledOnDate(weekdays, nextMonday)).toBe(true);

    const weekends = createQuest({
      title: 'Weekend hobby',
      category: 'entertainment',
      description: '',
      difficulty: 'gentle',
      recurrence: 'weekends',
      scheduledDate: monday,
    });
    expect(isQuestScheduledOnDate(weekends, monday)).toBe(false);
    expect(isQuestScheduledOnDate(weekends, saturday)).toBe(true);
    expect(isQuestScheduledOnDate(weekends, sunday)).toBe(true);

    const weekly = createQuest({
      title: 'Weekly tidy notes',
      category: 'learning',
      description: '',
      difficulty: 'gentle',
      recurrence: 'weekly',
      scheduledDate: monday,
    });
    expect(isQuestScheduledOnDate(weekly, monday)).toBe(true);
    expect(isQuestScheduledOnDate(weekly, '2026-12-22')).toBe(false);
    expect(isQuestScheduledOnDate(weekly, nextMonday)).toBe(true);
  });

  it('skips and restores a single date without affecting future recurring days', () => {
    const daily = createQuest({
      title: 'Gentle walk',
      category: 'movement',
      description: '',
      difficulty: 'gentle',
      recurrence: 'daily',
      scheduledDate: monday,
    });
    const skipped = skipQuestForDate([daily], daily.id, monday);
    expect(isQuestScheduledOnDate(skipped[0], monday)).toBe(false);
    expect(isQuestScheduledOnDate(skipped[0], '2026-12-22')).toBe(true);

    const restored = unskipQuestForDate(skipped, daily.id, monday);
    expect(isQuestScheduledOnDate(restored[0], monday)).toBe(true);
  });

  it('reschedules once vs recurring quests cleanly', () => {
    const once = createQuest({
      title: 'Finish lab note',
      category: 'learning',
      description: '',
      difficulty: 'focused',
      recurrence: 'once',
      scheduledDate: monday,
    });
    const movedOnce = rescheduleQuest([once], once.id, monday, '2026-12-23');
    expect(isQuestScheduledOnDate(movedOnce[0], monday)).toBe(false);
    expect(isQuestScheduledOnDate(movedOnce[0], '2026-12-23')).toBe(true);

    const weekdays = createQuest({
      title: 'Review concepts',
      category: 'learning',
      description: '',
      difficulty: 'gentle',
      recurrence: 'weekdays',
      scheduledDate: monday,
    });
    const movedRec = rescheduleQuest([weekdays], weekdays.id, monday, saturday);
    expect(isQuestScheduledOnDate(movedRec[0], monday)).toBe(false);
    expect(isQuestScheduledOnDate(movedRec[0], saturday)).toBe(true);
    expect(isQuestScheduledOnDate(movedRec[0], nextMonday)).toBe(true);
  });

  it('excludes paused quests from scheduled dates', () => {
    const paused = {
      ...createQuest({
        title: 'Paused quest',
        category: 'reading',
        description: '',
        difficulty: 'gentle',
        recurrence: 'daily',
        scheduledDate: monday,
      }),
      status: 'paused' as const,
    };
    expect(isQuestScheduledOnDate(paused, monday)).toBe(false);
  });
});
