import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ExternalLink,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Trash2,
} from 'lucide-react';
import type {
  MovementComfortState,
  MovementEquipmentOption,
  MovementExperienceLevel,
  MovementInterestTopic,
  NavRoute,
} from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { toLocalDateKey } from '../domain/dates';
import { MOVEMENT_CATEGORY_LABELS } from '../domain/movement';
import { getActivityById } from '../domain/movementRoutines';
import {
  COMFORT_LABELS,
  CORE_MOVEMENT_LESSON_IDS,
  EQUIPMENT_LABELS,
  EXPERIENCE_LABELS,
  INTEREST_LABELS,
  recommendMovementActivities,
} from '../domain/wellnessRecommendations';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { ExerciseAnimation } from './ExerciseAnimation';

interface MovementCheckInPanelProps {
  app: AppController;
  onNavigate?: (route: NavRoute, options?: { tutorialActivityId?: string }) => void;
}

const EXPERIENCE_OPTIONS: MovementExperienceLevel[] = [
  'brand-new',
  'gentle-beginner',
  'returning',
  'steady-beginner',
];

const EQUIPMENT_OPTIONS: MovementEquipmentOption[] = ['none', 'chair', 'wall', 'mat', 'cushion'];

const COMFORT_OPTIONS: MovementComfortState[] = [
  'feeling-good',
  'stiff-tight',
  'low-energy',
  'prefer-seated',
  'sore-or-uncomfortable',
];

const INTEREST_OPTIONS: MovementInterestTopic[] = [
  'neck-shoulders',
  'spine-mobility',
  'balance',
  'light-strength',
  'walking',
  'recovery-rest',
];

