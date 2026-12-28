import type { ConfirmedFocusSession, TimerMode, TimerState } from '../types/models';
import { toLocalDateKey } from './dates';
import { createId } from './quests';

export const MIN_FOCUS_MINUTES = 5;
export const MAX_FOCUS_MINUTES = 60;
export const MIN_BREAK_MINUTES = 2;
export const MAX_BREAK_MINUTES = 30;

export function clampMinutes(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function createInitialTimerState(focusMinutes = 25, breakMinutes = 5): TimerState {
  const safeFocus = clampMinutes(focusMinutes, MIN_FOCUS_MINUTES, MAX_FOCUS_MINUTES);
  const safeBreak = clampMinutes(breakMinutes, MIN_BREAK_MINUTES, MAX_BREAK_MINUTES);
  const durationMs = safeFocus * 60 * 1000;
  return {
    mode: 'focus',
    status: 'idle',
    focusMinutes: safeFocus,
    breakMinutes: safeBreak,
    durationMs,
    remainingMs: durationMs,
    startedAtMs: null,
    targetEndMs: null,
    activeSubject: '',
    sessions: [],
  };
}

export function getModeDurationMs(state: TimerState, mode: TimerMode): number {
  const minutes = mode === 'focus' ? state.focusMinutes : state.breakMinutes;
  return minutes * 60 * 1000;
}

/**
 * Syncs timer state against real wall-clock time without ever inventing extra elapsed work.
 * If a focus countdown finished while the tab was hidden or closed, it enters
 * 'awaiting-confirmation' instead of assuming the task was completed.
 */
export function syncTimer(state: TimerState, nowMs = Date.now()): TimerState {
  if (state.status !== 'running' || state.targetEndMs === null) {
    return state;
  }

  const remainingMs = Math.max(0, state.targetEndMs - nowMs);
  if (remainingMs > 0) {
    return {
      ...state,
      remainingMs,
    };
  }

  if (state.mode === 'focus') {
    return {
      ...state,
      status: 'awaiting-confirmation',
      remainingMs: 0,
      targetEndMs: null,
      startedAtMs: null,
      pendingDurationMs: state.durationMs,
    };
  }

  return {
    ...state,
    status: 'break-complete',
    remainingMs: 0,
    targetEndMs: null,
    startedAtMs: null,
    pendingDurationMs: undefined,
  };
}

export function startTimer(state: TimerState, nowMs = Date.now(), mode?: TimerMode): TimerState {
  const nextMode = mode ?? state.mode;
  const durationMs =
    state.status === 'idle' || state.status === 'break-complete' || nextMode !== state.mode
      ? getModeDurationMs(state, nextMode)
      : state.durationMs;
  const remainingMs =
    state.status === 'paused' && nextMode === state.mode && state.remainingMs > 0
      ? state.remainingMs
      : durationMs;

  return {
    ...state,
    mode: nextMode,
    status: 'running',
    durationMs,
    remainingMs,
    startedAtMs: nowMs,
    targetEndMs: nowMs + remainingMs,
    pendingDurationMs: undefined,
    stoppedForTodayDate: undefined,
  };
}

export function pauseTimer(state: TimerState, nowMs = Date.now()): TimerState {
  if (state.status !== 'running') return state;
  const synced = syncTimer(state, nowMs);
  if (synced.status !== 'running') return synced;
  return {
    ...synced,
    status: 'paused',
    targetEndMs: null,
    startedAtMs: null,
  };
}

export function resumeTimer(state: TimerState, nowMs = Date.now()): TimerState {
  if (state.status !== 'paused' || state.remainingMs <= 0) return state;
  return {
    ...state,
    status: 'running',
    startedAtMs: nowMs,
    targetEndMs: nowMs + state.remainingMs,
  };
}

export function resetTimer(state: TimerState, mode?: TimerMode): TimerState {
  const nextMode = mode ?? state.mode;
  const durationMs = getModeDurationMs(state, nextMode);
  return {
    ...state,
    mode: nextMode,
    status: 'idle',
    durationMs,
    remainingMs: durationMs,
    startedAtMs: null,
    targetEndMs: null,
    pendingDurationMs: undefined,
  };
}

/**
 * Ends a running or paused focus timer early and asks the user to confirm
 * whether to record it (bounded to real elapsed time, never padded).
 */
export function finishTimerEarly(state: TimerState, nowMs = Date.now()): TimerState {
  const synced = syncTimer(state, nowMs);
  if (synced.status === 'awaiting-confirmation') return synced;

  const elapsedMs = Math.max(0, Math.min(synced.durationMs, synced.durationMs - synced.remainingMs));

  if (synced.mode === 'break') {
    const focusMs = getModeDurationMs(synced, 'focus');
    return {
      ...synced,
      mode: 'focus',
      status: 'idle',
      durationMs: focusMs,
      remainingMs: focusMs,
      startedAtMs: null,
      targetEndMs: null,
      pendingDurationMs: undefined,
    };
  }

  if (elapsedMs < 1000) {
    return resetTimer(synced, 'focus');
  }

  return {
    ...synced,
    status: 'awaiting-confirmation',
    remainingMs: 0,
    startedAtMs: null,
    targetEndMs: null,
    pendingDurationMs: elapsedMs,
  };
}

export function confirmCompletedSession(
  state: TimerState,
  note?: string,
  nowDate = new Date(),
): { state: TimerState; session: ConfirmedFocusSession | null } {
  if (state.status !== 'awaiting-confirmation') {
    return { state, session: null };
  }

  const rawElapsedMs = state.pendingDurationMs ?? state.durationMs;
  const boundedElapsedMs = Math.max(0, Math.min(state.durationMs, rawElapsedMs));
  const session: ConfirmedFocusSession = {
    id: createId('focus'),
    dateKey: toLocalDateKey(nowDate),
    completedAt: nowDate.toISOString(),
    plannedMinutes: Math.round(state.durationMs / 60000),
    actualElapsedMinutes: Math.max(1, Math.round(boundedElapsedMs / 60000)),
    subject: state.activeSubject.trim() || undefined,
    note: note?.trim() || undefined,
  };

  const focusMs = getModeDurationMs(state, 'focus');
  return {
    session,
    state: {
      ...state,
      mode: 'focus',
      status: 'idle',
      durationMs: focusMs,
      remainingMs: focusMs,
      startedAtMs: null,
      targetEndMs: null,
      pendingDurationMs: undefined,
      sessions: [session, ...state.sessions],
    },
  };
}

export function discardPendingSession(state: TimerState): TimerState {
  const focusMs = getModeDurationMs(state, 'focus');
  return {
    ...state,
    mode: 'focus',
    status: 'idle',
    durationMs: focusMs,
    remainingMs: focusMs,
    startedAtMs: null,
    targetEndMs: null,
    pendingDurationMs: undefined,
  };
}

export function stopForToday(state: TimerState, todayKey = toLocalDateKey()): TimerState {
  const focusMs = getModeDurationMs(state, 'focus');
  return {
    ...state,
    mode: 'focus',
    status: 'idle',
    durationMs: focusMs,
    remainingMs: focusMs,
    startedAtMs: null,
    targetEndMs: null,
    pendingDurationMs: undefined,
    stoppedForTodayDate: todayKey,
  };
}

export function adjustTimerDurations(
  state: TimerState,
  focusMinutes: number,
  breakMinutes: number,
): TimerState {
  const safeFocus = clampMinutes(focusMinutes, MIN_FOCUS_MINUTES, MAX_FOCUS_MINUTES);
  const safeBreak = clampMinutes(breakMinutes, MIN_BREAK_MINUTES, MAX_BREAK_MINUTES);
  const updated: TimerState = {
    ...state,
    focusMinutes: safeFocus,
    breakMinutes: safeBreak,
  };
  if (state.status === 'idle' || state.status === 'break-complete') {
    const nextDuration = getModeDurationMs(updated, updated.mode);
    updated.durationMs = nextDuration;
    updated.remainingMs = nextDuration;
  }
  return updated;
}

export function formatTimerDisplay(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
