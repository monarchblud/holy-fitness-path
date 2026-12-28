import { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Cloud,
  Compass,
  Flame,
  Leaf,
  Moon,
  Plus,
  ScrollText,
  Search,
} from 'lucide-react';
import type { AppController } from '../hooks/useAppState';
import { toLocalDateKey } from '../domain/dates';
import {
  MANUAL_CATEGORY_LABELS,
  MURIM_MANUALS,
  type ManualDefinition,
} from '../domain/manuals';
import { Modal } from '../components/Modal';

interface ManualsViewProps {
  app: AppController;
}

const EMBLEMS = {
  scroll: ScrollText,
  moon: Moon,
  cloud: Cloud,
  compass: Compass,
  leaf: Leaf,
  flame: Flame,
};

export function ManualsView({ app }: ManualsViewProps) {
  const { state } = app;
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'bookmarked' | ManualDefinition['category']>('all');
  const [activeManualId, setActiveManualId] = useState<string | null>(null);

  const activeManual = useMemo(
    () => MURIM_MANUALS.find((m) => m.id === activeManualId) ?? null,
    [activeManualId],
  );
  const activeProgress = activeManual ? state.manuals.entries[activeManual.id] : undefined;

  const visibleManuals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MURIM_MANUALS.filter((manual) => {
      const progress = state.manuals.entries[manual.id];
      if (categoryFilter === 'bookmarked' && !progress?.bookmarked) return false;
      if (
        categoryFilter !== 'all' &&
        categoryFilter !== 'bookmarked' &&
        manual.category !== categoryFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${manual.title} ${manual.subtitle} ${manual.shortDescription} ${manual.chapters.map((c) => c.title).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [search, categoryFilter, state.manuals.entries]);

  const toggleBookmark = (manualId: string) => {
    const current = state.manuals.entries[manualId]?.bookmarked ?? false;
    app.updateManualProgress(manualId, { bookmarked: !current });
    app.pushToast(!current ? 'Manual bookmarked.' : 'Bookmark removed.');
  };

  const toggleChapterDone = (manual: ManualDefinition, chapterIndex: number) => {
    const existing = state.manuals.entries[manual.id]?.completedChapters ?? [];
    const next = existing.includes(chapterIndex)
      ? existing.filter((i) => i !== chapterIndex)
      : [...existing, chapterIndex];
    app.updateManualProgress(manual.id, {
      completedChapters: next,
      currentChapter: chapterIndex,
    });
  };

  return (
    <div className="stack-lg">
      <header className="page-header">
        <h1>Library of Manuals</h1>
        <p className="page-subtitle">
          Original murim-inspired volumes separating gentle fictional lore from calm, practical
          student guidance. No combat instruction, extreme training, or supernatural claims.
        </p>
      </header>

      <section className="card stack-md" aria-label="Filter manuals">
        <div className="row-wrap">
          {(['all', 'bookmarked', 'study', 'reflection', 'rest', 'focus', 'movement', 'nourishment'] as const).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                className={`chip-btn ${categoryFilter === cat ? 'active' : ''}`}
                aria-pressed={categoryFilter === cat}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat === 'all'
                  ? 'All manuals'
                  : cat === 'bookmarked'
                    ? 'Bookmarked'
                    : MANUAL_CATEGORY_LABELS[cat]}
              </button>
            ),
          )}
        </div>
        <div className="field" style={{ maxWidth: 420 }}>
          <label htmlFor="manual-search">Search manuals</label>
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
              id="manual-search"
              type="search"
              className="input"
              style={{ paddingLeft: 38 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles or topics..."
            />
          </div>
        </div>
      </section>

      {visibleManuals.length === 0 ? (
        <div className="empty-state">
          <p>No manuals match that filter yet.</p>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setCategoryFilter('all');
              setSearch('');
            }}
          >
            Show all manuals
          </button>
        </div>
      ) : (
        <div className="grid-2">
          {visibleManuals.map((manual) => {
            const Icon = EMBLEMS[manual.emblem];
            const progress = state.manuals.entries[manual.id];
            const doneCount = progress?.completedChapters.length ?? 0;
            const total = manual.chapters.length;
            const pct = Math.round((doneCount / Math.max(1, total)) * 100);
            const bookmarked = Boolean(progress?.bookmarked);

            return (
              <article key={manual.id} className="card stack-sm">
                <div className="dp-manual-cover" style={{ background: manual.coverGradient }}>
                  <div className="row-between">
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        fontSize: '0.78rem',
                        color: '#e8d9b5',
                      }}
                    >
                      <Icon size={16} aria-hidden="true" />
                      <span>{MANUAL_CATEGORY_LABELS[manual.category]}</span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      aria-pressed={bookmarked}
                      aria-label={bookmarked ? `Remove bookmark for ${manual.title}` : `Bookmark ${manual.title}`}
                      onClick={() => toggleBookmark(manual.id)}
                      style={{
                        minHeight: 34,
                        padding: '0.25rem 0.55rem',
                        background: bookmarked ? 'rgba(216, 181, 108, 0.28)' : 'rgba(12, 16, 32, 0.45)',
                        borderColor: bookmarked ? '#d8b56c' : 'rgba(255, 255, 255, 0.25)',
                        color: '#f7f4ec',
                      }}
                    >
                      <Bookmark size={14} aria-hidden="true" fill={bookmarked ? 'currentColor' : 'none'} />
                      <span>{bookmarked ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                  <div className="stack-xs" style={{ gap: '0.15rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'rgba(240, 238, 250, 0.8)' }}>
                      {manual.subtitle}
                    </span>
                    <h2 style={{ color: '#ffffff', fontFamily: 'var(--font-serif)' }}>{manual.title}</h2>
                  </div>
                </div>

                <p>{manual.shortDescription}</p>

                <div className="stack-xs">
                  <div className="row-between">
                    <span className="field-hint">
                      Reading progress: {doneCount}/{total} chapters
                    </span>
                    <span className="field-hint">{pct}%</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="row-wrap">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setActiveManualId(manual.id)}
                  >
                    <BookOpen size={15} aria-hidden="true" />
                    <span>Open manual</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => {
                      app.addQuest({
                        ...manual.optionalQuest,
                        difficulty: 'gentle',
                        recurrence: 'once',
                        scheduledDate: toLocalDateKey(),
                        timeSlot: 'anytime',
                      });
                    }}
                  >
                    <Plus size={15} aria-hidden="true" />
                    <span>Add optional quest</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Reader Modal */}
      <Modal
        open={Boolean(activeManual)}
        wide
        title={activeManual?.title ?? 'Manual'}
        description={activeManual?.subtitle}
        onClose={() => setActiveManualId(null)}
        footer={
          activeManual ? (
            <div className="row-between" style={{ width: '100%' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => toggleBookmark(activeManual.id)}
              >
                <Bookmark
                  size={15}
                  aria-hidden="true"
                  fill={activeProgress?.bookmarked ? 'currentColor' : 'none'}
                />
                <span>{activeProgress?.bookmarked ? 'Bookmarked' : 'Bookmark manual'}</span>
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveManualId(null)}>
                Close reader
              </button>
            </div>
          ) : undefined
        }
      >
        {activeManual ? (
          <div className="stack-md">
            <div className="card-info">
              <p className="field-hint" style={{ color: 'var(--info-ink)' }}>
                <strong>Fictional lore vs. real guidance:</strong> {activeManual.loreFraming}
              </p>
            </div>

            {activeManual.chapters.map((chapter) => {
              const isDone = activeProgress?.completedChapters.includes(chapter.index) ?? false;
              return (
                <article key={chapter.index} className="card-subtle stack-sm">
                  <div className="row-between">
                    <h3>
                      Chapter {chapter.index + 1}: {chapter.title}
                    </h3>
                    <button
                      type="button"
                      className={`btn btn-sm ${isDone ? 'btn-soft' : ''}`}
                      onClick={() => toggleChapterDone(activeManual, chapter.index)}
                    >
                      <CheckCircle2 size={15} aria-hidden="true" />
                      <span>{isDone ? 'Read' : 'Mark read'}</span>
                    </button>
                  </div>
                  <p className="field-hint">
                    <em>Story flavor:</em> {chapter.loreNote}
                  </p>
                  <div className="stack-xs">
                    <strong style={{ fontSize: '0.88rem' }}>Practical gentle ideas</strong>
                    <ul>
                      {chapter.practicalGuidance.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                  <p className="field-hint">
                    <strong>Optional reflection:</strong> {chapter.reflectionPrompt}
                  </p>
                </article>
              );
            })}

            <div className="field">
              <label htmlFor="manual-note">Personal note for this manual (stays on this device)</label>
              <textarea
                id="manual-note"
                className="textarea"
                value={activeProgress?.personalNote ?? ''}
                onChange={(e) =>
                  app.updateManualProgress(activeManual.id, { personalNote: e.target.value })
                }
                placeholder="Save a reminder or thought to revisit later..."
              />
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
