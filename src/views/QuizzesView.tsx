import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  HelpCircle,
  Mic,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  QuizDifficulty,
  QuizQuestion,
  QuizSessionAnswer,
  QuizTopic,
} from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { toLocalDateKey } from '../domain/dates';
import {
  QUIZ_DIFFICULTY_LABELS,
  QUIZ_TOPIC_META,
  selectQuizQuestions,
} from '../domain/quizzes';

interface QuizzesViewProps {
  app: AppController;
  initialTopic?: QuizTopic;
  onOpenRose: () => void;
}

const TOPICS: QuizTopic[] = ['school', 'general', 'vocabulary', 'reading', 'logic', 'manhwa'];
const DIFFICULTIES: QuizDifficulty[] = ['gentle', 'steady', 'challenge'];

export function QuizzesView({ app, initialTopic, onOpenRose }: QuizzesViewProps) {
  const { state } = app;
  const [topic, setTopic] = useState<QuizTopic>(initialTopic ?? 'school');
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('gentle');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [answers, setAnswers] = useState<QuizSessionAnswer[]>([]);
  const [finished, setFinished] = useState(false);
  const [lastXpAwarded, setLastXpAwarded] = useState(0);

  useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
    }
  }, [initialTopic]);

  const startQuiz = (chosenTopic = topic, chosenDifficulty = difficulty) => {
    const picked = selectQuizQuestions(chosenTopic, chosenDifficulty, 4);
    setTopic(chosenTopic);
    setDifficulty(chosenDifficulty);
    setQuestions(picked);
    setCurrentIndex(0);
    setSelectedChoice(null);
    setAnswers([]);
    setFinished(false);
    setLastXpAwarded(0);
  };

  const activeQuestion = questions[currentIndex];
  const missedAnswers = answers.filter((a) => !a.isCorrect);

  const handleChoose = (idx: number) => {
    if (!activeQuestion || selectedChoice !== null) return;
    setSelectedChoice(idx);
    const isCorrect = idx === activeQuestion.correctIndex;
    setAnswers((prev) => [
      ...prev,
      {
        questionId: activeQuestion.id,
        prompt: activeQuestion.prompt,
        choices: activeQuestion.choices,
        selectedIndex: idx,
        correctIndex: activeQuestion.correctIndex,
        isCorrect,
        explanation: activeQuestion.explanation,
        sourceNote: activeQuestion.sourceNote,
      },
    ]);
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedChoice(null);
      return;
    }
    const score = answers.filter((a) => a.isCorrect).length;
    const awarded = app.recordQuizSession({
      topic,
      difficulty,
      dateKey: toLocalDateKey(),
      score,
      total: questions.length,
      answers,
      source: 'curated',
    });
    setLastXpAwarded(awarded);
    setFinished(true);
  };

  return (
    <div className="stack-lg">
      <header className="page-header-row">
        <div className="stack-xs">
          <h1>Interactive Practice Quizzes</h1>
          <p className="page-subtitle">
            Short, encouraging practice sessions with explanations, missed-answer review, and modest
            optional XP shared inside your 30 XP daily cap.
          </p>
        </div>
        <button type="button" className="btn btn-sm" onClick={onOpenRose}>
          <Mic size={15} aria-hidden="true" />
          <span>Ask Rose for a quiz</span>
        </button>
      </header>

      {/* Active Quiz Runner */}
      {questions.length > 0 && !finished && activeQuestion ? (
        <section className="card card-glow stack-md" aria-labelledby="quiz-q-heading">
          <div className="row-between">
            <div className="row-wrap">
              <span className="pill pill-accent">{QUIZ_TOPIC_META[topic].label}</span>
              <span className="pill">{QUIZ_DIFFICULTY_LABELS[difficulty]}</span>
            </div>
            <span className="muted">
              Question {currentIndex + 1} of {questions.length}
            </span>
          </div>

          <div
            className="progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={currentIndex + (selectedChoice !== null ? 1 : 0)}
          >
            <div
              className="progress-fill"
              style={{
                width: `${Math.round(((currentIndex + (selectedChoice !== null ? 1 : 0)) / questions.length) * 100)}%`,
              }}
            />
          </div>

          {activeQuestion.passage ? (
            <div className="card-subtle">
              <p style={{ fontStyle: 'italic', color: 'var(--text)' }}>“{activeQuestion.passage}”</p>
            </div>
          ) : null}

          <h2 id="quiz-q-heading" style={{ fontSize: '1.16rem', lineHeight: 1.4 }}>
            {activeQuestion.prompt}
          </h2>

          <div className="stack-xs" role="group" aria-label="Answer choices">
            {activeQuestion.choices.map((choice, idx) => {
              const isSelected = selectedChoice === idx;
              const isCorrect = idx === activeQuestion.correctIndex;
              let variant = '';
              if (selectedChoice !== null) {
                if (isCorrect) variant = 'btn-primary';
                else if (isSelected) variant = 'btn-caution';
              }
              return (
                <button
                  key={`${activeQuestion.id}-${idx}`}
                  type="button"
                  className={`btn btn-wrap ${variant}`}
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  disabled={selectedChoice !== null}
                  onClick={() => handleChoose(idx)}
                >
                  <strong style={{ minWidth: 20 }}>{String.fromCharCode(65 + idx)}.</strong>
                  <span>{choice}</span>
                </button>
              );
            })}
          </div>

          {selectedChoice !== null ? (
            <div
              className={
                selectedChoice === activeQuestion.correctIndex ? 'card-info stack-xs' : 'card-warm stack-xs'
              }
              role="status"
            >
              <div className="row">
                {selectedChoice === activeQuestion.correctIndex ? (
                  <CheckCircle2 size={18} aria-hidden="true" />
                ) : (
                  <HelpCircle size={18} aria-hidden="true" />
                )}
                <strong>
                  {selectedChoice === activeQuestion.correctIndex
                    ? 'Nice thinking — that is right.'
                    : `Good try — the answer is ${String.fromCharCode(65 + activeQuestion.correctIndex)}.`}
                </strong>
              </div>
              <p>{activeQuestion.explanation}</p>
              <span className="field-hint">
                Verification note: {activeQuestion.sourceNote}
                {activeQuestion.uncertain ? ' (Please double-check translation/edition details.)' : ''}
              </span>
            </div>
          ) : null}

          <div className="row-between">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setQuestions([])}
            >
              Exit quiz
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={selectedChoice === null}
              onClick={handleNext}
            >
              <span>
                {currentIndex + 1 < questions.length ? 'Next question' : 'Finish & review'}
              </span>
            </button>
          </div>
        </section>
      ) : finished ? (
        /* Summary & Missed-Answer Review */
        <section className="card stack-md" aria-labelledby="quiz-summary-heading">
          <div className="row-between">
            <div className="stack-xs">
              <h2 id="quiz-summary-heading">
                Session complete: {answers.filter((a) => a.isCorrect).length} / {questions.length}
              </h2>
              <p className="muted">
                Every attempt builds familiarity — scores never lower your rank or create penalties.
              </p>
            </div>
            {state.preferences.showXpAndLevels && lastXpAwarded > 0 ? (
              <span className="pill pill-accent">+{lastXpAwarded} XP</span>
            ) : null}
          </div>

          {missedAnswers.length > 0 ? (
            <div className="stack-sm">
              <h3>Review missed answers ({missedAnswers.length})</h3>
              {missedAnswers.map((miss) => (
                <div key={miss.questionId} className="card-subtle stack-xs">
                  <div className="row" style={{ alignItems: 'flex-start' }}>
                    <XCircle size={16} aria-hidden="true" style={{ color: 'var(--caution-ink)', marginTop: 3 }} />
                    <strong>{miss.prompt}</strong>
                  </div>
                  <p className="field-hint">
                    Your choice: <strong>{miss.choices[miss.selectedIndex]}</strong> • Correct:{' '}
                    <strong>{miss.choices[miss.correctIndex]}</strong>
                  </p>
                  <p>{miss.explanation}</p>
                  <span className="field-hint">Note: {miss.sourceNote}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="card-info">
              <p>Clean sweep! You answered every question in this set clearly.</p>
            </div>
          )}

          <div className="row-wrap">
            <button type="button" className="btn btn-primary" onClick={() => startQuiz(topic, difficulty)}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>Try again</span>
            </button>
            <button type="button" className="btn" onClick={() => setQuestions([])}>
              Choose another topic
            </button>
          </div>
        </section>
      ) : (
        /* Topic Selector */
        <>
          <section className="card stack-md" aria-labelledby="quiz-setup-heading">
            <div className="row-between">
              <h2 id="quiz-setup-heading">Pick a topic & difficulty</h2>
              <div className="row" style={{ gap: '0.45rem' }}>
                <label htmlFor="quiz-diff" className="field-hint">Difficulty:</label>
                <select
                  id="quiz-diff"
                  className="select"
                  style={{ width: 'auto', minHeight: 38 }}
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as QuizDifficulty)}
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {QUIZ_DIFFICULTY_LABELS[d]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid-auto">
              {TOPICS.map((t) => {
                const meta = QUIZ_TOPIC_META[t];
                const selected = topic === t;
                return (
                  <button
                    key={t}
                    type="button"
                    className="card-subtle stack-xs"
                    aria-pressed={selected}
                    onClick={() => setTopic(t)}
                    style={{
                      textAlign: 'left',
                      borderColor: selected ? 'var(--accent)' : undefined,
                      borderWidth: selected ? 2 : 1,
                    }}
                  >
                    <div className="row">
                      {t === 'reading' ? (
                        <BookOpen size={17} aria-hidden="true" style={{ color: 'var(--gold)' }} />
                      ) : (
                        <Compass size={17} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
                      )}
                      <strong>{meta.label}</strong>
                    </div>
                    <p className="field-hint">{meta.description}</p>
                  </button>
                );
              })}
            </div>

            <div className="row-wrap">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => startQuiz(topic, difficulty)}
              >
                Start 4-question {QUIZ_TOPIC_META[topic].short} quiz
              </button>
              <span className="field-hint">
                All curated answers include explanations and reference notes. Alternate manhwa titles
                vary by translation.
              </span>
            </div>
          </section>

          {/* Quiz History */}
          {state.quizzes.sessions.length > 0 ? (
            <section className="card stack-sm" aria-labelledby="quiz-history-heading">
              <div className="row-between">
                <h2 id="quiz-history-heading">Recent quiz practice ({state.quizzes.sessions.length})</h2>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={app.clearQuizHistory}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  <span>Clear history</span>
                </button>
              </div>
              <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
                {state.quizzes.sessions.slice(0, 6).map((s) => (
                  <li key={s.id} className="row-between">
                    <span>
                      <strong>{QUIZ_TOPIC_META[s.topic].short}</strong> • {s.difficulty} • {s.dateKey}
                    </span>
                    <span className="pill">
                      {s.score}/{s.total}
                      {s.xpAwarded > 0 && state.preferences.showXpAndLevels ? ` • +${s.xpAwarded} XP` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
