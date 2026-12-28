export const SCHEMA_VERSION = 4 as const;

export const STORAGE_KEYS = {
  meta: 'daily-path:v1:meta',
  preferences: 'daily-path:v1:preferences',
  quests: 'daily-path:v1:quests',
  completions: 'daily-path:v1:completions',
  timer: 'daily-path:v1:timer',
  study: 'daily-path:v1:study',
  hobbies: 'daily-path:v1:hobbies',
  movement: 'daily-path:v1:movement',
  skin: 'daily-path:v1:skin',
  reflections: 'daily-path:v1:reflections',
  unlocks: 'daily-path:v1:unlocks',
  // Added in schema v2 (separate keys preserve all v1 data seamlessly)
  memories: 'daily-path:v2:memories',
  conversation: 'daily-path:v2:conversation',
  manuals: 'daily-path:v2:manuals',
  wallpaper: 'daily-path:v2:wallpaper',
  aiSettings: 'daily-path:v2:ai-settings',
  // Added in schema v3 (separate key preserves all v1/v2 data seamlessly)
  quizzes: 'daily-path:v3:quizzes',
  // Added in schema v4 (separate keys preserve all v1/v2/v3 data seamlessly)
  practiceJournal: 'daily-path:v4:practice-journal',
} as const;

export type NavRoute =
  | 'today'
  | 'quests'
  | 'calendar'
  | 'journal30'
  | 'manuals'
  | 'quizzes'
  | 'gallery'
  | 'study'
  | 'hobbies'
  | 'movement'
  | 'wellness'
  | 'skin'
  | 'food'
  | 'reflect'
  | 'progress'
  | 'memory'
  | 'resources'
  | 'settings';

export type QuestCategory =
  | 'learning'
  | 'reading'
  | 'movement'
  | 'self-care'
  | 'reflection'
  | 'entertainment';

export type QuestDifficulty = 'gentle' | 'steady' | 'focused';

export type QuestRecurrence = 'once' | 'daily' | 'weekdays' | 'weekends' | 'weekly';

export type QuestStatus = 'active' | 'paused' | 'skipped';

export type TimeSlot = 'morning' | 'afternoon' | 'evening' | 'anytime';

export type ThemeId =
  | 'shadow-system'
  | 'murim-sanctuary'
  | 'regression-archive'
  | 'hunter-interface'
  | 'celestial-library'
  | 'neon-arena'
  | 'astral'
  | 'sage'
  | 'linen'
  | 'dusk';

export type AccentId = 'meadow' | 'amber' | 'harbor' | 'lavender' | 'cedar' | 'jade' | 'gold';

export type TextSizeId = 'normal' | 'large' | 'xlarge';

export type ReducedMotionPref = 'system' | 'reduce' | 'no-preference';

export type PerformanceMode = 'standard' | 'light';

export type RoseEffectId = 'clean' | 'soft' | 'dreamy' | 'hologram';

export type RoseTtsEngine = 'auto' | 'piper-local' | 'browser';

export type DairyPreference = 'dairy-welcome' | 'plant-based';

export type LanguageMode = 'secular' | 'personal';

export type PosturePreference = 'seated' | 'standing' | 'either';

export type WallpaperFit = 'cover' | 'contain';

export type CompanionProviderMode = 'local' | 'gemini-live' | 'custom-ai-proxy';

export interface LastOpenedItem {
  kind: 'tutorial' | 'manual' | 'quiz' | 'study';
  id: string;
  title: string;
  route: NavRoute;
  openedAt: string;
}

export interface DashboardCardPrefs {
  showQuickActions: boolean;
  showContinueLearning: boolean;
  showXpSummary: boolean;
  showSuggestions: boolean;
  showRestCard: boolean;
  showSchedule: boolean;
  showShortcuts: boolean;
}

export interface AppMeta {
  schemaVersion: number;
  onboardingCompleted: boolean;
  onboardingSkipped: boolean;
  createdAt: string;
  updatedAt: string;
  sampleDataPresent: boolean;
  todaySwapIds?: {
    dateKey: string;
    questIds: string[];
  };
  lastOpened?: LastOpenedItem;
  lastExerciseTutorialId?: string;
}

