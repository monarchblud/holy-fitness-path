import {
  SCHEMA_VERSION,
  STORAGE_KEYS,
  type AiSettingsState,
  type AppMeta,
  type AppState,
  type CompletionEvent,
  type ConversationMessage,
  type ExportEnvelope,
  type HobbyItem,
  type JournalEntry,
  type ManualsState,
  type MemoryState,
  type MovementData,
  type PerformanceMode,
  type PracticeJournalState,
  type Quest,
  type QuizzesState,
  type RoseEffectId,
  type RoseTtsEngine,
  type SkinCheckIn,
  type StudyData,
  type TimerState,
  type UnlocksState,
  type UserPreferences,
  type WallpaperState,
} from '../types/models';
import { isValidDateKey, toLocalDateKey } from './dates';
import { computeLevelSummary } from './leveling';
import { createDefaultManualsState } from './manuals';
import { createDefaultMemoryState } from './memory';
import { createDefaultPracticeJournalState } from './practiceJournal';
import { createDefaultQuizzesState } from './quizzes';
import {
  createDefaultAiSettings,
  createDefaultPreferences,
  createInitialAppState,
} from './sampleData';
import { DEFAULT_FAVORITE_MANHWA, VALID_THEME_IDS } from './themes';
import { createInitialTimerState, syncTimer } from './timer';
import { createDefaultWallpaperState } from './wallpapers';
import { getActiveProfileId, getStorageKeyForProfile } from './profiles';

const VALID_CATEGORIES = new Set([
  'learning',
  'reading',
  'movement',
  'self-care',
  'reflection',
  'entertainment',
]);
const VALID_DIFFICULTIES = new Set(['gentle', 'steady', 'focused']);
const VALID_RECURRENCES = new Set(['once', 'daily', 'weekdays', 'weekends', 'weekly']);
const VALID_STATUSES = new Set(['active', 'paused', 'skipped']);
const VALID_THEMES = new Set<string>(VALID_THEME_IDS);
const VALID_ACCENTS = new Set(['meadow', 'amber', 'harbor', 'lavender', 'cedar', 'jade', 'gold']);
const VALID_TEXT_SIZES = new Set(['normal', 'large', 'xlarge']);
const VALID_ROSE_EFFECTS = new Set<string>(['clean', 'soft', 'dreamy', 'hologram']);
const VALID_TTS_ENGINES = new Set<string>(['auto', 'piper-local', 'browser']);

