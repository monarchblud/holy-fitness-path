import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AiSettingsState,
  AppState,
  BookEntry,
  ConversationMessage,
  GalleryWallpaperItem,
  HobbyItem,
  JournalEntry,
  LastOpenedItem,
  ManualProgressEntry,
  MemoryCategory,
  MovementCheckInEntry,
  MovementPlayerPreferences,
  MovementRoutine,
  MovementSessionLog,
  PracticeDayStatus,
  PracticeProject,
  PracticeProjectStatus,
  Quest,
  QuizSessionRecord,
  SkinCheckIn,
  StudyTask,
  TimerState,
  UserPreferences,
  WallpaperState,
} from '../types/models';
import { toLocalDateKey } from '../domain/dates';
import {
  computeLevelSummary,
  computePracticeXpAwardForDate,
  computeQuizXpAwardForDate,
} from '../domain/leveling';
import { addMemoryItem, deleteMemoryItem, updateMemoryItem } from '../domain/memory';
import { createProjectFromTemplate, PRACTICE_DAY_XP } from '../domain/practiceJournal';
import {
  completeQuestForDate,
  createId,
  createQuest,
  rescheduleQuest,
  skipQuestForDate,
  undoQuestCompletionForDate,
  unskipQuestForDate,
  type QuestInput,
} from '../domain/quests';
import { createInitialAppState } from '../domain/sampleData';
import {
  createLocalProfile,
  deleteLocalProfile,
  loadProfileRegistry,
  renameLocalProfile,
  setActiveProfile,
  type ProfileRegistry,
} from '../domain/profiles';
import {
  clearAllAppData,
  loadAppState,
  saveAppStateSlice,
  saveFullAppState,
  stripSampleData,
} from '../domain/storage';
import { playQuietChime } from './useFocusTimer';

export interface ToastMessage {
  id: string;
  text: string;
  rankUp?: boolean;
}

