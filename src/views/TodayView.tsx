import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CloudMoon,
  Compass,
  Droplets,
  Library,
  Mic,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Undo2,
} from 'lucide-react';
import type { DashboardCardPrefs, NavRoute, Quest, QuizTopic, TimeSlot } from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { addDays, formatFriendlyDate, isQuestScheduledOnDate, toLocalDateKey } from '../domain/dates';
import { BADGE_DEFINITIONS, getDailyXp, LEVELING_CONFIG } from '../domain/leveling';
import { analyzePatterns } from '../domain/patterns';
import {
  getActiveCompletionForQuestOnDate,
  getSuggestedQuestsForToday,
  groupQuestsByTimeSlot,
  TIME_SLOT_LABELS,
} from '../domain/quests';
import { QuestCard } from '../components/QuestCard';
import { QuestFormModal } from '../components/QuestFormModal';
import { Modal } from '../components/Modal';

interface TodayViewProps {
  app: AppController;
  onNavigate: (route: NavRoute, options?: { quizTopic?: QuizTopic; tutorialActivityId?: string }) => void;
  onOpenVoice: () => void;
}

const DEFAULT_DASHBOARD_CARDS: DashboardCardPrefs = {
  showQuickActions: true,
  showContinueLearning: true,
  showXpSummary: true,
  showSuggestions: true,
  showRestCard: true,
  showSchedule: true,
  showShortcuts: true,
};

