import { useMemo, useState } from 'react';
import { Award, ChevronLeft, ChevronRight, Plus, Undo2 } from 'lucide-react';
import type { NavRoute, Quest } from '../types/models';
import type { AppController } from '../hooks/useAppState';
import {
  formatFriendlyDate,
  formatMonthHeading,
  getMonthGrid,
  isQuestScheduledOnDate,
  toLocalDateKey,
} from '../domain/dates';
import { getActiveCompletions } from '../domain/leveling';
import { getActiveCompletionForQuestOnDate } from '../domain/quests';
import { QuestCard } from '../components/QuestCard';
import { QuestFormModal } from '../components/QuestFormModal';

interface CalendarViewProps {
  app: AppController;
  onNavigate: (route: NavRoute) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarView({ app, onNavigate }: CalendarViewProps) {
  const { state } = app;
  const todayKey = toLocalDateKey();
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [formOpen, setFormOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);

  const cells = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const activeCompletions = useMemo(() => getActiveCompletions(state.completions), [state.completions]);

  const completionsByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of activeCompletions) {
      map.set(c.dateKey, (map.get(c.dateKey) ?? 0) + 1);
    }
    return map;
  }, [activeCompletions]);

  const selectedScheduled = useMemo(
    () => state.quests.filter((q) => isQuestScheduledOnDate(q, selectedDateKey)),
    [state.quests, selectedDateKey],
  );

  const selectedSkipped = useMemo(
    () => state.quests.filter((q) => q.skippedDates?.includes(selectedDateKey)),
    [state.quests, selectedDateKey],
  );

  const stepMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1, 12, 0, 0);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <div className="stack-lg">
      <header className="page-header-row">
        <div className="stack-xs">
          <h1>Calendar</h1>
          <p className="page-subtitle">
            Gentle overview of planned and completed activities. Empty days are neutral — never
            missed debts.
          </p>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn btn-sm" onClick={() => onNavigate('progress')}>
            <Award size={15} aria-hidden="true" />
            <span>Weekly recap</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setEditingQuest(null);
              setFormOpen(true);
            }}
          >
            <Plus size={15} aria-hidden="true" />
            <span>Add for {selectedDateKey}</span>
          </button>
        </div>
      </header>

      <section className="card stack-md" aria-label="Monthly calendar">
        <div className="row-between">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => stepMonth(-1)}
            aria-label="Previous month"
          >
            <ChevronLeft size={16} aria-hidden="true" />
            <span>Previous</span>
          </button>
          <h2>{formatMonthHeading(viewYear, viewMonth)}</h2>
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                const t = new Date();
                setViewYear(t.getFullYear());
                setViewMonth(t.getMonth());
                setSelectedDateKey(todayKey);
              }}
            >
              Today
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => stepMonth(1)}
              aria-label="Next month"
            >
              <span>Next</span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="calendar-grid" role="grid" aria-label={formatMonthHeading(viewYear, viewMonth)}>
          {WEEKDAYS.map((day) => (
            <div key={day} className="calendar-weekday" role="columnheader">
              {day}
            </div>
          ))}
          {cells.map((cell) => {
            const doneCount = completionsByDate.get(cell.dateKey) ?? 0;
            const plannedCount = state.quests.filter((q) =>
              isQuestScheduledOnDate(q, cell.dateKey),
            ).length;
            const dayNum = Number(cell.dateKey.slice(-2));
            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === selectedDateKey;

            return (
              <button
                key={cell.dateKey}
                type="button"
                className={`calendar-cell ${cell.inMonth ? '' : 'out-month'} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}`}
                onClick={() => setSelectedDateKey(cell.dateKey)}
                aria-pressed={isSelected}
                aria-label={`${formatFriendlyDate(cell.dateKey)}: ${doneCount} completed, ${plannedCount} planned`}
              >
                <span style={{ fontWeight: isToday ? 700 : 500, fontSize: '0.86rem' }}>{dayNum}</span>
                <span className="calendar-dots" aria-hidden="true">
                  {Array.from({ length: Math.min(3, doneCount) }).map((_, i) => (
                    <span key={`d-${i}`} className="dot done" />
                  ))}
                  {doneCount === 0 && plannedCount > 0 ? <span className="dot planned" /> : null}
                </span>
              </button>
            );
          })}
        </div>

        <div className="row-wrap muted">
          <span className="row" style={{ gap: '0.35rem' }}>
            <span className="dot done" aria-hidden="true" /> Completed
          </span>
          <span className="row" style={{ gap: '0.35rem' }}>
            <span className="dot planned" aria-hidden="true" /> Planned
          </span>
        </div>
      </section>

      <section className="stack-sm" aria-labelledby="selected-day-heading">
        <h2 id="selected-day-heading">{formatFriendlyDate(selectedDateKey)}</h2>

        {selectedScheduled.length === 0 ? (
          <div className="empty-state">
            <p>Nothing scheduled for this day — open space for rest or spontaneous plans.</p>
          </div>
        ) : (
          <div className="stack-sm">
            {selectedScheduled.map((quest) => (
              <QuestCard
                key={quest.id}
                quest={quest}
                dateKey={selectedDateKey}
                completion={getActiveCompletionForQuestOnDate(
                  state.completions,
                  quest.id,
                  selectedDateKey,
                )}
                showXpAndLevels={state.preferences.showXpAndLevels}
                onComplete={app.completeQuest}
                onUndo={app.undoCompletion}
                onSkip={app.skipQuest}
                onReschedule={app.moveQuestToDate}
                onEdit={(q) => {
                  setEditingQuest(q);
                  setFormOpen(true);
                }}
                compact
              />
            ))}
          </div>
        )}

        {selectedSkipped.length > 0 ? (
          <div className="card-subtle stack-xs">
            <h3>Skipped on this day</h3>
            <div className="row-wrap">
              {selectedSkipped.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => app.unskipQuest(q.id, selectedDateKey)}
                >
                  <Undo2 size={14} aria-hidden="true" />
                  <span>Restore “{q.title}”</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <QuestFormModal
        open={formOpen}
        editingQuest={editingQuest}
        defaultDateKey={selectedDateKey}
        onClose={() => setFormOpen(false)}
        onSave={(input, existingId) => {
          if (existingId) app.editQuest(existingId, input);
          else app.addQuest(input);
        }}
      />
    </div>
  );
}