export interface UserPreferences {
  displayName: string;
  studySubjects: string[];
  favoriteHobbies: string[];
  favoriteManhwa: string[];
  availableMinutesPerDay: number;
  movementPreferences: {
    posture: PosturePreference;
    space: 'small' | 'open' | 'outdoor';
    equipment: string;
    comfortNote: string;
  };
  includeReflection: boolean;
  includeSpiritual: boolean;
  chosenTradition?: string;
  dairyPreference: DairyPreference;
  allergiesAndDislikes: string[];
  languageMode: LanguageMode;
  theme: ThemeId;
  accent: AccentId;
  textSize: TextSizeId;
  reducedMotion: ReducedMotionPref;
  performanceMode: PerformanceMode;
  visualEffectsEnabled: boolean;
  soundEffectsEnabled: boolean;
  showXpAndLevels: boolean;
  quietTimerAlerts: boolean;
  voice: {
    microphoneConsentGiven: boolean;
    spokenResponsesEnabled: boolean;
    muted?: boolean;
    speechRate: number; // default 0.95 (matches Rose reference)
    pitchCents?: number; // default 60 (+60 cents in SoX, matching monarch.py)
    effect?: RoseEffectId; // default 'soft' (SoX reverb 12 in monarch.py)
    ttsEngine?: RoseTtsEngine; // 'auto' prefers local Piper+SoX when available, then browser
    piperVoice?: string; // default 'en_GB-jenny_dioco-medium'
    preferredVoiceURI?: string;
  };
  reminders: {
    enabled: boolean;
    time: string;
    label: string;
    lastShownDate?: string;
  };
  dashboardCards?: DashboardCardPrefs;
}

export interface Quest {
  id: string;
  title: string;
  category: QuestCategory;
  description: string;
  durationMinutes?: number;
  difficulty: QuestDifficulty;
  recurrence: QuestRecurrence;
  scheduledDate: string; // YYYY-MM-DD local date
  timeSlot?: TimeSlot;
  status: QuestStatus;
  completionNote?: string;
  skippedDates?: string[];
  extraDates?: string[];
  isRestOption?: boolean;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CompletionEvent {
  id: string;
  questId: string;
  questTitle: string;
  category: QuestCategory;
  isRestOption?: boolean;
  dateKey: string; // YYYY-MM-DD local date
  completedAt: string; // ISO string
  xpAwarded: number;
  note?: string;
  undoneAt?: string;
}

export type TimerMode = 'focus' | 'break';

export type TimerStatus =
  | 'idle'
  | 'running'
  | 'paused'
  | 'awaiting-confirmation'
  | 'break-complete';

export interface ConfirmedFocusSession {
  id: string;
  dateKey: string;
  completedAt: string;
  plannedMinutes: number;
  actualElapsedMinutes: number;
  subject?: string;
  note?: string;
}

export interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  focusMinutes: number;
  breakMinutes: number;
  durationMs: number;
  remainingMs: number;
  startedAtMs: number | null;
  targetEndMs: number | null;
  activeSubject: string;
  stoppedForTodayDate?: string;
  pendingDurationMs?: number;
  sessions: ConfirmedFocusSession[];
}

export interface StudyTask {
  id: string;
  subject: string;
  title: string;
  dueDate?: string;
  notes?: string;
  completed: boolean;
  isSample?: boolean;
  createdAt: string;
}

export interface BookEntry {
  id: string;
  title: string;
  author?: string;
  pagesRead?: number;
  totalPages?: number;
  minutesRead?: number;
  notes?: string;
  enjoyingUnmeasured: boolean;
  finished: boolean;
  isSample?: boolean;
  updatedAt: string;
}

export interface StudyData {
  subjects: string[];
  tasks: StudyTask[];
  books: BookEntry[];
}

