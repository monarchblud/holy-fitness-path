import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import type { MovementRoutine, MovementRoutineStep } from '../types/models';
import { MOVEMENT_ACTIVITIES } from '../domain/movement';
import { estimateRoutineMinutes, getActivityById } from '../domain/movementRoutines';

interface RoutineBuilderModalProps {
  initialRoutine?: MovementRoutine | null;
  defaultActivityId?: string;
  onSave: (routine: MovementRoutine) => void;
  onClose: () => void;
}

export function RoutineBuilderModal({
  initialRoutine,
  defaultActivityId,
  onSave,
  onClose,
}: RoutineBuilderModalProps) {
  const [title, setTitle] = useState(initialRoutine?.title ?? '');
  const [description, setDescription] = useState(initialRoutine?.description ?? '');
  const [restSeconds, setRestSeconds] = useState(initialRoutine?.restSeconds ?? 20);
  const [difficulty, setDifficulty] = useState<'gentle' | 'beginner' | 'steady'>(
    initialRoutine?.difficulty ?? 'gentle',
  );
  const [steps, setSteps] = useState<MovementRoutineStep[]>(
    initialRoutine?.steps?.length
      ? initialRoutine.steps
      : [
          {
            activityId: defaultActivityId || 'gentle-neck-turns',
            durationSeconds: 45,
            repsHint: '4–5 calm reps',
          },
          {
            activityId: 'rest-recovery',
            durationSeconds: 30,
            repsHint: 'Soft breaths',
          },
        ],
  );
  const [pickerId, setPickerId] = useState(MOVEMENT_ACTIVITIES[0].id);
  const [error, setError] = useState('');

  const addStep = () => {
    setSteps((prev) => [
      ...prev,
      { activityId: pickerId, durationSeconds: 45, repsHint: '' },
    ]);
  };

  const moveStep = (index: number, delta: -1 | 1) => {
    const next = index + delta;
    if (next < 0 || next >= steps.length) return;
    setSteps((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(next, 0, item);
      return copy;
    });
  };

  const updateStep = (index: number, patch: Partial<MovementRoutineStep>) => {
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  const removeStep = (index: number) => {
    setSteps((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Please give your custom routine a short title.');
      return;
    }
    if (steps.length === 0) {
      setError('Add at least one movement or rest step.');
      return;
    }
    const routine: MovementRoutine = {
      id: initialRoutine?.id || `custom-${Date.now().toString(36)}`,
      title: cleanTitle.slice(0, 80),
      description:
        description.trim().slice(0, 200) ||
        'Personal low-rep mobility & recovery sequence saved on this device.',
      targetAreaLabel: 'Custom sequence',
      difficulty,
      restSeconds: Math.max(0, Math.min(180, restSeconds)),
      steps: steps.map((s) => ({
        activityId: s.activityId,
        durationSeconds: Math.max(10, Math.min(300, Math.round(s.durationSeconds) || 45)),
        repsHint: s.repsHint?.trim().slice(0, 60) || undefined,
      })),
      isCustom: true,
      createdAt: initialRoutine?.createdAt ?? new Date().toISOString(),
    };
    onSave(routine);
    onClose();
  };

  const draftMinutes = estimateRoutineMinutes({
    id: 'draft',
    title: title || 'Draft',
    description,
    targetAreaLabel: 'Custom',
    difficulty,
    restSeconds,
    steps,
  });

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="routine-builder-title"
    >
      <div className="modal-panel wide">
        <div className="modal-header">
          <div>
            <h2 id="routine-builder-title">
              {initialRoutine ? 'Edit custom routine' : 'Build a custom routine'}
            </h2>
            <p className="field-hint">Estimated total: ~{draftMinutes} min • Saved locally on device</p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Close routine builder"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body stack-md">

        <div className="grid-2">
          <div className="field">
            <label htmlFor="rb-title">Routine title</label>
            <input
              id="rb-title"
              type="text"
              className="input"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              placeholder="e.g., After-School Mobility Break"
              maxLength={80}
            />
          </div>
          <div className="field">
            <label htmlFor="rb-diff">Comfort level</label>
            <select
              id="rb-diff"
              className="select"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'gentle' | 'beginner' | 'steady')}
            >
              <option value="gentle">Gentle</option>
              <option value="beginner">Beginner</option>
              <option value="steady">Steady</option>
            </select>
          </div>
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="rb-desc">Short description (optional)</label>
            <input
              id="rb-desc"
              type="text"
              className="input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Calm, low-rep focus..."
              maxLength={200}
            />
          </div>
          <div className="field">
            <label htmlFor="rb-rest">Rest between steps ({restSeconds}s)</label>
            <input
              id="rb-rest"
              type="range"
              min={0}
              max={90}
              step={5}
              value={restSeconds}
              onChange={(e) => setRestSeconds(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="stack-xs">
          <label htmlFor="rb-add-picker" className="field-label">Add exercise or rest step</label>
          <div className="row" style={{ gap: '0.45rem', flexWrap: 'wrap' }}>
            <select
              id="rb-add-picker"
              className="select"
              style={{ flex: 1, minWidth: 200 }}
              value={pickerId}
              onChange={(e) => setPickerId(e.target.value)}
            >
              {MOVEMENT_ACTIVITIES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} ({a.difficulty})
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-soft btn-sm" onClick={addStep}>
              <Plus size={15} aria-hidden="true" />
              <span>Add step</span>
            </button>
          </div>
        </div>

        <div className="stack-xs" style={{ maxHeight: 260, overflowY: 'auto' }}>
          {steps.map((step, idx) => {
            const act = getActivityById(step.activityId);
            return (
              <div key={`${step.activityId}-${idx}`} className="card-subtle stack-xs">
                <div className="row-between" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                  <strong>
                    {idx + 1}. {act?.title ?? step.activityId}
                  </strong>
                  <div className="row" style={{ gap: '0.2rem' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={idx === 0}
                      aria-label={`Move ${act?.title ?? 'step'} up`}
                      onClick={() => moveStep(idx, -1)}
                    >
                      <ArrowUp size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={idx === steps.length - 1}
                      aria-label={`Move ${act?.title ?? 'step'} down`}
                      onClick={() => moveStep(idx, 1)}
                    >
                      <ArrowDown size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Remove ${act?.title ?? 'step'}`}
                      onClick={() => removeStep(idx)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor={`rb-dur-${idx}`} style={{ fontSize: '0.78rem' }}>
                      Seconds (10–300)
                    </label>
                    <input
                      id={`rb-dur-${idx}`}
                      type="number"
                      className="input"
                      min={10}
                      max={300}
                      value={step.durationSeconds}
                      onChange={(e) =>
                        updateStep(idx, { durationSeconds: Number(e.target.value) || 45 })
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={`rb-hint-${idx}`} style={{ fontSize: '0.78rem' }}>
                      Gentle cue / reps (optional)
                    </label>
                    <input
                      id={`rb-hint-${idx}`}
                      type="text"
                      className="input"
                      value={step.repsHint ?? ''}
                      onChange={(e) => updateStep(idx, { repsHint: e.target.value })}
                      placeholder="e.g., 5 slow breaths"
                      maxLength={60}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {error ? <p className="field-hint" role="alert" style={{ color: 'var(--caution-ink)' }}>{error}</p> : null}

        <div className="row-wrap" style={{ justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
            Save custom routine
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}
