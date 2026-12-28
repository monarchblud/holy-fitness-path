import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import type { Quest, QuestCategory } from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { toLocalDateKey } from '../domain/dates';
import { getActiveCompletionForQuestOnDate, QUEST_CATEGORY_LABELS } from '../domain/quests';
import { QuestCard } from '../components/QuestCard';
import { QuestFormModal } from '../components/QuestFormModal';

interface QuestsViewProps {
  app: AppController;
}

const CATEGORIES: Array<'all' | QuestCategory> = [
  'all',
  'learning',
  'reading',
  'movement',
  'self-care',
  'reflection',
  'entertainment',
];

export function QuestsView({ app }: QuestsViewProps) {
  const { state } = app;
  const todayKey = toLocalDateKey();
  const [categoryFilter, setCategoryFilter] = useState<'all' | QuestCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return state.quests.filter((q) => {
      if (categoryFilter !== 'all' && q.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && q.status !== statusFilter) return false;
      if (query) {
        const hay = `${q.title} ${q.description} ${QUEST_CATEGORY_LABELS[q.category]}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [state.quests, categoryFilter, statusFilter, search]);

  return (
    <div className="stack-lg">
      <header className="page-header-row">
        <div className="stack-xs">
          <h1>Quest Library</h1>
          <p className="page-subtitle">
            Create, edit, pause, or remove personal quests. Nothing here is tied to appearance,
            food restriction, or exercise intensity.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingQuest(null);
            setFormOpen(true);
          }}
        >
          <Plus size={17} aria-hidden="true" />
          <span>New quest</span>
        </button>
      </header>

      <section className="card stack-md" aria-label="Filter quests">
        <div className="row-wrap" role="group" aria-label="Category filters">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip-btn ${categoryFilter === cat ? 'active' : ''}`}
              aria-pressed={categoryFilter === cat}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat === 'all' ? 'All' : QUEST_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="quest-search">Search quests</label>
            <div style={{ position: 'relative' }}>
              <Search
                size={16}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                id="quest-search"
                type="search"
                className="input"
                style={{ paddingLeft: 38 }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title or notes..."
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="quest-status-filter">Status</label>
            <select
              id="quest-status-filter"
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'paused')}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
            </select>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>No quests match those filters yet.</p>
          <div className="row-wrap">
            <button
              type="button"
              className="btn"
              onClick={() => {
                setCategoryFilter('all');
                setStatusFilter('all');
                setSearch('');
              }}
            >
              Clear filters
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingQuest(null);
                setFormOpen(true);
              }}
            >
              Create a quest
            </button>
          </div>
        </div>
      ) : (
        <div className="stack-sm">
          {filtered.map((quest) => (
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
              onTogglePause={app.togglePauseQuest}
              onDelete={app.deleteQuest}
            />
          ))}
        </div>
      )}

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
