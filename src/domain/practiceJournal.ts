import type {
  PracticeDayEntry,
  PracticeJournalState,
  PracticeProject,
  PracticeProjectCategory,
} from '../types/models';
import { addDays, toLocalDateKey } from './dates';

export const PRACTICE_DAY_XP = 5;

export const PRACTICE_WEEK_THEMES: Array<{
  key: 'week1' | 'week2' | 'week3' | 'week4';
  label: string;
  dayRange: string;
  focus: string;
}> = [
  {
    key: 'week1',
    label: 'Week 1 (Days 1–7)',
    dayRange: 'Days 1–7',
    focus: 'Introduces the project and helps you notice what feels comfortable.',
  },
  {
    key: 'week2',
    label: 'Week 2 (Days 8–14)',
    dayRange: 'Days 8–14',
    focus: 'Focuses on gentle familiarity — repeat or rest whenever helpful.',
  },
  {
    key: 'week3',
    label: 'Week 3 (Days 15–21)',
    dayRange: 'Days 15–21',
    focus: 'Reflects on changes in confidence or comfort if you notice any.',
  },
  {
    key: 'week4',
    label: 'Week 4 (Days 22–30)',
    dayRange: 'Days 22–30',
    focus: 'Reviews what you enjoyed without comparing appearance or expecting guaranteed changes.',
  },
];

/**
 * Editable 30-day sample calendar prompts (optional participation; zero daily exercise requirement).
 */
export const SAMPLE_30_DAY_PROMPTS: string[] = [
  'Choose a project and write why it interests you.',
  'Explore the activity guide or watch its tutorial.',
  'Try a comfortable learning activity or choose rest.',
  'Record what felt clear or confusing.',
  'Choose a hobby or reading break.',
  'Review the guide and note a question for a trusted adult or coach.',
  'Rest or review the first week.',
  'Choose an activity you enjoyed or try a different learning task.',
  'Watch a tutorial again if useful.',
  'Write down one thing that feels more familiar, if anything.',
  'Choose a seated or accessible option if preferred.',
  'Read a short chapter or reflect on a favorite topic.',
  'Choose rest or a gentle activity you already know.',
  'Review the week and adjust the schedule.',
  'Choose one practical skill to explore.',
  'Ask a qualified coach or trusted adult about technique if relevant.',
  'Try a comfortable activity or take a rest day.',
  'Note any questions without judging your body.',
  'Choose a study or reading session.',
  'Review your saved tutorials or bookmarks.',
  'Reflect on what has been enjoyable so far.',
  'Choose a project activity or a break.',
  'Review the written guide for a favorite activity.',
  'Write a short reflection on comfort and confidence.',
  'Choose a hobby or rest day.',
  'Plan what you would like to keep doing.',
  'Review your notes with a trusted person if you wish.',
  'Pick a comfortable activity or rest.',
  'Review your project without comparing appearance.',
  'Celebrate participation and choose whether to continue, pause or stop.',
];

export const PRACTICE_CATEGORY_LABELS: Record<PracticeProjectCategory, string> = {
  learning: 'Learning',
  reading: 'Reading',
  reflection: 'Reflection',
  movement: 'Gentle Movement',
  rest: 'Rest & Recovery',
  custom: 'Custom Project',
};

export interface SampleProjectTemplate {
  id: string;
  title: string;
  category: PracticeProjectCategory;
  description: string;
  whatYouMightLearn: string;
  practicalProgress: string;
  flexibleScheduleNote: string;
}