function getGreetingPrefix(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function TodayView({ app, onNavigate, onOpenVoice }: TodayViewProps) {
  const { state, levelSummary } = app;
  const todayKey = toLocalDateKey();
  const [swapOpen, setSwapOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [expandedEvidenceId, setExpandedEvidenceId] = useState<string | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const cards: DashboardCardPrefs = {
    ...DEFAULT_DASHBOARD_CARDS,
    ...(state.preferences.dashboardCards ?? {}),
  };

  const toggleCardPref = (key: keyof DashboardCardPrefs) => {
    app.updatePreferences({
      dashboardCards: {
        ...cards,
        [key]: !cards[key],
      },
    });
  };

  const preferredIds =
    state.meta.todaySwapIds?.dateKey === todayKey ? state.meta.todaySwapIds.questIds : undefined;

  const suggestedQuests = useMemo(
    () =>
      getSuggestedQuestsForToday(state.quests, state.completions, todayKey, {
        maxCount: 3,
        preferredIds,
      }),
    [state.quests, state.completions, todayKey, preferredIds],
  );

  const scheduledToday = useMemo(
    () => state.quests.filter((q) => isQuestScheduledOnDate(q, todayKey)),
    [state.quests, todayKey],
  );

  const skippedToday = useMemo(
    () => state.quests.filter((q) => q.skippedDates?.includes(todayKey) && q.status === 'active'),
    [state.quests, todayKey],
  );

  const restQuest = useMemo(
    () => state.quests.find((q) => q.isRestOption && q.status === 'active'),
    [state.quests],
  );

  const patterns = useMemo(
    () => analyzePatterns(state.quests, state.completions, todayKey),
    [state.quests, state.completions, todayKey],
  );

  const earnedBadges = useMemo(
    () => BADGE_DEFINITIONS.filter((b) => levelSummary.unlockedBadgeIds.includes(b.id)).slice(0, 3),
    [levelSummary.unlockedBadgeIds],
  );

  const scheduleGroups = useMemo(() => groupQuestsByTimeSlot(scheduledToday), [scheduledToday]);
  const dailyXp = getDailyXp(
    state.completions,
    todayKey,
    state.quizzes.sessions,
    state.practiceJournal.projects,
  );
  const restCompletion = restQuest
    ? getActiveCompletionForQuestOnDate(state.completions, restQuest.id, todayKey)
    : undefined;

  const [swapSelection, setSwapSelection] = useState<string[]>([]);

  const openSwapModal = () => {
    setSwapSelection(suggestedQuests.map((q) => q.id));
    setSwapOpen(true);
  };

  const toggleSwapId = (questId: string) => {
    setSwapSelection((prev) => {
      if (prev.includes(questId)) return prev.filter((id) => id !== questId);
      if (prev.length >= 3) return [...prev.slice(1), questId];
      return [...prev, questId];
    });
  };

  const greetingName = state.preferences.displayName.trim();
  const slotOrder: TimeSlot[] = ['morning', 'afternoon', 'evening', 'anytime'];

  const handleLighterDay = () => {
    const remaining = scheduledToday.filter(
      (q) => !getActiveCompletionForQuestOnDate(state.completions, q.id, todayKey),
    );
    if (remaining.length <= 1) return;
    const tomorrowKey = addDays(todayKey, 1);
    remaining.slice(1).forEach((q) => {
      app.moveQuestToDate(q.id, todayKey, tomorrowKey);
    });
    app.pushToast(`Kept “${remaining[0].title}” and moved ${remaining.length - 1} quest(s) to tomorrow.`);
  };

  return (
    <div className="stack-lg">
      {/* Compact Fantasy Progression Profile Header */}
      <section className={`card ${state.preferences.visualEffectsEnabled ? 'card-glow' : ''} stack-md`}>
        <div className="page-header-row">
          <div className="stack-xs">
            <div className="row-wrap">
              <span className="muted">{formatFriendlyDate(todayKey)}</span>
              {state.preferences.showXpAndLevels ? (
                <span className="pill" style={{ borderColor: 'var(--gold)', color: 'var(--gold)' }}>
                  <Compass size={13} aria-hidden="true" />
                  <span>
                    {levelSummary.rankTitle} • Level {levelSummary.level}
                  </span>
                </span>
              ) : null}
            </div>
            <h1>{greetingName ? `${getGreetingPrefix()}, ${greetingName}` : getGreetingPrefix()}</h1>
            <p className="page-subtitle">
              Choose what fits today. Doing one small thing — or choosing rest — is enough.
            </p>
          </div>

          <div className="row-wrap">
            <button type="button" className="btn btn-primary" onClick={onOpenVoice}>
              <Mic size={16} aria-hidden="true" />
              <span>Open Rose</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-expanded={customizeOpen}
              onClick={() => setCustomizeOpen((v) => !v)}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span>Customize</span>
            </button>
          </div>
        </div>

        {customizeOpen ? (
          <div className="card-subtle stack-xs" aria-label="Customize Today dashboard cards">
            <strong style={{ fontSize: '0.88rem' }}>Show or hide dashboard cards</strong>
            <div className="row-wrap" style={{ gap: '0.5rem 1rem' }}>
              {(
                [
                  ['showQuickActions', 'Quick Actions'],
                  ['showContinueLearning', 'Continue Learning'],
                  ['showXpSummary', 'XP & Achievements'],
                  ['showSuggestions', 'Suggested Quests'],
                  ['showRestCard', 'Rest Option'],
                  ['showSchedule', 'Flexible Schedule'],
                  ['showShortcuts', 'Shortcuts & Wellness Links'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="checkbox-row" style={{ minHeight: 32, padding: 0 }}>
                  <input
                    type="checkbox"
                    checked={cards[key]}
                    onChange={() => toggleCardPref(key)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
        ) : null}

        {state.preferences.showXpAndLevels && cards.showXpSummary ? (
          <div className="grid-2">
            <div className="card-subtle stack-xs">
              <div className="row-between">
                <strong style={{ fontSize: '0.9rem' }}>Today’s gentle XP cap</strong>
                <span className="pill pill-accent">
                  {dailyXp} / {LEVELING_CONFIG.dailyXpCap} XP
                </span>
              </div>
              <div
                className="progress-track"
                role="progressbar"
                aria-label="Daily XP cap"
                aria-valuemin={0}
                aria-valuemax={LEVELING_CONFIG.dailyXpCap}
                aria-valuenow={dailyXp}
              >
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, Math.round((dailyXp / LEVELING_CONFIG.dailyXpCap) * 100))}%`,
                  }}
                />
              </div>
              <span className="field-hint">
                Rest & reflection count equally. Ranks are fictional and never measure worth.
              </span>
            </div>

            <div className="card-subtle stack-xs">
              <div className="row-between">
                <strong style={{ fontSize: '0.9rem' }}>Recent achievements</strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ minHeight: 28, padding: '0 0.45rem', fontSize: '0.8rem' }}
                  onClick={() => onNavigate('progress')}
                >
                  View all
                </button>
              </div>
              {earnedBadges.length === 0 ? (
                <p className="field-hint">
                  Complete any small quest or rest choice to unlock your first optional emblem.
                </p>
              ) : (
                <div className="row-wrap">
                  {earnedBadges.map((b) => (
                    <span key={b.id} className="pill pill-warm">
                      <Sparkles size={13} aria-hidden="true" />
                      <span>{b.title}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </section>

      {/* Quick Actions */}
      {cards.showQuickActions ? (
        <section className="card stack-xs" aria-label="Quick Actions">
          <div className="row-between">
            <strong style={{ fontSize: '0.9rem' }}>Quick actions</strong>
            <span className="field-hint">One tap to start gently</span>
          </div>
          <div className="row-wrap" style={{ gap: '0.5rem' }}>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate('study')}>
              <BookOpen size={15} aria-hidden="true" />
              <span>Study</span>
            </button>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate('quests')}>
              <Library size={15} aria-hidden="true" />
              <span>Quests</span>
            </button>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate('movement')}>
              <Compass size={15} aria-hidden="true" />
              <span>Movement</span>
            </button>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate('wellness')}>
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Wellness</span>
            </button>
            <button type="button" className="btn btn-soft btn-sm" onClick={onOpenVoice}>
              <Sparkles size={15} aria-hidden="true" />
              <span>Talk to Rose</span>
            </button>
          </div>
        </section>
      ) : null}

      {/* Continue Learning (last opened lesson / tutorial / manual / quiz) */}
      {cards.showContinueLearning && state.meta.lastOpened ? (
        <section className="card-info row-between" aria-label="Continue learning" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
          <div className="stack-xs">
            <span className="field-hint" style={{ color: 'var(--info-ink)' }}>Continue learning</span>
            <strong style={{ fontSize: '0.98rem', textTransform: 'capitalize' }}>
              {state.meta.lastOpened.title}
            </strong>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              const last = state.meta.lastOpened!;
              if (last.kind === 'tutorial') {
                onNavigate('movement', { tutorialActivityId: last.id });
              } else if (last.kind === 'quiz') {
                onNavigate('quizzes', { quizTopic: last.id as QuizTopic });
              } else {
                onNavigate(last.route);
              }
            }}
          >
            <span>Resume</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </section>
      ) : null}

      {state.meta.sampleDataPresent ? (
        <div className="card-info row-between">
          <p style={{ maxWidth: '58ch' }}>
            Starter sample quests and examples are loaded so you can explore right away. Edit any of
            them or remove sample items anytime in Settings.
          </p>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate('settings')}>
            <span>Manage samples</span>
          </button>
        </div>
      ) : null}

      {/* Up to 3 suggested quests */}
      {cards.showSuggestions ? (
        <section className="stack-sm" aria-labelledby="today-suggestions-heading">
        <div className="row-between">
          <div className="stack-xs">
            <h2 id="today-suggestions-heading">Suggested for today (up to 3)</h2>
            <p className="muted">Swap any suggestion or skip without penalty.</p>
          </div>
          <div className="row-wrap">
            <button type="button" className="btn btn-sm" onClick={openSwapModal}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>Choose something else</span>
            </button>
          </div>
        </div>

        {suggestedQuests.length === 0 ? (
          <div className="empty-state">
            <p>Your quest list is clear right now — enjoy a calm day or add a gentle quest.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingQuest(null);
                setFormOpen(true);
              }}
            >
              Add a quest
            </button>
          </div>
        ) : (
          <div className="stack-sm">
            {suggestedQuests.map((quest) => (
              <QuestCard
                key={quest.id}
                quest={quest}
                dateKey={todayKey}
                completion={getActiveCompletionForQuestOnDate(state.completions, quest.id, todayKey)}
                showXpAndLevels={state.preferences.showXpAndLevels}
                onComplete={app.completeQuest}
                onUndo={app.undoCompletion}
                onSkip={app.skipQuest}
                onReschedule={app.moveQuestToDate}
                onEdit={(q) => {
                  setEditingQuest(q);
                  setFormOpen(true);
                }}
              />
            ))}
          </div>
        )}
      </section>
      ) : null}

      {/* Optional pattern observations from actual records */}
      {patterns.length > 0 ? (
        <section className="card-info stack-sm" aria-labelledby="patterns-heading">
          <h2 id="patterns-heading">Optional pattern notes</h2>
          {patterns.slice(0, 2).map((obs) => (
            <div key={obs.id} className="stack-xs">
              <strong>{obs.title}</strong>
              <p>{obs.summary}</p>
              <div className="row-wrap">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    setExpandedEvidenceId((prev) => (prev === obs.id ? null : obs.id))
                  }
                >
                  {expandedEvidenceId === obs.id ? 'Hide dates' : 'Show dates behind this note'}
                </button>
                {obs.suggestionAction?.type === 'lighter-day' ? (
                  <button type="button" className="btn btn-sm" onClick={handleLighterDay}>
                    Plan a lighter day
                  </button>
                ) : null}
              </div>
              {expandedEvidenceId === obs.id ? (
                <p className="field-hint">
                  Dates: {obs.evidenceDates.join(', ')} • {obs.uncertaintyNote}
                </p>
              ) : null}
            </div>
          ))}
        </section>
      ) : null}

      {/* Clear Rest Option */}
      {cards.showRestCard ? (
        <section className="card-warm stack-sm" aria-labelledby="rest-option-heading">
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div className="stack-xs" style={{ flex: 1, minWidth: 220 }}>
            <div className="row">
              <CloudMoon size={20} aria-hidden="true" />
              <h2 id="rest-option-heading">Rest is a valid choice</h2>
            </div>
            <p>
              Low energy, busy classes, or simply needing a breather? Choosing rest today carries no
              debt, no streak loss, and counts equally with study or movement.
            </p>
          </div>
          <div className="row-wrap">
            {restQuest ? (
              restCompletion ? (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => app.undoCompletion(restQuest.id, todayKey)}
                >
                  <Undo2 size={15} aria-hidden="true" />
                  <span>Undo rest choice</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => app.completeQuest(restQuest.id, todayKey, 'Honored a rest day.')}
                >
                  <Check size={15} aria-hidden="true" />
                  <span>Choose rest today</span>
                </button>
              )
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const created = app.addQuest({
                    title: 'Rest and recharge',
                    category: 'self-care',
                    description: 'Take an unhurried pause and recharge.',
                    difficulty: 'gentle',
                    recurrence: 'once',
                    scheduledDate: todayKey,
                    timeSlot: 'anytime',
                    isRestOption: true,
                  });
                  app.completeQuest(created.id, todayKey, 'Honored a rest day.');
                }}
              >
                <Check size={15} aria-hidden="true" />
                <span>Log a rest choice</span>
              </button>
            )}
            <button type="button" className="btn btn-sm" onClick={() => onNavigate('reflect')}>
              <span>Quiet break</span>
            </button>
          </div>
        </div>
      </section>
      ) : null}

      {/* Flexible schedule */}
      {cards.showSchedule ? (
        <section className="stack-sm" aria-labelledby="flex-schedule-heading">
        <div className="row-between">
          <h2 id="flex-schedule-heading">Flexible schedule</h2>
          <span className="muted">Suggestions only — move things freely.</span>
        </div>

        <div className="grid-2">
          {slotOrder.map((slot) => {
            const items = scheduleGroups[slot];
            return (
              <div key={slot} className="card stack-xs">
                <h3>{TIME_SLOT_LABELS[slot]}</h3>
                {items.length === 0 ? (
                  <p className="muted">Nothing planned here — open space.</p>
                ) : (
                  <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
                    {items.map((quest) => {
                      const done = Boolean(
                        getActiveCompletionForQuestOnDate(state.completions, quest.id, todayKey),
                      );
                      return (
                        <li key={quest.id} className="row-between" style={{ gap: '0.5rem' }}>
                          <span
                            style={{
                              textDecoration: done ? 'line-through' : 'none',
                              color: done ? 'var(--text-muted)' : 'var(--text)',
                            }}
                          >
                            {quest.title}
                          </span>
                          <span className={`pill ${done ? 'pill-accent' : ''}`}>
                            {done ? 'Done' : quest.durationMinutes ? `${quest.durationMinutes}m` : 'Open'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {skippedToday.length > 0 ? (
          <div className="card-subtle stack-xs">
            <h3>Skipped today (no penalty)</h3>
            <div className="row-wrap">
              {skippedToday.map((quest) => (
                <button
                  key={quest.id}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => app.unskipQuest(quest.id, todayKey)}
                >
                  <Undo2 size={14} aria-hidden="true" />
                  <span>Restore “{quest.title}”</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>
      ) : null}

      {/* Quick shortcuts & Wellness / Skin / Movement cross-links */}
      {cards.showShortcuts ? (
        <section className="stack-sm" aria-label="Quick tools and wellness links">
        <div className="grid-3">
          <button
            type="button"
            className="card stack-xs"
            style={{ textAlign: 'left' }}
            onClick={() => onNavigate('wellness')}
          >
            <div className="row-between">
              <ShieldCheck size={20} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
              <ArrowRight size={16} aria-hidden="true" />
            </div>
            <h3>Private Wellness</h3>
            <p className="muted">Skin & movement check-ins, privacy disclosures, and optional mirror.</p>
          </button>

          <button
            type="button"
            className="card stack-xs"
            style={{ textAlign: 'left' }}
            onClick={() => onNavigate('skin')}
          >
            <div className="row-between">
              <Droplets size={20} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
              <ArrowRight size={16} aria-hidden="true" />
            </div>
            <h3>Skin Care</h3>
            <p className="muted">Camera-free tags, current products, reactions & ingredient education.</p>
          </button>

          <button
            type="button"
            className="card stack-xs"
            style={{ textAlign: 'left' }}
            onClick={() => onNavigate('movement')}
          >
            <div className="row-between">
              <Compass size={20} aria-hidden="true" style={{ color: 'var(--gold)' }} />
              <ArrowRight size={16} aria-hidden="true" />
            </div>
            <h3>Movement Library</h3>
            <p className="muted">21 animated tutorials, guided routines & 30-day learning calendar.</p>
          </button>
        </div>

        <div className="grid-3">
          <button
            type="button"
            className="card stack-xs"
            style={{ textAlign: 'left' }}
            onClick={() => onNavigate('manuals')}
          >
            <div className="row-between">
              <ScrollText size={20} aria-hidden="true" style={{ color: 'var(--gold)' }} />
              <ArrowRight size={16} aria-hidden="true" />
            </div>
            <h3>Library of Manuals</h3>
            <p className="muted">Original murim-inspired guides for study, rest, and focus.</p>
          </button>

          <button
            type="button"
            className="card stack-xs"
            style={{ textAlign: 'left' }}
            onClick={() => onNavigate('study')}
          >
            <div className="row-between">
              <Timer size={20} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
              <ArrowRight size={16} aria-hidden="true" />
            </div>
            <h3>Focus timer</h3>
            <p className="muted">Start a calm study session or stop early anytime.</p>
          </button>

          <button
            type="button"
            className="card stack-xs"
            style={{ textAlign: 'left' }}
            onClick={() => onNavigate('quizzes')}
          >
            <div className="row-between">
              <Award size={20} aria-hidden="true" style={{ color: 'var(--violet)' }} />
              <ArrowRight size={16} aria-hidden="true" />
            </div>
            <h3>Interactive quizzes</h3>
            <p className="muted">Practice school, vocab, logic, or optional manhwa trivia.</p>
          </button>
        </div>
      </section>
      ) : null}

      <Modal
        open={swapOpen}
        wide
        title="Choose what fits today"
        description="Pick up to three active quests to appear on Today."
        onClose={() => setSwapOpen(false)}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setSwapOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                app.setTodaySuggestions(todayKey, swapSelection);
                setSwapOpen(false);
              }}
            >
              Save today’s choices ({swapSelection.length}/3)
            </button>
          </>
        }
      >
        <div className="stack-xs">
          {state.quests
            .filter((q) => q.status === 'active')
            .map((quest) => {
              const selected = swapSelection.includes(quest.id);
              return (
                <label
                  key={quest.id}
                  className={`checkbox-row ${selected ? 'card-subtle' : ''}`}
                  style={{
                    padding: '0.6rem 0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleSwapId(quest.id)}
                  />
                  <span className="stack-xs" style={{ gap: '0.15rem' }}>
                    <strong>{quest.title}</strong>
                    <span className="muted">{quest.description || 'Personal quest'}</span>
                  </span>
                </label>
              );
            })}
        </div>
      </Modal>

      <QuestFormModal
        open={formOpen}
        editingQuest={editingQuest}
        defaultDateKey={todayKey}
        onClose={() => setFormOpen(false)}
        onSave={(input, existingId) => {
          if (existingId) app.editQuest(existingId, input);
          else app.addQuest(input);
        }}
      />
    </div>
  );
}
