import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bookmark,
  CalendarCheck,
  Check,
  CloudMoon,
  ExternalLink,
  Info,
  ListChecks,
  Pencil,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Square,
  Timer,
  Trash2,
} from 'lucide-react';
import type {
  MovementBodyArea,
  MovementEffortRating,
  MovementRoutine,
  NavRoute,
  PosturePreference,
  PracticeDayStatus,
} from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { toLocalDateKey } from '../domain/dates';
import {
  filterMovementActivities,
  MOVEMENT_ACTIVITIES,
  MOVEMENT_CATEGORY_LABELS,
  type MovementCategory,
  type MovementDifficulty,
} from '../domain/movement';
import {
  ACTIVITY_BODY_AREAS,
  BODY_AREA_LABELS,
  BUILTIN_MOVEMENT_ROUTINES,
  computeMovementInsights,
  DEFAULT_MOVEMENT_PLAYER_PREFS,
  estimateRoutineMinutes,
  getActivityById,
} from '../domain/movementRoutines';
import {
  getScheduledDateForDay,
  PRACTICE_WEEK_THEMES,
  SAMPLE_PROJECT_TEMPLATES,
} from '../domain/practiceJournal';
import { CURATED_RESOURCES } from '../domain/resources';
import { ExerciseAnimation } from '../components/ExerciseAnimation';
import { GuidedRoutinePlayer } from '../components/GuidedRoutinePlayer';
import { MovementInsightsPanel } from '../components/MovementInsightsPanel';
import { ResourceCard } from '../components/ResourceCard';
import { RoutineBuilderModal } from '../components/RoutineBuilderModal';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface MovementViewProps {
  app: AppController;
  initialTutorialId?: string;
  onNavigate?: (route: NavRoute) => void;
}

const CATEGORY_TABS: Array<MovementCategory | 'all'> = [
  'all',
  'neck-mobility',
  'shoulder-control',
  'scapular-pushups',
  'cat-cow',
  'upper-back',
  'balance',
  'calisthenics',
  'warmup-recovery',
];

const REFERENCE_REEL_URL = 'https://www.instagram.com/reel/DgFU1IzI2XX/';

const BODY_AREA_CHIPS: Array<MovementBodyArea | 'all'> = [
  'all',
  'neck',
  'shoulders',
  'upper-back',
  'spine',
  'balance-core',
  'legs',
  'full-body',
  'recovery',
];