export const SAMPLE_PROJECT_TEMPLATES: SampleProjectTemplate[] = [
  {
    id: 'tpl-movement-learning',
    title: '30-Day Gentle Movement & Mobility Learning (Sample)',
    category: 'movement',
    description:
      'Optional movement learning, comfortable practice, rest, weekly reflections, and gradual progression — mobility and coordination may improve with practice, though results vary.',
    whatYouMightLearn:
      'How to move smoothly through gentle neck turns, shoulder-blade control, wall scapular glides, cat-cow, balance, and beginner calisthenics with good form.',
    practicalProgress:
      'Feeling more familiar and confident with comfortable variations — never promises height increases, facial changes, or a specific posture, and never rewards exercising through pain.',
    flexibleScheduleNote: 'Pick 2–4 comfortable days per week. Stop immediately if there is pain, dizziness, or numbness.',
  },
  {
    id: 'tpl-calm-exploration',
    title: '30-Day Calm Skill & Comfort Exploration (Sample)',
    category: 'learning',
    description:
      'An editable example mixing exploration, reading, reflection, optional tutorials, and rest. Every single day is optional.',
    whatYouMightLearn:
      'Which study pacing, tutorials, reading windows, or gentle movement options genuinely feel sustainable for you.',
    practicalProgress:
      'Having a clearer personal set of habits, saved notes, and questions for a teacher, trusted adult, or coach — never guaranteed physical changes.',
    flexibleScheduleNote: 'Pick 2–4 comfortable days per week, swap any day to rest, or pause anytime.',
  },
  {
    id: 'tpl-reading-familiarity',
    title: '30-Day Enjoyable Reading Practice (Sample)',
    category: 'reading',
    description:
      'Read short chapters or articles at your own pace with space to jot down ideas, questions, or rest days.',
    whatYouMightLearn:
      'How to notice main ideas, build comfortable reading stamina, and pick books or manhwa you genuinely enjoy.',
    practicalProgress:
      'Feeling more familiar with a chosen book or topic and collecting notes you can revisit for school or curiosity.',
    flexibleScheduleNote: 'Read a page or two when busy, skip without penalty, or switch books mid-month.',
  },
  {
    id: 'tpl-balance-coordination',
    title: '30-Day Balance & Seated Mobility Exploration (Sample)',
    category: 'movement',
    description:
      'Explore gentle balance, posture, walking, or seated tutorials using official NHS guides — learning technique with a knowledgeable adult or coach if helpful.',
    whatYouMightLearn:
      'Basic movement cues, easier supported variations, and when resting feels wiser than pushing.',
    practicalProgress:
      'Learning a movement safely with guidance and noticing what feels steady or comfortable — no visible transformation promised.',
    flexibleScheduleNote: 'Stop immediately if pain, dizziness, or unusual breathlessness occurs. Rest days count equally.',
  },
  {
    id: 'tpl-quiet-reflection',
    title: '30-Day Quiet Reflection & Values Practice (Sample)',
    category: 'reflection',
    description:
      'Optional secular or personally meaningful pauses for gratitude, grounding, study notes, and unhurried thinking.',
    whatYouMightLearn:
      'Simple ways to notice stress early, celebrate small effort, and check in with what matters to you.',
    practicalProgress:
      'A private notebook of reflections showing what helped on calm and busy days alike.',
    flexibleScheduleNote: 'Write one sentence or simply pause — blank days create zero debt.',
  },
];

export function buildThirtyDays(customPrompts?: string[]): PracticeDayEntry[] {
  return Array.from({ length: 30 }, (_, idx) => ({
    day: idx + 1,
    prompt: customPrompts?.[idx] ?? SAMPLE_30_DAY_PROMPTS[idx] ?? 'Optional practice or rest day.',
    status: 'planned',
  }));
}

export function createProjectFromTemplate(
  template: {
    id?: string;
    title: string;
    category: PracticeProjectCategory;
    description: string;
    whatYouMightLearn: string;
    practicalProgress: string;
    flexibleScheduleNote: string;
    isSample?: boolean;
  },
  startDate = toLocalDateKey(),
  nowIso = new Date().toISOString(),
): PracticeProject {
  return {
    id: template.id ?? `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: template.title,
    category: template.category,
    description: template.description,
    whatYouMightLearn: template.whatYouMightLearn,
    practicalProgress: template.practicalProgress,
    startDate,
    flexibleScheduleNote: template.flexibleScheduleNote,
    status: 'active',
    days: buildThirtyDays(),
    weeklyReflections: {},
    isSample: template.isSample,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function createDefaultPracticeJournalState(todayKey = toLocalDateKey()): PracticeJournalState {
  const sample = createProjectFromTemplate(
    {
      ...SAMPLE_PROJECT_TEMPLATES[0],
      id: 'sample-30day-exploration',
      isSample: true,
    },
    todayKey,
  );
  return {
    activeProjectId: sample.id,
    projects: [sample],
  };
}

export function getScheduledDateForDay(startDate: string, dayNumber: number): string {
  return addDays(startDate, Math.max(0, dayNumber - 1));
}

export function summarizePracticeProject(project: PracticeProject): {
  completedDays: number;
  restDays: number;
  skippedDays: number;
  notesCount: number;
  weeklyReflectionsCount: number;
  totalReflectionsSaved: number;
  xpEarned: number;
} {
  let completedDays = 0;
  let restDays = 0;
  let skippedDays = 0;
  let notesCount = 0;
  let xpEarned = 0;
  for (const d of project.days) {
    if (d.status === 'completed') completedDays += 1;
    else if (d.status === 'rest') restDays += 1;
    else if (d.status === 'skipped') skippedDays += 1;
    if (d.note && d.note.trim()) notesCount += 1;
    xpEarned += Math.max(0, d.xpAwarded ?? 0);
  }
  const weeklyReflectionsCount = Object.values(project.weeklyReflections).filter(
    (v) => typeof v === 'string' && v.trim().length > 0,
  ).length;
  return {
    completedDays,
    restDays,
    skippedDays,
    notesCount,
    weeklyReflectionsCount,
    totalReflectionsSaved: notesCount + weeklyReflectionsCount,
    xpEarned,
  };
}

export function getPracticeXpForDate(projects: PracticeProject[], dateKey: string): number {
  return projects.reduce(
    (sum, proj) =>
      sum +
      proj.days
        .filter((d) => d.dateKey === dateKey)
        .reduce((ds, d) => ds + Math.max(0, d.xpAwarded ?? 0), 0),
    0,
  );
}

export function getTotalPracticeXp(projects: PracticeProject[]): number {
  return projects.reduce(
    (sum, proj) => sum + proj.days.reduce((ds, d) => ds + Math.max(0, d.xpAwarded ?? 0), 0),
    0,
  );
}