export type HobbyKind = 'manhwa' | 'comics' | 'games' | 'music' | 'reading' | 'creative' | 'other';

export interface HobbyItem {
  id: string;
  title: string;
  kind: HobbyKind;
  currentChapter?: string;
  notes?: string;
  lastSessionDate?: string;
  sessionsCount: number;
  isSample?: boolean;
  updatedAt: string;
}

export type MovementEffortRating = 'easy' | 'comfortable' | 'challenging' | 'stopped-early';

export type MovementBodyArea =
  | 'neck'
  | 'shoulders'
  | 'upper-back'
  | 'spine'
  | 'balance-core'
  | 'legs'
  | 'full-body'
  | 'recovery';

export interface MovementRoutineStep {
  activityId: string;
  durationSeconds: number; // 10..300
  repsHint?: string;
}

export interface MovementRoutine {
  id: string;
  title: string;
  description: string;
  targetAreaLabel: string;
  difficulty: 'gentle' | 'beginner' | 'steady';
  restSeconds: number; // 0..180
  steps: MovementRoutineStep[];
  isCustom?: boolean;
  createdAt?: string;
}

export interface MovementPlayerPreferences {
  defaultRestSeconds: number;
  audioCuesEnabled: boolean;
  spokenCuesEnabled: boolean;
}

export interface MovementSessionLog {
  id: string;
  activityId: string;
  activityTitle: string;
  dateKey: string;
  note?: string;
  feltComfortable: boolean;
  loggedAt: string;
  durationSeconds?: number;
  effort?: MovementEffortRating;
  repsNote?: string;
  routineId?: string;
  routineTitle?: string;
  category?: string;
  isRest?: boolean;
}

export type MovementExperienceLevel =
  | 'brand-new'
  | 'gentle-beginner'
  | 'returning'
  | 'steady-beginner';

export type MovementEquipmentOption = 'none' | 'chair' | 'wall' | 'mat' | 'cushion';

export type MovementComfortState =
  | 'feeling-good'
  | 'stiff-tight'
  | 'low-energy'
  | 'sore-or-uncomfortable'
  | 'prefer-seated';

export type MovementInterestTopic =
  | 'neck-shoulders'
  | 'spine-mobility'
  | 'balance'
  | 'light-strength'
  | 'walking'
  | 'recovery-rest';

export interface MovementCheckInEntry {
  id: string;
  dateKey: string;
  experienceLevel: MovementExperienceLevel;
  availableEquipment: MovementEquipmentOption[];
  comfort: MovementComfortState;
  interests: MovementInterestTopic[];
  note?: string;
  loggedAt: string;
}

export interface MovementData {
  logs: MovementSessionLog[];
  discomfortPaused: boolean;
  bookmarkedIds?: string[];
  referenceReelNote?: string;
  customRoutines?: MovementRoutine[];
  playerPrefs?: MovementPlayerPreferences;
  lastCheckIn?: MovementCheckInEntry;
  checkInHistory?: MovementCheckInEntry[];
}

export type SkinFeelingTag =
  | 'comfortable'
  | 'dryness'
  | 'breakout-concern'
  | 'irritation'
  | 'sensitivity'
  | 'discomfort'
  | 'oiliness'
  | 'dark-marks'
  | 'sun-exposure';

export type SkinReactionTag =
  | 'none-noticed'
  | 'stinging-burning'
  | 'tightness-peeling'
  | 'extra-redness'
  | 'itching'
  | 'unsure';

export interface SkinCheckIn {
  id: string;
  dateKey: string;
  tags: SkinFeelingTag[];
  routineDone?: string;
  currentProducts?: string;
  productReactions?: SkinReactionTag[];
  reactionNote?: string;
  note?: string;
  updatedAt: string;
}

export type ReflectionPracticeKind =
  | 'breathing'
  | 'grounding'
  | 'meditation'
  | 'gratitude'
  | 'prayer'
  | 'values'
  | 'journal';