const DISALLOWED_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'attractiveness',
  'attractivenessScore',
  'bodyScore',
  'symmetryScore',
  'poreScore',
  'skinToneRank',
  'weightTarget',
  'calorieBudget',
  'calories',
  'bmi',
  'apiKey',
  'geminiApiKey',
  'openaiApiKey',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasUnsafeKeys(value: unknown, depth = 0): boolean {
  if (depth > 8 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some((item) => hasUnsafeKeys(item, depth + 1));
  for (const key of Object.keys(value)) {
    if (DISALLOWED_KEYS.has(key)) return true;
    if (hasUnsafeKeys((value as Record<string, unknown>)[key], depth + 1)) return true;
  }
  return false;
}

function readJsonKey<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonKey(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Loads each section from its own versioned localStorage key scoped to the active user profile.
 * `'default'` maps directly to legacy `daily-path:v1..v4:*` keys so existing users keep 100% of data.
 */
export function loadAppState(profileId = getActiveProfileId()): AppState {
  const defaults = createInitialAppState();
  if (typeof window === 'undefined' || !window.localStorage) {
    return defaults;
  }

  const keyFor = (baseKey: string) => getStorageKeyForProfile(baseKey, profileId);

  const meta = readJsonKey<AppMeta>(keyFor(STORAGE_KEYS.meta));
  const hasAnySavedSlice = Object.values(STORAGE_KEYS).some((k) => {
    try {
      return window.localStorage.getItem(keyFor(k)) !== null;
    } catch {
      return false;
    }
  });
  if (!meta && !hasAnySavedSlice) {
    return defaults;
  }

  const preferences = readJsonKey<Partial<UserPreferences>>(keyFor(STORAGE_KEYS.preferences));
  const quests = readJsonKey<Quest[]>(keyFor(STORAGE_KEYS.quests));
  const completions = readJsonKey<CompletionEvent[]>(keyFor(STORAGE_KEYS.completions));
  const timer = readJsonKey<TimerState>(keyFor(STORAGE_KEYS.timer));
  const study = readJsonKey<StudyData>(keyFor(STORAGE_KEYS.study));
  const hobbies = readJsonKey<HobbyItem[]>(keyFor(STORAGE_KEYS.hobbies));
  const movement = readJsonKey<MovementData>(keyFor(STORAGE_KEYS.movement));
  const skin = readJsonKey<SkinCheckIn[]>(keyFor(STORAGE_KEYS.skin));
  const reflections = readJsonKey<JournalEntry[]>(keyFor(STORAGE_KEYS.reflections));
  const unlocks = readJsonKey<UnlocksState>(keyFor(STORAGE_KEYS.unlocks));

  // Schema v2/v3/v4 separate slices (safe defaults if migrating from older versions)
  const memories = readJsonKey<MemoryState>(keyFor(STORAGE_KEYS.memories));
  const conversation = readJsonKey<ConversationMessage[]>(keyFor(STORAGE_KEYS.conversation));
  const manuals = readJsonKey<ManualsState>(keyFor(STORAGE_KEYS.manuals));
  const wallpaper = readJsonKey<WallpaperState>(keyFor(STORAGE_KEYS.wallpaper));
  const aiSettings = readJsonKey<Partial<AiSettingsState>>(keyFor(STORAGE_KEYS.aiSettings));
  const quizzes = readJsonKey<QuizzesState>(keyFor(STORAGE_KEYS.quizzes));
  const practiceJournal = readJsonKey<PracticeJournalState>(keyFor(STORAGE_KEYS.practiceJournal));

  const defaultPrefs = createDefaultPreferences();
  const safePrefs: UserPreferences = {
    ...defaultPrefs,
    ...(preferences ?? {}),
    // Preserve any existing saved display name; keep blank for fresh installs until onboarding.
    displayName:
      typeof preferences?.displayName === 'string' && preferences.displayName.trim()
        ? preferences.displayName
        : defaultPrefs.displayName,
    favoriteManhwa:
      Array.isArray(preferences?.favoriteManhwa) && preferences.favoriteManhwa.length > 0
        ? preferences.favoriteManhwa.filter((t): t is string => typeof t === 'string').slice(0, 50)
        : [...DEFAULT_FAVORITE_MANHWA],
    movementPreferences: {
      ...defaultPrefs.movementPreferences,
      ...(preferences?.movementPreferences ?? {}),
    },
    voice: {
      ...defaultPrefs.voice,
      ...(preferences?.voice ?? {}),
      pitchCents:
        typeof preferences?.voice?.pitchCents === 'number' &&
        Number.isFinite(preferences.voice.pitchCents)
          ? Math.max(-600, Math.min(300, Math.round(preferences.voice.pitchCents)))
          : 60,
      effect:
        preferences?.voice?.effect && VALID_ROSE_EFFECTS.has(preferences.voice.effect)
          ? preferences.voice.effect
          : 'soft',
      ttsEngine:
        preferences?.voice?.ttsEngine && VALID_TTS_ENGINES.has(preferences.voice.ttsEngine)
          ? preferences.voice.ttsEngine
          : 'auto',
      piperVoice:
        typeof preferences?.voice?.piperVoice === 'string' && preferences.voice.piperVoice.trim()
          ? preferences.voice.piperVoice
          : 'en_GB-jenny_dioco-medium',
    },
    reminders: {
      ...defaultPrefs.reminders,
      ...(preferences?.reminders ?? {}),
    },
    // Preserve existing user's saved v1/v2 theme if they already chose one.
    theme:
      preferences?.theme && VALID_THEMES.has(preferences.theme)
        ? preferences.theme
        : defaultPrefs.theme,
    accent:
      preferences?.accent && VALID_ACCENTS.has(preferences.accent)
        ? preferences.accent
        : defaultPrefs.accent,
    performanceMode:
      preferences?.performanceMode === 'light' || preferences?.performanceMode === 'standard'
        ? preferences.performanceMode
        : 'standard',
    visualEffectsEnabled: preferences?.visualEffectsEnabled !== false,
    soundEffectsEnabled: Boolean(preferences?.soundEffectsEnabled),
  };

  const safeTimer = timer
    ? syncTimer({ ...createInitialTimerState(25, 5), ...timer }, Date.now())
    : defaults.timer;

  const safeCompletions = Array.isArray(completions) ? completions : [];
  const safeQuizzes: QuizzesState =
    quizzes && Array.isArray(quizzes.sessions) ? { sessions: quizzes.sessions } : createDefaultQuizzesState();
  const safePracticeJournal: PracticeJournalState =
    practiceJournal && Array.isArray(practiceJournal.projects)
      ? practiceJournal
      : createDefaultPracticeJournalState();
  const levelInfo = computeLevelSummary(
    safeCompletions,
    safeTimer.sessions ?? [],
    safeQuizzes.sessions,
    safePracticeJournal.projects,
  );

  const mergedWallpaper: WallpaperState =
    wallpaper && typeof wallpaper.selectedId === 'string'
      ? {
          ...createDefaultWallpaperState(),
          ...wallpaper,
          dashboardWallpaperId: wallpaper.dashboardWallpaperId ?? wallpaper.selectedId ?? 'default',
          roseWallpaperId: wallpaper.roseWallpaperId ?? 'star-sky',
          roseOverlayOpacity:
            typeof wallpaper.roseOverlayOpacity === 'number' ? wallpaper.roseOverlayOpacity : 0.52,
          favoriteIds: Array.isArray(wallpaper.favoriteIds)
            ? wallpaper.favoriteIds
            : createDefaultWallpaperState().favoriteIds,
          uploads: Array.isArray(wallpaper.uploads) ? wallpaper.uploads : [],
        }
      : createDefaultWallpaperState();

  return {
    meta: {
      ...defaults.meta,
      ...meta,
      schemaVersion: SCHEMA_VERSION,
    },
    preferences: safePrefs,
    quests: Array.isArray(quests) ? quests : defaults.quests,
    completions: safeCompletions,
    timer: safeTimer,
    study: study && Array.isArray(study.tasks) && Array.isArray(study.books) ? study : defaults.study,
    hobbies: Array.isArray(hobbies) ? hobbies : defaults.hobbies,
    movement:
      movement && Array.isArray(movement.logs)
        ? {
            logs: movement.logs,
            discomfortPaused: Boolean(movement.discomfortPaused),
            bookmarkedIds: Array.isArray(movement.bookmarkedIds) ? movement.bookmarkedIds : [],
            referenceReelNote:
              typeof movement.referenceReelNote === 'string'
                ? movement.referenceReelNote.slice(0, 1200)
                : undefined,
            customRoutines: Array.isArray(movement.customRoutines) ? movement.customRoutines : [],
            playerPrefs: movement.playerPrefs,
            lastCheckIn: movement.lastCheckIn,
            checkInHistory: Array.isArray(movement.checkInHistory) ? movement.checkInHistory : [],
          }
        : defaults.movement,
    skin: Array.isArray(skin) ? skin : [],
    reflections: Array.isArray(reflections) ? reflections : [],
    unlocks: {
      selectedCompanionIcon: unlocks?.selectedCompanionIcon ?? 'lantern',
      unlockedBadgeIds: levelInfo.unlockedBadgeIds,
      unlockedAccentIds: levelInfo.unlockedAccentIds,
      lastCelebratedLevel: unlocks?.lastCelebratedLevel ?? levelInfo.level,
    },
    memories:
      memories && Array.isArray(memories.items)
        ? { enabled: memories.enabled !== false, items: memories.items }
        : createDefaultMemoryState(),
    conversation: Array.isArray(conversation) ? conversation : [],
    manuals: manuals && isPlainObject(manuals.entries) ? manuals : createDefaultManualsState(),
    wallpaper: mergedWallpaper,
    aiSettings: {
      ...createDefaultAiSettings(),
      ...(aiSettings ?? {}),
      // Never auto-opt-in sensitive journals/health notes on migration
      shareJournalsConsent: Boolean(aiSettings?.shareJournalsConsent),
      shareHealthNotesConsent: Boolean(aiSettings?.shareHealthNotesConsent),
    },
    quizzes: safeQuizzes,
    practiceJournal: safePracticeJournal,
  };
}

export function saveAppStateSlice<K extends keyof AppState>(
  slice: K,
  value: AppState[K],
  profileId = getActiveProfileId(),
): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  return writeJsonKey(getStorageKeyForProfile(STORAGE_KEYS[slice], profileId), value);
}

export function saveFullAppState(state: AppState, profileId = getActiveProfileId()): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  const keys = Object.keys(STORAGE_KEYS) as Array<keyof AppState>;
  return keys.every((key) => saveAppStateSlice(key, state[key], profileId));
}

