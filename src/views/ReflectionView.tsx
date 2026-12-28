import { useEffect, useMemo, useState } from 'react';
import { Edit3, Eye, HeartHandshake, Pause, Play, Square, Trash2 } from 'lucide-react';
import type { JournalEntry, LanguageMode, ReflectionPracticeKind } from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { toLocalDateKey } from '../domain/dates';
import { formatTimerDisplay } from '../domain/timer';
import { CURATED_RESOURCES } from '../domain/resources';
import { ResourceCard } from '../components/ResourceCard';
import { VoiceDictationButton } from '../components/VoiceDictationButton';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface ReflectionViewProps {
  app: AppController;
}

const PRACTICE_LABELS: Record<ReflectionPracticeKind, string> = {
  breathing: 'Quiet breathing',
  grounding: 'Eyes-open grounding',
  meditation: 'Quiet stillness / meditation',
  gratitude: 'Gratitude note',
  prayer: 'Prayer / spiritual pause',
  values: 'Values reflection',
  journal: 'Open journal',
};

const DISTRESS_PATTERN =
  /\b(hopeless|hurt myself|self[- ]?harm|end it all|give up on life|suicid|want to die|cannot go on)\b/i;

export function ReflectionView({ app }: ReflectionViewProps) {
  const { state } = app;
  const isOnline = useOnlineStatus();
  const todayKey = toLocalDateKey();
  const languageMode = state.preferences.languageMode;

  const [selectedPractice, setSelectedPractice] = useState<ReflectionPracticeKind>('breathing');
  const [sessionMinutes, setSessionMinutes] = useState(3);
  const [sessionRunning, setSessionRunning] = useState(false);
  const [sessionEndMs, setSessionEndMs] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState(3 * 60 * 1000);

  // Private journal editor
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [moodWord, setMoodWord] = useState('');
  const [entryText, setEntryText] = useState('');
  const [manualSupportOpen, setManualSupportOpen] = useState(false);

  const showSupportBanner = manualSupportOpen || DISTRESS_PATTERN.test(entryText);

  useEffect(() => {
    if (!sessionRunning || sessionEndMs === null) return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, sessionEndMs - Date.now());
      setRemainingMs(rem);
      if (rem === 0) {
        setSessionRunning(false);
        setSessionEndMs(null);
        app.announce('Reflection session finished. Return gently whenever ready.');
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [sessionRunning, sessionEndMs, app]);

  const startSession = () => {
    const ms = remainingMs > 0 && remainingMs < sessionMinutes * 60 * 1000
      ? remainingMs
      : sessionMinutes * 60 * 1000;
    setRemainingMs(ms);
    setSessionEndMs(Date.now() + ms);
    setSessionRunning(true);
    app.announce(`Started optional ${PRACTICE_LABELS[selectedPractice]} timer.`);
  };

  const stopSession = () => {
    setSessionRunning(false);
    setSessionEndMs(null);
    setRemainingMs(sessionMinutes * 60 * 1000);
    app.announce('Reflection timer stopped.');
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryText.trim() && !moodWord.trim()) return;
    app.saveJournalEntry(
      {
        dateKey: todayKey,
        practice: selectedPractice,
        moodWord: moodWord.trim() || undefined,
        text: entryText.trim(),
      },
      editingId,
    );
    setEditingId(undefined);
    setMoodWord('');
    setEntryText('');
  };

  const startEdit = (item: JournalEntry) => {
    setEditingId(item.id);
    setSelectedPractice(item.practice);
    setMoodWord(item.moodWord ?? '');
    setEntryText(item.text);
  };

  const availablePractices: ReflectionPracticeKind[] =
    languageMode === 'personal'
      ? ['breathing', 'grounding', 'meditation', 'gratitude', 'prayer', 'values', 'journal']
      : ['breathing', 'grounding', 'meditation', 'gratitude', 'values', 'journal'];

  const promptHint =
    selectedPractice === 'grounding'
      ? 'Keep your eyes open and gently notice 3 things you can see, 2 sounds you can hear, and the floor under your feet.'
      : selectedPractice === 'prayer'
        ? 'Take a quiet moment in whatever wording or silence feels personally meaningful to you.'
        : selectedPractice === 'gratitude'
          ? 'Name one ordinary thing from today — even a warm drink, a song, or a pause.'
          : selectedPractice === 'values'
            ? 'What small quality (kindness, curiosity, patience, honesty) would you like to carry gently?'
            : languageMode === 'personal'
              ? 'Soft unforced breathing, quiet reflection, or stillness in the way that fits your beliefs and comfort.'
              : 'Inhale gently and exhale slowly without forcing it — stop anytime if it feels uncomfortable.';

  const reflectionResources = useMemo(
    () => CURATED_RESOURCES.filter((r) => r.topic === 'reflection'),
    [],
  );

  return (
    <div className="stack-lg">
      <header className="page-header-row">
        <div className="stack-xs">
          <h1>Reflection & Quiet Practice</h1>
          <p className="page-subtitle">
            Optional pauses, grounding, gratitude, values, or prayer. Never assumes a religion,
            promises medical results, or requires sharing feelings for XP.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setManualSupportOpen((v) => !v)}
        >
          <HeartHandshake size={16} aria-hidden="true" />
          <span>I need extra support</span>
        </button>
      </header>

      {/* Non-diagnostic supportive distress message */}
      {showSupportBanner ? (
        <section className="card-warm stack-xs" role="status">
          <div className="row">
            <HeartHandshake size={20} aria-hidden="true" />
            <h3>You do not have to carry heavy feelings alone</h3>
          </div>
          <p>
            If things feel overwhelming or painful right now, please consider reaching out to a
            trusted adult, family member, school counselor, doctor, or local support line. Daily
            Path cannot diagnose mental health conditions or replace real human care.
          </p>
          <p className="field-hint">
            Even if you are offline, you can pause this app, step near someone you trust, and ask
            to talk.
          </p>
        </section>
      ) : null}

      {/* Language mode & practice selector */}
      <section className="card stack-md" aria-labelledby="reflect-lang-heading">
        <div className="row-between">
          <div className="stack-xs">
            <h2 id="reflect-lang-heading">Optional gentle session</h2>
            <span className="muted">Choose whichever wording feels most comfortable.</span>
          </div>
          <div className="row-wrap" role="group" aria-label="Language style">
            {(['secular', 'personal'] as LanguageMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                className={`chip-btn ${languageMode === mode ? 'active' : ''}`}
                aria-pressed={languageMode === mode}
                onClick={() => {
                  app.updatePreferences({ languageMode: mode });
                  if (mode === 'secular' && selectedPractice === 'prayer') {
                    setSelectedPractice('breathing');
                  }
                }}
              >
                {mode === 'secular' ? 'Secular language' : 'Personally meaningful'}
              </button>
            ))}
          </div>
        </div>

        <div className="row-wrap" role="group" aria-label="Practice choice">
          {availablePractices.map((practice) => (
            <button
              key={practice}
              type="button"
              className={`chip-btn ${selectedPractice === practice ? 'active' : ''}`}
              aria-pressed={selectedPractice === practice}
              onClick={() => {
                setSelectedPractice(practice);
                stopSession();
              }}
            >
              {PRACTICE_LABELS[practice]}
            </button>
          ))}
        </div>

        <div className="card-subtle stack-sm" style={{ textAlign: 'center' }}>
          <div
            className={`breathing-ring ${sessionRunning && selectedPractice === 'breathing' ? 'active' : ''}`}
            aria-hidden="true"
          >
            <strong style={{ fontSize: '1.35rem', fontVariantNumeric: 'tabular-nums' }}>
              {formatTimerDisplay(remainingMs)}
            </strong>
            <span className="field-hint">
              {sessionRunning ? 'Unforced pace' : PRACTICE_LABELS[selectedPractice]}
            </span>
          </div>

          <p style={{ maxWidth: '58ch', margin: '0 auto' }}>{promptHint}</p>

          <p className="field-hint row" style={{ justifyContent: 'center', gap: '0.35rem' }}>
            <Eye size={14} aria-hidden="true" />
            <span>Eyes-open grounding is always welcome. Stop anytime if a practice feels uneasy.</span>
          </p>

          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            {[1, 2, 3, 5, 10].map((mins) => (
              <button
                key={mins}
                type="button"
                className={`chip-btn ${sessionMinutes === mins ? 'active' : ''}`}
                aria-pressed={sessionMinutes === mins}
                onClick={() => {
                  setSessionMinutes(mins);
                  setSessionRunning(false);
                  setSessionEndMs(null);
                  setRemainingMs(mins * 60 * 1000);
                }}
              >
                {mins} min
              </button>
            ))}
          </div>

          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            {!sessionRunning ? (
              <button type="button" className="btn btn-primary" onClick={startSession}>
                <Play size={16} aria-hidden="true" />
                <span>Start optional session</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  if (sessionEndMs) {
                    setRemainingMs(Math.max(0, sessionEndMs - Date.now()));
                  }
                  setSessionEndMs(null);
                  setSessionRunning(false);
                }}
              >
                <Pause size={16} aria-hidden="true" />
                <span>Pause</span>
              </button>
            )}
            <button type="button" className="btn btn-soft" onClick={stopSession}>
              <Square size={15} aria-hidden="true" />
              <span>Stop</span>
            </button>
          </div>
        </div>
      </section>

      {/* Private journal */}
      <section className="card stack-md" aria-labelledby="journal-heading">
        <div className="stack-xs">
          <h2 id="journal-heading">
            {editingId ? 'Edit private reflection' : 'Private journal (optional)'}
          </h2>
          <p className="muted">
            Write a sentence, a single mood word, or nothing at all. Entries stay only on this
            device and are never sent anywhere or required for rewards.
          </p>
        </div>

        <form className="stack-md" onSubmit={handleSaveEntry}>
          <div className="field" style={{ maxWidth: 320 }}>
            <label htmlFor="journal-mood">Simple mood word (optional)</label>
            <input
              id="journal-mood"
              type="text"
              className="input"
              value={moodWord}
              onChange={(e) => setMoodWord(e.target.value)}
              placeholder="e.g., calm, tired, curious, steady"
              maxLength={40}
            />
          </div>
          <div className="field">
            <label htmlFor="journal-text">Reflection (optional)</label>
            <textarea
              id="journal-text"
              className="textarea"
              value={entryText}
              onChange={(e) => setEntryText(e.target.value)}
              placeholder="Write whatever feels helpful — or leave blank."
              maxLength={2500}
            />
            <VoiceDictationButton
              app={app}
              onTranscript={(spoken) =>
                setEntryText((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken))
              }
            />
          </div>
          <div className="row-wrap">
            <button type="submit" className="btn btn-primary btn-sm">
              {editingId ? 'Save changes' : 'Save privately'}
            </button>
            {editingId ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setEditingId(undefined);
                  setMoodWord('');
                  setEntryText('');
                }}
              >
                Cancel edit
              </button>
            ) : null}
          </div>
        </form>

        {state.reflections.length > 0 ? (
          <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
            {state.reflections.map((entry) => (
              <li key={entry.id} className="card-subtle stack-xs">
                <div className="row-between">
                  <div className="row-wrap">
                    <strong>{entry.dateKey}</strong>
                    <span className="pill">{PRACTICE_LABELS[entry.practice]}</span>
                    {entry.moodWord ? <span className="pill pill-accent">{entry.moodWord}</span> : null}
                  </div>
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => startEdit(entry)}
                    >
                      <Edit3 size={14} aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => app.deleteJournalEntry(entry.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
                {entry.text ? <p style={{ whiteSpace: 'pre-wrap' }}>{entry.text}</p> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="stack-sm">
        <h2>Trusted breathing & mindfulness resources</h2>
        <div className="grid-2">
          {reflectionResources.map((r) => (
            <ResourceCard key={r.id} resource={r} isOnline={isOnline} />
          ))}
        </div>
      </section>
    </div>
  );
}