export interface JournalEntry {
  id: string;
  dateKey: string;
  practice: ReflectionPracticeKind;
  moodWord?: string;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface UnlocksState {
  selectedCompanionIcon: string;
  unlockedBadgeIds: string[];
  unlockedAccentIds: AccentId[];
  lastCelebratedLevel: number;
}

// === Schema v2: User-controlled durable memory ===
export type MemoryCategory =
  | 'goal'
  | 'interest'
  | 'food'
  | 'study'
  | 'schedule'
  | 'activity'
  | 'language'
  | 'communication'
  | 'spiritual'
  | 'decision'
  | 'challenge'
  | 'other';

export interface MemoryItem {
  id: string;
  category: MemoryCategory;
  content: string;
  sensitive: boolean;
  source: 'manual' | 'conversation-confirmed';
  createdAt: string;
  updatedAt: string;
}

export interface MemoryState {
  enabled: boolean;
  items: MemoryItem[];
}

// === Schema v2/v3: Separate conversation transcript history ===
export interface ConversationSourceLink {
  title: string;
  url: string;
  summary?: string;
  date?: string;
}

export interface HolographicPanelData {
  id: string;
  kind: 'search' | 'weather' | 'datetime';
  title: string;
  query?: string;
  summary: string;
  results: ConversationSourceLink[];
  modelUsed?: string;
  sourceName?: string;
  sourceUrl?: string;
  observationTime?: string;
  timezone?: string;
  fetchedAt: string;
  note?: string;
}

export interface ConversationActionPayload {
  type:
    | 'navigate'
    | 'timer-start'
    | 'timer-pause'
    | 'timer-stop-today'
    | 'choose-rest'
    | 'complete-quest'
    | 'undo-quest'
    | 'reschedule-quest'
    | 'plan-lighter-day'
    | 'save-memory'
    | 'forget-memory'
    | 'change-theme'
    | 'open-quiz'
    | 'open-tutorial'
    | 'web-search';
  route?: NavRoute;
  label?: string;
  questId?: string;
  questTitle?: string;
  dateKey?: string;
  targetDateKey?: string;
  memoryId?: string;
  memoryCategory?: MemoryCategory;
  memoryContent?: string;
  memorySensitive?: boolean;
  themeId?: ThemeId;
  quizTopic?: QuizTopic;
  tutorialActivityId?: string;
  searchQuery?: string;
}

export interface ConversationMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  via: 'voice' | 'text';
  origin: 'local' | 'gemini-live' | 'ai-proxy' | 'weather' | 'search' | 'system';
  modelUsed?: string;
  createdAt: string;
  tone?: 'calm' | 'warm' | 'info' | 'caution';
  actions?: ConversationActionPayload[];
  sources?: ConversationSourceLink[];
  evidenceDates?: string[];
}

// === Schema v2: Murim-inspired manuals progress & bookmarks ===
export interface ManualProgressEntry {
  manualId: string;
  currentChapter: number;
  completedChapters: number[];
  bookmarked: boolean;
  personalNote?: string;
  updatedAt: string;
}

export interface ManualsState {
  entries: Record<string, ManualProgressEntry>;
}

// === Schema v2/v3: Character Wallpaper Gallery ===
export interface GalleryWallpaperItem {
  id: string;
  title: string;
  characterName?: string;
  seriesLabel?: string;
  subtitle?: string;
  src: string;
  type: 'builtin' | 'upload';
  favorite: boolean;
  attribution: string;
  license: string;
  addedAt: string;
}

export interface WallpaperState {
  selectedId: string; // legacy alias synced with dashboardWallpaperId
  customDataUrl?: string; // legacy single upload kept for v2 compatibility
  customFileName?: string;
  fit: WallpaperFit;
  overlayOpacity: number; // legacy / dashboard default (0.25 to 0.85)
  enabled: boolean;
  // v3 gallery fields
  dashboardWallpaperId?: string;
  roseWallpaperId?: string;
  roseOverlayOpacity?: number;
  rotateFavorites?: boolean;
  rotationIntervalSeconds?: number;
  favoriteIds?: string[];
  uploads?: GalleryWallpaperItem[];
}

