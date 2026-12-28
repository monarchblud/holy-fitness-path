import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import type {
  Quest,
  QuestCategory,
  QuestDifficulty,
  QuestRecurrence,
  TimeSlot,
} from '../types/models';
import { toLocalDateKey } from '../domain/dates';
import {
  QUEST_CATEGORY_LABELS,
  QUEST_DIFFICULTY_LABELS,
  QUEST_RECURRENCE_LABELS,
  TIME_SLOT_LABELS,
  type QuestInput,
} from '../domain/quests';
import { Modal } from './Modal';

interface QuestFormModalProps {
  open: boolean;
  editingQuest?: Quest | null;
  defaultDateKey?: string;
  onClose: () => void;
  onSave: (input: QuestInput, existingId?: string) => void;
}

export function QuestFormModal({
  open,
  editingQuest,
  defaultDateKey,
  onClose,
  onSave,
}: QuestFormModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<QuestCategory>('learning');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState<string>('15');
  const [difficulty, setDifficulty] = useState<QuestDifficulty>('gentle');
  const [recurrence, setRecurrence] = useState<QuestRecurrence>('daily');
  const [scheduledDate, setScheduledDate] = useState(defaultDateKey ?? toLocalDateKey());
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('anytime');
  const [isRestOption, setIsRestOption] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingQuest) {
      setTitle(editingQuest.title);
      setCategory(editingQuest.category);
      setDescription(editingQuest.description);
      setDurationMinutes(editingQuest.durationMinutes ? String(editingQuest.durationMinutes) : '');
      setDifficulty(editingQuest.difficulty);
      setRecurrence(editingQuest.recurrence);
      setScheduledDate(editingQuest.scheduledDate);
      setTimeSlot(editingQuest.timeSlot ?? 'anytime');
      setIsRestOption(Boolean(editingQuest.isRestOption));
    } else {
      setTitle('');
      setCategory('learning');
      setDescription('');
      setDurationMinutes('15');
      setDifficulty('gentle');
      setRecurrence('daily');
      setScheduledDate(defaultDateKey ?? toLocalDateKey());
      setTimeSlot('anytime');
      setIsRestOption(false);
    }
    setError('');
  }, [open, editingQuest, defaultDateKey]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError('Please give your quest a short title.');
      return;
    }
    const parsedDuration = durationMinutes.trim() ? Number(durationMinutes) : undefined;
    if (
      parsedDuration !== undefined &&
      (!Number.isFinite(parsedDuration) || parsedDuration <= 0 || parsedDuration > 240)
    ) {
      setError('Duration should be blank or between 1 and 240 minutes.');
      return;
    }

    onSave(
      {
        title: title.trim(),
        category,
        description: description.trim(),
        durationMinutes: parsedDuration,
        difficulty,
        recurrence,
        scheduledDate,
        timeSlot,
        isRestOption,
      },
      editingQuest?.id,
    );
    onClose();
  };

  const formId = 'quest-form-modal';

  return (
    <Modal
      open={open}
      title={editingQuest ? 'Edit quest' : 'Create a personal quest'}
      description="Keep quests gentle and realistic. Rest and hobbies count equally."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={formId} className="btn btn-primary">
            <Save size={16} aria-hidden="true" />
            <span>{editingQuest ? 'Save changes' : 'Create quest'}</span>
          </button>
        </>
      }
    >
      <form id={formId} className="stack-md" onSubmit={handleSubmit}>
        {error ? (
          <div className="card-caution" role="alert">
            <p>{error}</p>
          </div>
        ) : null}

        <div className="field">
          <label htmlFor="qf-title">Title</label>
          <input
            id="qf-title"
            type="text"
            className="input"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError('');
            }}
            placeholder="e.g., Sketch for 15 minutes"
            maxLength={120}
            required
          />
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="qf-category">Category</label>
            <select
              id="qf-category"
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value as QuestCategory)}
            >
              {(Object.keys(QUEST_CATEGORY_LABELS) as QuestCategory[]).map((key) => (
                <option key={key} value={key}>
                  {QUEST_CATEGORY_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="qf-difficulty">Your chosen effort level</label>
            <select
              id="qf-difficulty"
              className="select"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as QuestDifficulty)}
            >
              {(Object.keys(QUEST_DIFFICULTY_LABELS) as QuestDifficulty[]).map((key) => (
                <option key={key} value={key}>
                  {QUEST_DIFFICULTY_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="qf-desc">Short description (optional)</label>
          <textarea
            id="qf-desc"
            className="textarea"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe a small, comfortable step. Avoid appearance or weight goals."
            maxLength={500}
          />
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="qf-duration">Optional duration (minutes)</label>
            <input
              id="qf-duration"
              type="number"
              className="input"
              min={1}
              max={240}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              placeholder="Leave blank if open-ended"
            />
          </div>
          <div className="field">
            <label htmlFor="qf-recurrence">Recurrence</label>
            <select
              id="qf-recurrence"
              className="select"
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as QuestRecurrence)}
            >
              {(Object.keys(QUEST_RECURRENCE_LABELS) as QuestRecurrence[]).map((key) => (
                <option key={key} value={key}>
                  {QUEST_RECURRENCE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="qf-date">Start / scheduled date</label>
            <input
              id="qf-date"
              type="date"
              className="input"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="qf-slot">Flexible time of day</label>
            <select
              id="qf-slot"
              className="select"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value as TimeSlot)}
            >
              {(Object.keys(TIME_SLOT_LABELS) as TimeSlot[]).map((key) => (
                <option key={key} value={key}>
                  {TIME_SLOT_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={isRestOption}
            onChange={(e) => setIsRestOption(e.target.checked)}
          />
          <span>Mark as a rest or recharge choice (counts equally with every other quest)</span>
        </label>
      </form>
    </Modal>
  );
}
