import { useState } from 'react';
import {
  CalendarClock,
  Check,
  Clock,
  Edit3,
  Pause,
  Play,
  SkipForward,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { CompletionEvent, Quest } from '../types/models';
import {
  QUEST_CATEGORY_LABELS,
  QUEST_DIFFICULTY_LABELS,
  QUEST_RECURRENCE_LABELS,
  TIME_SLOT_LABELS,
} from '../domain/quests';
import { LEVELING_CONFIG } from '../domain/leveling';

interface QuestCardProps {
  quest: Quest;
  dateKey: string;
  completion?: CompletionEvent;
  showXpAndLevels: boolean;
  onComplete: (questId: string, dateKey: string, note?: string) => void;
  onUndo: (questId: string, dateKey: string) => void;
  onSkip: (questId: string, dateKey: string) => void;
  onReschedule: (questId: string, fromDateKey: string, toDateKey: string) => void;
  onEdit: (quest: Quest) => void;
  onTogglePause?: (questId: string) => void;
  onDelete?: (questId: string) => void;
  compact?: boolean;
}

export function QuestCard({
  quest,
  dateKey,
  completion,
  showXpAndLevels,
  onComplete,
  onUndo,
  onSkip,
  onReschedule,
  onEdit,
  onTogglePause,
  onDelete,
  compact = false,
}: QuestCardProps) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [moveOpen, setMoveOpen] = useState(false);
  const [moveDate, setMoveDate] = useState(dateKey);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isCompleted = Boolean(completion);
  const isPaused = quest.status === 'paused';

  return (
    <article
      className={`quest-card ${isCompleted ? 'completed' : ''} ${isPaused ? 'paused' : ''}`}
      aria-label={quest.title}
    >
      <div className="row-between" style={{ alignItems: 'flex-start' }}>
        <div className="stack-xs" style={{ flex: 1, minWidth: 200 }}>
          <div className="row-wrap">
            <span className={`pill ${isCompleted ? 'pill-accent' : ''}`}>
              {QUEST_CATEGORY_LABELS[quest.category]}
            </span>
            <span className="pill">{QUEST_DIFFICULTY_LABELS[quest.difficulty]}</span>
            {quest.durationMinutes ? (
              <span className="pill">
                <Clock size={13} aria-hidden="true" />
                <span>{quest.durationMinutes} min</span>
              </span>
            ) : null}
            {quest.isRestOption ? <span className="pill pill-warm">Rest choice</span> : null}
            {quest.isSample ? <span className="pill">Sample</span> : null}
            {isPaused ? <span className="pill pill-warm">Paused</span> : null}
          </div>
          <h3>{quest.title}</h3>
          {quest.description ? <p>{quest.description}</p> : null}
          {!compact ? (
            <p className="field-hint">
              {QUEST_RECURRENCE_LABELS[quest.recurrence]} • {TIME_SLOT_LABELS[quest.timeSlot ?? 'anytime']}
              {showXpAndLevels ? ` • +${LEVELING_CONFIG.xpPerUniqueQuest} XP (daily cap ${LEVELING_CONFIG.dailyXpCap})` : ''}
            </p>
          ) : null}
          {completion?.note ? (
            <p className="field-hint">
              <strong>Note:</strong> {completion.note}
            </p>
          ) : null}
        </div>
      </div>

      {/* Inline optional completion note */}
      {noteOpen && !isCompleted ? (
        <div className="card-subtle stack-xs">
          <label htmlFor={`note-${quest.id}`} className="field-label">
            Optional note (stays on this device)
          </label>
          <input
            id={`note-${quest.id}`}
            type="text"
            className="input"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="How did it feel, or leave blank"
            maxLength={300}
          />
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                onComplete(quest.id, dateKey, noteDraft);
                setNoteOpen(false);
                setNoteDraft('');
              }}
            >
              <Check size={15} aria-hidden="true" />
              <span>Save completion</span>
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setNoteOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {/* Inline reschedule picker */}
      {moveOpen ? (
        <div className="card-subtle stack-xs">
          <label htmlFor={`move-${quest.id}`} className="field-label">
            Move this occurrence to another date
          </label>
          <div className="row-wrap">
            <input
              id={`move-${quest.id}`}
              type="date"
              className="input"
              style={{ maxWidth: 200 }}
              value={moveDate}
              onChange={(e) => setMoveDate(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                if (moveDate) onReschedule(quest.id, dateKey, moveDate);
                setMoveOpen(false);
              }}
            >
              Move
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setMoveOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {/* Inline delete confirmation */}
      {confirmDelete && onDelete ? (
        <div className="card-caution stack-xs">
          <p>Remove “{quest.title}” from your quest library?</p>
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-caution btn-sm"
              onClick={() => {
                onDelete(quest.id);
                setConfirmDelete(false);
              }}
            >
              <Trash2 size={15} aria-hidden="true" />
              <span>Yes, delete</span>
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setConfirmDelete(false)}>
              Keep
            </button>
          </div>
        </div>
      ) : null}

      {/* Actions */}
      <div className="row-wrap">
        {isCompleted ? (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onUndo(quest.id, dateKey)}
          >
            <Undo2 size={15} aria-hidden="true" />
            <span>
              Undo{showXpAndLevels && completion?.xpAwarded ? ` (-${completion.xpAwarded} XP)` : ''}
            </span>
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={isPaused}
              onClick={() => onComplete(quest.id, dateKey)}
            >
              <Check size={15} aria-hidden="true" />
              <span>Complete</span>
            </button>
            {!compact ? (
              <button
                type="button"
                className="btn btn-sm"
                disabled={isPaused}
                onClick={() => setNoteOpen((v) => !v)}
              >
                <span>Complete with note</span>
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onSkip(quest.id, dateKey)}
            >
              <SkipForward size={15} aria-hidden="true" />
              <span>Skip today</span>
            </button>
          </>
        )}

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            setMoveDate(dateKey);
            setMoveOpen((v) => !v);
          }}
        >
          <CalendarClock size={15} aria-hidden="true" />
          <span>Reschedule</span>
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onEdit(quest)}
        >
          <Edit3 size={15} aria-hidden="true" />
          <span>Edit</span>
        </button>

        {onTogglePause ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onTogglePause(quest.id)}
          >
            {isPaused ? (
              <>
                <Play size={15} aria-hidden="true" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause size={15} aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>
        ) : null}

        {onDelete ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setConfirmDelete((v) => !v)}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>Delete</span>
          </button>
        ) : null}
      </div>
    </article>
  );
}