// === Schema v3: Interactive Quizzes ===
export type QuizTopic =
  | 'school'
  | 'general'
  | 'vocabulary'
  | 'reading'
  | 'logic'
  | 'manhwa';

export type QuizDifficulty = 'gentle' | 'steady' | 'challenge';

export interface QuizQuestion {
  id: string;
  topic: QuizTopic;
  difficulty: QuizDifficulty;
  prompt: string;
  passage?: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  sourceNote: string;
  uncertain?: boolean;
}

export interface QuizSessionAnswer {
  questionId: string;
  prompt: string;
  choices: string[];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
  sourceNote: string;
}

export interface QuizSessionRecord {
  id: string;
  topic: QuizTopic;
  difficulty: QuizDifficulty;
  dateKey: string;
  completedAt: string;
  score: number;
  total: number;
  xpAwarded: number;
  answers: QuizSessionAnswer[];
  source: 'curated' | 'ai-generated';
}

export interface QuizzesState {
  sessions: QuizSessionRecord[];
}

// === Schema v4: Dedicated 30-Day Practice Journal ===
export type PracticeProjectCategory =
  | 'learning'
  | 'reading'
  | 'reflection'
  | 'movement'
  | 'rest'
  | 'custom';

export type PracticeProjectStatus = 'active' | 'paused' | 'ended';

export type PracticeDayStatus = 'planned' | 'completed' | 'rest' | 'skipped';

export interface PracticeDayEntry {
  day: number; // 1..30
  prompt: string;
  status: PracticeDayStatus;
  note?: string;
  dateKey?: string; // local YYYY-MM-DD when updated
  xpAwarded?: number; // modest optional XP (max 5 per day, shared inside 30 XP daily cap)
  updatedAt?: string;
}

export interface PracticeProject {
  id: string;
  title: string;
  category: PracticeProjectCategory;
  description: string;
  whatYouMightLearn: string;
  practicalProgress: string;
  startDate: string; // YYYY-MM-DD
  flexibleScheduleNote: string;
  status: PracticeProjectStatus;
  days: PracticeDayEntry[]; // length 30
  weeklyReflections: {
    week1?: string;
    week2?: string;
    week3?: string;
    week4?: string;
  };
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PracticeJournalState {
  activeProjectId: string | null;
  projects: PracticeProject[];
}

// === Schema v2: Optional AI / Live Voice provider configuration (never stores master API keys!) ===
export interface AiSettingsState {
  providerMode: CompanionProviderMode;
  geminiLiveTokenEndpoint: string; // e.g., "/api/gemini-live-token"
  geminiLiveModel: string; // e.g., "gemini-4-live"
  geminiLiveVoice: string; // e.g., "Aoede", "Puck", "Charon", "Kore"
  customChatProxyEndpoint: string; // e.g., "/api/ai-chat"
  remoteConsentGiven: boolean;
  shareQuestsContext: boolean;
  shareMemoriesContext: boolean;
  shareJournalsConsent: boolean; // strictly false by default
  shareHealthNotesConsent: boolean; // strictly false by default
  enableLiveWebSearchTool: boolean;
  weatherCity?: string;
}

export interface AppState {
  meta: AppMeta;
  preferences: UserPreferences;
  quests: Quest[];
  completions: CompletionEvent[];
  timer: TimerState;
  study: StudyData;
  hobbies: HobbyItem[];
  movement: MovementData;
  skin: SkinCheckIn[];
  reflections: JournalEntry[];
  unlocks: UnlocksState;
  memories: MemoryState;
  conversation: ConversationMessage[];
  manuals: ManualsState;
  wallpaper: WallpaperState;
  aiSettings: AiSettingsState;
  quizzes: QuizzesState;
  practiceJournal: PracticeJournalState;
}

export interface ExportEnvelope {
  app: 'daily-path';
  schemaVersion: number;
  exportedAt: string;
  data: AppState;
}
