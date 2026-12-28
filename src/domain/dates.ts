import type { Quest } from '../types/models';

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateKey(value: string): boolean {
  if (!DATE_KEY_PATTERN.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/** Formats a Date as local YYYY-MM-DD (never UTC-shifted). */
export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses YYYY-MM-DD into a local midday Date to avoid DST midnight shifts. */
export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function addDays(dateKey: string, deltaDays: number): string {
  const dt = parseLocalDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateKey(dt);
}

/** 0 = Sunday ... 6 = Saturday */
export function getDayOfWeek(dateKey: string): number {
  return parseLocalDateKey(dateKey).getDay();
}

export function getPastNDays(endDateKey: string, count: number): string[] {
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    days.push(addDays(endDateKey, -i));
  }
  return days;
}

export function getMonthGrid(year: number, monthIndex: number): Array<{ dateKey: string; inMonth: boolean }> {
  const firstOfMonth = new Date(year, monthIndex, 1, 12, 0, 0);
  const startDayOfWeek = firstOfMonth.getDay(); // 0 = Sun
  const gridStart = new Date(year, monthIndex, 1 - startDayOfWeek, 12, 0, 0);
  const cells: Array<{ dateKey: string; inMonth: boolean }> = [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i, 12, 0, 0);
    cells.push({
      dateKey: toLocalDateKey(dt),
      inMonth: dt.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function getWeekStart(dateKey: string): string {
  const dow = getDayOfWeek(dateKey);
  return addDays(dateKey, -dow);
}

export function isQuestScheduledOnDate(quest: Quest, dateKey: string): boolean {
  if (quest.status === 'paused') return false;
  if (quest.skippedDates?.includes(dateKey)) return false;
  if (quest.extraDates?.includes(dateKey)) return true;

  if (quest.recurrence === 'once') {
    return quest.scheduledDate === dateKey;
  }

  if (dateKey < quest.scheduledDate) return false;

  const dow = getDayOfWeek(dateKey);
  switch (quest.recurrence) {
    case 'daily':
      return true;
    case 'weekdays':
      return dow >= 1 && dow <= 5;
    case 'weekends':
      return dow === 0 || dow === 6;
    case 'weekly':
      return dow === getDayOfWeek(quest.scheduledDate);
    default:
      return false;
  }
}

export function formatFriendlyDate(dateKey: string): string {
  if (!isValidDateKey(dateKey)) return dateKey;
  return parseLocalDateKey(dateKey).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  if (!isValidDateKey(dateKey)) return dateKey;
  return parseLocalDateKey(dateKey).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthHeading(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1, 12, 0, 0).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}
