import { useEffect, useRef } from 'react';
import type { TimerState } from '../types/models';
import { syncTimer } from '../domain/timer';

/**
 * Plays a single very soft chime using Web Audio API (no external sound files).
 */
export function playQuietChime(): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.04, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.15);
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function useFocusTimerSync(
  timer: TimerState,
  quietAlerts: boolean,
  onSync: (next: TimerState) => void,
  onAnnounce: (message: string) => void,
): void {
  const prevStatusRef = useRef(timer.status);

  useEffect(() => {
    const handleVisibility = () => {
      if (timer.status === 'running') {
        const synced = syncTimer(timer, Date.now());
        if (synced.remainingMs !== timer.remainingMs || synced.status !== timer.status) {
          onSync(synced);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);

    let intervalId: number | undefined;
    if (timer.status === 'running') {
      intervalId = window.setInterval(() => {
        const synced = syncTimer(timer, Date.now());
        onSync(synced);
      }, 500);
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [timer, onSync]);

  useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = timer.status;
    if (prev === 'running' && timer.status === 'awaiting-confirmation') {
      onAnnounce('Focus timer ended. Confirm below if you want to record this session.');
      if (quietAlerts) playQuietChime();
    } else if (prev === 'running' && timer.status === 'break-complete') {
      onAnnounce('Break timer ended. Return whenever you feel ready.');
      if (quietAlerts) playQuietChime();
    }
  }, [timer.status, quietAlerts, onAnnounce]);
}
