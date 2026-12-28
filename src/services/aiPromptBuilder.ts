import type { AppState } from '../types/models';
import { toLocalDateKey } from '../domain/dates';
import { retrieveRelevantMemories } from '../domain/memory';
import { analyzePatterns } from '../domain/patterns';
import { buildVoiceContextSnapshot } from '../domain/voiceCommands';

export interface MinimalAiContextPayload {
  dateKey: string;
  localTimeZone: string;
  dairyPreference: 'dairy-welcome' | 'plant-based';
  languageMode: 'secular' | 'personal';
  chosenTradition?: string;
  displayName: string;
  activeTheme: string;
  favoriteManhwa?: string[];
  quests?: {
    plannedTitles: string[];
    completedTitles: string[];
    openTitles: string[];
    skippedTitles: string[];
    restDoneToday: boolean;
  };
  studySummary?: {
    focusSessionsToday: number;
    openStudyTasks: number;
    activeBooks: string[];
  };
  movementSummary?: {
    totalComfortableLogs: number;
    recentCompletedActivities: Array<{ dateKey: string; title: string; effort?: string }>;
    recentRestDates: string[];
    lastCheckIn?: {
      dateKey: string;
      experienceLevel: string;
      comfort: string;
      availableEquipment: string[];
      interests: string[];
    };
  };
  relevantMemories?: Array<{ category: string; content: string }>;
  patterns?: Array<{ title: string; evidenceDates: string[] }>;
  recentJournals?: Array<{ dateKey: string; moodWord?: string; text: string }>;
  recentSkinNotes?: Array<{ dateKey: string; tags: string[]; note?: string }>;
}

/**
 * Builds the smallest relevant context payload honoring every user consent switch.
 * Private journals and skin/health notes are strictly omitted unless explicitly consented.
 * Camera data is NEVER included.
 */
export function buildMinimalAiContext(
  state: AppState,
  userQuery: string,
  todayKey = toLocalDateKey(),
): MinimalAiContextPayload {
  const ai = state.aiSettings;
  const payload: MinimalAiContextPayload = {
    dateKey: todayKey,
    localTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'local',
    dairyPreference: state.preferences.dairyPreference,
    languageMode: state.preferences.languageMode,
    chosenTradition: state.preferences.chosenTradition || undefined,
    displayName: state.preferences.displayName.trim() || 'there',
    activeTheme: state.preferences.theme,
  };

  if (state.preferences.favoriteManhwa?.length) {
    payload.favoriteManhwa = state.preferences.favoriteManhwa.slice(0, 12);
  }

  if (ai.shareQuestsContext) {
    const snap = buildVoiceContextSnapshot(state, todayKey);
    const completedSet = new Set(snap.completedToday.map((c) => c.questId));
    const openTitles = snap.plannedQuests
      .filter((q) => !completedSet.has(q.id))
      .map((q) => q.title);
    payload.quests = {
      plannedTitles: snap.plannedQuests.map((q) => q.title),
      completedTitles: snap.completedToday.map((c) => c.title),
      openTitles,
      skippedTitles: snap.skippedToday.map((q) => q.title),
      restDoneToday: snap.restDoneToday,
    };
    payload.studySummary = {
      focusSessionsToday: state.timer.sessions.filter((s) => s.dateKey === todayKey).length,
      openStudyTasks: state.study.tasks.filter((t) => !t.completed).length,
      activeBooks: state.study.books
        .filter((b) => !b.finished)
        .slice(0, 3)
        .map((b) => b.title),
    };
    const comfortableMoves = state.movement.logs.filter(
      (m) => m.feltComfortable && !m.isRest && m.activityId !== 'rest-recovery',
    );
    const restDatesSet = new Set<string>();
    for (const m of state.movement.logs) {
      if (m.isRest || m.activityId === 'rest-recovery') restDatesSet.add(m.dateKey);
    }
    for (const c of state.completions) {
      if (!c.undoneAt && c.isRestOption) restDatesSet.add(c.dateKey);
    }
    for (const proj of state.practiceJournal.projects) {
      for (const day of proj.days) {
        if (day.status === 'rest' && day.dateKey) restDatesSet.add(day.dateKey);
      }
    }
    payload.movementSummary = {
      totalComfortableLogs: comfortableMoves.length,
      recentCompletedActivities: comfortableMoves.slice(0, 6).map((m) => ({
        dateKey: m.dateKey,
        title: m.routineTitle || m.activityTitle,
        effort: m.effort,
      })),
      recentRestDates: Array.from(restDatesSet).sort().reverse().slice(0, 7),
      ...(state.movement.lastCheckIn
        ? {
            lastCheckIn: {
              dateKey: state.movement.lastCheckIn.dateKey,
              experienceLevel: state.movement.lastCheckIn.experienceLevel,
              comfort: state.movement.lastCheckIn.comfort,
              availableEquipment: state.movement.lastCheckIn.availableEquipment,
              interests: state.movement.lastCheckIn.interests,
            },
          }
        : {}),
    };
    const patterns = analyzePatterns(state.quests, state.completions, todayKey);
    if (patterns.length > 0) {
      payload.patterns = patterns.slice(0, 3).map((p) => ({
        title: p.title,
        evidenceDates: p.evidenceDates,
      }));
    }
  }

  if (ai.shareMemoriesContext && state.memories.enabled) {
    const relevant = retrieveRelevantMemories(state.memories, userQuery, 5);
    if (relevant.length > 0) {
      payload.relevantMemories = relevant.map((m) => ({
        category: m.category,
        content: m.content,
      }));
    }
  }

  // Strictly opt-in: NEVER sent unless explicitly toggled on by the user.
  if (ai.shareJournalsConsent && state.reflections.length > 0) {
    payload.recentJournals = state.reflections.slice(0, 3).map((j) => ({
      dateKey: j.dateKey,
      moodWord: j.moodWord,
      text: j.text.slice(0, 300),
    }));
  }

  if (ai.shareHealthNotesConsent && state.skin.length > 0) {
    payload.recentSkinNotes = state.skin.slice(0, 3).map((s) => ({
      dateKey: s.dateKey,
      tags: s.tags,
      note: s.note?.slice(0, 200),
    }));
  }

  return payload;
}

