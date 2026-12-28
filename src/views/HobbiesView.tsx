import { useEffect, useState } from 'react';
import { Check, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { HobbyItem, HobbyKind } from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { formatTimerDisplay } from '../domain/timer';

interface HobbiesViewProps {
  app: AppController;
}

const HOBBY_KIND_LABELS: Record<HobbyKind, string> = {
  manhwa: 'Manhwa',
  comics: 'Comics',
  games: 'Games',
  music: 'Music',
  reading: 'Reading',
  creative: 'Creative',
  other: 'Other',
};

export function HobbiesView({ app }: HobbiesViewProps) {
  const { state } = app;
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<HobbyKind>('manhwa');
  const [chapter, setChapter] = useState('');
  const [notes, setNotes] = useState('');

  // Optional flexible leisure timer (local view only, never tied to XP)
  const [leisureMinutes, setLeisureMinutes] = useState(20);
  const [leisureEndMs, setLeisureEndMs] = useState<number | null>(null);
  const [leisureRemainingMs, setLeisureRemainingMs] = useState(20 * 60 * 1000);
  const [leisureRunning, setLeisureRunning] = useState(false);

  useEffect(() => {
    if (!leisureRunning || leisureEndMs === null) return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, leisureEndMs - Date.now());
      setLeisureRemainingMs(rem);
      if (rem === 0) {
        setLeisureRunning(false);
        setLeisureEndMs(null);
        app.announce('Optional leisure timer ended.');
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [leisureRunning, leisureEndMs, app]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    app.addHobby({
      title: title.trim(),
      kind,
      currentChapter: chapter.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    setTitle('');
    setChapter('');
    setNotes('');
  };

  return (
    <div className="stack-lg">
      <header className="page-header">
        <h1>Manhwa & Recreation</h1>
        <p className="page-subtitle">
          A cozy manual shelf for manhwa, comics, games, music, and hobbies. Leisure is valid even
          when no study or exercise quest has been completed today.
        </p>
      </header>

      <div className="card-warm">
        <p>
          All entries are manual and private to this device — Daily Path does not scrape websites or
          host copyrighted chapters.
        </p>
      </div>

      {/* Add hobby */}
      <section className="card stack-md" aria-labelledby="add-hobby-heading">
        <h2 id="add-hobby-heading">Add a title or hobby</h2>
        <form className="grid-2" onSubmit={handleAdd}>
          <div className="field">
            <label htmlFor="hobby-title">Title</label>
            <input
              id="hobby-title"
              type="text"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Solo Leveling, Cozy playlist, Watercolor"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="hobby-kind">Category</label>
            <select
              id="hobby-kind"
              className="select"
              value={kind}
              onChange={(e) => setKind(e.target.value as HobbyKind)}
            >
              {(Object.keys(HOBBY_KIND_LABELS) as HobbyKind[]).map((key) => (
                <option key={key} value={key}>
                  {HOBBY_KIND_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="hobby-chapter">Current chapter / progress (optional)</label>
            <input
              id="hobby-chapter"
              type="text"
              className="input"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              placeholder="e.g., Chapter 42 or Episode 3"
            />
          </div>
          <div className="field">
            <label htmlFor="hobby-notes">Optional notes</label>
            <input
              id="hobby-notes"
              type="text"
              className="input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What you like about it"
            />
          </div>
          <div>
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={15} aria-hidden="true" />
              <span>Add to shelf</span>
            </button>
          </div>
        </form>
      </section>

      {/* Hobby shelf */}
      <section className="stack-sm" aria-labelledby="shelf-heading">
        <h2 id="shelf-heading">Your shelf ({state.hobbies.length})</h2>
        {state.hobbies.length === 0 ? (
          <div className="empty-state">
            <p>Your recreation shelf is empty — add anything you enjoy unwinding with.</p>
          </div>
        ) : (
          <div className="grid-2">
            {state.hobbies.map((item: HobbyItem) => (
              <article key={item.id} className="card stack-sm">
                <div className="row-between">
                  <div className="row-wrap">
                    <span className="pill pill-accent">{HOBBY_KIND_LABELS[item.kind]}</span>
                    {item.isSample ? <span className="pill">Sample</span> : null}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    aria-label={`Remove ${item.title}`}
                    onClick={() => app.deleteHobby(item.id)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>

                <h3>{item.title}</h3>
                {item.notes ? <p className="muted">{item.notes}</p> : null}

                <div className="field">
                  <label htmlFor={`ch-${item.id}`}>Current chapter / spot (optional)</label>
                  <input
                    id={`ch-${item.id}`}
                    type="text"
                    className="input"
                    value={item.currentChapter ?? ''}
                    onChange={(e) =>
                      app.updateHobby(item.id, { currentChapter: e.target.value })
                    }
                    placeholder="Optional"
                  />
                </div>

                <div className="row-between">
                  <span className="field-hint">
                    Sessions enjoyed: {item.sessionsCount}
                    {item.lastSessionDate ? ` • Last ${item.lastSessionDate}` : ''}
                  </span>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => app.logHobbySession(item.id)}
                  >
                    <Check size={15} aria-hidden="true" />
                    <span>Mark session complete</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Optional flexible leisure timer */}
      <section className="card stack-sm" aria-labelledby="leisure-timer-heading">
        <div className="row-between">
          <h2 id="leisure-timer-heading">Optional leisure timer</h2>
          <span className="muted">Purely optional — great for winding down gently.</span>
        </div>
        <div className="row-wrap" style={{ alignItems: 'flex-end' }}>
          <div className="field" style={{ maxWidth: 160 }}>
            <label htmlFor="leisure-min">Minutes</label>
            <input
              id="leisure-min"
              type="number"
              className="input"
              min={5}
              max={120}
              value={leisureMinutes}
              onChange={(e) => {
                const mins = Math.max(5, Math.min(120, Number(e.target.value) || 20));
                setLeisureMinutes(mins);
                if (!leisureRunning) {
                  setLeisureRemainingMs(mins * 60 * 1000);
                }
              }}
            />
          </div>
          <div className="timer-clock" style={{ fontSize: '2rem', padding: '0 0.75rem' }}>
            {formatTimerDisplay(leisureRemainingMs)}
          </div>
          {!leisureRunning ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                const baseMs = leisureRemainingMs > 0 ? leisureRemainingMs : leisureMinutes * 60 * 1000;
                setLeisureEndMs(Date.now() + baseMs);
                setLeisureRunning(true);
              }}
            >
              <Play size={15} aria-hidden="true" />
              <span>Start</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                if (leisureEndMs) {
                  setLeisureRemainingMs(Math.max(0, leisureEndMs - Date.now()));
                }
                setLeisureEndMs(null);
                setLeisureRunning(false);
              }}
            >
              <Pause size={15} aria-hidden="true" />
              <span>Pause</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setLeisureRunning(false);
              setLeisureEndMs(null);
              setLeisureRemainingMs(leisureMinutes * 60 * 1000);
            }}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </section>
    </div>
  );
}