export function MovementView({ app, initialTutorialId, onNavigate }: MovementViewProps) {
  const { state } = app;
  const isOnline = useOnlineStatus();
  const prefs = state.preferences.movementPreferences;
  const paused = state.movement.discomfortPaused;
  const bookmarkedIds = state.movement.bookmarkedIds ?? [];
  const customRoutines = state.movement.customRoutines ?? [];
  const playerPrefs = state.movement.playerPrefs ?? DEFAULT_MOVEMENT_PLAYER_PREFS;
  const todayKey = toLocalDateKey();

  const isReducedMotion =
    state.preferences.reducedMotion === 'reduce' ||
    (state.preferences.reducedMotion === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const [tab, setTab] = useState<'library' | 'routines' | 'history' | 'calendar30'>('library');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<MovementCategory | 'all'>('all');
  const [bodyArea, setBodyArea] = useState<MovementBodyArea | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<MovementDifficulty | 'all'>('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [noEquipmentOnly, setNoEquipmentOnly] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(initialTutorialId ?? null);
  const [selectedCalDay, setSelectedCalDay] = useState<number>(1);
  const [reelNoteDraft, setReelNoteDraft] = useState(state.movement.referenceReelNote ?? '');
  const [activeRoutine, setActiveRoutine] = useState<MovementRoutine | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<MovementRoutine | null>(null);
  const [builderDefaultActivityId, setBuilderDefaultActivityId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (initialTutorialId) {
      setTab('library');
      setPlayingId(initialTutorialId);
      setCategory('all');
      setBodyArea('all');
      setDifficultyFilter('all');
      setOnlyBookmarked(false);
      setSearch('');
      // Scroll focused tutorial card cleanly into view if rendered
      window.setTimeout(() => {
        document.getElementById(`move-card-${initialTutorialId}`)?.scrollIntoView?.({
          behavior: 'smooth',
          block: 'start',
        });
      }, 60);
    }
  }, [initialTutorialId]);

  const insights = useMemo(
    () => computeMovementInsights(state.movement.logs, todayKey),
    [state.movement.logs, todayKey],
  );

  const visibleActivities = useMemo(() => {
    const base = filterMovementActivities(MOVEMENT_ACTIVITIES, {
      search,
      posture: prefs.posture,
      category,
      onlyBookmarked,
      bookmarkedIds,
      noEquipmentOnly,
    });
    return base.filter((item) => {
      if (difficultyFilter !== 'all' && item.difficulty !== difficultyFilter) return false;
      if (bodyArea !== 'all') {
        const areas = ACTIVITY_BODY_AREAS[item.id] ?? [];
        if (!areas.includes(bodyArea)) return false;
      }
      return true;
    });
  }, [search, prefs.posture, category, bodyArea, difficultyFilter, onlyBookmarked, bookmarkedIds, noEquipmentOnly]);

  const allRoutines = useMemo(
    () => [...customRoutines, ...BUILTIN_MOVEMENT_ROUTINES],
    [customRoutines],
  );

  const movementResources = useMemo(
    () => CURATED_RESOURCES.filter((r) => r.topic === 'movement'),
    [],
  );

  // Sync 30-day learning calendar tab cleanly with the user's persisted practiceJournal slice
  const activeMovementProject = useMemo(() => {
    const projs = state.practiceJournal.projects;
    return (
      projs.find((p) => p.category === 'movement' && p.status === 'active') ??
      projs.find((p) => p.id === state.practiceJournal.activeProjectId) ??
      projs[0] ??
      null
    );
  }, [state.practiceJournal]);

  const selectedDayEntry = activeMovementProject?.days.find((d) => d.day === selectedCalDay);

  const startMovementLearningCalendar = () => {
    const tpl =
      SAMPLE_PROJECT_TEMPLATES.find((t) => t.id === 'tpl-movement-learning') ??
      SAMPLE_PROJECT_TEMPLATES[0];
    app.addPracticeProject({
      title: tpl.title,
      category: 'movement',
      description: tpl.description,
      whatYouMightLearn: tpl.whatYouMightLearn,
      practicalProgress: tpl.practicalProgress,
      startDate: todayKey,
      flexibleScheduleNote: tpl.flexibleScheduleNote,
      isSample: true,
    });
  };

  return (
    <div className="stack-lg">
      <header className="page-header-row">
        <div className="stack-xs">
          <h1>Exercise Library & Animated Tutorials</h1>
          <p className="page-subtitle">
            Eight beginner-friendly categories with original stick-figure animations, slow-motion
            playback, step-by-step captions, easier variations, and verified NHS/ACE references.
          </p>
        </div>

        <div className="row-wrap" role="tablist" aria-label="Movement view mode">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'library'}
            className={`btn btn-sm ${tab === 'library' ? 'btn-primary' : ''}`}
            onClick={() => setTab('library')}
          >
            <span>Exercise Library ({MOVEMENT_ACTIVITIES.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'routines'}
            className={`btn btn-sm ${tab === 'routines' ? 'btn-primary' : ''}`}
            onClick={() => setTab('routines')}
          >
            <ListChecks size={15} aria-hidden="true" />
            <span>Guided Routines ({allRoutines.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'history'}
            className={`btn btn-sm ${tab === 'history' ? 'btn-primary' : ''}`}
            onClick={() => setTab('history')}
          >
            <BarChart3 size={15} aria-hidden="true" />
            <span>Progress & History</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'calendar30'}
            className={`btn btn-sm ${tab === 'calendar30' ? 'btn-primary' : ''}`}
            onClick={() => setTab('calendar30')}
          >
            <CalendarCheck size={15} aria-hidden="true" />
            <span>30-Day Learning Calendar</span>
          </button>
        </div>
      </header>

      {/* Safety banner */}
      <section className="card-caution stack-sm" role="region" aria-label="Safety guidance">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <AlertTriangle size={20} aria-hidden="true" style={{ marginTop: 2, flexShrink: 0 }} />
          <div className="stack-xs">
            <h3>Stop immediately if anything feels wrong</h3>
            <p>
              Stop right away if you notice <strong>pain, dizziness, faintness, tingling, or numbness</strong>,
              and speak with a trusted adult or qualified professional. Mobility and coordination may
              improve with practice, though results vary — never do high-rep neck sets (like 100
              reps) and never push through pain.
            </p>
          </div>
        </div>
        <div className="row-wrap">
          {!paused ? (
            <button
              type="button"
              className="btn btn-caution btn-sm"
              onClick={() => {
                setPlayingId(null);
                app.setMovementDiscomfortPaused(true);
                app.logMovement({
                  activityId: 'safety-pause',
                  activityTitle: 'Stopped safely due to discomfort',
                  dateKey: todayKey,
                  feltComfortable: false,
                  note: 'Paused movement suggestions to rest and check in.',
                });
              }}
            >
              <span>I feel pain, dizziness, or numbness — pause</span>
            </button>
          ) : (
            <>
              <span className="pill">Movement suggestions paused</span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => app.setMovementDiscomfortPaused(false)}
              >
                <ShieldCheck size={15} aria-hidden="true" />
                <span>Resume gentle menu when cleared & comfortable</span>
              </button>
            </>
          )}
        </div>
      </section>

      {tab === 'routines' ? (
        /* === Guided Routines & Custom Routine Builder === */
        <section className="stack-md" aria-labelledby="move-routines-heading">
          <div className="row-between" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
            <div className="stack-xs">
              <h2 id="move-routines-heading">Guided routines & custom playlists</h2>
              <p className="field-hint">
                Follow step-by-step animated demonstrations with an auto-starting rest timer,
                optional audio chimes, gentler variation mode, and session logging.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingRoutine(null);
                setBuilderDefaultActivityId(undefined);
                setBuilderOpen(true);
              }}
            >
              <Plus size={15} aria-hidden="true" />
              <span>Create custom routine</span>
            </button>
          </div>

          <div className="grid-2">
            {allRoutines.map((routine) => {
              const estMin = estimateRoutineMinutes(routine);
              return (
                <article key={routine.id} className="card stack-sm">
                  <div className="row-between" style={{ alignItems: 'flex-start', gap: '0.4rem' }}>
                    <div className="row-wrap" style={{ gap: '0.3rem' }}>
                      <span className={`pill ${routine.isCustom ? 'pill-accent' : ''}`}>
                        {routine.isCustom ? 'Custom' : 'Built-in'}
                      </span>
                      <span className="pill">~{estMin} min</span>
                      <span className="pill">{routine.difficulty}</span>
                      <span className="pill">{routine.restSeconds}s rest</span>
                    </div>
                    {routine.isCustom ? (
                      <div className="row" style={{ gap: '0.2rem' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          aria-label={`Edit ${routine.title}`}
                          onClick={() => {
                            setEditingRoutine(routine);
                            setBuilderDefaultActivityId(undefined);
                            setBuilderOpen(true);
                          }}
                        >
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          aria-label={`Delete ${routine.title}`}
                          onClick={() => app.deleteCustomRoutine(routine.id)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div className="stack-xs">
                    <h3>{routine.title}</h3>
                    <p className="muted" style={{ fontSize: '0.88rem' }}>{routine.description}</p>
                    <p className="field-hint">
                      <strong>Target:</strong> {routine.targetAreaLabel} •{' '}
                      <strong>{routine.steps.length} steps:</strong>{' '}
                      {routine.steps
                        .map((s) => getActivityById(s.activityId)?.title ?? s.activityId)
                        .join(' → ')}
                    </p>
                  </div>

                  <div style={{ marginTop: 'auto' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={paused}
                      onClick={() => setActiveRoutine(routine)}
                    >
                      <Play size={15} aria-hidden="true" />
                      <span>{paused ? 'Paused for safety' : 'Start guided routine'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : tab === 'history' ? (
        /* === Progress History & Category Insights === */
        <MovementInsightsPanel
          logs={state.movement.logs}
          todayKey={todayKey}
          onDeleteLog={app.deleteMovementLog}
        />
      ) : tab === 'calendar30' ? (
        /* === 30-Day Movement Learning Calendar (synced to state.practiceJournal) === */
        <section className="stack-md" aria-labelledby="move-cal30-heading">
          <div className="card-info stack-xs">
            <p>
              <strong>Flexible 30-day learning plan:</strong> Mobility and coordination may improve
              with practice, though results vary from person to person. This calendar does{' '}
              <strong>not</strong> promise height increases, facial changes, or a specific posture —
              and never rewards exercising through pain.
            </p>
          </div>

          {!activeMovementProject ? (
            <div className="card empty-state">
              <h2 id="move-cal30-heading">Start your optional 30-day learning calendar</h2>
              <p>Includes movement learning, comfortable practice, rest days, and weekly reflections.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={startMovementLearningCalendar}
              >
                Create 30-day gentle movement calendar
              </button>
            </div>
          ) : (
            <>
              <div className="card stack-sm">
                <div className="row-between">
                  <div className="stack-xs">
                    <h2 id="move-cal30-heading">{activeMovementProject.title}</h2>
                    <p className="field-hint">
                      Start: {activeMovementProject.startDate} • Status: {activeMovementProject.status} •
                      Saved automatically in your 30-Day Practice Journal.
                    </p>
                  </div>
                  <div className="row-wrap" style={{ gap: '0.4rem' }}>
                    {activeMovementProject.category !== 'movement' ? (
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={startMovementLearningCalendar}
                      >
                        Add movement template
                      </button>
                    ) : null}
                    {onNavigate ? (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onNavigate('journal30')}
                      >
                        Open full journal
                      </button>
                    ) : null}
                  </div>
                </div>

                <div
                  className="grid-auto"
                  style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(108px, 1fr))', gap: '0.45rem' }}
                  role="group"
                  aria-label="30-day movement learning days"
                >
                  {activeMovementProject.days.map((entry) => {
                    const selected = entry.day === selectedCalDay;
                    const dateStr = getScheduledDateForDay(activeMovementProject.startDate, entry.day);
                    return (
                      <button
                        key={entry.day}
                        type="button"
                        className={`card-subtle stack-xs ${entry.status === 'rest' ? 'card-warm' : ''}`}
                        aria-pressed={selected}
                        onClick={() => setSelectedCalDay(entry.day)}
                        style={{
                          textAlign: 'left',
                          padding: '0.5rem 0.6rem',
                          borderColor: selected
                            ? 'var(--gold)'
                            : entry.status === 'completed'
                              ? 'var(--accent)'
                              : undefined,
                          borderWidth: selected ? 2 : 1,
                          background: entry.status === 'completed' ? 'var(--accent-soft)' : undefined,
                        }}
                      >
                        <div className="row-between" style={{ gap: '0.2rem' }}>
                          <strong style={{ fontSize: '0.84rem' }}>Day {entry.day}</strong>
                          <span style={{ fontSize: '0.67rem', color: 'var(--text-muted)' }}>
                            {dateStr.slice(5)}
                          </span>
                        </div>
                        <span className="field-hint" style={{ fontSize: '0.72rem' }}>
                          {entry.status}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedDayEntry ? (
                  <div className="card-subtle stack-sm">
                    <div className="row-between">
                      <h3>Day {selectedDayEntry.day} — {selectedDayEntry.prompt}</h3>
                      <span className="pill">{selectedDayEntry.status}</span>
                    </div>
                    <div className="row-wrap">
                      {(['completed', 'rest', 'skipped'] as PracticeDayStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          className={`btn btn-sm ${selectedDayEntry.status === st ? 'btn-primary' : ''}`}
                          onClick={() =>
                            app.updatePracticeDay(activeMovementProject.id, selectedDayEntry.day, {
                              status: st,
                            })
                          }
                        >
                          {st === 'completed' ? (
                            <Check size={14} aria-hidden="true" />
                          ) : st === 'rest' ? (
                            <CloudMoon size={14} aria-hidden="true" />
                          ) : null}
                          <span>
                            {st === 'completed'
                              ? 'Comfortable practice done'
                              : st === 'rest'
                                ? 'Choose rest'
                                : 'Skip (no penalty)'}
                          </span>
                        </button>
                      ))}
                    </div>
                    <textarea
                      className="textarea"
                      aria-label={`Day ${selectedDayEntry.day} reflection note`}
                      value={selectedDayEntry.note ?? ''}
                      onChange={(e) =>
                        app.updatePracticeDay(activeMovementProject.id, selectedDayEntry.day, {
                          note: e.target.value,
                        })
                      }
                      placeholder="Optional note on comfort, questions, or easier variations…"
                    />
                  </div>
                ) : null}
              </div>

              <div className="card stack-sm">
                <h3>Weekly reflections (optional)</h3>
                <div className="grid-2">
                  {PRACTICE_WEEK_THEMES.map((wk) => (
                    <div key={wk.key} className="field">
                      <label htmlFor={`mv-${wk.key}`}>{wk.label}</label>
                      <span className="field-hint">{wk.focus}</span>
                      <textarea
                        id={`mv-${wk.key}`}
                        className="textarea"
                        value={activeMovementProject.weeklyReflections[wk.key] ?? ''}
                        onChange={(e) =>
                          app.updatePracticeWeeklyReflection(
                            activeMovementProject.id,
                            wk.key,
                            e.target.value,
                          )
                        }
                        placeholder="Reflect gently without comparing appearance…"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>
      ) : (
        /* === Exercise Library === */
        <>
          {/* Verified Instagram Reference Reel Review & Safety Adaptation */}
          <section className="card-info stack-xs" aria-label="Reference Instagram reel review">
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <Info size={18} aria-hidden="true" style={{ marginTop: 2, flexShrink: 0 }} />
              <div className="stack-xs" style={{ flex: 1, minWidth: 0 }}>
                <strong>Reference reel reviewed: @uncurled.app (Uncurled - Posture Training)</strong>
                <p>
                  Inspected read-only on 2026-12-28:{' '}
                  <a
                    href={REFERENCE_REEL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                  >
                    {REFERENCE_REEL_URL}
                  </a>{' '}
                  showed a 30-day prompt of <em>“100 neck curls, 100 scapular push ups and 100 cat-cows
                  every day”</em>. Other public reels reviewed on <code>@uncurled.app</code> included{' '}
                  <em>bird dogs, T-poses</em> (<code>Df9jTiiIsCM</code>), and <em>child’s pose</em>{' '}
                  (<code>DgP3CeDIQPH</code>).
                </p>
                <p className="field-hint" style={{ color: 'var(--info-ink)' }}>
                  <strong>Safety adaptation in Daily Path:</strong> We deliberately excluded 100-rep
                  hanging neck curls and “fix your posture in 30 days” promises. Every card below is
                  an <strong>original stick-figure animation</strong> offering calm low-rep practice,
                  wall/chair variations, rest days, and verified NHS/ACE references.
                </p>
                <div className="row-wrap" style={{ gap: '0.45rem', marginTop: '0.2rem' }}>
                  <input
                    type="text"
                    className="input"
                    aria-label="Optional personal notes on the reference reel"
                    value={reelNoteDraft}
                    onChange={(e) => setReelNoteDraft(e.target.value)}
                    placeholder="Optional: add your own notes or questions for a coach/adult…"
                    style={{ maxWidth: 480 }}
                  />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      app.setMovementReferenceReelNote(reelNoteDraft);
                      app.pushToast('Saved your reference notes locally on this device.');
                    }}
                  >
                    Save note
                  </button>
                </div>
              </div>
            </div>
          </section>

          {paused ? (
            <section className="card-warm stack-sm">
              <h2>Taking a safe pause</h2>
              <p>
                Please rest, drink water if comfortable, and let a trusted adult, parent/guardian,
                or qualified health professional know what you noticed.
              </p>
            </section>
          ) : null}

          {/* Search & 8-Category Filter Bar */}
          <section className="card stack-md" aria-labelledby="move-prefs-heading">
            <div className="row-between">
              <h2 id="move-prefs-heading">Search & filter 8 beginner categories</h2>
              <span className="pill">{visibleActivities.length} shown • {bookmarkedIds.length} saved</span>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="move-search">Search exercises</label>
                <div className="row" style={{ gap: '0.45rem' }}>
                  <Search size={16} aria-hidden="true" style={{ color: 'var(--text-muted)' }} />
                  <input
                    id="move-search"
                    type="search"
                    className="input"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="e.g., cat-cow, scapular, neck, wall, balance…"
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="move-posture">Seated or standing preference</label>
                <select
                  id="move-posture"
                  className="select"
                  value={prefs.posture}
                  onChange={(e) =>
                    app.updatePreferences({
                      movementPreferences: {
                        ...prefs,
                        posture: e.target.value as PosturePreference,
                      },
                    })
                  }
                >
                  <option value="either">Show seated and standing options</option>
                  <option value="seated">Prefer seated options</option>
                  <option value="standing">Prefer standing / walking options</option>
                </select>
              </div>
            </div>

            <div className="row-wrap" role="group" aria-label="Movement categories">
              {CATEGORY_TABS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`chip-btn ${category === cat ? 'active' : ''}`}
                  aria-pressed={category === cat}
                  onClick={() => setCategory(cat)}
                >
                  {cat === 'all' ? 'All 8 categories' : MOVEMENT_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            <div className="row-wrap" role="group" aria-label="Target body areas">
              {BODY_AREA_CHIPS.map((area) => (
                <button
                  key={area}
                  type="button"
                  className={`chip-btn ${bodyArea === area ? 'active' : ''}`}
                  aria-pressed={bodyArea === area}
                  onClick={() => setBodyArea(area)}
                >
                  {area === 'all' ? 'All body areas' : BODY_AREA_LABELS[area]}
                </button>
              ))}
            </div>

            <div className="row-wrap" style={{ alignItems: 'center', gap: '0.6rem' }}>
              <div className="row" style={{ gap: '0.35rem' }}>
                <label htmlFor="move-diff-filter" className="field-hint">Difficulty:</label>
                <select
                  id="move-diff-filter"
                  className="select"
                  style={{ width: 'auto', minHeight: 38 }}
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value as MovementDifficulty | 'all')}
                >
                  <option value="all">Any level</option>
                  <option value="gentle">Gentle</option>
                  <option value="beginner">Beginner</option>
                  <option value="steady">Steady</option>
                </select>
              </div>
              <label className="checkbox-row" style={{ minHeight: 34, padding: 0 }}>
                <input
                  type="checkbox"
                  checked={onlyBookmarked}
                  onChange={(e) => setOnlyBookmarked(e.target.checked)}
                />
                <span>Saved bookmarks only ({bookmarkedIds.length})</span>
              </label>
              <label className="checkbox-row" style={{ minHeight: 34, padding: 0 }}>
                <input
                  type="checkbox"
                  checked={noEquipmentOnly}
                  onChange={(e) => setNoEquipmentOnly(e.target.checked)}
                />
                <span>No equipment required</span>
              </label>
            </div>
          </section>

          {/* Animated Tutorial Cards */}
          {!paused ? (
            <section className="stack-sm" aria-labelledby="move-menu-heading">
              <h2 id="move-menu-heading">Animated tutorial cards</h2>
              {visibleActivities.length === 0 ? (
                <div className="empty-state">
                  <p>No exercises match those filters. Reset to browse all 8 categories.</p>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setSearch('');
                      setCategory('all');
                      setBodyArea('all');
                      setDifficultyFilter('all');
                      setOnlyBookmarked(false);
                      setNoEquipmentOnly(false);
                    }}
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="grid-2">
                  {visibleActivities.map((activity) => {
                    const isSaved = bookmarkedIds.includes(activity.id);
                    const isPlayingVideo = playingId === activity.id;
                    const tut = activity.tutorial;
                    return (
                      <article
                        key={activity.id}
                        id={`move-card-${activity.id}`}
                        className={`card stack-sm ${activity.isRest ? 'card-warm' : ''}`}
                        style={{
                          borderColor: initialTutorialId === activity.id ? 'var(--gold)' : undefined,
                          borderWidth: initialTutorialId === activity.id ? 2 : 1,
                        }}
                      >
                        <div className="row-between" style={{ alignItems: 'flex-start' }}>
                          <div className="row-wrap" style={{ gap: '0.32rem' }}>
                            <span className="pill pill-accent">
                              {MOVEMENT_CATEGORY_LABELS[activity.category]}
                            </span>
                            <span className="pill">{activity.difficulty}</span>
                            <span className="pill">{activity.durationHint}</span>
                          </div>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label={isSaved ? `Remove bookmark for ${activity.title}` : `Bookmark ${activity.title}`}
                            aria-pressed={isSaved}
                            onClick={() => app.toggleMovementBookmark(activity.id)}
                          >
                            <Bookmark
                              size={16}
                              fill={isSaved ? 'currentColor' : 'none'}
                              style={{ color: isSaved ? 'var(--gold)' : undefined }}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        <div className="stack-xs">
                          <h3>{activity.title}</h3>
                          <p><strong>Purpose:</strong> {activity.purpose}</p>
                        </div>

                        {/* Original Stick-Figure Animated Tutorial */}
                        <ExerciseAnimation
                          animationId={activity.animationId}
                          title={activity.title}
                          captions={activity.captions}
                          reducedMotion={isReducedMotion}
                        />

                        <div className="stack-xs" style={{ fontSize: '0.88rem' }}>
                          <p><strong>Starting position:</strong> {activity.startingPosition}</p>
                          <p><strong>Finishing position:</strong> {activity.finishingPosition}</p>
                          <p className="field-hint"><strong>Recommended pace:</strong> {activity.recommendedPace}</p>
                        </div>

                        <div className="stack-xs">
                          <strong style={{ fontSize: '0.86rem' }}>Common mistakes to avoid</strong>
                          <ul>
                            {activity.commonMistakes.map((m) => (
                              <li key={m} className="muted" style={{ fontSize: '0.84rem' }}>
                                {m}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <p className="field-hint">
                          <strong>Easier variation:</strong> {activity.easierAlternative}
                        </p>
                        <p className="field-hint" style={{ color: 'var(--caution-ink)' }}>
                          <strong>Safety:</strong> {activity.stopGuidance}
                        </p>

                        {/* Optional verified external video / guide link (never autoplays!) */}
                        {tut ? (
                          <div className="card-subtle stack-xs">
                            <div className="row-between" style={{ gap: '0.35rem' }}>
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
                                    onClick={() => setPlayingId(null)}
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
                                    onClick={() => {
                                      setPlayingId(activity.id);
                                      app.recordLastOpened({
                                        kind: 'tutorial',
                                        id: activity.id,
                                        title: activity.title,
                                        route: 'movement',
                                      });
                                    }}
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
                            <Check size={15} aria-hidden="true" />
                            <span>{activity.isRest ? 'Choose rest today' : 'Log comfortable practice'}</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() =>
                              setActiveRoutine({
                                id: `solo-${activity.id}`,
                                title: activity.title,
                                description: activity.purpose,
                                targetAreaLabel: MOVEMENT_CATEGORY_LABELS[activity.category],
                                difficulty: activity.difficulty,
                                restSeconds: 15,
                                steps: [
                                  {
                                    activityId: activity.id,
                                    durationSeconds: activity.isRest ? 120 : 60,
                                    repsHint: activity.durationHint,
                                  },
                                ],
                              })
                            }
                          >
                            <Timer size={14} aria-hidden="true" />
                            <span>Start timer</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setEditingRoutine(null);
                              setBuilderDefaultActivityId(activity.id);
                              setBuilderOpen(true);
                            }}
                          >
                            <Plus size={14} aria-hidden="true" />
                            <span>Routine</span>
                          </button>
                        </div>
                        {insights.byExercise[activity.id] ? (
                          <p className="field-hint" style={{ fontSize: '0.76rem' }}>
                            Last practiced: <strong>{insights.byExercise[activity.id].lastDateKey}</strong> (
                            {insights.byExercise[activity.id].count}{' '}
                            {insights.byExercise[activity.id].count === 1 ? 'log' : 'logs'})
                          </p>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ) : null}

          {state.movement.logs.length > 0 ? (
            <section className="card stack-xs" aria-labelledby="move-log-heading">
              <h2 id="move-log-heading">Recent movement & rest logs</h2>
              <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
                {state.movement.logs.slice(0, 6).map((log) => (
                  <li key={log.id} className="card-subtle row-between">
                    <span>{log.activityTitle}</span>
                    <span className="pill">{log.dateKey}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="stack-sm">
            <h2>Trusted general guidance</h2>
            <div className="grid-2">
              {movementResources.map((r) => (
                <ResourceCard key={r.id} resource={r} isOnline={isOnline} />
              ))}
            </div>
          </section>
        </>
      )}

      {activeRoutine ? (
        <GuidedRoutinePlayer
          routine={activeRoutine}
          initialPrefs={playerPrefs}
          reducedMotion={isReducedMotion}
          onUpdatePrefs={app.updateMovementPlayerPrefs}
          onClose={() => setActiveRoutine(null)}
          journalDayLabel={
            activeMovementProject && activeMovementProject.category === 'movement'
              ? `Day ${selectedCalDay}`
              : undefined
          }
          onPauseForDiscomfort={(reason) => {
            app.setMovementDiscomfortPaused(true);
            app.logMovement({
              activityId: activeRoutine.steps[0]?.activityId ?? 'routine-summary',
              activityTitle: `${activeRoutine.title} (paused safely)`,
              dateKey: todayKey,
              feltComfortable: false,
              effort: 'stopped-early',
              note: reason,
              routineId: activeRoutine.id,
              routineTitle: activeRoutine.title,
            });
          }}
          onSaveSession={({
            routine,
            stepsCompleted,
            elapsedSeconds,
            effort,
            feltComfortable,
            repsNote,
            note,
            alsoMarkJournalDay,
          }) => {
            app.logMovement({
              activityId:
                routine.steps.length === 1 ? routine.steps[0].activityId : 'routine-summary',
              activityTitle: routine.title,
              dateKey: todayKey,
              feltComfortable,
              durationSeconds: elapsedSeconds,
              effort: effort as MovementEffortRating,
              repsNote,
              note:
                note ||
                `Completed ${stepsCompleted} of ${routine.steps.length} steps (${Math.max(1, Math.round(elapsedSeconds / 60))} min).`,
              routineId: routine.id,
              routineTitle: routine.title,
              category:
                routine.steps.length === 1
                  ? getActivityById(routine.steps[0].activityId)?.category
                  : undefined,
            });
            if (alsoMarkJournalDay && activeMovementProject && activeMovementProject.category === 'movement') {
              app.updatePracticeDay(activeMovementProject.id, selectedCalDay, {
                status: 'completed',
                note: note || `Completed guided routine "${routine.title}".`,
              });
            }
          }}
        />
      ) : null}

      {builderOpen ? (
        <RoutineBuilderModal
          initialRoutine={editingRoutine}
          defaultActivityId={builderDefaultActivityId}
          onSave={app.saveCustomRoutine}
          onClose={() => {
            setBuilderOpen(false);
            setEditingRoutine(null);
            setBuilderDefaultActivityId(undefined);
          }}
        />
      ) : null}
    </div>
  );
}