export function clearAllAppData(profileId = getActiveProfileId()): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  for (const key of Object.values(STORAGE_KEYS)) {
    try {
      window.localStorage.removeItem(getStorageKeyForProfile(key, profileId));
    } catch {
      // Ignore cleanup errors
    }
  }
}

export function createExportEnvelope(state: AppState): ExportEnvelope {
  return {
    app: 'daily-path',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: state,
  };
}

export function downloadExportFile(state: AppState): void {
  const envelope = createExportEnvelope(state);
  const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `daily-path-backup-${toLocalDateKey()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface ImportPreview {
  valid: true;
  exportedAt: string;
  schemaVersion: number;
  counts: {
    quests: number;
    completions: number;
    focusSessions: number;
    studyTasks: number;
    books: number;
    hobbies: number;
    movementLogs: number;
    skinCheckIns: number;
    journalEntries: number;
    memories: number;
    conversationMessages: number;
  };
  displayName: string;
  dairyPreference: string;
  warnings: string[];
  state: AppState;
}

export interface ImportValidationError {
  valid: false;
  errors: string[];
}

export type ImportValidationResult = ImportPreview | ImportValidationError;

/**
 * Validates both schema v1 and v2 backup exports strictly before replacing local data.
 * Rejects API keys, unsafe prototype keys, and appearance/weight scoring fields.
 */
export function validateAndPreviewImport(jsonText: string): ImportValidationResult {
  if (typeof jsonText !== 'string' || !jsonText.trim()) {
    return { valid: false, errors: ['The selected file is empty.'] };
  }
  if (jsonText.length > 5_000_000) {
    return { valid: false, errors: ['The file is larger than the 5 MB safety limit.'] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { valid: false, errors: ['This file is not valid JSON. Please choose a Daily Path backup file.'] };
  }

  if (!isPlainObject(parsed)) {
    return { valid: false, errors: ['Backup data must be a JSON object.'] };
  }

  if (hasUnsafeKeys(parsed)) {
    return {
      valid: false,
      errors: [
        'This file contains unsupported or disallowed fields (such as unsafe keys, API keys, or appearance/weight scoring fields) and was rejected.',
      ],
    };
  }

  if (parsed.app !== 'daily-path') {
    return { valid: false, errors: ['Missing "app": "daily-path" header. This does not look like a Daily Path export.'] };
  }

  if (
    typeof parsed.schemaVersion !== 'number' ||
    parsed.schemaVersion > SCHEMA_VERSION ||
    parsed.schemaVersion < 1
  ) {
    return {
      valid: false,
      errors: [`Unsupported schema version (${String(parsed.schemaVersion)}). Expected 1 or ${SCHEMA_VERSION}.`],
    };
  }

  if (!isPlainObject(parsed.data)) {
    return { valid: false, errors: ['Backup file is missing its "data" section.'] };
  }

  const d = parsed.data;
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!isPlainObject(d.preferences)) errors.push('Preferences section is missing or invalid.');
  if (!Array.isArray(d.quests)) errors.push('Quests section must be a list.');
  if (!Array.isArray(d.completions)) errors.push('Completion events section must be a list.');

  const quests: Quest[] = [];
  if (Array.isArray(d.quests)) {
    const seenIds = new Set<string>();
    for (let i = 0; i < d.quests.length; i++) {
      const q = d.quests[i];
      if (
        !isPlainObject(q) ||
        typeof q.id !== 'string' ||
        !q.id.trim() ||
        typeof q.title !== 'string' ||
        !q.title.trim() ||
        typeof q.category !== 'string' ||
        !VALID_CATEGORIES.has(q.category) ||
        typeof q.difficulty !== 'string' ||
        !VALID_DIFFICULTIES.has(q.difficulty) ||
        typeof q.recurrence !== 'string' ||
        !VALID_RECURRENCES.has(q.recurrence) ||
        typeof q.scheduledDate !== 'string' ||
        !isValidDateKey(q.scheduledDate) ||
        typeof q.status !== 'string' ||
        !VALID_STATUSES.has(q.status)
      ) {
        errors.push(`Quest entry #${i + 1} is missing required fields or has an invalid value.`);
        continue;
      }
      if (seenIds.has(q.id)) {
        warnings.push(`Duplicate quest ID "${q.id}" was skipped during preview.`);
        continue;
      }
      seenIds.add(q.id);
      quests.push({
        id: q.id,
        title: q.title.trim().slice(0, 140),
        category: q.category as Quest['category'],
        description: typeof q.description === 'string' ? q.description.slice(0, 600) : '',
        durationMinutes:
          typeof q.durationMinutes === 'number' && Number.isFinite(q.durationMinutes) && q.durationMinutes > 0
            ? Math.min(240, Math.round(q.durationMinutes))
            : undefined,
        difficulty: q.difficulty as Quest['difficulty'],
        recurrence: q.recurrence as Quest['recurrence'],
        scheduledDate: q.scheduledDate,
        timeSlot:
          typeof q.timeSlot === 'string' &&
          ['morning', 'afternoon', 'evening', 'anytime'].includes(q.timeSlot)
            ? (q.timeSlot as Quest['timeSlot'])
            : 'anytime',
        status: q.status as Quest['status'],
        completionNote: typeof q.completionNote === 'string' ? q.completionNote.slice(0, 400) : undefined,
        skippedDates: Array.isArray(q.skippedDates)
          ? q.skippedDates.filter((x): x is string => typeof x === 'string' && isValidDateKey(x))
          : undefined,
        extraDates: Array.isArray(q.extraDates)
          ? q.extraDates.filter((x): x is string => typeof x === 'string' && isValidDateKey(x))
          : undefined,
        isRestOption: Boolean(q.isRestOption),
        isSample: Boolean(q.isSample),
        createdAt: typeof q.createdAt === 'string' ? q.createdAt : new Date().toISOString(),
        updatedAt: typeof q.updatedAt === 'string' ? q.updatedAt : new Date().toISOString(),
      });
    }
  }

  const completions: CompletionEvent[] = [];
  if (Array.isArray(d.completions)) {
    const seenPairs = new Set<string>();
    const dailyXpTotals = new Map<string, number>();
    for (let i = 0; i < d.completions.length; i++) {
      const c = d.completions[i];
      if (
        !isPlainObject(c) ||
        typeof c.id !== 'string' ||
        typeof c.questId !== 'string' ||
        typeof c.dateKey !== 'string' ||
        !isValidDateKey(c.dateKey) ||
        typeof c.category !== 'string' ||
        !VALID_CATEGORIES.has(c.category) ||
        typeof c.xpAwarded !== 'number' ||
        !Number.isFinite(c.xpAwarded) ||
        c.xpAwarded < 0 ||
        c.xpAwarded > 10
      ) {
        errors.push(`Completion entry #${i + 1} is invalid or has an out-of-range XP value.`);
        continue;
      }
      const pairKey = `${c.questId}::${c.dateKey}`;
      if (!c.undoneAt && seenPairs.has(pairKey)) {
        warnings.push(`Duplicate active completion for quest on ${c.dateKey} was skipped.`);
        continue;
      }
      let safeXp = Math.round(c.xpAwarded);
      if (!c.undoneAt) {
        seenPairs.add(pairKey);
        const soFar = dailyXpTotals.get(c.dateKey) ?? 0;
        const clamped = Math.max(0, Math.min(safeXp, 30 - soFar));
        if (clamped < safeXp) {
          warnings.push(`XP for ${c.dateKey} was adjusted to stay within the 30 XP daily cap.`);
        }
        safeXp = clamped;
        dailyXpTotals.set(c.dateKey, soFar + safeXp);
      }
      completions.push({
        id: c.id,
        questId: c.questId,
        questTitle: typeof c.questTitle === 'string' ? c.questTitle : 'Quest',
        category: c.category as Quest['category'],
        isRestOption: Boolean(c.isRestOption),
        dateKey: c.dateKey,
        completedAt: typeof c.completedAt === 'string' ? c.completedAt : new Date().toISOString(),
        xpAwarded: safeXp,
        note: typeof c.note === 'string' ? c.note.slice(0, 400) : undefined,
        undoneAt: typeof c.undoneAt === 'string' ? c.undoneAt : undefined,
      });
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const base = createInitialAppState();
  const rawPrefs = d.preferences as Record<string, unknown>;
  const defaultPrefs = createDefaultPreferences();
  const mergedPrefs: UserPreferences = {
    ...defaultPrefs,
    displayName:
      typeof rawPrefs.displayName === 'string' && rawPrefs.displayName.trim()
        ? rawPrefs.displayName.slice(0, 60)
        : defaultPrefs.displayName,
    studySubjects: Array.isArray(rawPrefs.studySubjects)
      ? rawPrefs.studySubjects.filter((s): s is string => typeof s === 'string').slice(0, 20)
      : base.preferences.studySubjects,
    favoriteHobbies: Array.isArray(rawPrefs.favoriteHobbies)
      ? rawPrefs.favoriteHobbies.filter((s): s is string => typeof s === 'string').slice(0, 20)
      : base.preferences.favoriteHobbies,
    favoriteManhwa:
      Array.isArray(rawPrefs.favoriteManhwa) && rawPrefs.favoriteManhwa.length > 0
        ? rawPrefs.favoriteManhwa.filter((s): s is string => typeof s === 'string').slice(0, 50)
        : [...DEFAULT_FAVORITE_MANHWA],
    availableMinutesPerDay:
      typeof rawPrefs.availableMinutesPerDay === 'number' && rawPrefs.availableMinutesPerDay > 0
        ? Math.min(360, Math.round(rawPrefs.availableMinutesPerDay))
        : 45,
    movementPreferences: isPlainObject(rawPrefs.movementPreferences)
      ? {
          posture:
            rawPrefs.movementPreferences.posture === 'seated' ||
            rawPrefs.movementPreferences.posture === 'standing' ||
            rawPrefs.movementPreferences.posture === 'either'
              ? rawPrefs.movementPreferences.posture
              : 'either',
          space:
            rawPrefs.movementPreferences.space === 'small' ||
            rawPrefs.movementPreferences.space === 'open' ||
            rawPrefs.movementPreferences.space === 'outdoor'
              ? rawPrefs.movementPreferences.space
              : 'small',
          equipment:
            typeof rawPrefs.movementPreferences.equipment === 'string'
              ? rawPrefs.movementPreferences.equipment.slice(0, 120)
              : 'None',
          comfortNote:
            typeof rawPrefs.movementPreferences.comfortNote === 'string'
              ? rawPrefs.movementPreferences.comfortNote.slice(0, 300)
              : '',
        }
      : base.preferences.movementPreferences,
    includeReflection: rawPrefs.includeReflection !== false,
    includeSpiritual: Boolean(rawPrefs.includeSpiritual),
    chosenTradition:
      typeof rawPrefs.chosenTradition === 'string' ? rawPrefs.chosenTradition.slice(0, 80) : '',
    dairyPreference: rawPrefs.dairyPreference === 'plant-based' ? 'plant-based' : 'dairy-welcome',
    allergiesAndDislikes: Array.isArray(rawPrefs.allergiesAndDislikes)
      ? rawPrefs.allergiesAndDislikes.filter((s): s is string => typeof s === 'string').slice(0, 30)
      : [],
    languageMode: rawPrefs.languageMode === 'personal' ? 'personal' : 'secular',
    theme:
      typeof rawPrefs.theme === 'string' && VALID_THEMES.has(rawPrefs.theme)
        ? (rawPrefs.theme as UserPreferences['theme'])
        : defaultPrefs.theme,
    accent:
      typeof rawPrefs.accent === 'string' && VALID_ACCENTS.has(rawPrefs.accent)
        ? (rawPrefs.accent as UserPreferences['accent'])
        : defaultPrefs.accent,
    textSize:
      typeof rawPrefs.textSize === 'string' && VALID_TEXT_SIZES.has(rawPrefs.textSize)
        ? (rawPrefs.textSize as UserPreferences['textSize'])
        : 'normal',
    reducedMotion:
      rawPrefs.reducedMotion === 'reduce' || rawPrefs.reducedMotion === 'no-preference'
        ? rawPrefs.reducedMotion
        : 'system',
    performanceMode: (rawPrefs.performanceMode === 'light'
      ? 'light'
      : 'standard') as PerformanceMode,
    visualEffectsEnabled: rawPrefs.visualEffectsEnabled !== false,
    soundEffectsEnabled: Boolean(rawPrefs.soundEffectsEnabled),
    showXpAndLevels: rawPrefs.showXpAndLevels !== false,
    quietTimerAlerts: Boolean(rawPrefs.quietTimerAlerts),
    voice: isPlainObject(rawPrefs.voice)
      ? {
          microphoneConsentGiven: Boolean(rawPrefs.voice.microphoneConsentGiven),
          spokenResponsesEnabled: Boolean(rawPrefs.voice.spokenResponsesEnabled),
          muted: Boolean(rawPrefs.voice.muted),
          speechRate:
            typeof rawPrefs.voice.speechRate === 'number' &&
            Number.isFinite(rawPrefs.voice.speechRate) &&
            rawPrefs.voice.speechRate >= 0.7 &&
            rawPrefs.voice.speechRate <= 1.3
              ? rawPrefs.voice.speechRate
              : 0.95,
          pitchCents:
            typeof rawPrefs.voice.pitchCents === 'number' &&
            Number.isFinite(rawPrefs.voice.pitchCents)
              ? Math.max(-600, Math.min(300, Math.round(rawPrefs.voice.pitchCents)))
              : 60,
          effect:
            typeof rawPrefs.voice.effect === 'string' && VALID_ROSE_EFFECTS.has(rawPrefs.voice.effect)
              ? (rawPrefs.voice.effect as RoseEffectId)
              : 'soft',
          ttsEngine:
            typeof rawPrefs.voice.ttsEngine === 'string' &&
            VALID_TTS_ENGINES.has(rawPrefs.voice.ttsEngine)
              ? (rawPrefs.voice.ttsEngine as RoseTtsEngine)
              : 'auto',
          piperVoice:
            typeof rawPrefs.voice.piperVoice === 'string' && rawPrefs.voice.piperVoice.trim()
              ? rawPrefs.voice.piperVoice.slice(0, 120)
              : 'en_GB-jenny_dioco-medium',
          preferredVoiceURI:
            typeof rawPrefs.voice.preferredVoiceURI === 'string'
              ? rawPrefs.voice.preferredVoiceURI.slice(0, 160)
              : undefined,
        }
      : base.preferences.voice,
    reminders: isPlainObject(rawPrefs.reminders)
      ? {
          enabled: Boolean(rawPrefs.reminders.enabled),
          time:
            typeof rawPrefs.reminders.time === 'string' && /^\d{2}:\d{2}$/.test(rawPrefs.reminders.time)
              ? rawPrefs.reminders.time
              : '17:30',
          label:
            typeof rawPrefs.reminders.label === 'string'
              ? rawPrefs.reminders.label.slice(0, 120)
              : base.preferences.reminders.label,
        }
      : base.preferences.reminders,
  };

  const study: StudyData =
    isPlainObject(d.study) && Array.isArray(d.study.tasks) && Array.isArray(d.study.books)
      ? {
          subjects: Array.isArray(d.study.subjects)
            ? d.study.subjects.filter((s): s is string => typeof s === 'string')
            : mergedPrefs.studySubjects,
          tasks: d.study.tasks.filter(isPlainObject) as unknown as StudyData['tasks'],
          books: d.study.books.filter(isPlainObject) as unknown as StudyData['books'],
        }
      : base.study;

  const timer: TimerState = isPlainObject(d.timer)
    ? syncTimer(
        {
          ...createInitialTimerState(),
          ...(d.timer as Partial<TimerState>),
          sessions: Array.isArray(d.timer.sessions)
            ? (d.timer.sessions.filter(isPlainObject) as unknown as TimerState['sessions'])
            : [],
        },
        Date.now(),
      )
    : base.timer;

  const hobbies: HobbyItem[] = Array.isArray(d.hobbies)
    ? (d.hobbies.filter(isPlainObject) as unknown as HobbyItem[])
    : [];
  const movement: MovementData =
    isPlainObject(d.movement) && Array.isArray(d.movement.logs)
      ? {
          logs: d.movement.logs.filter(isPlainObject) as unknown as MovementData['logs'],
          discomfortPaused: Boolean(d.movement.discomfortPaused),
          bookmarkedIds: Array.isArray(d.movement.bookmarkedIds)
            ? d.movement.bookmarkedIds.filter((id): id is string => typeof id === 'string')
            : [],
          referenceReelNote:
            typeof d.movement.referenceReelNote === 'string'
              ? d.movement.referenceReelNote.slice(0, 1200)
              : undefined,
          customRoutines: Array.isArray(d.movement.customRoutines)
            ? (d.movement.customRoutines.filter(
                (r) =>
                  isPlainObject(r) &&
                  typeof r.id === 'string' &&
                  typeof r.title === 'string' &&
                  Array.isArray(r.steps),
              ) as unknown as MovementData['customRoutines'])
            : [],
          playerPrefs: isPlainObject(d.movement.playerPrefs)
            ? {
                defaultRestSeconds:
                  typeof d.movement.playerPrefs.defaultRestSeconds === 'number' &&
                  Number.isFinite(d.movement.playerPrefs.defaultRestSeconds)
                    ? Math.max(0, Math.min(180, Math.round(d.movement.playerPrefs.defaultRestSeconds)))
                    : 20,
                audioCuesEnabled: d.movement.playerPrefs.audioCuesEnabled !== false,
                spokenCuesEnabled: Boolean(d.movement.playerPrefs.spokenCuesEnabled),
              }
            : undefined,
          lastCheckIn:
            isPlainObject(d.movement.lastCheckIn) &&
            typeof d.movement.lastCheckIn.id === 'string' &&
            typeof d.movement.lastCheckIn.comfort === 'string' &&
            typeof d.movement.lastCheckIn.experienceLevel === 'string'
              ? (d.movement.lastCheckIn as unknown as MovementData['lastCheckIn'])
              : undefined,
          checkInHistory: Array.isArray(d.movement.checkInHistory)
            ? (d.movement.checkInHistory
                .filter(
                  (c) =>
                    isPlainObject(c) &&
                    typeof c.id === 'string' &&
                    typeof c.comfort === 'string' &&
                    typeof c.experienceLevel === 'string',
                )
                .slice(0, 30) as unknown as MovementData['checkInHistory'])
            : [],
        }
      : { logs: [], discomfortPaused: false, bookmarkedIds: [], customRoutines: [], checkInHistory: [] };
  const skin: SkinCheckIn[] = Array.isArray(d.skin)
    ? (d.skin.filter(isPlainObject) as unknown as SkinCheckIn[])
    : [];
  const reflections: JournalEntry[] = Array.isArray(d.reflections)
    ? (d.reflections.filter(isPlainObject) as unknown as JournalEntry[])
    : [];

  const memories: MemoryState =
    isPlainObject(d.memories) && Array.isArray(d.memories.items)
      ? {
          enabled: d.memories.enabled !== false,
          items: d.memories.items.filter(isPlainObject) as unknown as MemoryState['items'],
        }
      : createDefaultMemoryState();
  const conversation: ConversationMessage[] = Array.isArray(d.conversation)
    ? (d.conversation.filter(isPlainObject) as unknown as ConversationMessage[]).slice(-60)
    : [];
  const manuals: ManualsState =
    isPlainObject(d.manuals) && isPlainObject(d.manuals.entries)
      ? (d.manuals as unknown as ManualsState)
      : createDefaultManualsState();
  const wallpaper: WallpaperState =
    isPlainObject(d.wallpaper) && typeof d.wallpaper.selectedId === 'string'
      ? { ...createDefaultWallpaperState(), ...(d.wallpaper as Partial<WallpaperState>) }
      : createDefaultWallpaperState();
  const aiSettings: AiSettingsState = isPlainObject(d.aiSettings)
    ? {
        ...createDefaultAiSettings(),
        ...(d.aiSettings as Partial<AiSettingsState>),
        // Always reset sensitive remote consent checkboxes on import for safety
        remoteConsentGiven: false,
        shareJournalsConsent: false,
        shareHealthNotesConsent: false,
      }
    : createDefaultAiSettings();

  const quizzes: QuizzesState =
    isPlainObject(d.quizzes) && Array.isArray(d.quizzes.sessions)
      ? { sessions: d.quizzes.sessions.filter(isPlainObject) as unknown as QuizzesState['sessions'] }
      : createDefaultQuizzesState();
  const practiceJournal: PracticeJournalState =
    isPlainObject(d.practiceJournal) && Array.isArray(d.practiceJournal.projects)
      ? {
          activeProjectId:
            typeof d.practiceJournal.activeProjectId === 'string'
              ? d.practiceJournal.activeProjectId
              : (d.practiceJournal.projects[0] as { id?: string } | undefined)?.id ?? null,
          projects: d.practiceJournal.projects.filter(
            isPlainObject,
          ) as unknown as PracticeJournalState['projects'],
        }
      : createDefaultPracticeJournalState();

  if (parsed.schemaVersion === 1) {
    warnings.push('Older v1 backup migrated cleanly to v4 with memories, manuals, wallpapers, quizzes, and 30-Day Practice Journal initialized.');
  } else if (parsed.schemaVersion === 2) {
    warnings.push('Older v2 backup migrated cleanly to v4 with Rose voice, themes, gallery, quizzes, and 30-Day Practice Journal initialized.');
  } else if (parsed.schemaVersion === 3) {
    warnings.push('Older v3 backup migrated cleanly to v4 with 30-Day Practice Journal initialized (all quizzes, XP, and quests preserved).');
  }

  const levelInfo = computeLevelSummary(
    completions,
    timer.sessions,
    quizzes.sessions,
    practiceJournal.projects,
  );
  const rawMeta = isPlainObject(d.meta) ? d.meta : {};

  const importedState: AppState = {
    meta: {
      schemaVersion: SCHEMA_VERSION,
      onboardingCompleted: rawMeta.onboardingCompleted !== false,
      onboardingSkipped: Boolean(rawMeta.onboardingSkipped),
      createdAt: typeof rawMeta.createdAt === 'string' ? rawMeta.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      sampleDataPresent:
        quests.some((q) => q.isSample) ||
        study.tasks.some((t) => t.isSample) ||
        study.books.some((b) => b.isSample) ||
        hobbies.some((h) => h.isSample),
    },
    preferences: mergedPrefs,
    quests,
    completions,
    timer,
    study,
    hobbies,
    movement,
    skin,
    reflections,
    unlocks: {
      selectedCompanionIcon: 'lantern',
      unlockedBadgeIds: levelInfo.unlockedBadgeIds,
      unlockedAccentIds: levelInfo.unlockedAccentIds,
      lastCelebratedLevel: levelInfo.level,
    },
    memories,
    conversation,
    manuals,
    wallpaper,
    aiSettings,
    quizzes,
    practiceJournal,
  };

  return {
    valid: true,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : 'Unknown date',
    schemaVersion: parsed.schemaVersion,
    counts: {
      quests: quests.length,
      completions: completions.filter((c) => !c.undoneAt).length,
      focusSessions: timer.sessions.length,
      studyTasks: study.tasks.length,
      books: study.books.length,
      hobbies: hobbies.length,
      movementLogs: movement.logs.length,
      skinCheckIns: skin.length,
      journalEntries: reflections.length,
      memories: memories.items.length,
      conversationMessages: conversation.length,
    },
    displayName: mergedPrefs.displayName || '(not set)',
    dairyPreference: mergedPrefs.dairyPreference === 'plant-based' ? 'Fully plant-based' : 'Dairy welcome (egg-free)',
    warnings,
    state: importedState,
  };
}

export function stripSampleData(state: AppState): AppState {
  return {
    ...state,
    meta: {
      ...state.meta,
      sampleDataPresent: false,
      updatedAt: new Date().toISOString(),
    },
    quests: state.quests.filter((q) => !q.isSample),
    study: {
      ...state.study,
      tasks: state.study.tasks.filter((t) => !t.isSample),
      books: state.study.books.filter((b) => !b.isSample),
    },
    hobbies: state.hobbies.filter((h) => !h.isSample),
    practiceJournal: {
      ...state.practiceJournal,
      projects: state.practiceJournal.projects.filter((p) => !p.isSample),
      activeProjectId: state.practiceJournal.projects.find(
        (p) => !p.isSample && p.id === state.practiceJournal.activeProjectId,
      )?.id ?? state.practiceJournal.projects.find((p) => !p.isSample)?.id ?? null,
    },
  };
}
