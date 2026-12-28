import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Check,
  CloudMoon,
  Edit3,
  Pause,
  Play,
  Plus,
  SkipForward,
  StopCircle,
  Trash2,
} from 'lucide-react';
import type {
  PracticeDayEntry,
  PracticeDayStatus,
  PracticeProjectCategory,
} from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { toLocalDateKey } from '../domain/dates';
import {
  getScheduledDateForDay,
  PRACTICE_CATEGORY_LABELS,
  PRACTICE_WEEK_THEMES,
  SAMPLE_PROJECT_TEMPLATES,
  summarizePracticeProject,
} from '../domain/practiceJournal';
import { Modal } from '../components/Modal';

interface PracticeJournalViewProps {
  app: AppController;
}

const DAY_STATUS_LABELS: Record<PracticeDayStatus, string> = {
  planned: 'Planned',
  completed: 'Completed',
  rest: 'Rest',
  skipped: 'Skipped',
};

const ALL_CATEGORIES: PracticeProjectCategory[] = [
  'learning',
  'reading',
  'reflection',
  'movement',
  'rest',
  'custom',
];

export function PracticeJournalView({ app }: PracticeJournalViewProps) {
  const { state } = app;
  const { projects, activeProjectId } = state.practiceJournal;
  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null,
    [projects, activeProjectId],
  );
  const summary = useMemo(
    () => (activeProject ? summarizePracticeProject(activeProject) : null),
    [activeProject],
  );

  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [editProjectOpen, setEditProjectOpen] = useState(false);

  // Create form state
  const [titleDraft, setTitleDraft] = useState('');
  const [catDraft, setCatDraft] = useState<PracticeProjectCategory>('learning');
  const [descDraft, setDescDraft] = useState('');
  const [learnDraft, setLearnDraft] = useState('');
  const [progressDraft, setProgressDraft] = useState('');
  const [startDateDraft, setStartDateDraft] = useState(() => toLocalDateKey());
  const [schedNoteDraft, setSchedNoteDraft] = useState(
    'Pick comfortable days only — rest or skip anytime without penalty.',
  );

  // Edit active project form
  const [editTitle, setEditTitle] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editSchedNote, setEditSchedNote] = useState('');

  const selectedEntry: PracticeDayEntry | undefined = activeProject?.days.find(
    (d) => d.day === selectedDay,
  );

  const openEditModal = () => {
    if (!activeProject) return;
    setEditTitle(activeProject.title);
    setEditStartDate(activeProject.startDate);
    setEditSchedNote(activeProject.flexibleScheduleNote);
    setEditProjectOpen(true);
  };

  const resetCreateForm = () => {
    setTitleDraft('');
    setCatDraft('learning');
    setDescDraft('');
    setLearnDraft('');
    setProgressDraft('');
    setStartDateDraft(toLocalDateKey());
    setSchedNoteDraft('Pick comfortable days only — rest or skip anytime without penalty.');
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = titleDraft.trim();
    if (!cleanTitle) return;
    app.addPracticeProject({
      title: cleanTitle,
      category: catDraft,
      description:
        descDraft.trim() ||
        'Optional 30-day practice project at your own comfortable pace.',
      whatYouMightLearn:
        learnDraft.trim() ||
        'What pacing, notes, and small steps feel sustainable for you.',
      practicalProgress:
        progressDraft.trim() ||
        'Greater familiarity and saved notes — no guaranteed physical transformation.',
      startDate: startDateDraft,
      flexibleScheduleNote: schedNoteDraft.trim() || 'Flexible schedule — rest anytime.',
      isSample: false,
    });
    resetCreateForm();
    setSelectedDay(1);
    setNewProjectOpen(false);
  };

  return (
    <div className="stack-lg">
      <header className="page-header-row">
        <div className="stack-xs">
          <h1>30-Day Practice Journal</h1>
          <p className="page-subtitle">
            An optional 30-day calendar for practicing a chosen skill, reading habit, reflection, or
            gentle movement at a comfortable pace. No daily exercise requirement, zero missed-day
            penalties, and zero guaranteed physical transformations.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            resetCreateForm();
            setNewProjectOpen(true);
          }}
        >
          <Plus size={15} aria-hidden="true" />
          <span>New project</span>
        </button>
      </header>

      <div className="card-info stack-xs">
        <p>
          <strong>Prompts for reflection — not a workout prescription.</strong> Every entry is
          optional. Choose a comfortable activity, rest, or another project on any day. Physical
          activities should be selected with guidance from a knowledgeable adult or qualified
          professional. Pain is a reason to stop and seek advice, never a required stage of
          adaptation.
        </p>
      </div>

      {/* Project switcher */}
      <section className="card stack-sm" aria-labelledby="pj-list-heading">
        <div className="row-between">
          <h2 id="pj-list-heading">Your projects ({projects.length})</h2>
          <span className="field-hint">Saved locally & included in JSON backup exports.</span>
        </div>

        {projects.length === 0 ? (
          <div className="empty-state">
            <p>No active 30-day projects yet. Pick a sample template or start a custom project.</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setNewProjectOpen(true)}
            >
              Choose a 30-day project
            </button>
          </div>
        ) : (
          <div className="grid-auto">
            {projects.map((proj) => {
              const selected = proj.id === activeProject?.id;
              const stats = summarizePracticeProject(proj);
              return (
                <button
                  key={proj.id}
                  type="button"
                  className="card-subtle stack-xs"
                  aria-pressed={selected}
                  onClick={() => {
                    app.setActivePracticeProject(proj.id);
                    setSelectedDay(1);
                  }}
                  style={{
                    textAlign: 'left',
                    borderColor: selected ? 'var(--accent)' : undefined,
                    borderWidth: selected ? 2 : 1,
                  }}
                >
                  <div className="row-wrap" style={{ gap: '0.3rem' }}>
                    <span className="pill pill-accent">
                      {PRACTICE_CATEGORY_LABELS[proj.category]}
                    </span>
                    <span className="pill">{proj.status}</span>
                    {proj.isSample ? <span className="pill pill-warm">Sample</span> : null}
                  </div>
                  <strong style={{ fontSize: '0.94rem' }}>{proj.title}</strong>
                  <span className="field-hint">
                    Start: {proj.startDate} • {stats.completedDays} done • {stats.restDays} rest •{' '}
                    {stats.totalReflectionsSaved} notes
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Active project details + 30-day calendar */}
      {activeProject && summary ? (
        <>
          <section className="card stack-md" aria-labelledby="pj-active-heading">
            <div className="page-header-row">
              <div className="stack-xs" style={{ flex: 1, minWidth: 240 }}>
                <div className="row-wrap">
                  <span className="pill pill-accent">
                    {PRACTICE_CATEGORY_LABELS[activeProject.category]}
                  </span>
                  <span className="pill">Status: {activeProject.status}</span>
                  {activeProject.isSample ? (
                    <span className="pill pill-warm">Sample calendar (editable)</span>
                  ) : null}
                </div>
                <h2 id="pj-active-heading">{activeProject.title}</h2>
                <p>{activeProject.description}</p>
              </div>
              <div className="row-wrap" style={{ gap: '0.4rem' }}>
                <button type="button" className="btn btn-sm" onClick={openEditModal}>
                  <Edit3 size={14} aria-hidden="true" />
                  <span>Edit / Reschedule</span>
                </button>
                {activeProject.status === 'active' ? (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => app.setPracticeProjectStatus(activeProject.id, 'paused')}
                  >
                    <Pause size={14} aria-hidden="true" />
                    <span>Pause</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => app.setPracticeProjectStatus(activeProject.id, 'active')}
                  >
                    <Play size={14} aria-hidden="true" />
                    <span>Resume</span>
                  </button>
                )}
                {activeProject.status !== 'ended' ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => app.setPracticeProjectStatus(activeProject.id, 'ended')}
                  >
                    <StopCircle size={14} aria-hidden="true" />
                    <span>End gently</span>
                  </button>
                ) : null}
              </div>
            </div>

            <div className="grid-2">
              <div className="card-subtle stack-xs">
                <strong>What you might learn</strong>
                <p className="muted">{activeProject.whatYouMightLearn}</p>
              </div>
              <div className="card-subtle stack-xs">
                <strong>What practical progress could look like</strong>
                <p className="muted">{activeProject.practicalProgress}</p>
              </div>
            </div>

            <div className="grid-3">
              <div className="summary-stat">
                <span className="summary-stat-value">{summary.completedDays}</span>
                <span className="summary-stat-label">Activities completed</span>
              </div>
              <div className="summary-stat">
                <span className="summary-stat-value">{summary.totalReflectionsSaved}</span>
                <span className="summary-stat-label">Reflections & notes saved</span>
              </div>
              <div className="summary-stat">
                <span className="summary-stat-value">{summary.restDays}</span>
                <span className="summary-stat-label">Rest days honored (no penalty)</span>
              </div>
            </div>

            <p className="field-hint">
              Flexible schedule: {activeProject.flexibleScheduleNote} • Start date:{' '}
              <strong>{activeProject.startDate}</strong>
              {state.preferences.showXpAndLevels && summary.xpEarned > 0
                ? ` • Modest participation XP earned: +${summary.xpEarned} XP`
                : ''}
            </p>
          </section>

          {/* 30-day calendar grid */}
          <section className="card stack-md" aria-labelledby="pj-calendar-heading">
            <div className="row-between">
              <div className="row">
                <CalendarCheck size={18} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
                <h2 id="pj-calendar-heading">30-Day calendar</h2>
              </div>
              <div className="row-wrap" style={{ gap: '0.35rem' }}>
                <span className="pill pill-accent">Completed</span>
                <span className="pill pill-warm">Rest</span>
                <span className="pill">Skipped</span>
                <span className="pill">Planned</span>
              </div>
            </div>

            <div
              className="grid-auto"
              style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: '0.5rem' }}
              role="group"
              aria-label="30-day practice entries"
            >
              {activeProject.days.map((entry) => {
                const isSelected = entry.day === selectedDay;
                const dateLabel = getScheduledDateForDay(activeProject.startDate, entry.day);
                return (
                  <button
                    key={entry.day}
                    type="button"
                    className={`card-subtle stack-xs ${
                      entry.status === 'completed'
                        ? ''
                        : entry.status === 'rest'
                          ? 'card-warm'
                          : ''
                    }`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedDay(entry.day)}
                    style={{
                      textAlign: 'left',
                      padding: '0.55rem 0.65rem',
                      borderColor: isSelected
                        ? 'var(--gold)'
                        : entry.status === 'completed'
                          ? 'var(--accent)'
                          : undefined,
                      borderWidth: isSelected ? 2 : 1,
                      background:
                        entry.status === 'completed' ? 'var(--accent-soft)' : undefined,
                      opacity: entry.status === 'skipped' ? 0.72 : 1,
                    }}
                  >
                    <div className="row-between" style={{ gap: '0.2rem' }}>
                      <strong style={{ fontSize: '0.88rem' }}>Day {entry.day}</strong>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                        {dateLabel.slice(5)}
                      </span>
                    </div>
                    <span className="field-hint" style={{ fontSize: '0.73rem' }}>
                      {DAY_STATUS_LABELS[entry.status]}
                      {entry.note?.trim() ? ' • note' : ''}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected day editor */}
            {selectedEntry ? (
              <div className="card-subtle stack-sm" aria-label={`Day ${selectedEntry.day} details`}>
                <div className="row-between">
                  <div className="stack-xs">
                    <h3>
                      Day {selectedEntry.day} ({getScheduledDateForDay(activeProject.startDate, selectedEntry.day)})
                    </h3>
                    <span className="pill">{DAY_STATUS_LABELS[selectedEntry.status]}</span>
                  </div>
                  {selectedEntry.xpAwarded && state.preferences.showXpAndLevels ? (
                    <span className="pill pill-accent">+{selectedEntry.xpAwarded} XP saved</span>
                  ) : null}
                </div>

                <div className="field">
                  <label htmlFor={`pj-prompt-${selectedEntry.day}`}>Optional prompt (editable)</label>
                  <input
                    id={`pj-prompt-${selectedEntry.day}`}
                    type="text"
                    className="input"
                    value={selectedEntry.prompt}
                    onChange={(e) =>
                      app.updatePracticeDay(activeProject.id, selectedEntry.day, {
                        prompt: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="row-wrap" role="group" aria-label="Mark day state">
                  <button
                    type="button"
                    className={`btn btn-sm ${selectedEntry.status === 'completed' ? 'btn-primary' : ''}`}
                    onClick={() =>
                      app.updatePracticeDay(activeProject.id, selectedEntry.day, {
                        status: 'completed',
                      })
                    }
                  >
                    <Check size={14} aria-hidden="true" />
                    <span>Mark completed</span>
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${selectedEntry.status === 'rest' ? 'btn-soft' : ''}`}
                    onClick={() =>
                      app.updatePracticeDay(activeProject.id, selectedEntry.day, {
                        status: 'rest',
                      })
                    }
                  >
                    <CloudMoon size={14} aria-hidden="true" />
                    <span>Choose rest</span>
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${selectedEntry.status === 'skipped' ? 'btn-soft' : ''}`}
                    onClick={() =>
                      app.updatePracticeDay(activeProject.id, selectedEntry.day, {
                        status: 'skipped',
                      })
                    }
                  >
                    <SkipForward size={14} aria-hidden="true" />
                    <span>Skip (no penalty)</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      app.updatePracticeDay(activeProject.id, selectedEntry.day, {
                        status: 'planned',
                      })
                    }
                  >
                    Reset to planned
                  </button>
                </div>

                <div className="field">
                  <label htmlFor={`pj-note-${selectedEntry.day}`}>Optional note or reflection</label>
                  <textarea
                    id={`pj-note-${selectedEntry.day}`}
                    className="textarea"
                    value={selectedEntry.note ?? ''}
                    onChange={(e) =>
                      app.updatePracticeDay(activeProject.id, selectedEntry.day, {
                        note: e.target.value,
                      })
                    }
                    placeholder="What felt clear, comfortable, confusing, or enjoyable today? Completely optional."
                    maxLength={600}
                  />
                </div>
              </div>
            ) : null}
          </section>

          {/* Weekly reflections */}
          <section className="card stack-md" aria-labelledby="pj-weekly-heading">
            <div className="stack-xs">
              <h2 id="pj-weekly-heading">Weekly reflections (optional)</h2>
              <p className="muted">
                Every week stays saved even if you pause, reschedule, or end this project later.
              </p>
            </div>
            <div className="grid-2">
              {PRACTICE_WEEK_THEMES.map((wk) => (
                <div key={wk.key} className="field">
                  <label htmlFor={`pj-${wk.key}`}>{wk.label}</label>
                  <span className="field-hint">{wk.focus}</span>
                  <textarea
                    id={`pj-${wk.key}`}
                    className="textarea"
                    value={activeProject.weeklyReflections[wk.key] ?? ''}
                    onChange={(e) =>
                      app.updatePracticeWeeklyReflection(activeProject.id, wk.key, e.target.value)
                    }
                    placeholder="Write a brief note whenever you feel ready…"
                    maxLength={800}
                  />
                </div>
              ))}
            </div>
            <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => app.deletePracticeProject(activeProject.id)}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Delete this project</span>
              </button>
            </div>
          </section>
        </>
      ) : null}

      {/* New project modal (templates + custom) */}
      <Modal
        open={newProjectOpen}
        wide
        title="Start a 30-Day Practice Project"
        description="Pick an editable sample template or create your own custom project."
        onClose={() => setNewProjectOpen(false)}
      >
        <div className="stack-md">
          <div className="stack-xs">
            <h3>Sample templates (clearly labeled, editable)</h3>
            <div className="grid-2">
              {SAMPLE_PROJECT_TEMPLATES.map((tpl) => (
                <div key={tpl.id} className="card-subtle stack-xs">
                  <span className="pill pill-warm">Sample • {PRACTICE_CATEGORY_LABELS[tpl.category]}</span>
                  <strong style={{ fontSize: '0.92rem' }}>{tpl.title}</strong>
                  <p className="field-hint">{tpl.description}</p>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => {
                      app.addPracticeProject({
                        title: tpl.title,
                        category: tpl.category,
                        description: tpl.description,
                        whatYouMightLearn: tpl.whatYouMightLearn,
                        practicalProgress: tpl.practicalProgress,
                        startDate: startDateDraft,
                        flexibleScheduleNote: tpl.flexibleScheduleNote,
                        isSample: true,
                      });
                      setSelectedDay(1);
                      setNewProjectOpen(false);
                    }}
                  >
                    Use this sample
                  </button>
                </div>
              ))}
            </div>
          </div>

          <hr className="divider" />

          <form className="stack-sm" onSubmit={handleCreateCustom}>
            <h3>Or create a custom project</h3>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="pj-new-title">Project title</label>
                <input
                  id="pj-new-title"
                  type="text"
                  className="input"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  placeholder="e.g., Learning sketchbook basics"
                  maxLength={90}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="pj-new-cat">Category</label>
                <select
                  id="pj-new-cat"
                  className="select"
                  value={catDraft}
                  onChange={(e) => setCatDraft(e.target.value as PracticeProjectCategory)}
                >
                  {ALL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {PRACTICE_CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="pj-new-start">Start date</label>
                <input
                  id="pj-new-start"
                  type="date"
                  className="input"
                  value={startDateDraft}
                  onChange={(e) => setStartDateDraft(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="pj-new-sched">Flexible schedule note</label>
                <input
                  id="pj-new-sched"
                  type="text"
                  className="input"
                  value={schedNoteDraft}
                  onChange={(e) => setSchedNoteDraft(e.target.value)}
                  maxLength={140}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="pj-new-desc">What is this project about?</label>
              <textarea
                id="pj-new-desc"
                className="textarea"
                value={descDraft}
                onChange={(e) => setDescDraft(e.target.value)}
                placeholder="Explain the comfortable activity you want to explore."
                maxLength={320}
              />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="pj-new-learn">What might you learn?</label>
                <input
                  id="pj-new-learn"
                  type="text"
                  className="input"
                  value={learnDraft}
                  onChange={(e) => setLearnDraft(e.target.value)}
                  maxLength={200}
                />
              </div>
              <div className="field">
                <label htmlFor="pj-new-prog">Practical progress note</label>
                <input
                  id="pj-new-prog"
                  type="text"
                  className="input"
                  value={progressDraft}
                  onChange={(e) => setProgressDraft(e.target.value)}
                  maxLength={200}
                />
              </div>
            </div>
            <div className="row-wrap">
              <button type="submit" className="btn btn-primary btn-sm">
                Create custom 30-day project
              </button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Edit / Reschedule project modal */}
      <Modal
        open={editProjectOpen}
        title="Edit or reschedule project"
        description="Changing the title, start date, or schedule note preserves all existing day entries and reflections."
        onClose={() => setEditProjectOpen(false)}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setEditProjectOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (!activeProject || !editTitle.trim()) return;
                app.updatePracticeProject(activeProject.id, {
                  title: editTitle.trim(),
                  startDate: editStartDate || activeProject.startDate,
                  flexibleScheduleNote: editSchedNote.trim() || activeProject.flexibleScheduleNote,
                });
                setEditProjectOpen(false);
              }}
            >
              Save changes
            </button>
          </>
        }
      >
        <div className="stack-sm">
          <div className="field">
            <label htmlFor="pj-edit-title">Project title</label>
            <input
              id="pj-edit-title"
              type="text"
              className="input"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              maxLength={90}
            />
          </div>
          <div className="field">
            <label htmlFor="pj-edit-start">Start date</label>
            <input
              id="pj-edit-start"
              type="date"
              className="input"
              value={editStartDate}
              onChange={(e) => setEditStartDate(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="pj-edit-sched">Flexible schedule note</label>
            <input
              id="pj-edit-sched"
              type="text"
              className="input"
              value={editSchedNote}
              onChange={(e) => setEditSchedNote(e.target.value)}
              maxLength={140}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
