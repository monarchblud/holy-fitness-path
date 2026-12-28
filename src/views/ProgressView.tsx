import { useMemo } from 'react';
import {
  Award,
  BookOpen,
  Cloud,
  Compass,
  Eye,
  EyeOff,
  Leaf,
  Sparkles,
  Sun,
  Timer,
  Undo2,
} from 'lucide-react';
import type { NavRoute, QuestCategory } from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { toLocalDateKey } from '../domain/dates';
import {
  BADGE_DEFINITIONS,
  buildWeeklyRecap,
  FICTIONAL_RANKS,
  getActiveCompletions,
  LEVELING_CONFIG,
  UNLOCKABLE_ACCENTS,
} from '../domain/leveling';
import { QUEST_CATEGORY_LABELS } from '../domain/quests';

interface ProgressViewProps {
  app: AppController;
  onNavigate: (route: NavRoute) => void;
}

const BADGE_ICONS = {
  compass: Compass,
  book: BookOpen,
  timer: Timer,
  cloud: Cloud,
  sparkles: Sparkles,
  leaf: Leaf,
  sun: Sun,
  lantern: Award,
};

export function ProgressView({ app, onNavigate }: ProgressViewProps) {
  const { state, levelSummary } = app;
  const todayKey = toLocalDateKey();
  const showXp = state.preferences.showXpAndLevels;

  const activeCompletions = useMemo(
    () => getActiveCompletions(state.completions).slice().reverse(),
    [state.completions],
  );

  const recap = useMemo(
    () => buildWeeklyRecap(state.quests, state.completions, state.timer.sessions, todayKey),
    [state.quests, state.completions, state.timer.sessions, todayKey],
  );

  const maxCategoryCount = Math.max(1, ...Object.values(recap.byCategory));

  return (
    <div className="stack-lg">
      <header className="page-header-row">
        <div className="stack-xs">
          <h1>Progress & Rewards</h1>
          <p className="page-subtitle">
            Personal, neutral summaries — just for you, with no public rankings, no streak
            pressure, and no rewards for appearance, restriction, or pushing through pain.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => app.updatePreferences({ showXpAndLevels: !showXp })}
        >
          {showXp ? (
            <>
              <EyeOff size={15} aria-hidden="true" />
              <span>Hide XP & levels</span>
            </>
          ) : (
            <>
              <Eye size={15} aria-hidden="true" />
              <span>Show XP & levels</span>
            </>
          )}
        </button>
      </header>

      {/* Optional Level & XP Card */}
      {showXp ? (
        <section className="card card-glow stack-sm" aria-labelledby="xp-summary-heading">
          <div className="row-between">
            <div className="stack-xs">
              <span className="pill" style={{ borderColor: 'var(--gold)', color: 'var(--gold)', alignSelf: 'flex-start' }}>
                Fictional rank
              </span>
              <h2 id="xp-summary-heading">
                {levelSummary.rankTitle} — Level {levelSummary.level}
              </h2>
              <span className="field-hint">{levelSummary.rankSubtitle}</span>
            </div>
            <span className="pill pill-accent">{levelSummary.totalXp} total XP</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Level progress"
            aria-valuemin={0}
            aria-valuemax={LEVELING_CONFIG.xpPerLevel}
            aria-valuenow={levelSummary.xpIntoLevel}
          >
            <div
              className="progress-fill"
              style={{ width: `${Math.round(levelSummary.progressFraction * 100)}%` }}
            />
          </div>
          <p className="muted">
            {levelSummary.xpToNextLevel} XP to Level {levelSummary.level + 1} •{' '}
            {LEVELING_CONFIG.xpPerUniqueQuest} XP per unique completed quest • Daily cap{' '}
            {LEVELING_CONFIG.dailyXpCap} XP • Rest and reflection count equally. Ranks never imply
            real-world status or personal worth.
          </p>
          <div className="row-wrap">
            {FICTIONAL_RANKS.map((tier) => (
              <span
                key={tier.title}
                className={`pill ${levelSummary.level >= tier.minLevel ? 'pill-warm' : ''}`}
              >
                Lv {tier.minLevel}: {tier.title}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {/* Weekly Recap */}
      <section className="card stack-md" aria-labelledby="recap-heading">
        <div className="row-between">
          <div className="stack-xs">
            <h2 id="recap-heading">Weekly recap</h2>
            <span className="muted">
              {recap.startDateKey} to {recap.endDateKey}
            </span>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate('quests')}>
            Adjust quests for next week
          </button>
        </div>

        <p>{recap.gentleNote}</p>

        <div className="grid-3">
          <div className="summary-stat">
            <span className="summary-stat-value">{recap.completedCount}</span>
            <span className="summary-stat-label">Activities completed</span>
          </div>
          <div className="summary-stat">
            <span className="summary-stat-value">{recap.restCount}</span>
            <span className="summary-stat-label">Rest & reflection pauses</span>
          </div>
          <div className="summary-stat">
            <span className="summary-stat-value">{recap.focusSessionsCount}</span>
            <span className="summary-stat-label">Confirmed focus sessions</span>
          </div>
        </div>

        <div className="stack-xs">
          <h3>By category</h3>
          <div className="stack-xs">
            {(Object.keys(recap.byCategory) as QuestCategory[]).map((cat) => {
              const count = recap.byCategory[cat];
              return (
                <div key={cat} className="row" style={{ gap: '0.75rem' }}>
                  <span style={{ width: 118, fontSize: '0.88rem' }}>
                    {QUEST_CATEGORY_LABELS[cat]}
                  </span>
                  <div className="progress-track" style={{ flex: 1 }}>
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.round((count / maxCategoryCount) * 100)}%` }}
                    />
                  </div>
                  <span className="muted" style={{ width: 24, textAlign: 'right' }}>
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-subtle stack-xs">
          <label htmlFor="next-week-minutes" className="field-label">
            Adjust next week’s comfortable daily time (minutes)
          </label>
          <div className="row-wrap">
            {[20, 30, 45, 60, 90].map((mins) => (
              <button
                key={mins}
                type="button"
                className={`chip-btn ${state.preferences.availableMinutesPerDay === mins ? 'active' : ''}`}
                aria-pressed={state.preferences.availableMinutesPerDay === mins}
                onClick={() => app.updatePreferences({ availableMinutesPerDay: mins })}
              >
                {mins} min/day
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Unlocked optional accent themes */}
      <section className="card stack-md" aria-labelledby="themes-unlock-heading">
        <div className="stack-xs">
          <h2 id="themes-unlock-heading">Optional accent colors</h2>
          <p className="muted">Cozy cosmetic accents unlocked as you complete small activities.</p>
        </div>
        <div className="grid-auto">
          {UNLOCKABLE_ACCENTS.map((accent) => {
            const unlocked = levelSummary.unlockedAccentIds.includes(accent.id);
            const selected = state.preferences.accent === accent.id;
            return (
              <button
                key={accent.id}
                type="button"
                className={`card-subtle stack-xs`}
                disabled={!unlocked}
                onClick={() => app.updatePreferences({ accent: accent.id })}
                style={{
                  textAlign: 'left',
                  borderColor: selected ? 'var(--accent)' : undefined,
                  borderWidth: selected ? 2 : 1,
                  opacity: unlocked ? 1 : 0.65,
                }}
              >
                <div className="row-between">
                  <div className="row">
                    <span
                      className="swatch"
                      style={{ backgroundColor: accent.swatch }}
                      aria-hidden="true"
                    />
                    <strong>{accent.label}</strong>
                  </div>
                  <span className="pill">{selected ? 'Active' : unlocked ? 'Unlocked' : `${accent.requiredXp} XP`}</span>
                </div>
                <span className="field-hint">{accent.description}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Fictional Badges */}
      <section className="card stack-md" aria-labelledby="badges-heading">
        <h2 id="badges-heading">Fictional badges</h2>
        <div className="grid-auto">
          {BADGE_DEFINITIONS.map((badge) => {
            const unlocked = levelSummary.unlockedBadgeIds.includes(badge.id);
            const Icon = BADGE_ICONS[badge.icon];
            return (
              <article
                key={badge.id}
                className={unlocked ? 'card-subtle stack-xs' : 'card stack-xs'}
                style={{
                  opacity: unlocked ? 1 : 0.72,
                  borderColor: unlocked ? 'var(--accent)' : undefined,
                }}
              >
                <div className="row-between">
                  <Icon size={20} aria-hidden="true" />
                  <span className={`pill ${unlocked ? 'pill-accent' : ''}`}>
                    {unlocked ? 'Earned' : 'Optional'}
                  </span>
                </div>
                <h3>{badge.title}</h3>
                <p className="field-hint">{unlocked ? badge.description : badge.hint}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Completed Activities */}
      <section className="card stack-sm" aria-labelledby="history-heading">
        <h2 id="history-heading">Completed activities ({activeCompletions.length})</h2>
        {activeCompletions.length === 0 ? (
          <div className="empty-state">
            <p>Nothing completed yet — start with one small quest or rest choice whenever ready.</p>
          </div>
        ) : (
          <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
            {activeCompletions.slice(0, 20).map((event) => (
              <li key={event.id} className="card-subtle row-between">
                <div className="stack-xs" style={{ gap: '0.1rem' }}>
                  <strong>{event.questTitle}</strong>
                  <span className="field-hint">
                    {event.dateKey} • {QUEST_CATEGORY_LABELS[event.category]}
                    {showXp ? ` • +${event.xpAwarded} XP` : ''}
                    {event.note ? ` • “${event.note}”` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => app.undoCompletion(event.questId, event.dateKey)}
                >
                  <Undo2 size={14} aria-hidden="true" />
                  <span>Undo</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