export function useAppState() {
  const [profileRegistry, setProfileRegistry] = useState<ProfileRegistry>(() =>
    loadProfileRegistry(),
  );
  const activeProfileIdRef = useRef<string>(profileRegistry.activeProfileId);
  activeProfileIdRef.current = profileRegistry.activeProfileId;

  const [state, setState] = useState<AppState>(() => loadAppState(profileRegistry.activeProfileId));
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [effectBurstKey, setEffectBurstKey] = useState(0);
  const [storageSaveError, setStorageSaveError] = useState<string | null>(null);
  const prevStateRef = useRef<AppState>(state);
  const hasInteractedRef = useRef(false);

  const pushToast = useCallback((text: string, rankUp = false) => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, text, rankUp }]);
    setLiveAnnouncement(text);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, rankUp ? 5000 : 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const announce = useCallback((message: string) => {
    setLiveAnnouncement(message);
  }, []);

  // Persist only changed slices to their separate versioned localStorage keys.
  useEffect(() => {
    if (!hasInteractedRef.current) {
      prevStateRef.current = state;
      return;
    }
    const prev = prevStateRef.current;
    let failedKey: string | null = null;
    let anyChanged = false;
    const profileId = activeProfileIdRef.current;
    (Object.keys(state) as Array<keyof AppState>).forEach((key) => {
      if (prev[key] !== state[key]) {
        anyChanged = true;
        const ok = saveAppStateSlice(key, state[key], profileId);
        if (!ok) failedKey = key;
      }
    });
    // Guarantee `meta` is written on the very first save in ANY section (e.g., 30-Day Journal
    // before completing onboarding) so reload never resets first-save progress.
    if (anyChanged && prev.meta === state.meta) {
      const ok = saveAppStateSlice('meta', state.meta, profileId);
      if (!ok && !failedKey) failedKey = 'meta';
    }
    if (failedKey) {
      setStorageSaveError(
        `Could not save "${failedKey}" in browser storage (storage may be full or restricted). Export a JSON backup in Settings so you do not lose recent changes.`,
      );
    } else {
      setStorageSaveError(null);
    }
    prevStateRef.current = state;
  }, [state]);

  // Apply theme, accent, text size, reduced motion, performance mode, and visual effects flag to <html>.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', state.preferences.theme);
    root.setAttribute('data-accent', state.preferences.accent);
    root.setAttribute('data-text-size', state.preferences.textSize);
    root.setAttribute('data-reduced-motion', state.preferences.reducedMotion);
    root.setAttribute('data-perf', state.preferences.performanceMode ?? 'standard');
    root.setAttribute('data-effects', state.preferences.visualEffectsEnabled ? 'on' : 'off');
  }, [
    state.preferences.theme,
    state.preferences.accent,
    state.preferences.textSize,
    state.preferences.reducedMotion,
    state.preferences.performanceMode,
    state.preferences.visualEffectsEnabled,
  ]);

  const mutate = useCallback((updater: (prev: AppState) => AppState) => {
    hasInteractedRef.current = true;
    setState((prev) => {
      const next = updater(prev);
      const levelInfo = computeLevelSummary(
        next.completions,
        next.timer.sessions,
        next.quizzes.sessions,
        next.practiceJournal.projects,
      );
      const nextAccent = levelInfo.unlockedAccentIds.includes(next.preferences.accent)
        ? next.preferences.accent
        : 'jade';
      return {
        ...next,
        preferences:
          nextAccent !== next.preferences.accent
            ? { ...next.preferences, accent: nextAccent }
            : next.preferences,
        unlocks: {
          ...next.unlocks,
          unlockedBadgeIds: levelInfo.unlockedBadgeIds,
          unlockedAccentIds: levelInfo.unlockedAccentIds,
          lastCelebratedLevel: Math.max(next.unlocks.lastCelebratedLevel, levelInfo.level),
        },
      };
    });
  }, []);

  const levelSummary = useMemo(
    () =>
      computeLevelSummary(
        state.completions,
        state.timer.sessions,
        state.quizzes.sessions,
        state.practiceJournal.projects,
      ),
    [state.completions, state.timer.sessions, state.quizzes.sessions, state.practiceJournal.projects],
  );

  // Gentle opt-in daily reminder
  useEffect(() => {
    const { reminders } = state.preferences;
    if (!reminders.enabled) return;

    const check = () => {
      const now = new Date();
      const todayKey = toLocalDateKey(now);
      if (reminders.lastShownDate === todayKey) return;
      const [h, m] = reminders.time.split(':').map(Number);
      if (!Number.isFinite(h) || !Number.isFinite(m)) return;
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const targetMinutes = h * 60 + m;
      if (currentMinutes >= targetMinutes && currentMinutes - targetMinutes <= 90) {
        pushToast(reminders.label || 'Check what feels doable on your Daily Path today.');
        mutate((prev) => ({
          ...prev,
          preferences: {
            ...prev.preferences,
            reminders: { ...prev.preferences.reminders, lastShownDate: todayKey },
          },
        }));
      }
    };

    check();
    const id = window.setInterval(check, 60_000);
    return () => window.clearInterval(id);
  }, [state.preferences, mutate, pushToast]);

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      mutate((prev) => ({
        ...prev,
        meta: { ...prev.meta, updatedAt: new Date().toISOString() },
        preferences: { ...prev.preferences, ...patch },
        study:
          patch.studySubjects !== undefined
            ? { ...prev.study, subjects: patch.studySubjects }
            : prev.study,
      }));
    },
    [mutate],
  );

  const completeOnboarding = useCallback(
    (prefs: Partial<UserPreferences>, skipped = false) => {
      mutate((prev) => ({
        ...prev,
        meta: {
          ...prev.meta,
          onboardingCompleted: true,
          onboardingSkipped: skipped,
          updatedAt: new Date().toISOString(),
        },
        preferences: { ...prev.preferences, ...prefs },
        study:
          prefs.studySubjects !== undefined
            ? { ...prev.study, subjects: prefs.studySubjects }
            : prev.study,
      }));
      pushToast(
        skipped
          ? 'Welcome to Daily Path. Personalize settings anytime.'
          : 'Your Daily Path preferences are saved on this device.',
      );
    },
    [mutate, pushToast],
  );

  const reopenOnboarding = useCallback(() => {
    mutate((prev) => ({
      ...prev,
      meta: { ...prev.meta, onboardingCompleted: false, onboardingSkipped: false },
    }));
  }, [mutate]);

  // Quests
  const addQuest = useCallback(
    (input: QuestInput) => {
      const quest = createQuest(input);
      mutate((prev) => ({
        ...prev,
        meta: { ...prev.meta, updatedAt: new Date().toISOString() },
        quests: [quest, ...prev.quests],
      }));
      pushToast(`Added "${quest.title}".`);
      return quest;
    },
    [mutate, pushToast],
  );

  const editQuest = useCallback(
    (questId: string, patch: Partial<Quest>) => {
      mutate((prev) => ({
        ...prev,
        meta: { ...prev.meta, updatedAt: new Date().toISOString() },
        quests: prev.quests.map((q) =>
          q.id === questId ? { ...q, ...patch, updatedAt: new Date().toISOString() } : q,
        ),
      }));
      pushToast('Quest updated.');
    },
    [mutate, pushToast],
  );

  const deleteQuest = useCallback(
    (questId: string) => {
      mutate((prev) => ({
        ...prev,
        meta: { ...prev.meta, updatedAt: new Date().toISOString() },
        quests: prev.quests.filter((q) => q.id !== questId),
      }));
      pushToast('Quest removed from library.');
    },
    [mutate, pushToast],
  );

  const togglePauseQuest = useCallback(
    (questId: string) => {
      mutate((prev) => ({
        ...prev,
        meta: { ...prev.meta, updatedAt: new Date().toISOString() },
        quests: prev.quests.map((q) =>
          q.id === questId
            ? {
                ...q,
                status: q.status === 'paused' ? 'active' : 'paused',
                updatedAt: new Date().toISOString(),
              }
            : q,
        ),
      }));
    },
    [mutate],
  );

  const completeQuest = useCallback(
    (questId: string, dateKey: string, note?: string) => {
      let message = '';
      let leveledUpTo: string | null = null;
      let shouldCelebrate = false;
      mutate((prev) => {
        const beforeLevel = computeLevelSummary(prev.completions, prev.timer.sessions).level;
        const result = completeQuestForDate(
          prev.quests,
          prev.completions,
          questId,
          dateKey,
          note,
          new Date().toISOString(),
          prev.quizzes.sessions,
          prev.practiceJournal.projects,
        );
        if (!result.event) return prev;
        if (result.awardedXp === 0 && result.completions === prev.completions) {
          return prev;
        }
        shouldCelebrate = true;
        const afterSummary = computeLevelSummary(result.completions, prev.timer.sessions);
        if (afterSummary.level > beforeLevel && prev.preferences.showXpAndLevels) {
          leveledUpTo = `Rank advanced to ${afterSummary.rankTitle} (Level ${afterSummary.level}).`;
        }
        if (prev.preferences.showXpAndLevels) {
          message =
            result.awardedXp > 0
              ? `Completed "${result.event.questTitle}" (+${result.awardedXp} XP).`
              : `Completed "${result.event.questTitle}". Daily XP cap reached — saved gently.`;
        } else {
          message = `Completed "${result.event.questTitle}".`;
        }
        return {
          ...prev,
          meta: { ...prev.meta, updatedAt: new Date().toISOString() },
          quests: result.quests,
          completions: result.completions,
        };
      });
      if (shouldCelebrate) {
        if (state.preferences.visualEffectsEnabled) {
          setEffectBurstKey((k) => k + 1);
        }
        if (state.preferences.soundEffectsEnabled) {
          playQuietChime();
        }
      }
      if (message) pushToast(message);
      if (leveledUpTo) pushToast(leveledUpTo, true);
    },
    [mutate, pushToast, state.preferences.visualEffectsEnabled, state.preferences.soundEffectsEnabled],
  );

  const undoCompletion = useCallback(
    (questId: string, dateKey: string) => {
      let removedXp = 0;
      mutate((prev) => {
        const result = undoQuestCompletionForDate(prev.completions, questId, dateKey);
        removedXp = result.removedXp;
        return {
          ...prev,
          meta: { ...prev.meta, updatedAt: new Date().toISOString() },
          completions: result.completions,
        };
      });
      pushToast(
        state.preferences.showXpAndLevels && removedXp > 0
          ? `Completion undone (-${removedXp} XP).`
          : 'Completion undone.',
      );
    },
    [mutate, pushToast, state.preferences.showXpAndLevels],
  );

  const skipQuest = useCallback(
    (questId: string, dateKey: string) => {
      mutate((prev) => ({
        ...prev,
        quests: skipQuestForDate(prev.quests, questId, dateKey),
      }));
      pushToast('Skipped for that day — zero debt or penalty.');
    },
    [mutate, pushToast],
  );

  const unskipQuest = useCallback(
    (questId: string, dateKey: string) => {
      mutate((prev) => ({
        ...prev,
        quests: unskipQuestForDate(prev.quests, questId, dateKey),
      }));
      pushToast('Restored to that day.');
    },
    [mutate, pushToast],
  );

  const moveQuestToDate = useCallback(
    (questId: string, fromDateKey: string, toDateKey: string) => {
      mutate((prev) => ({
        ...prev,
        quests: rescheduleQuest(prev.quests, questId, fromDateKey, toDateKey),
      }));
      pushToast(`Rescheduled to ${toDateKey}.`);
    },
    [mutate, pushToast],
  );

  const setTodaySuggestions = useCallback(
    (dateKey: string, questIds: string[]) => {
      mutate((prev) => ({
        ...prev,
        meta: {
          ...prev.meta,
          todaySwapIds: { dateKey, questIds: questIds.slice(0, 3) },
          updatedAt: new Date().toISOString(),
        },
      }));
      pushToast('Updated today’s suggestions.');
    },
    [mutate, pushToast],
  );

  // Timer
  const setTimerState = useCallback(
    (nextTimer: TimerState | ((prev: TimerState) => TimerState)) => {
      mutate((prev) => ({
        ...prev,
        timer: typeof nextTimer === 'function' ? nextTimer(prev.timer) : nextTimer,
      }));
    },
    [mutate],
  );

  // Study
  const addStudySubject = useCallback(
    (subject: string) => {
      const clean = subject.trim();
      if (!clean) return;
      mutate((prev) => {
        if (prev.study.subjects.some((s) => s.toLowerCase() === clean.toLowerCase())) return prev;
        const subjects = [...prev.study.subjects, clean];
        return {
          ...prev,
          study: { ...prev.study, subjects },
          preferences: { ...prev.preferences, studySubjects: subjects },
        };
      });
    },
    [mutate],
  );

  const addStudyTask = useCallback(
    (task: Omit<StudyTask, 'id' | 'createdAt' | 'completed'>) => {
      const entry: StudyTask = {
        ...task,
        id: createId('task'),
        completed: false,
        createdAt: new Date().toISOString(),
      };
      mutate((prev) => ({
        ...prev,
        study: { ...prev.study, tasks: [entry, ...prev.study.tasks] },
      }));
      pushToast(`Added study task "${entry.title}".`);
    },
    [mutate, pushToast],
  );

  const toggleStudyTask = useCallback(
    (taskId: string) => {
      mutate((prev) => ({
        ...prev,
        study: {
          ...prev.study,
          tasks: prev.study.tasks.map((t) =>
            t.id === taskId ? { ...t, completed: !t.completed } : t,
          ),
        },
      }));
    },
    [mutate],
  );

  const deleteStudyTask = useCallback(
    (taskId: string) => {
      mutate((prev) => ({
        ...prev,
        study: { ...prev.study, tasks: prev.study.tasks.filter((t) => t.id !== taskId) },
      }));
    },
    [mutate],
  );

  const addBook = useCallback(
    (book: Omit<BookEntry, 'id' | 'updatedAt'>) => {
      const entry: BookEntry = {
        ...book,
        id: createId('book'),
        updatedAt: new Date().toISOString(),
      };
      mutate((prev) => ({
        ...prev,
        study: { ...prev.study, books: [entry, ...prev.study.books] },
      }));
      pushToast(`Added "${entry.title}" to reading list.`);
    },
    [mutate, pushToast],
  );

  const updateBook = useCallback(
    (bookId: string, patch: Partial<BookEntry>) => {
      mutate((prev) => ({
        ...prev,
        study: {
          ...prev.study,
          books: prev.study.books.map((b) =>
            b.id === bookId ? { ...b, ...patch, updatedAt: new Date().toISOString() } : b,
          ),
        },
      }));
    },
    [mutate],
  );

  const deleteBook = useCallback(
    (bookId: string) => {
      mutate((prev) => ({
        ...prev,
        study: { ...prev.study, books: prev.study.books.filter((b) => b.id !== bookId) },
      }));
    },
    [mutate],
  );

  // Hobbies
  const addHobby = useCallback(
    (hobby: Omit<HobbyItem, 'id' | 'updatedAt' | 'sessionsCount'>) => {
      const entry: HobbyItem = {
        ...hobby,
        id: createId('hobby'),
        sessionsCount: 0,
        updatedAt: new Date().toISOString(),
      };
      mutate((prev) => ({ ...prev, hobbies: [entry, ...prev.hobbies] }));
      pushToast(`Added "${entry.title}".`);
    },
    [mutate, pushToast],
  );

  const updateHobby = useCallback(
    (hobbyId: string, patch: Partial<HobbyItem>) => {
      mutate((prev) => ({
        ...prev,
        hobbies: prev.hobbies.map((h) =>
          h.id === hobbyId ? { ...h, ...patch, updatedAt: new Date().toISOString() } : h,
        ),
      }));
    },
    [mutate],
  );

  const logHobbySession = useCallback(
    (hobbyId: string) => {
      const todayKey = toLocalDateKey();
      mutate((prev) => ({
        ...prev,
        hobbies: prev.hobbies.map((h) =>
          h.id === hobbyId
            ? {
                ...h,
                lastSessionDate: todayKey,
                sessionsCount: h.sessionsCount + 1,
                updatedAt: new Date().toISOString(),
              }
            : h,
        ),
      }));
      pushToast('Leisure session saved — enjoyment counts on its own.');
    },
    [mutate, pushToast],
  );

  const deleteHobby = useCallback(
    (hobbyId: string) => {
      mutate((prev) => ({ ...prev, hobbies: prev.hobbies.filter((h) => h.id !== hobbyId) }));
    },
    [mutate],
  );

  // Movement
  const logMovement = useCallback(
    (entry: Omit<MovementSessionLog, 'id' | 'loggedAt'>) => {
      const log: MovementSessionLog = {
        ...entry,
        id: createId('move'),
        loggedAt: new Date().toISOString(),
      };
      mutate((prev) => ({
        ...prev,
        movement: { ...prev.movement, logs: [log, ...prev.movement.logs] },
      }));
      pushToast(
        entry.feltComfortable
          ? `Logged "${entry.activityTitle}".`
          : 'Paused safely — take care of yourself.',
      );
    },
    [mutate, pushToast],
  );

  const setMovementDiscomfortPaused = useCallback(
    (paused: boolean) => {
      mutate((prev) => ({
        ...prev,
        movement: { ...prev.movement, discomfortPaused: paused },
      }));
    },
    [mutate],
  );

  const toggleMovementBookmark = useCallback(
    (activityId: string) => {
      mutate((prev) => {
        const current = new Set(prev.movement.bookmarkedIds ?? []);
        const removing = current.has(activityId);
        if (removing) current.delete(activityId);
        else current.add(activityId);
        return {
          ...prev,
          movement: { ...prev.movement, bookmarkedIds: Array.from(current) },
        };
      });
    },
    [mutate],
  );

  const setMovementReferenceReelNote = useCallback(
    (note: string) => {
      mutate((prev) => ({
        ...prev,
        movement: { ...prev.movement, referenceReelNote: note.slice(0, 1200) },
      }));
    },
    [mutate],
  );

  const saveCustomRoutine = useCallback(
    (routine: MovementRoutine) => {
      mutate((prev) => {
        const existing = prev.movement.customRoutines ?? [];
        const idx = existing.findIndex((r) => r.id === routine.id);
        const next =
          idx >= 0
            ? existing.map((r, i) => (i === idx ? routine : r))
            : [routine, ...existing];
        return {
          ...prev,
          movement: { ...prev.movement, customRoutines: next },
        };
      });
      pushToast(`Saved routine "${routine.title}".`);
    },
    [mutate, pushToast],
  );

  const deleteCustomRoutine = useCallback(
    (routineId: string) => {
      mutate((prev) => ({
        ...prev,
        movement: {
          ...prev.movement,
          customRoutines: (prev.movement.customRoutines ?? []).filter((r) => r.id !== routineId),
        },
      }));
      pushToast('Custom routine removed.');
    },
    [mutate, pushToast],
  );

  const updateMovementPlayerPrefs = useCallback(
    (patch: Partial<MovementPlayerPreferences>) => {
      mutate((prev) => ({
        ...prev,
        movement: {
          ...prev.movement,
          playerPrefs: {
            defaultRestSeconds: 20,
            audioCuesEnabled: true,
            spokenCuesEnabled: false,
            ...(prev.movement.playerPrefs ?? {}),
            ...patch,
          },
        },
      }));
    },
    [mutate],
  );

  const deleteMovementLog = useCallback(
    (logId: string) => {
      mutate((prev) => ({
        ...prev,
        movement: {
          ...prev.movement,
          logs: prev.movement.logs.filter((l) => l.id !== logId),
        },
      }));
      pushToast('Log entry removed.');
    },
    [mutate, pushToast],
  );

  const saveMovementCheckIn = useCallback(
    (entry: Omit<MovementCheckInEntry, 'id' | 'loggedAt'>) => {
      const saved: MovementCheckInEntry = {
        ...entry,
        id: createId('mcheck'),
        loggedAt: new Date().toISOString(),
      };
      mutate((prev) => ({
        ...prev,
        movement: {
          ...prev.movement,
          lastCheckIn: saved,
          checkInHistory: [saved, ...(prev.movement.checkInHistory ?? [])].slice(0, 30),
        },
      }));
      pushToast('Movement check-in saved locally on this device.');
      return saved;
    },
    [mutate, pushToast],
  );

  const deleteMovementCheckIn = useCallback(
    (checkInId: string) => {
      mutate((prev) => {
        const nextHistory = (prev.movement.checkInHistory ?? []).filter((c) => c.id !== checkInId);
        return {
          ...prev,
          movement: {
            ...prev.movement,
            checkInHistory: nextHistory,
            lastCheckIn:
              prev.movement.lastCheckIn?.id === checkInId
                ? nextHistory[0]
                : prev.movement.lastCheckIn,
          },
        };
      });
      pushToast('Movement check-in removed.');
    },
    [mutate, pushToast],
  );

  // === Schema v4: Dedicated 30-Day Practice Journal ===
  const setActivePracticeProject = useCallback(
    (projectId: string) => {
      mutate((prev) => ({
        ...prev,
        practiceJournal: { ...prev.practiceJournal, activeProjectId: projectId },
      }));
    },
    [mutate],
  );

  const addPracticeProject = useCallback(
    (input: {
      title: string;
      category: PracticeProject['category'];
      description: string;
      whatYouMightLearn: string;
      practicalProgress: string;
      startDate: string;
      flexibleScheduleNote: string;
      isSample?: boolean;
    }) => {
      const created = createProjectFromTemplate(input, input.startDate);
      mutate((prev) => ({
        ...prev,
        practiceJournal: {
          activeProjectId: created.id,
          projects: [created, ...prev.practiceJournal.projects],
        },
      }));
      pushToast(`Started 30-day project "${created.title}".`);
      return created;
    },
    [mutate, pushToast],
  );

  const updatePracticeProject = useCallback(
    (
      projectId: string,
      patch: Partial<
        Pick<
          PracticeProject,
          | 'title'
          | 'description'
          | 'whatYouMightLearn'
          | 'practicalProgress'
          | 'startDate'
          | 'flexibleScheduleNote'
          | 'status'
        >
      >,
    ) => {
      mutate((prev) => ({
        ...prev,
        practiceJournal: {
          ...prev.practiceJournal,
          projects: prev.practiceJournal.projects.map((p) =>
            p.id === projectId ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p,
          ),
        },
      }));
      pushToast('Practice project updated.');
    },
    [mutate, pushToast],
  );

  const setPracticeProjectStatus = useCallback(
    (projectId: string, status: PracticeProjectStatus) => {
      mutate((prev) => ({
        ...prev,
        practiceJournal: {
          ...prev.practiceJournal,
          projects: prev.practiceJournal.projects.map((p) =>
            p.id === projectId ? { ...p, status, updatedAt: new Date().toISOString() } : p,
          ),
        },
      }));
      pushToast(
        status === 'paused'
          ? 'Project paused — all earlier entries stay saved.'
          : status === 'ended'
            ? 'Project ended gently — your entries remain available to read.'
            : 'Project resumed.',
      );
    },
    [mutate, pushToast],
  );

  const updatePracticeDay = useCallback(
    (
      projectId: string,
      dayNumber: number,
      patch: { status?: PracticeDayStatus; note?: string; prompt?: string },
    ) => {
      const todayKey = toLocalDateKey();
      const nowIso = new Date().toISOString();
      mutate((prev) => {
        const projects = prev.practiceJournal.projects.map((proj) => {
          if (proj.id !== projectId) return proj;
          const days = proj.days.map((entry) => {
            if (entry.day !== dayNumber) return entry;
            const nextStatus = patch.status ?? entry.status;
            const nextNote = patch.note !== undefined ? patch.note : entry.note;
            let nextXp = entry.xpAwarded ?? 0;
            const qualifiesForParticipation =
              nextStatus === 'completed' || nextStatus === 'rest' || Boolean(nextNote?.trim());
            if (nextStatus === 'skipped' || nextStatus === 'planned') {
              if (!nextNote?.trim()) nextXp = 0;
            } else if (qualifiesForParticipation && nextXp === 0 && prev.preferences.showXpAndLevels) {
              nextXp = computePracticeXpAwardForDate(
                prev.completions,
                prev.quizzes.sessions,
                prev.practiceJournal.projects,
                todayKey,
                PRACTICE_DAY_XP,
              );
            }
            return {
              ...entry,
              ...patch,
              status: nextStatus,
              note: nextNote,
              dateKey: entry.dateKey ?? todayKey,
              xpAwarded: nextXp,
              updatedAt: nowIso,
            };
          });
          return { ...proj, days, updatedAt: nowIso };
        });
        return { ...prev, practiceJournal: { ...prev.practiceJournal, projects } };
      });
    },
    [mutate],
  );

  const updatePracticeWeeklyReflection = useCallback(
    (projectId: string, weekKey: 'week1' | 'week2' | 'week3' | 'week4', text: string) => {
      const nowIso = new Date().toISOString();
      mutate((prev) => ({
        ...prev,
        practiceJournal: {
          ...prev.practiceJournal,
          projects: prev.practiceJournal.projects.map((proj) =>
            proj.id === projectId
              ? {
                  ...proj,
                  weeklyReflections: { ...proj.weeklyReflections, [weekKey]: text },
                  updatedAt: nowIso,
                }
              : proj,
          ),
        },
      }));
    },
    [mutate],
  );

  const deletePracticeProject = useCallback(
    (projectId: string) => {
      mutate((prev) => {
        const remaining = prev.practiceJournal.projects.filter((p) => p.id !== projectId);
        return {
          ...prev,
          practiceJournal: {
            projects: remaining,
            activeProjectId:
              prev.practiceJournal.activeProjectId === projectId
                ? (remaining[0]?.id ?? null)
                : prev.practiceJournal.activeProjectId,
          },
        };
      });
      pushToast('Practice project removed.');
    },
    [mutate, pushToast],
  );

  // Skin check-ins (never awards XP)
  const saveSkinCheckIn = useCallback(
    (entry: Omit<SkinCheckIn, 'id' | 'updatedAt'>, existingId?: string) => {
      const nowIso = new Date().toISOString();
      mutate((prev) => {
        if (existingId) {
          return {
            ...prev,
            skin: prev.skin.map((item) =>
              item.id === existingId ? { ...item, ...entry, updatedAt: nowIso } : item,
            ),
          };
        }
        return {
          ...prev,
          skin: [{ ...entry, id: createId('skin'), updatedAt: nowIso }, ...prev.skin],
        };
      });
      pushToast('Private skin check-in saved on this device.');
    },
    [mutate, pushToast],
  );

  const deleteSkinCheckIn = useCallback(
    (id: string) => {
      mutate((prev) => ({ ...prev, skin: prev.skin.filter((item) => item.id !== id) }));
      pushToast('Skin check-in deleted.');
    },
    [mutate, pushToast],
  );

  // Reflection journal
  const saveJournalEntry = useCallback(
    (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      const nowIso = new Date().toISOString();
      mutate((prev) => {
        if (existingId) {
          return {
            ...prev,
            reflections: prev.reflections.map((item) =>
              item.id === existingId ? { ...item, ...entry, updatedAt: nowIso } : item,
            ),
          };
        }
        return {
          ...prev,
          reflections: [
            { ...entry, id: createId('jrnl'), createdAt: nowIso, updatedAt: nowIso },
            ...prev.reflections,
          ],
        };
      });
      pushToast('Private reflection saved on this device.');
    },
    [mutate, pushToast],
  );

  const deleteJournalEntry = useCallback(
    (id: string) => {
      mutate((prev) => ({ ...prev, reflections: prev.reflections.filter((j) => j.id !== id) }));
      pushToast('Reflection entry deleted.');
    },
    [mutate, pushToast],
  );

  // === Schema v2: Personal Memory (separate from conversation history) ===
  const setMemoriesEnabled = useCallback(
    (enabled: boolean) => {
      mutate((prev) => ({ ...prev, memories: { ...prev.memories, enabled } }));
      pushToast(enabled ? 'Personal memory enabled.' : 'Personal memory paused — nothing read or saved.');
    },
    [mutate, pushToast],
  );

  const saveMemory = useCallback(
    (input: {
      category: MemoryCategory;
      content: string;
      source?: 'manual' | 'conversation-confirmed';
      sensitiveOverride?: boolean;
    }) => {
      mutate((prev) => ({
        ...prev,
        memories: addMemoryItem(prev.memories, input).state,
      }));
      pushToast('Saved to your local memory.');
    },
    [mutate, pushToast],
  );

  const editMemory = useCallback(
    (id: string, patch: { category?: MemoryCategory; content?: string; sensitive?: boolean }) => {
      mutate((prev) => ({
        ...prev,
        memories: updateMemoryItem(prev.memories, id, patch),
      }));
      pushToast('Memory updated.');
    },
    [mutate, pushToast],
  );

  const removeMemory = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        memories: deleteMemoryItem(prev.memories, id),
      }));
      pushToast('Memory deleted.');
    },
    [mutate, pushToast],
  );

  const clearAllMemories = useCallback(() => {
    mutate((prev) => ({
      ...prev,
      memories: { ...prev.memories, items: [] },
    }));
    pushToast('All saved memories cleared.');
  }, [mutate, pushToast]);

  // === Schema v2: Conversation history (independent from memories) ===
  const appendConversation = useCallback(
    (msgs: ConversationMessage[]) => {
      mutate((prev) => ({
        ...prev,
        conversation: [...prev.conversation, ...msgs].slice(-60),
      }));
    },
    [mutate],
  );

  const updateConversationMessage = useCallback(
    (id: string, patch: Partial<ConversationMessage>) => {
      mutate((prev) => ({
        ...prev,
        conversation: prev.conversation.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
    },
    [mutate],
  );

  const clearConversationHistory = useCallback(() => {
    mutate((prev) => ({ ...prev, conversation: [] }));
    pushToast('Conversation history cleared (saved memories unchanged).');
  }, [mutate, pushToast]);

  // === Schema v2: Murim-inspired manuals ===
  const updateManualProgress = useCallback(
    (manualId: string, patch: Partial<ManualProgressEntry>) => {
      const nowIso = new Date().toISOString();
      mutate((prev) => {
        const existing: ManualProgressEntry = prev.manuals.entries[manualId] ?? {
          manualId,
          currentChapter: 0,
          completedChapters: [],
          bookmarked: false,
          updatedAt: nowIso,
        };
        return {
          ...prev,
          manuals: {
            entries: {
              ...prev.manuals.entries,
              [manualId]: { ...existing, ...patch, updatedAt: nowIso },
            },
          },
        };
      });
    },
    [mutate],
  );

  // === Schema v2/v3: Wallpaper gallery & AI settings ===
  const updateWallpaper = useCallback(
    (patch: Partial<WallpaperState>) => {
      mutate((prev) => {
        const nextWp = { ...prev.wallpaper, ...patch };
        if (patch.dashboardWallpaperId) nextWp.selectedId = patch.dashboardWallpaperId;
        if (patch.selectedId && !patch.dashboardWallpaperId) {
          nextWp.dashboardWallpaperId = patch.selectedId;
        }
        return { ...prev, wallpaper: nextWp };
      });
    },
    [mutate],
  );

  const addGalleryUpload = useCallback(
    (item: Omit<GalleryWallpaperItem, 'id' | 'type' | 'addedAt'>) => {
      const entry: GalleryWallpaperItem = {
        ...item,
        id: createId('wp'),
        type: 'upload',
        addedAt: new Date().toISOString(),
      };
      mutate((prev) => {
        const uploads = [entry, ...(prev.wallpaper.uploads ?? [])].slice(0, 10);
        const favoriteIds = item.favorite
          ? Array.from(new Set([...(prev.wallpaper.favoriteIds ?? []), entry.id]))
          : prev.wallpaper.favoriteIds ?? [];
        return {
          ...prev,
          wallpaper: { ...prev.wallpaper, uploads, favoriteIds },
        };
      });
      pushToast(`Added "${entry.title}" to your wallpaper gallery.`);
      return entry;
    },
    [mutate, pushToast],
  );

  const updateGalleryUpload = useCallback(
    (id: string, patch: Partial<Pick<GalleryWallpaperItem, 'title' | 'characterName' | 'seriesLabel' | 'favorite'>>) => {
      mutate((prev) => ({
        ...prev,
        wallpaper: {
          ...prev.wallpaper,
          uploads: (prev.wallpaper.uploads ?? []).map((u) => (u.id === id ? { ...u, ...patch } : u)),
        },
      }));
    },
    [mutate],
  );

  const removeGalleryUpload = useCallback(
    (id: string) => {
      mutate((prev) => {
        const uploads = (prev.wallpaper.uploads ?? []).filter((u) => u.id !== id);
        const favoriteIds = (prev.wallpaper.favoriteIds ?? []).filter((fid) => fid !== id);
        const dashId =
          prev.wallpaper.dashboardWallpaperId === id ? 'default' : prev.wallpaper.dashboardWallpaperId;
        const roseId =
          prev.wallpaper.roseWallpaperId === id ? 'star-sky' : prev.wallpaper.roseWallpaperId;
        const isLegacyCustom = id === 'custom';
        return {
          ...prev,
          wallpaper: {
            ...prev.wallpaper,
            uploads,
            favoriteIds,
            selectedId: dashId ?? 'default',
            dashboardWallpaperId: dashId,
            roseWallpaperId: roseId,
            customDataUrl: isLegacyCustom ? undefined : prev.wallpaper.customDataUrl,
            customFileName: isLegacyCustom ? undefined : prev.wallpaper.customFileName,
          },
        };
      });
      pushToast('Removed image from your gallery.');
    },
    [mutate, pushToast],
  );

  const toggleWallpaperFavorite = useCallback(
    (id: string) => {
      mutate((prev) => {
        const currentFavs = new Set(prev.wallpaper.favoriteIds ?? []);
        const isFav = currentFavs.has(id);
        if (isFav) currentFavs.delete(id);
        else currentFavs.add(id);
        return {
          ...prev,
          wallpaper: {
            ...prev.wallpaper,
            favoriteIds: Array.from(currentFavs),
            uploads: (prev.wallpaper.uploads ?? []).map((u) =>
              u.id === id ? { ...u, favorite: !isFav } : u,
            ),
          },
        };
      });
    },
    [mutate],
  );

  // === Schema v3: Interactive Quizzes (optional modest XP respecting 30 XP daily cap) ===
  const recordQuizSession = useCallback(
    (input: Omit<QuizSessionRecord, 'id' | 'xpAwarded' | 'completedAt'>) => {
      let awarded = 0;
      mutate((prev) => {
        const eligibleXp = prev.preferences.showXpAndLevels && input.score > 0 ? 10 : 0;
        awarded = computeQuizXpAwardForDate(
          prev.completions,
          prev.quizzes.sessions,
          input.dateKey,
          eligibleXp,
        );
        const record: QuizSessionRecord = {
          ...input,
          id: createId('quiz'),
          xpAwarded: awarded,
          completedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          quizzes: { sessions: [record, ...prev.quizzes.sessions].slice(0, 40) },
        };
      });
      if (awarded > 0) {
        pushToast(`Quiz complete (+${awarded} XP within daily cap).`);
      } else {
        pushToast('Quiz complete — saved for review.');
      }
      return awarded;
    },
    [mutate, pushToast],
  );

  const clearQuizHistory = useCallback(() => {
    mutate((prev) => ({ ...prev, quizzes: { sessions: [] } }));
    pushToast('Quiz history cleared.');
  }, [mutate, pushToast]);

  const updateAiSettings = useCallback(
    (patch: Partial<AiSettingsState>) => {
      mutate((prev) => ({ ...prev, aiSettings: { ...prev.aiSettings, ...patch } }));
    },
    [mutate],
  );

  // Data management
  const removeSampleItems = useCallback(() => {
    mutate((prev) => stripSampleData(prev));
    pushToast('Sample starter items removed.');
  }, [mutate, pushToast]);

  const replaceAllWithImport = useCallback(
    (importedState: AppState) => {
      hasInteractedRef.current = true;
      saveFullAppState(importedState, activeProfileIdRef.current);
      prevStateRef.current = importedState;
      setState(importedState);
      pushToast('Backup imported and saved on this profile.');
    },
    [pushToast],
  );

  const wipeAllData = useCallback(() => {
    clearAllAppData(activeProfileIdRef.current);
    const fresh = createInitialAppState();
    hasInteractedRef.current = false;
    prevStateRef.current = fresh;
    setState(fresh);
    pushToast('All local Daily Path data deleted for this profile.');
  }, [pushToast]);

  const recordLastOpened = useCallback(
    (item: Omit<LastOpenedItem, 'openedAt'>) => {
      const entry: LastOpenedItem = {
        ...item,
        openedAt: new Date().toISOString(),
      };
      mutate((prev) => ({
        ...prev,
        meta: {
          ...prev.meta,
          lastOpened: entry,
          lastExerciseTutorialId:
            item.kind === 'tutorial' ? item.id : prev.meta.lastExerciseTutorialId,
          updatedAt: entry.openedAt,
        },
      }));
    },
    [mutate],
  );

  const createProfile = useCallback(
    (label: string) => {
      const { registry, profile } = createLocalProfile(label);
      const fresh = createInitialAppState();
      hasInteractedRef.current = false;
      activeProfileIdRef.current = profile.id;
      prevStateRef.current = fresh;
      setProfileRegistry(registry);
      setState(fresh);
      pushToast(`Created independent profile “${profile.label}”.`);
      return profile;
    },
    [pushToast],
  );

  const switchProfile = useCallback(
    (profileId: string) => {
      const nextReg = setActiveProfile(profileId);
      const loaded = loadAppState(nextReg.activeProfileId);
      hasInteractedRef.current = false;
      activeProfileIdRef.current = nextReg.activeProfileId;
      prevStateRef.current = loaded;
      setProfileRegistry(nextReg);
      setState(loaded);
      const label =
        nextReg.profiles.find((p) => p.id === nextReg.activeProfileId)?.label ?? 'Profile';
      pushToast(`Switched to “${label}”.`);
    },
    [pushToast],
  );

  const renameProfile = useCallback((profileId: string, label: string) => {
    setProfileRegistry(renameLocalProfile(profileId, label));
  }, []);

  const deleteProfile = useCallback(
    (profileId: string) => {
      const nextReg = deleteLocalProfile(profileId);
      const loaded = loadAppState(nextReg.activeProfileId);
      hasInteractedRef.current = false;
      activeProfileIdRef.current = nextReg.activeProfileId;
      prevStateRef.current = loaded;
      setProfileRegistry(nextReg);
      setState(loaded);
      pushToast('Removed local profile and its isolated data.');
    },
    [pushToast],
  );

  return {
    state,
    profileRegistry,
    activeProfileId: profileRegistry.activeProfileId,
    levelSummary,
    toasts,
    liveAnnouncement,
    effectBurstKey,
    storageSaveError,
    dismissToast,
    announce,
    pushToast,
    updatePreferences,
    completeOnboarding,
    reopenOnboarding,
    addQuest,
    editQuest,
    deleteQuest,
    togglePauseQuest,
    completeQuest,
    undoCompletion,
    skipQuest,
    unskipQuest,
    moveQuestToDate,
    setTodaySuggestions,
    setTimerState,
    addStudySubject,
    addStudyTask,
    toggleStudyTask,
    deleteStudyTask,
    addBook,
    updateBook,
    deleteBook,
    addHobby,
    updateHobby,
    logHobbySession,
    deleteHobby,
    logMovement,
    setMovementDiscomfortPaused,
    toggleMovementBookmark,
    setMovementReferenceReelNote,
    saveCustomRoutine,
    deleteCustomRoutine,
    updateMovementPlayerPrefs,
    deleteMovementLog,
    saveMovementCheckIn,
    deleteMovementCheckIn,
    setActivePracticeProject,
    addPracticeProject,
    updatePracticeProject,
    setPracticeProjectStatus,
    updatePracticeDay,
    updatePracticeWeeklyReflection,
    deletePracticeProject,
    saveSkinCheckIn,
    deleteSkinCheckIn,
    saveJournalEntry,
    deleteJournalEntry,
    setMemoriesEnabled,
    saveMemory,
    editMemory,
    removeMemory,
    clearAllMemories,
    appendConversation,
    updateConversationMessage,
    clearConversationHistory,
    updateManualProgress,
    updateWallpaper,
    addGalleryUpload,
    updateGalleryUpload,
    removeGalleryUpload,
    toggleWallpaperFavorite,
    recordQuizSession,
    clearQuizHistory,
    updateAiSettings,
    removeSampleItems,
    replaceAllWithImport,
    wipeAllData,
    recordLastOpened,
    createProfile,
    switchProfile,
    renameProfile,
    deleteProfile,
  };
}

export type AppController = ReturnType<typeof useAppState>;
