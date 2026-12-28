import type {
  AiSettingsState,
  AppState,
  BookEntry,
  HobbyItem,
  Quest,
  StudyTask,
  UserPreferences,
} from '../types/models';
import { SCHEMA_VERSION } from '../types/models';
import { addDays, toLocalDateKey } from './dates';
import { createDefaultManualsState } from './manuals';
import { createDefaultMemoryState } from './memory';
import { createDefaultPracticeJournalState } from './practiceJournal';
import { createDefaultQuizzesState } from './quizzes';
import { DEFAULT_FAVORITE_MANHWA } from './themes';
import { createInitialTimerState } from './timer';
import { createDefaultWallpaperState } from './wallpapers';

export function createDefaultPreferences(): UserPreferences {
  return {
    displayName: '',
    studySubjects: ['Mathematics', 'Literature', 'Science'],
    favoriteHobbies: ['Manhwa', 'Music'],
    favoriteManhwa: [...DEFAULT_FAVORITE_MANHWA],
    availableMinutesPerDay: 45,
    movementPreferences: {
      posture: 'either',
      space: 'small',
      equipment: 'None (wall or chair optional)',
      comfortNote: '',
    },
    includeReflection: true,
    includeSpiritual: false,
    chosenTradition: '',
    dairyPreference: 'dairy-welcome',
    allergiesAndDislikes: [],
    languageMode: 'secular',
    theme: 'shadow-system',
    accent: 'jade',
    textSize: 'normal',
    reducedMotion: 'system',
    performanceMode: 'standard',
    visualEffectsEnabled: true,
    soundEffectsEnabled: false,
    showXpAndLevels: true,
    quietTimerAlerts: false,
    voice: {
      microphoneConsentGiven: false,
      spokenResponsesEnabled: false,
      muted: false,
      speechRate: 0.95,
      pitchCents: 60,
      effect: 'soft',
      ttsEngine: 'auto',
      piperVoice: 'en_GB-jenny_dioco-medium',
    },
    reminders: {
      enabled: false,
      time: '17:30',
      label: 'Check what feels doable on your Daily Path today.',
    },
  };
}

export function createDefaultAiSettings(): AiSettingsState {
  return {
    providerMode: 'local',
    geminiLiveTokenEndpoint: '/api/gemini-live-token',
    geminiLiveModel: 'gemini-4-live',
    geminiLiveVoice: 'Aoede',
    customChatProxyEndpoint: '/api/ai-chat',
    remoteConsentGiven: false,
    shareQuestsContext: true,
    shareMemoriesContext: true,
    shareJournalsConsent: false,
    shareHealthNotesConsent: false,
    enableLiveWebSearchTool: false,
    weatherCity: '',
  };
}

