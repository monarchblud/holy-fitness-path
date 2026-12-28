import { useState } from 'react';
import {
  BookOpen,
  Check,
  Coffee,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type { AppController } from '../hooks/useAppState';
import { toLocalDateKey } from '../domain/dates';
import {
  adjustTimerDurations,
  confirmCompletedSession,
  discardPendingSession,
  finishTimerEarly,
  formatTimerDisplay,
  MAX_BREAK_MINUTES,
  MAX_FOCUS_MINUTES,
  MIN_BREAK_MINUTES,
  MIN_FOCUS_MINUTES,
  pauseTimer,
  resetTimer,
  resumeTimer,
  startTimer,
  stopForToday,
} from '../domain/timer';

interface StudyViewProps {
  app: AppController;
}

export function StudyView({ app }: StudyViewProps) {
  const { state } = app;
  const { timer, study } = state;
  const todayKey = toLocalDateKey();

  const [sessionNote, setSessionNote] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState(study.subjects[0] ?? 'General');
  const [taskDue, setTaskDue] = useState('');
  const [taskNotes, setTaskNotes] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookUnmeasured, setBookUnmeasured] = useState(true);

  const handleStart = () => {
    app.setTimerState((prev) => startTimer(prev, Date.now(), prev.mode));
    app.announce(`${timer.mode === 'focus' ? 'Focus' : 'Break'} timer started.`);
  };

  const handlePause = () => {
    app.setTimerState((prev) => pauseTimer(prev, Date.now()));
    app.announce('Timer paused.');
  };

  const handleResume = () => {
    app.setTimerState((prev) => resumeTimer(prev, Date.now()));
    app.announce('Timer resumed.');
  };

  const handleReset = () => {
    app.setTimerState((prev) => resetTimer(prev));
    app.announce('Timer reset.');
  };

  const handleFinish = () => {
    app.setTimerState((prev) => finishTimerEarly(prev, Date.now()));
    app.announce('Timer ended. Please confirm if you would like to record the session.');
  };

  const handleStopForToday = () => {
    app.setTimerState((prev) => stopForToday(prev, todayKey));
    app.announce('Stopped studying for today. Rest well.');
    app.pushToast('Stopped for today — rest well and come back anytime.');
  };

  const handleConfirmSession = () => {
    let saved = false;
    app.setTimerState((prev) => {
      const result = confirmCompletedSession(prev, sessionNote, new Date());
      saved = Boolean(result.session);
      return result.state;
    });
    if (saved) {
      setSessionNote('');
      app.pushToast('Focus session confirmed and saved.');
    }
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim()) return;
    app.addStudySubject(newSubject);
    setTaskSubject(newSubject.trim());
    setNewSubject('');
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    app.addStudyTask({
      subject: taskSubject || 'General',
      title: taskTitle.trim(),
      dueDate: taskDue || undefined,
      notes: taskNotes.trim() || undefined,
    });
    setTaskTitle('');
    setTaskDue('');
    setTaskNotes('');
  };

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle.trim()) return;
    app.addBook({
      title: bookTitle.trim(),
      author: bookAuthor.trim() || undefined,
      enjoyingUnmeasured: bookUnmeasured,
      finished: false,
    });
    setBookTitle('');
    setBookAuthor('');
  };

  const stoppedToday = timer.stoppedForTodayDate === todayKey && timer.status === 'idle';

  return (
    <div className="stack-lg">
      <header className="page-header">
        <h1>Study & Reading</h1>
        <p className="page-subtitle">
          A calm timer that never assumes you finished just because a clock ran down — only you
          confirm completed sessions.
        </p>
      </header>

      {/* Focus Timer */}
      <section className="card stack-md" aria-labelledby="focus-timer-heading">
        <div className="row-between">
          <h2 id="focus-timer-heading">Focus timer</h2>
          <div className="row-wrap" role="group" aria-label="Timer mode">
            <button
              type="button"
              className={`chip-btn ${timer.mode === 'focus' ? 'active' : ''}`}
              aria-pressed={timer.mode === 'focus'}
              onClick={() => app.setTimerState((prev) => resetTimer(prev, 'focus'))}
            >
              Focus ({timer.focusMinutes}m)
            </button>
            <button
              type="button"
              className={`chip-btn ${timer.mode === 'break' ? 'active' : ''}`}
              aria-pressed={timer.mode === 'break'}
              onClick={() => app.setTimerState((prev) => resetTimer(prev, 'break'))}
            >
              <Coffee size={14} aria-hidden="true" />
              <span>Break ({timer.breakMinutes}m)</span>
            </button>
          </div>
        </div>

        {stoppedToday ? (
          <div className="card-warm">
            <p>
              You chose <strong>Stop for today</strong>. Take a restful break — your timer will be
              here whenever you decide to come back.
            </p>
          </div>
        ) : null}

        <div className="card-subtle stack-sm" style={{ padding: '1.35rem 1rem' }}>
          <div className="timer-clock" role="timer" aria-live="off">
            {formatTimerDisplay(timer.remainingMs)}
          </div>
          <p className="muted" style={{ textAlign: 'center' }}>
            {timer.status === 'idle' && 'Ready when you are.'}
            {timer.status === 'running' &&
              `${timer.mode === 'focus' ? 'Focus session' : 'Break'} running — background tabs stay synced accurately.`}
            {timer.status === 'paused' && 'Paused — take your time.'}
            {timer.status === 'awaiting-confirmation' && 'Timer finished. Confirm below only if you want to save this session.'}
            {timer.status === 'break-complete' && 'Break complete — return when you feel ready.'}
          </p>

          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            {timer.status === 'idle' || timer.status === 'break-complete' ? (
              <button type="button" className="btn btn-primary" onClick={handleStart}>
                <Play size={17} aria-hidden="true" />
                <span>Start {timer.mode === 'focus' ? 'focus' : 'break'}</span>
              </button>
            ) : null}
            {timer.status === 'running' ? (
              <button type="button" className="btn btn-primary" onClick={handlePause}>
                <Pause size={17} aria-hidden="true" />
                <span>Pause</span>
              </button>
            ) : null}
            {timer.status === 'paused' ? (
              <button type="button" className="btn btn-primary" onClick={handleResume}>
                <Play size={17} aria-hidden="true" />
                <span>Resume</span>
              </button>
            ) : null}
            {timer.status === 'running' || timer.status === 'paused' ? (
              <button type="button" className="btn" onClick={handleFinish}>
                <Check size={17} aria-hidden="true" />
                <span>Finish</span>
              </button>
            ) : null}
            <button type="button" className="btn" onClick={handleReset}>
              <RotateCcw size={16} aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button type="button" className="btn btn-soft" onClick={handleStopForToday}>
              <Square size={15} aria-hidden="true" />
              <span>Stop for today</span>
            </button>
          </div>
        </div>

        {/* User confirmation prompt */}
        {timer.status === 'awaiting-confirmation' ? (
          <div className="card-info stack-sm" role="region" aria-label="Confirm focus session">
            <h3>Would you like to record this focus session?</h3>
            <p>
              Finishing a timer does not automatically mark a task complete. Record it only if you
              actually spent that time focusing.
            </p>
            <div className="field">
              <label htmlFor="focus-session-note">Optional short note</label>
              <input
                id="focus-session-note"
                type="text"
                className="input"
                value={sessionNote}
                onChange={(e) => setSessionNote(e.target.value)}
                placeholder="e.g., Reviewed chapter 3 examples"
                maxLength={200}
              />
            </div>
            <div className="row-wrap">
              <button type="button" className="btn btn-primary" onClick={handleConfirmSession}>
                <Check size={16} aria-hidden="true" />
                <span>Confirm & save session</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  app.setTimerState((prev) => discardPendingSession(prev));
                  setSessionNote('');
                }}
              >
                <X size={16} aria-hidden="true" />
                <span>Discard without saving</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Settings row */}
        <div className="grid-3">
          <div className="field">
            <label htmlFor="timer-focus-min">Focus length (minutes)</label>
            <input
              id="timer-focus-min"
              type="number"
              className="input"
              min={MIN_FOCUS_MINUTES}
              max={MAX_FOCUS_MINUTES}
              value={timer.focusMinutes}
              onChange={(e) =>
                app.setTimerState((prev) =>
                  adjustTimerDurations(prev, Number(e.target.value), prev.breakMinutes),
                )
              }
            />
          </div>
          <div className="field">
            <label htmlFor="timer-break-min">Break length (minutes)</label>
            <input
              id="timer-break-min"
              type="number"
              className="input"
              min={MIN_BREAK_MINUTES}
              max={MAX_BREAK_MINUTES}
              value={timer.breakMinutes}
              onChange={(e) =>
                app.setTimerState((prev) =>
                  adjustTimerDurations(prev, prev.focusMinutes, Number(e.target.value)),
                )
              }
            />
          </div>
          <div className="field">
            <label htmlFor="timer-subject">Subject (optional)</label>
            <select
              id="timer-subject"
              className="select"
              value={timer.activeSubject}
              onChange={(e) =>
                app.setTimerState((prev) => ({ ...prev, activeSubject: e.target.value }))
              }
            >
              <option value="">General study</option>
              {study.subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={state.preferences.quietTimerAlerts}
            onChange={(e) => app.updatePreferences({ quietTimerAlerts: e.target.checked })}
          />
          <span>Play one soft chime when a timer ends (off by default)</span>
        </label>

        {timer.sessions.length > 0 ? (
          <div className="stack-xs">
            <h3>Recent confirmed sessions ({timer.sessions.length})</h3>
            <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
              {timer.sessions.slice(0, 5).map((s) => (
                <li key={s.id} className="card-subtle row-between">
                  <span>
                    <strong>{s.subject || 'General study'}</strong>
                    {s.note ? ` — ${s.note}` : ''}
                  </span>
                  <span className="pill">
                    {s.dateKey} • ~{s.actualElapsedMinutes} min
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* Subjects & small study tasks */}
      <section className="card stack-md" aria-labelledby="study-tasks-heading">
        <h2 id="study-tasks-heading">Subjects & small study tasks</h2>

        <form className="row-wrap" onSubmit={handleAddSubject}>
          <label htmlFor="new-subject" className="sr-only">
            Add a study subject
          </label>
          <input
            id="new-subject"
            type="text"
            className="input"
            style={{ maxWidth: 260 }}
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
            placeholder="Add a subject (e.g., History)"
          />
          <button type="submit" className="btn btn-sm">
            <Plus size={15} aria-hidden="true" />
            <span>Add subject</span>
          </button>
        </form>

        <div className="row-wrap">
          {study.subjects.map((sub) => (
            <span key={sub} className="pill">
              {sub}
            </span>
          ))}
        </div>

        <hr className="divider" />

        <form className="grid-2" onSubmit={handleAddTask}>
          <div className="field">
            <label htmlFor="task-title">Small task</label>
            <input
              id="task-title"
              type="text"
              className="input"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g., Practice a few questions"
            />
          </div>
          <div className="field">
            <label htmlFor="task-subject">Subject</label>
            <select
              id="task-subject"
              className="select"
              value={taskSubject}
              onChange={(e) => setTaskSubject(e.target.value)}
            >
              {study.subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
              <option value="General">General</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="task-due">Optional due date</label>
            <input
              id="task-due"
              type="date"
              className="input"
              value={taskDue}
              onChange={(e) => setTaskDue(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="task-notes">Optional note</label>
            <input
              id="task-notes"
              type="text"
              className="input"
              value={taskNotes}
              onChange={(e) => setTaskNotes(e.target.value)}
              placeholder="One small clue or link in your notebook"
            />
          </div>
          <div>
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={15} aria-hidden="true" />
              <span>Add study task</span>
            </button>
          </div>
        </form>

        {study.tasks.length === 0 ? (
          <div className="empty-state">
            <p>No study tasks yet. Add one small step whenever helpful.</p>
          </div>
        ) : (
          <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
            {study.tasks.map((task) => (
              <li key={task.id} className="card-subtle row-between">
                <label className="checkbox-row" style={{ flex: 1, minWidth: 200 }}>
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => app.toggleStudyTask(task.id)}
                  />
                  <span className="stack-xs" style={{ gap: '0.15rem' }}>
                    <span
                      style={{
                        fontWeight: 580,
                        textDecoration: task.completed ? 'line-through' : 'none',
                      }}
                    >
                      {task.title}
                    </span>
                    <span className="field-hint">
                      {task.subject}
                      {task.dueDate ? ` • Due ${task.dueDate}` : ''}
                      {task.isSample ? ' • Sample' : ''}
                    </span>
                    {task.notes ? <span className="muted">{task.notes}</span> : null}
                  </span>
                </label>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  aria-label={`Delete task ${task.title}`}
                  onClick={() => app.deleteStudyTask(task.id)}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Reading list */}
      <section className="card stack-md" aria-labelledby="reading-list-heading">
        <div className="stack-xs">
          <div className="row">
            <BookOpen size={20} aria-hidden="true" />
            <h2 id="reading-list-heading">Reading list</h2>
          </div>
          <p className="muted">
            Track pages or minutes if you enjoy it — or switch on “Just enjoy without tracking” for
            any book.
          </p>
        </div>

        <form className="grid-2" onSubmit={handleAddBook}>
          <div className="field">
            <label htmlFor="book-title">Book title</label>
            <input
              id="book-title"
              type="text"
              className="input"
              value={bookTitle}
              onChange={(e) => setBookTitle(e.target.value)}
              placeholder="Any book for class or pleasure"
            />
          </div>
          <div className="field">
            <label htmlFor="book-author">Author (optional)</label>
            <input
              id="book-author"
              type="text"
              className="input"
              value={bookAuthor}
              onChange={(e) => setBookAuthor(e.target.value)}
            />
          </div>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={bookUnmeasured}
              onChange={(e) => setBookUnmeasured(e.target.checked)}
            />
            <span>Just enjoy this book without tracking pages or time</span>
          </label>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={15} aria-hidden="true" />
              <span>Add book</span>
            </button>
          </div>
        </form>

        {study.books.length === 0 ? (
          <div className="empty-state">
            <p>No books added yet — feel free to read without logging anything.</p>
          </div>
        ) : (
          <div className="stack-sm">
            {study.books.map((book) => (
              <article key={book.id} className="card-subtle stack-sm">
                <div className="row-between">
                  <div className="stack-xs">
                    <div className="row-wrap">
                      <h3>{book.title}</h3>
                      {book.isSample ? <span className="pill">Sample</span> : null}
                      {book.enjoyingUnmeasured ? (
                        <span className="pill pill-warm">Unmeasured enjoyment</span>
                      ) : null}
                    </div>
                    {book.author ? <span className="muted">{book.author}</span> : null}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => app.deleteBook(book.id)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>

                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={book.enjoyingUnmeasured}
                    onChange={(e) =>
                      app.updateBook(book.id, { enjoyingUnmeasured: e.target.checked })
                    }
                  />
                  <span>Just enjoy without tracking pages or time</span>
                </label>

                {!book.enjoyingUnmeasured ? (
                  <div className="grid-2">
                    <div className="field">
                      <label htmlFor={`pages-${book.id}`}>Pages read (optional)</label>
                      <input
                        id={`pages-${book.id}`}
                        type="number"
                        className="input"
                        min={0}
                        value={book.pagesRead ?? ''}
                        onChange={(e) =>
                          app.updateBook(book.id, {
                            pagesRead: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                      />
                    </div>
                    <div className="field">
                      <label htmlFor={`mins-${book.id}`}>Minutes read (optional)</label>
                      <input
                        id={`mins-${book.id}`}
                        type="number"
                        className="input"
                        min={0}
                        value={book.minutesRead ?? ''}
                        onChange={(e) =>
                          app.updateBook(book.id, {
                            minutesRead: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                      />
                    </div>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
