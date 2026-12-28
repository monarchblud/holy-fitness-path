import { describe, expect, it } from 'vitest';
import {
  adjustTimerDurations,
  confirmCompletedSession,
  createInitialTimerState,
  discardPendingSession,
  finishTimerEarly,
  pauseTimer,
  resetTimer,
  resumeTimer,
  startTimer,
  stopForToday,
  syncTimer,
} from '../domain/timer';

describe('focus timer state machine', () => {
  it('supports start, pause, resume, and reset without inventing elapsed time', () => {
    const t0 = 1_000_000;
    let state = createInitialTimerState(20, 5);
    state = startTimer(state, t0);
    expect(state.status).toBe('running');

    // 5 minutes pass
    state = pauseTimer(state, t0 + 5 * 60 * 1000);
    expect(state.status).toBe('paused');
    expect(state.remainingMs).toBe(15 * 60 * 1000);

    // 4 hours pass while paused — elapsed work must NOT increase
    state = syncTimer(state, t0 + 4 * 60 * 60 * 1000);
    expect(state.remainingMs).toBe(15 * 60 * 1000);

    state = resumeTimer(state, t0 + 4 * 60 * 60 * 1000);
    state = syncTimer(state, t0 + 4 * 60 * 60 * 1000 + 2 * 60 * 1000);
    expect(state.remainingMs).toBe(13 * 60 * 1000);

    state = resetTimer(state);
    expect(state.status).toBe('idle');
    expect(state.remainingMs).toBe(20 * 60 * 1000);
  });

  it('requires explicit confirmation after finishing in background tab and caps elapsed time', () => {
    const t0 = 2_000_000;
    let state = createInitialTimerState(15, 5);
    state = startTimer(state, t0);

    // Tab stays closed for 3 hours — timer must NOT auto-complete or invent 180 min
    state = syncTimer(state, t0 + 3 * 60 * 60 * 1000);
    expect(state.status).toBe('awaiting-confirmation');
    expect(state.sessions).toHaveLength(0);
    expect(state.pendingDurationMs).toBe(15 * 60 * 1000);

    // User can discard without recording
    const discarded = discardPendingSession(state);
    expect(discarded.status).toBe('idle');
    expect(discarded.sessions).toHaveLength(0);

    // Or user confirms explicitly
    const confirmed = confirmCompletedSession(state, 'Reviewed formulas', new Date('2026-12-21T12:00:00Z'));
    expect(confirmed.session?.actualElapsedMinutes).toBe(15);
    expect(confirmed.state.sessions).toHaveLength(1);
    expect(confirmed.state.sessions[0].note).toBe('Reviewed formulas');
  });

  it('handles finish early, stop for today, and duration clamping', () => {
    const t0 = 5_000_000;
    let state = createInitialTimerState(25, 5);
    state = startTimer(state, t0);
    state = finishTimerEarly(state, t0 + 6 * 60 * 1000);
    expect(state.status).toBe('awaiting-confirmation');
    expect(state.pendingDurationMs).toBe(6 * 60 * 1000);

    state = stopForToday(state, '2026-12-21');
    expect(state.status).toBe('idle');
    expect(state.stoppedForTodayDate).toBe('2026-12-21');

    state = adjustTimerDurations(state, 500, 0);
    expect(state.focusMinutes).toBe(60);
    expect(state.breakMinutes).toBe(2);
  });
});
