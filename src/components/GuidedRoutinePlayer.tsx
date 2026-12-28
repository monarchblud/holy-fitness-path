import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  MovementEffortRating,
  MovementPlayerPreferences,
  MovementRoutine,
} from '../types/models';
import { estimateRoutineMinutes, getActivityById } from '../domain/movementRoutines';
import { ExerciseAnimation } from './ExerciseAnimation';

interface GuidedRoutinePlayerProps {
  routine: MovementRoutine;
  initialPrefs: MovementPlayerPreferences;
  reducedMotion: boolean;
  onUpdatePrefs: (patch: Partial<MovementPlayerPreferences>) => void;
  onClose: () => void;
  onSaveSession: (payload: {
    routine: MovementRoutine;
    stepsCompleted: number;
    elapsedSeconds: number;
    effort: MovementEffortRating;
    feltComfortable: boolean;
    repsNote?: string;
    note?: string;
    alsoMarkJournalDay?: boolean;
  }) => void;
  onPauseForDiscomfort: (reason: string) => void;
  journalDayLabel?: string;
}

function playGentleCue(kind: 'start' | 'rest' | 'done', enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = kind === 'done' ? 528 : kind === 'start' ? 440 : 352;
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.38);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 450);
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

function speakStepCue(text: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  } catch {
    // Graceful fallback if speech synthesis is unavailable
  }
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function GuidedRoutinePlayer({
  routine,
  initialPrefs,
  reducedMotion,
  onUpdatePrefs,
  onClose,
  onSaveSession,
  onPauseForDiscomfort,
  journalDayLabel,
}: GuidedRoutinePlayerProps) {
  const [phase, setPhase] = useState<'check' | 'active' | 'summary'>('check');
  const [gentlerMode, setGentlerMode] = useState(false);
  const [audioCues, setAudioCues] = useState(initialPrefs.audioCuesEnabled);
  const [spokenCues, setSpokenCues] = useState(initialPrefs.spokenCuesEnabled);
  const [restSeconds, setRestSeconds] = useState(routine.restSeconds ?? initialPrefs.defaultRestSeconds);

  const [stepIdx, setStepIdx] = useState(0);
  const [isRestPhase, setIsRestPhase] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(routine.steps[0]?.durationSeconds ?? 45);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [completedIndices, setCompletedIndices] = useState<number[]>([]);

  const [effort, setEffort] = useState<MovementEffortRating>('comfortable');
  const [repsNote, setRepsNote] = useState('');
  const [note, setNote] = useState('');
  const [alsoMarkJournalDay, setAlsoMarkJournalDay] = useState(Boolean(journalDayLabel));
  const [stoppedEarlyReason, setStoppedEarlyReason] = useState(false);

  const stepRef = useRef(stepIdx);
  const isRestRef = useRef(isRestPhase);
  stepRef.current = stepIdx;
  isRestRef.current = isRestPhase;

  const activeStep = routine.steps[stepIdx];
  const activeActivity = useMemo(
    () => (activeStep ? getActivityById(activeStep.activityId) : undefined),
    [activeStep],
  );
  const nextStep = routine.steps[stepIdx + 1];
  const nextActivity = useMemo(
    () => (nextStep ? getActivityById(nextStep.activityId) : undefined),
    [nextStep],
  );

  // Stop speech cleanly on unmount
  useEffect(() => {
    return () => {
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // ignore
      }
    };
  }, []);

  const enterSummary = (stoppedForDiscomfort = false) => {
    setIsRunning(false);
    setStoppedEarlyReason(stoppedForDiscomfort);
    setEffort(stoppedForDiscomfort ? 'stopped-early' : 'comfortable');
    setPhase('summary');
    if (!stoppedForDiscomfort) {
      playGentleCue('done', audioCues);
      speakStepCue('Routine complete. Take a moment to breathe and hydrate.', spokenCues);
    }
  };

  const advanceToNextWorkStep = (markCurrentDone: boolean) => {
    const cur = stepRef.current;
    if (markCurrentDone) {
      setCompletedIndices((prev) => (prev.includes(cur) ? prev : [...prev, cur]));
    }
    const nextIdx = cur + 1;
    if (nextIdx >= routine.steps.length) {
      enterSummary(false);
      return;
    }
    setStepIdx(nextIdx);
    setIsRestPhase(false);
    const dur = routine.steps[nextIdx]?.durationSeconds ?? 45;
    setSecondsLeft(dur);
    setIsRunning(true);
    playGentleCue('start', audioCues);
    const nextAct = getActivityById(routine.steps[nextIdx].activityId);
    if (nextAct) {
      speakStepCue(`Next: ${nextAct.title}.`, spokenCues);
    }
  };

  const completeCurrentStep = () => {
    const cur = stepRef.current;
    setCompletedIndices((prev) => (prev.includes(cur) ? prev : [...prev, cur]));
    if (cur + 1 >= routine.steps.length) {
      enterSummary(false);
      return;
    }
    if (restSeconds > 0 && !isRestRef.current) {
      setIsRestPhase(true);
      setSecondsLeft(restSeconds);
      setIsRunning(true);
      playGentleCue('rest', audioCues);
      speakStepCue(`Rest for ${restSeconds} seconds. Breathe gently.`, spokenCues);
    } else {
      advanceToNextWorkStep(false);
    }
  };

  const goPreviousStep = () => {
    const prevIdx = Math.max(0, stepIdx - 1);
    setStepIdx(prevIdx);
    setIsRestPhase(false);
    setSecondsLeft(routine.steps[prevIdx]?.durationSeconds ?? 45);
  };

  // Accurate 1s countdown ticker
  useEffect(() => {
    if (phase !== 'active' || !isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (isRestRef.current) {
            window.setTimeout(() => advanceToNextWorkStep(false), 0);
          } else {
            window.setTimeout(() => completeCurrentStep(), 0);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, isRunning, restSeconds, audioCues, spokenCues, routine.steps.length]);

  const startSession = () => {
    onUpdatePrefs({
      defaultRestSeconds: restSeconds,
      audioCuesEnabled: audioCues,
      spokenCuesEnabled: spokenCues,
    });
    setPhase('active');
    setStepIdx(0);
    setIsRestPhase(false);
    setSecondsLeft(routine.steps[0]?.durationSeconds ?? 45);
    setElapsedSeconds(0);
    setCompletedIndices([]);
    setIsRunning(true);
    playGentleCue('start', audioCues);
    if (activeActivity) {
      speakStepCue(`Starting ${routine.title}. First: ${activeActivity.title}.`, spokenCues);
    }
  };

  const stepTargetDuration = isRestPhase
    ? Math.max(1, restSeconds)
    : Math.max(1, activeStep?.durationSeconds ?? 45);
  const pct = Math.min(100, Math.max(0, ((stepTargetDuration - secondsLeft) / stepTargetDuration) * 100));

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-player-title"
    >
      <div className="modal-panel wide">
        <div className="modal-header">
          <div className="stack-xs">
            <span className="pill pill-accent">
              Guided Session • ~{estimateRoutineMinutes({ ...routine, restSeconds })} min
            </span>
            <h2 id="guided-player-title">{routine.title}</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Close guided routine player"
            onClick={() => {
              try {
                window.speechSynthesis?.cancel();
              } catch {
                // ignore
              }
              onClose();
            }}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body stack-md">

        {phase === 'check' ? (
          <div className="stack-md">
            <p className="muted">{routine.description}</p>
            <div className="card-info stack-xs">
              <strong style={{ fontSize: '0.9rem' }}>Quick comfort check before starting</strong>
              <p className="field-hint">
                Only continue if you feel comfortable today. Stop right away for pain, dizziness,
                tingling, or numbness — resting counts equally and creates zero debt.
              </p>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="gp-rest-sec">Rest timer between exercises ({restSeconds}s)</label>
                <input
                  id="gp-rest-sec"
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={restSeconds}
                  onChange={(e) => setRestSeconds(Number(e.target.value))}
                />
              </div>
              <div className="stack-xs" style={{ justifyContent: 'center' }}>
                <label className="checkbox-row" style={{ minHeight: 32, padding: 0 }}>
                  <input
                    type="checkbox"
                    checked={gentlerMode}
                    onChange={(e) => setGentlerMode(e.target.checked)}
                  />
                  <span>Highlight gentler variations first</span>
                </label>
                <label className="checkbox-row" style={{ minHeight: 32, padding: 0 }}>
                  <input
                    type="checkbox"
                    checked={audioCues}
                    onChange={(e) => setAudioCues(e.target.checked)}
                  />
                  <span>Soft audio chime on transitions</span>
                </label>
                <label className="checkbox-row" style={{ minHeight: 32, padding: 0 }}>
                  <input
                    type="checkbox"
                    checked={spokenCues}
                    onChange={(e) => setSpokenCues(e.target.checked)}
                  />
                  <span>Spoken step cues (browser voice)</span>
                </label>
              </div>
            </div>

            <div className="stack-xs">
              <strong style={{ fontSize: '0.88rem' }}>
                Steps ({routine.steps.length})
              </strong>
              <ol style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.25rem', fontSize: '0.86rem' }}>
                {routine.steps.map((s, idx) => {
                  const act = getActivityById(s.activityId);
                  return (
                    <li key={`${s.activityId}-${idx}`}>
                      <strong>{act?.title ?? s.activityId}</strong> — {s.durationSeconds}s
                      {s.repsHint ? ` (${s.repsHint})` : ''}
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="row-wrap" style={{ justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="btn btn-sm" onClick={onClose}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={startSession}>
                <Play size={15} aria-hidden="true" />
                <span>Start guided session</span>
              </button>
            </div>
          </div>
        ) : null}

        {phase === 'active' ? (
          <div className="stack-md">
            <div className="row-between" style={{ fontSize: '0.86rem' }}>
              <span className="pill">
                Step {stepIdx + 1} of {routine.steps.length}
                {isRestPhase ? ' • Rest' : ''}
              </span>
              <div className="row" style={{ gap: '0.4rem' }}>
                <span className="field-hint">
                  <Clock size={13} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 3 }} />
                  Elapsed {formatClock(elapsedSeconds)}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  aria-label={audioCues ? 'Mute chime cues' : 'Enable chime cues'}
                  onClick={() => setAudioCues((v) => !v)}
                >
                  {audioCues ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
                </button>
              </div>
            </div>

            {/* Timer display + progress bar */}
            <div
              className="card-subtle stack-xs"
              style={{
                textAlign: 'center',
                borderColor: isRestPhase ? 'var(--accent)' : 'var(--border-strong)',
              }}
            >
              <div
                style={{
                  fontSize: '2.3rem',
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                  fontVariantNumeric: 'tabular-nums',
                }}
                aria-live="off"
              >
                {formatClock(secondsLeft)}
              </div>
              <div
                role="progressbar"
                aria-valuenow={Math.round(pct)}
                aria-valuemin={0}
                aria-valuemax={100}
                style={{
                  width: '100%',
                  height: 8,
                  borderRadius: 999,
                  background: 'var(--bg-elevated)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    background: 'var(--accent)',
                    transition: reducedMotion ? 'none' : 'width 0.3s linear',
                  }}
                />
              </div>
              <div className="row-wrap" style={{ justifyContent: 'center', gap: '0.4rem', marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSecondsLeft((s) => Math.max(5, s - 15))}
                >
                  −15s
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setIsRunning((r) => !r)}
                >
                  {isRunning ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
                  <span>{isRunning ? 'Pause' : 'Resume'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSecondsLeft((s) => Math.min(300, s + 15))}
                >
                  +15s
                </button>
              </div>
            </div>

            {isRestPhase ? (
              <div className="card-info stack-xs">
                <h3>Rest & breathe gently</h3>
                <p>
                  Take easy breaths, shake out tension, or sip water.{' '}
                  {nextActivity ? (
                    <>
                      Up next: <strong>{nextActivity.title}</strong>.
                    </>
                  ) : null}
                </p>
                <div className="row-wrap" style={{ gap: '0.4rem' }}>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => advanceToNextWorkStep(false)}
                  >
                    <SkipForward size={14} aria-hidden="true" />
                    <span>Skip rest — start next step</span>
                  </button>
                </div>
              </div>
            ) : activeActivity ? (
              <div className="stack-sm">
                <div className="stack-xs">
                  <h3>{activeActivity.title}</h3>
                  {activeStep?.repsHint ? (
                    <span className="pill">{activeStep.repsHint}</span>
                  ) : null}
                </div>

                <ExerciseAnimation
                  animationId={activeActivity.animationId}
                  title={activeActivity.title}
                  captions={activeActivity.captions}
                  reducedMotion={reducedMotion}
                />

                {gentlerMode ? (
                  <p className="card-info" style={{ fontSize: '0.86rem' }}>
                    <strong>Gentler variation:</strong> {activeActivity.easierAlternative}
                  </p>
                ) : (
                  <p className="field-hint" style={{ fontSize: '0.84rem' }}>
                    <strong>Starting cue:</strong> {activeActivity.startingPosition}
                    <br />
                    <strong>Easier option:</strong> {activeActivity.easierAlternative}
                  </p>
                )}
              </div>
            ) : null}

            <div className="row-between" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
              <div className="row-wrap" style={{ gap: '0.4rem' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={stepIdx === 0 && !isRestPhase}
                  onClick={goPreviousStep}
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => (isRestPhase ? advanceToNextWorkStep(false) : completeCurrentStep())}
                >
                  <Check size={15} aria-hidden="true" />
                  <span>{stepIdx + 1 >= routine.steps.length ? 'Finish routine' : isRestPhase ? 'Next exercise' : 'Done — next'}</span>
                </button>
                {stepIdx + 1 < routine.steps.length ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => advanceToNextWorkStep(false)}
                  >
                    <ChevronRight size={15} aria-hidden="true" />
                    <span>Skip</span>
                  </button>
                ) : null}
              </div>

              <button
                type="button"
                className="btn btn-caution btn-sm"
                onClick={() => {
                  onPauseForDiscomfort(`Stopped "${routine.title}" early for comfort/safety.`);
                  enterSummary(true);
                }}
              >
                <AlertTriangle size={14} aria-hidden="true" />
                <span>Stop — discomfort</span>
              </button>
            </div>
          </div>
        ) : null}

        {phase === 'summary' ? (
          <div className="stack-md">
            <div className={stoppedEarlyReason ? 'card-caution stack-xs' : 'card-info stack-xs'}>
              <h3>
                {stoppedEarlyReason
                  ? 'Stopped safely — listening to your body counts'
                  : 'Session finished — nice calm practice'}
              </h3>
              <p>
                Steps completed: <strong>{completedIndices.length} / {routine.steps.length}</strong> •
                Elapsed time: <strong>{formatClock(elapsedSeconds)}</strong>. Take a sip of water
                and let your shoulders drop before moving on.
              </p>
            </div>

            <div className="field">
              <span className="field-label">How did it feel?</span>
              <div className="row-wrap" style={{ gap: '0.4rem' }}>
                {(
                  [
                    ['easy', 'Easy'],
                    ['comfortable', 'Comfortable'],
                    ['challenging', 'Slightly challenging'],
                    ['stopped-early', 'Stopped early (discomfort/rest)'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={`chip-btn ${effort === val ? 'active' : ''}`}
                    aria-pressed={effort === val}
                    onClick={() => setEffort(val)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="gp-reps-note">Optional reps / holds note</label>
                <input
                  id="gp-reps-note"
                  type="text"
                  className="input"
                  value={repsNote}
                  onChange={(e) => setRepsNote(e.target.value)}
                  placeholder="e.g., 5 slow reps, held 30s comfortably"
                  maxLength={120}
                />
              </div>
              <div className="field">
                <label htmlFor="gp-summary-note">Optional session reflection</label>
                <input
                  id="gp-summary-note"
                  type="text"
                  className="input"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="How did your body feel afterward?"
                  maxLength={240}
                />
              </div>
            </div>

            {journalDayLabel && !stoppedEarlyReason ? (
              <label className="checkbox-row" style={{ minHeight: 34, padding: 0 }}>
                <input
                  type="checkbox"
                  checked={alsoMarkJournalDay}
                  onChange={(e) => setAlsoMarkJournalDay(e.target.checked)}
                />
                <span>Also mark {journalDayLabel} completed in my 30-Day Journal</span>
              </label>
            ) : null}

            <div className="row-wrap" style={{ justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="btn btn-sm" onClick={onClose}>
                Close without saving
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  onSaveSession({
                    routine,
                    stepsCompleted: completedIndices.length,
                    elapsedSeconds: Math.max(10, elapsedSeconds),
                    effort,
                    feltComfortable: effort !== 'stopped-early' && !stoppedEarlyReason,
                    repsNote: repsNote.trim() || undefined,
                    note: note.trim() || undefined,
                    alsoMarkJournalDay: alsoMarkJournalDay && !stoppedEarlyReason,
                  });
                  onClose();
                }}
              >
                <Check size={15} aria-hidden="true" />
                <span>Save session to history</span>
              </button>
            </div>
          </div>
        ) : null}
        </div>
      </div>
    </div>
  );
}