export function createSampleQuests(todayKey = toLocalDateKey(), nowIso = new Date().toISOString()): Quest[] {
  return [
    {
      id: 'sample-quest-study',
      title: 'Review one concept quietly',
      category: 'learning',
      description: 'Pick one small idea from a subject you are studying and summarize it in your own words. (Sample quest — edit or delete anytime.)',
      durationMinutes: 20,
      difficulty: 'steady',
      recurrence: 'weekdays',
      scheduledDate: todayKey,
      timeSlot: 'afternoon',
      status: 'active',
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample-quest-movement',
      title: 'Gentle walk or mobility break',
      category: 'movement',
      description: 'Take a comfortable 10-minute walk, seated shoulder rolls, or supported sit-to-stands. Stop anytime if anything feels uncomfortable.',
      durationMinutes: 10,
      difficulty: 'gentle',
      recurrence: 'daily',
      scheduledDate: todayKey,
      timeSlot: 'afternoon',
      status: 'active',
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample-quest-hobby',
      title: 'Read a chapter or enjoy a hobby',
      category: 'entertainment',
      description: 'Enjoy a manhwa chapter, music playlist, comic, or game just for fun — valid even if nothing else got done today.',
      durationMinutes: 20,
      difficulty: 'gentle',
      recurrence: 'daily',
      scheduledDate: todayKey,
      timeSlot: 'evening',
      status: 'active',
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample-quest-rest',
      title: 'Choose rest & a glass of water',
      category: 'self-care',
      description: 'Take a quiet unhurried pause, hydrate, and let your mind rest. Rest counts equally.',
      durationMinutes: 10,
      difficulty: 'gentle',
      recurrence: 'daily',
      scheduledDate: todayKey,
      timeSlot: 'anytime',
      status: 'active',
      isRestOption: true,
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample-quest-reading',
      title: 'Read a few pages of a chosen book',
      category: 'reading',
      description: 'Read for enjoyment — track pages if you like, or close the tracker and just read.',
      durationMinutes: 15,
      difficulty: 'gentle',
      recurrence: 'daily',
      scheduledDate: todayKey,
      timeSlot: 'evening',
      status: 'active',
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample-quest-reflect',
      title: 'Two-minute breathing or grounding pause',
      category: 'reflection',
      description: 'Try soft unforced breathing or eyes-open grounding. Stop anytime if it feels uneasy.',
      durationMinutes: 5,
      difficulty: 'gentle',
      recurrence: 'daily',
      scheduledDate: todayKey,
      timeSlot: 'evening',
      status: 'active',
      isRestOption: true,
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function createSampleStudyTasks(todayKey = toLocalDateKey(), nowIso = new Date().toISOString()): StudyTask[] {
  return [
    {
      id: 'sample-task-1',
      subject: 'Mathematics',
      title: 'Review one concept from class notes',
      dueDate: addDays(todayKey, 2),
      notes: 'Focus on understanding the idea rather than finishing a huge set.',
      completed: false,
      isSample: true,
      createdAt: nowIso,
    },
    {
      id: 'sample-task-2',
      subject: 'Science',
      title: 'Practice three short questions',
      dueDate: addDays(todayKey, 4),
      notes: 'Check answers kindly and note one thing to ask a teacher.',
      completed: false,
      isSample: true,
      createdAt: nowIso,
    },
    {
      id: 'sample-task-3',
      subject: 'Literature',
      title: 'Organize notes from the last chapter',
      dueDate: addDays(todayKey, 6),
      completed: false,
      isSample: true,
      createdAt: nowIso,
    },
  ];
}

export function createSampleBooks(nowIso = new Date().toISOString()): BookEntry[] {
  return [
    {
      id: 'sample-book-1',
      title: 'Your current favorite book (sample)',
      author: 'Optional',
      enjoyingUnmeasured: true,
      finished: false,
      notes: 'Rename this or add a real book you are reading for class or pleasure.',
      isSample: true,
      updatedAt: nowIso,
    },
  ];
}

export function createSampleHobbies(nowIso = new Date().toISOString()): HobbyItem[] {
  return [
    {
      id: 'sample-hobby-1',
      title: 'Favorite manhwa series (sample)',
      kind: 'manhwa',
      currentChapter: 'Chapter 1',
      notes: 'Replace with whatever title you are reading manually — no external scraping.',
      sessionsCount: 0,
      isSample: true,
      updatedAt: nowIso,
    },
    {
      id: 'sample-hobby-2',
      title: 'Evening music break (sample)',
      kind: 'music',
      notes: 'Put on a calming playlist and step away from screens for a bit.',
      sessionsCount: 0,
      isSample: true,
      updatedAt: nowIso,
    },
  ];
}

export function createInitialAppState(todayKey = toLocalDateKey()): AppState {
  const nowIso = new Date().toISOString();
  return {
    meta: {
      schemaVersion: SCHEMA_VERSION,
      onboardingCompleted: false,
      onboardingSkipped: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      sampleDataPresent: true,
    },
    preferences: createDefaultPreferences(),
    quests: createSampleQuests(todayKey, nowIso),
    completions: [],
    timer: createInitialTimerState(25, 5),
    study: {
      subjects: ['Mathematics', 'Literature', 'Science'],
      tasks: createSampleStudyTasks(todayKey, nowIso),
      books: createSampleBooks(nowIso),
    },
    hobbies: createSampleHobbies(nowIso),
    movement: {
      logs: [],
      discomfortPaused: false,
      bookmarkedIds: [],
    },
    // Never include private sample skin check-ins, journal entries, or memories.
    skin: [],
    reflections: [],
    unlocks: {
      selectedCompanionIcon: 'lantern',
      unlockedBadgeIds: [],
      unlockedAccentIds: ['meadow', 'jade'],
      lastCelebratedLevel: 1,
    },
    memories: createDefaultMemoryState(),
    conversation: [],
    manuals: createDefaultManualsState(),
    wallpaper: createDefaultWallpaperState(),
    aiSettings: createDefaultAiSettings(),
    quizzes: createDefaultQuizzesState(),
    practiceJournal: createDefaultPracticeJournalState(todayKey),
  };
}