export function MovementCheckInPanel({ app, onNavigate }: MovementCheckInPanelProps) {
  const { state } = app;
  const isOnline = useOnlineStatus();
  const todayKey = toLocalDateKey();
  const prev = state.movement.lastCheckIn;
  const history = state.movement.checkInHistory ?? [];

  const isReducedMotion =
    state.preferences.reducedMotion === 'reduce' ||
    (state.preferences.reducedMotion === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const [experienceLevel, setExperienceLevel] = useState<MovementExperienceLevel>(
    prev?.experienceLevel ?? 'gentle-beginner',
  );
  const [availableEquipment, setAvailableEquipment] = useState<MovementEquipmentOption[]>(
    prev?.availableEquipment?.length ? prev.availableEquipment : ['none', 'chair', 'wall'],
  );
  const [comfort, setComfort] = useState<MovementComfortState>(prev?.comfort ?? 'feeling-good');
  const [interests, setInterests] = useState<MovementInterestTopic[]>(
    prev?.interests?.length ? prev.interests : ['neck-shoulders', 'spine-mobility'],
  );
  const [note, setNote] = useState('');
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [skippedIds, setSkippedIds] = useState<string[]>([]);

  const toggleEquipment = (item: MovementEquipmentOption) => {
    setAvailableEquipment((cur) => {
      if (item === 'none') {
        return cur.includes('none') && cur.length === 1 ? cur : ['none'];
      }
      const withoutNone = cur.filter((x) => x !== 'none');
      const next = withoutNone.includes(item)
        ? withoutNone.filter((x) => x !== item)
        : [...withoutNone, item];
      return next.length === 0 ? ['none'] : next;
    });
  };

  const toggleInterest = (topic: MovementInterestTopic) => {
    setInterests((cur) =>
      cur.includes(topic) ? cur.filter((x) => x !== topic) : [...cur, topic],
    );
  };

  const result = useMemo(
    () =>
      recommendMovementActivities(
        {
          experienceLevel,
          availableEquipment,
          comfort,
          interests,
        },
        skippedIds,
      ),
    [experienceLevel, availableEquipment, comfort, interests, skippedIds],
  );

  const coreLessons = useMemo(
    () =>
      CORE_MOVEMENT_LESSON_IDS.map((id) => getActivityById(id)).filter(
        (a): a is NonNullable<typeof a> => Boolean(a),
      ),
    [],
  );

  const handleSaveCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    app.saveMovementCheckIn({
      dateKey: todayKey,
      experienceLevel,
      availableEquipment,
      comfort,
      interests,
      note: note.trim() || undefined,
    });
    if (comfort === 'sore-or-uncomfortable') {
      app.setMovementDiscomfortPaused(true);
    }
    setNote('');
  };

  return (
    <div className="stack-lg">
      <section className="card stack-md" aria-labelledby="move-checkin-heading">
        <div className="stack-xs">
          <h2 id="move-checkin-heading">Private movement check-in</h2>
          <p className="muted">
            Tell Daily Path your comfort, experience, available equipment, and interests. All
            recommendations stay beginner-friendly, low-rep, and optional — never designed to
            reshape your face or body.
          </p>
        </div>

        <form className="stack-md" onSubmit={handleSaveCheckIn}>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack-xs">
            <legend className="field-label">Experience level</legend>
            <div className="row-wrap">
              {EXPERIENCE_OPTIONS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`chip-btn ${experienceLevel === lvl ? 'active' : ''}`}
                  aria-pressed={experienceLevel === lvl}
                  onClick={() => setExperienceLevel(lvl)}
                >
                  {EXPERIENCE_LABELS[lvl]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack-xs">
            <legend className="field-label">Available equipment</legend>
            <div className="row-wrap">
              {EQUIPMENT_OPTIONS.map((eq) => (
                <button
                  key={eq}
                  type="button"
                  className={`chip-btn ${availableEquipment.includes(eq) ? 'active' : ''}`}
                  aria-pressed={availableEquipment.includes(eq)}
                  onClick={() => toggleEquipment(eq)}
                >
                  {EQUIPMENT_LABELS[eq]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack-xs">
            <legend className="field-label">How comfortable do you feel today?</legend>
            <div className="row-wrap">
              {COMFORT_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`chip-btn ${comfort === c ? 'active' : ''}`}
                  aria-pressed={comfort === c}
                  onClick={() => setComfort(c)}
                >
                  {COMFORT_LABELS[c]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack-xs">
            <legend className="field-label">Interests (pick any)</legend>
            <div className="row-wrap">
              {INTEREST_OPTIONS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  className={`chip-btn ${interests.includes(topic) ? 'active' : ''}`}
                  aria-pressed={interests.includes(topic)}
                  onClick={() => toggleInterest(topic)}
                >
                  {INTEREST_LABELS[topic]}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="field">
            <label htmlFor="move-checkin-note">Optional private note</label>
            <input
              id="move-checkin-note"
              type="text"
              className="input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Studying at my desk all afternoon; want a calm 5-minute reset"
              maxLength={240}
            />
          </div>

          <div className="row-wrap">
            <button type="submit" className="btn btn-primary btn-sm">
              <Check size={15} aria-hidden="true" />
              <span>Save movement check-in</span>
            </button>
            {onNavigate ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onNavigate('movement')}
              >
                Browse full Exercise Library (21)
              </button>
            ) : null}
          </div>
        </form>
      </section>

      {/* Recommendations matched to check-in */}
      <section className="stack-md" aria-labelledby="move-recs-heading">
        <div className={result.isRestRecommended ? 'card-caution stack-xs' : 'card-info stack-xs'}>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            {result.isRestRecommended ? (
              <AlertTriangle size={18} aria-hidden="true" style={{ marginTop: 2, flexShrink: 0 }} />
            ) : null}
            <div className="stack-xs">
              <h2 id="move-recs-heading" style={{ fontSize: '1.1rem' }}>
                {result.isRestRecommended
                  ? 'Rest recommended today'
                  : 'Beginner-friendly recommendations for you'}
              </h2>
              <p style={{ fontSize: '0.9rem' }}>{result.safetyNotice}</p>
            </div>
          </div>
        </div>

        <div className="grid-2">
          {result.recommendations.map(({ activity, reason }) => {
            const tut = activity.tutorial;
            const isPlayingVideo = playingVideoId === activity.id;
            return (
              <article
                key={activity.id}
                className={`card stack-sm ${activity.isRest ? 'card-warm' : ''}`}
              >
                <div className="row-wrap" style={{ gap: '0.32rem' }}>
                  <span className="pill pill-accent">
                    {MOVEMENT_CATEGORY_LABELS[activity.category]}
                  </span>
                  <span className="pill">{activity.difficulty}</span>
                  <span className="pill">{activity.durationHint}</span>
                </div>

                <div className="stack-xs">
                  <h3>{activity.title}</h3>
                  <p className="field-hint">
                    <strong>Why this was suggested:</strong> {reason}
                  </p>
                </div>

                <ExerciseAnimation
                  animationId={activity.animationId}
                  title={activity.title}
                  captions={activity.captions}
                  reducedMotion={isReducedMotion}
                />

                <div className="stack-xs" style={{ fontSize: '0.86rem' }}>
                  <p>
                    <strong>Start:</strong> {activity.startingPosition}
                  </p>
                  <p>
                    <strong>Easier option:</strong> {activity.easierAlternative}
                  </p>
                  <p className="field-hint" style={{ color: 'var(--caution-ink)' }}>
                    <strong>Safety:</strong> {activity.stopGuidance}
                  </p>
                </div>

                {tut ? (
                  <div className="card-subtle stack-xs">
                    <div className="row-between" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.82rem' }}>
                        {tut.embedUrl ? 'Verified video tutorial' : 'Verified educational guide'}
                      </strong>
                      <span className="field-hint" style={{ fontSize: '0.72rem' }}>
                        {tut.sourceOrg} ({tut.verifiedDate})
                      </span>
                    </div>

                    {tut.embedUrl && isOnline && isPlayingVideo ? (
                      <div className="stack-xs">
                        <div
                          style={{
                            position: 'relative',
                            width: '100%',
                            aspectRatio: '16 / 9',
                            borderRadius: 'var(--radius-sm)',
                            overflow: 'hidden',
                            border: '1px solid var(--border)',
                            background: '#0a0e1a',
                          }}
                        >
                          <iframe
                            src={tut.embedUrl}
                            title={tut.title}
                            allow="encrypted-media; picture-in-picture; fullscreen"
                            allowFullScreen
                            loading="lazy"
                            style={{
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              border: 0,
                            }}
                          />
                        </div>
                        <div className="row-between">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setPlayingVideoId(null)}
                          >
                            <Square size={13} aria-hidden="true" />
                            <span>Close video player</span>
                          </button>
                          <a
                            href={tut.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="field-hint"
                          >
                            Blocked? Open source page
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="row-wrap" style={{ gap: '0.4rem' }}>
                        {tut.embedUrl && isOnline ? (
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setPlayingVideoId(activity.id)}
                          >
                            <Play size={13} aria-hidden="true" />
                            <span>Load video tutorial</span>
                          </button>
                        ) : null}
                        <a
                          href={tut.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-ghost btn-sm"
                        >
                          <ExternalLink size={13} aria-hidden="true" />
                          <span>{tut.sourceOrg}</span>
                        </a>
                      </div>
                    )}
                  </div>
                ) : null}

                <div className="row-wrap" style={{ marginTop: 'auto', gap: '0.4rem' }}>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() =>
                      app.logMovement({
                        activityId: activity.id,
                        activityTitle: activity.title,
                        dateKey: todayKey,
                        feltComfortable: true,
                        category: activity.category,
                        isRest: activity.isRest,
                        effort: 'comfortable',
                      })
                    }
                  >
                    <Check size={14} aria-hidden="true" />
                    <span>{activity.isRest ? 'Choose rest today' : 'Log comfortable practice'}</span>
                  </button>
                  {!activity.isRest ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setSkippedIds((prevSkipped) =>
                          prevSkipped.includes(activity.id) ? prevSkipped : [...prevSkipped, activity.id],
                        );
                        app.pushToast(`Skipped "${activity.title}" — showing another gentle option.`);
                      }}
                    >
                      <SkipForward size={14} aria-hidden="true" />
                      <span>Skip / swap</span>
                    </button>
                  ) : null}
                  {onNavigate ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onNavigate('movement', { tutorialActivityId: activity.id })}
                    >
                      Open in library
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>

        {skippedIds.length > 0 ? (
          <div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setSkippedIds([])}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Restore {skippedIds.length} skipped suggestion(s)</span>
            </button>
          </div>
        ) : null}
      </section>

      {/* Direct access to the 4 requested core lesson tracks */}
      <section className="card stack-sm" aria-labelledby="core-lessons-heading">
        <div className="stack-xs">
          <h2 id="core-lessons-heading">Core movement lessons</h2>
          <p className="muted" style={{ fontSize: '0.88rem' }}>
            Quick access to beginner calisthenics, mobility, cat-cow, and scapular push-ups — each
            with original animated tutorials, easier variations, and stop guidance.
          </p>
        </div>
        <div className="grid-2">
          {coreLessons.map((lesson) => (
            <div key={lesson.id} className="card-subtle stack-xs">
              <div className="row-between" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '0.9rem' }}>{lesson.title}</strong>
                <span className="pill">{MOVEMENT_CATEGORY_LABELS[lesson.category]}</span>
              </div>
              <p className="field-hint" style={{ fontSize: '0.8rem' }}>
                Easier option: {lesson.easierAlternative}
              </p>
              {onNavigate ? (
                <div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onNavigate('movement', { tutorialActivityId: lesson.id })}
                  >
                    Open animated tutorial
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      {history.length > 0 ? (
        <section className="card stack-xs" aria-labelledby="move-checkin-history-heading">
          <h3 id="move-checkin-history-heading">Saved movement check-ins ({history.length})</h3>
          <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
            {history.slice(0, 8).map((entry) => (
              <li key={entry.id} className="card-subtle stack-xs">
                <div className="row-between" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                  <div className="row-wrap" style={{ gap: '0.35rem' }}>
                    <strong>{entry.dateKey}</strong>
                    <span className="pill">{EXPERIENCE_LABELS[entry.experienceLevel] ?? entry.experienceLevel}</span>
                    <span className="pill">{COMFORT_LABELS[entry.comfort] ?? entry.comfort}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    aria-label={`Delete movement check-in from ${entry.dateKey}`}
                    onClick={() => app.deleteMovementCheckIn(entry.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
                {entry.note ? <p className="field-hint">{entry.note}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