export function buildDailyPathSystemInstruction(context: MinimalAiContextPayload): string {
  return [
    `You are Rose, the calm, witty, clear, and natural AI assistant inside Daily Path.${context.displayName && context.displayName !== 'there' ? ` Address the user as ${context.displayName}.` : ''}`,
    'Tone: friendly, respectful, lightly witty when appropriate, grounded, and clear. Never romantic, flirty, overly familiar, or possessive.',
    'Keep replies concise by default (2–4 crisp sentences), and expand thoughtfully when the user asks for detail.',
    'If sincerely asked, state honestly that you are Rose, an automated AI assistant — never claim to be human, a clinician, or ChatGPT.',
    'When asked "How am I doing today?", mention ONLY actual completed and open quests from the verified context below — never invent progress.',
    'Strict wellbeing rules:',
    '- Rest is valid and creates zero debt. Never guilt the user or penalize missed exercise; offer optional rescheduling or rest kindly.',
    '- Never score attractiveness, symmetry, skin tone, pores, BMI, weight targets, calorie budgets, fasting schedules, or supplement doses.',
    '- Respect that the user is vegetarian and does not eat eggs, meat, or fish (and avoid dairy when dairyPreference is plant-based).',
    '- Avoid medical or mental-health diagnosis and personalized training prescriptions. If pain, dizziness, faintness, or serious distress is reported, advise stopping activity and contacting a trusted adult or qualified professional.',
    '- Camera images are NEVER sent to you or saved by Daily Path. Never claim you can see the user or diagnose skin conditions from images.',
    '- When asked about completed activities or rest days, cite ONLY verified entries from movementSummary/quests below — never invent logs.',
    '- Respect secular or personally chosen spiritual preferences; never impose a religion or claim supernatural results.',
    '- Never claim records were modified unless confirmed by a tool/action; clarify ambiguity first.',
    `Current verified local context (JSON): ${JSON.stringify(context)}`,
  ].join('\n');
}

export const GEMINI_LIVE_FUNCTION_DECLARATIONS = [
  {
    name: 'get_today_quests',
    description: 'Reads the user’s actual planned, completed, open, and skipped quests for today.',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'get_current_datetime',
    description: 'Reads the current local date, time, and time zone from the user device.',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'get_weather',
    description: 'Fetches current weather for a city via Open-Meteo when network access is available.',
    parameters: {
      type: 'object',
      properties: { city: { type: 'string', description: 'City name provided by the user' } },
      required: ['city'],
    },
  },
  {
    name: 'reschedule_quest',
    description: 'Moves a quest occurrence to a target YYYY-MM-DD date.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        targetDateKey: { type: 'string', description: 'YYYY-MM-DD' },
      },
      required: ['query', 'targetDateKey'],
    },
  },
  {
    name: 'change_theme',
    description: 'Switches the Daily Path visual theme (e.g., shadow-system, murim-sanctuary, regression-archive, hunter-interface, celestial-library, neon-arena).',
    parameters: {
      type: 'object',
      properties: { themeId: { type: 'string' } },
      required: ['themeId'],
    },
  },
  {
    name: 'open_route',
    description: 'Navigates to a section like manuals, quizzes, gallery, quests, study, or progress.',
    parameters: {
      type: 'object',
      properties: { route: { type: 'string' } },
      required: ['route'],
    },
  },
  {
    name: 'save_memory',
    description: 'Saves a durable preference or goal ONLY when the user explicitly asks to remember it.',
    parameters: {
      type: 'object',
      properties: {
        category: { type: 'string' },
        content: { type: 'string' },
      },
      required: ['content'],
    },
  },
  {
    name: 'forget_memory',
    description: 'Deletes matching saved user memories when explicitly requested.',
    parameters: {
      type: 'object',
      properties: { query: { type: 'string' } },
      required: ['query'],
    },
  },
  {
    name: 'analyze_patterns',
    description: 'Returns evidence-backed completion and skip patterns with dates.',
    parameters: { type: 'object', properties: {} },
  },
] as const;
