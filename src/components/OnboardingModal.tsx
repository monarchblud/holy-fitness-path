import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Leaf } from 'lucide-react';
import type { DairyPreference, PosturePreference, UserPreferences } from '../types/models';
import { Modal } from './Modal';

interface OnboardingModalProps {
  open: boolean;
  initialPreferences: UserPreferences;
  onComplete: (prefs: Partial<UserPreferences>, skipped?: boolean) => void;
}

const TOTAL_STEPS = 3;

export function OnboardingModal({ open, initialPreferences, onComplete }: OnboardingModalProps) {
  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState(initialPreferences.displayName);
  const [subjectsText, setSubjectsText] = useState(initialPreferences.studySubjects.join(', '));
  const [hobbiesText, setHobbiesText] = useState(initialPreferences.favoriteHobbies.join(', '));
  const [availableMinutes, setAvailableMinutes] = useState(
    initialPreferences.availableMinutesPerDay,
  );
  const [posture, setPosture] = useState<PosturePreference>(
    initialPreferences.movementPreferences.posture,
  );
  const [space, setSpace] = useState<'small' | 'open' | 'outdoor'>(
    initialPreferences.movementPreferences.space,
  );
  const [equipment, setEquipment] = useState(initialPreferences.movementPreferences.equipment);
  const [includeReflection, setIncludeReflection] = useState(initialPreferences.includeReflection);
  const [includeSpiritual, setIncludeSpiritual] = useState(initialPreferences.includeSpiritual);
  const [dairyPreference, setDairyPreference] = useState<DairyPreference>(
    initialPreferences.dairyPreference,
  );

  const prefsRef = useRef(initialPreferences);
  prefsRef.current = initialPreferences;

  // Reset form fields whenever onboarding opens (e.g., after deleting local data or replaying setup).
  useEffect(() => {
    if (!open) return;
    const p = prefsRef.current;
    setStep(0);
    setDisplayName(p.displayName);
    setSubjectsText(p.studySubjects.join(', '));
    setHobbiesText(p.favoriteHobbies.join(', '));
    setAvailableMinutes(p.availableMinutesPerDay);
    setPosture(p.movementPreferences.posture);
    setSpace(p.movementPreferences.space);
    setEquipment(p.movementPreferences.equipment);
    setIncludeReflection(p.includeReflection);
    setIncludeSpiritual(p.includeSpiritual);
    setDairyPreference(p.dairyPreference);
  }, [open]);

  const parseList = (text: string) =>
    text
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 15);

  const handleFinish = () => {
    onComplete({
      displayName: displayName.trim(),
      studySubjects: parseList(subjectsText).length ? parseList(subjectsText) : ['General study'],
      favoriteHobbies: parseList(hobbiesText).length ? parseList(hobbiesText) : ['Reading'],
      availableMinutesPerDay: Math.max(10, Math.min(240, Number(availableMinutes) || 45)),
      movementPreferences: {
        ...initialPreferences.movementPreferences,
        posture,
        space,
        equipment: equipment.trim() || 'None',
      },
      includeReflection,
      includeSpiritual,
      languageMode: includeSpiritual ? 'personal' : 'secular',
      dairyPreference,
    });
  };

  return (
    <Modal
      open={open}
      wide
      dismissable={false}
      title="Welcome to Daily Path"
      description="A calm, optional setup to fit your student life. No age, body measurements, photos, religion, or medical history are ever required."
      onClose={() => onComplete({}, true)}
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onComplete({}, true)}
          >
            Skip for now
          </button>
          <div style={{ flex: 1 }} />
          {step > 0 ? (
            <button type="button" className="btn" onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back</span>
            </button>
          ) : null}
          {step < TOTAL_STEPS - 1 ? (
            <button type="button" className="btn btn-primary" onClick={() => setStep((s) => s + 1)}>
              <span>Next</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={handleFinish}>
              <Leaf size={16} aria-hidden="true" />
              <span>Start my path</span>
            </button>
          )}
        </>
      }
    >
      <div className="row-between">
        <span className="muted">
          Step {step + 1} of {TOTAL_STEPS}
        </span>
        <div className="step-indicator" aria-hidden="true">
          {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
            <span key={idx} className={`step-dot ${idx <= step ? 'active' : ''}`} />
          ))}
        </div>
      </div>

      {step === 0 ? (
        <div className="stack-md">
          <div className="field">
            <label htmlFor="onb-name">Display name or nickname (optional)</label>
            <input
              id="onb-name"
              type="text"
              className="input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g., Sam, Asha, or leave blank"
              maxLength={60}
            />
          </div>
          <div className="field">
            <label htmlFor="onb-subjects">Preferred study subjects (comma-separated)</label>
            <input
              id="onb-subjects"
              type="text"
              className="input"
              value={subjectsText}
              onChange={(e) => setSubjectsText(e.target.value)}
              placeholder="Mathematics, Literature, Science"
            />
          </div>
          <div className="field">
            <label htmlFor="onb-hobbies">Favorite hobbies or recreation</label>
            <input
              id="onb-hobbies"
              type="text"
              className="input"
              value={hobbiesText}
              onChange={(e) => setHobbiesText(e.target.value)}
              placeholder="Manhwa, Music, Sketching, Games"
            />
          </div>
          <div className="field">
            <label htmlFor="onb-time">How much time feels realistic most days? (minutes)</label>
            <input
              id="onb-time"
              type="number"
              className="input"
              min={10}
              max={240}
              step={5}
              value={availableMinutes}
              onChange={(e) => setAvailableMinutes(Number(e.target.value))}
            />
            <span className="field-hint">You can always do less or choose rest.</span>
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="stack-md">
          <div className="field">
            <label htmlFor="onb-posture">Movement posture preference</label>
            <select
              id="onb-posture"
              className="select"
              value={posture}
              onChange={(e) => setPosture(e.target.value as PosturePreference)}
            >
              <option value="either">Mix of seated and standing</option>
              <option value="seated">Seated options preferred</option>
              <option value="standing">Standing / walking options preferred</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="onb-space">Space available</label>
            <select
              id="onb-space"
              className="select"
              value={space}
              onChange={(e) => setSpace(e.target.value as 'small' | 'open' | 'outdoor')}
            >
              <option value="small">Small room / beside desk</option>
              <option value="open">Open indoor space</option>
              <option value="outdoor">Outdoor walking access</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="onb-equip">Optional simple equipment</label>
            <input
              id="onb-equip"
              type="text"
              className="input"
              value={equipment}
              onChange={(e) => setEquipment(e.target.value)}
              placeholder="None (chair or wall optional)"
            />
            <span className="field-hint">No height, weight, or body measurements needed.</span>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="stack-md">
          <fieldset className="card-subtle stack-xs" style={{ border: '1px solid var(--border)' }}>
            <legend className="field-label">Vegetarian food preference (always egg-free)</legend>
            <label className="checkbox-row">
              <input
                type="radio"
                name="onb-dairy"
                checked={dairyPreference === 'dairy-welcome'}
                onChange={() => setDairyPreference('dairy-welcome')}
              />
              <span>Dairy welcome (egg-free vegetarian — no meat, fish, or eggs)</span>
            </label>
            <label className="checkbox-row">
              <input
                type="radio"
                name="onb-dairy"
                checked={dairyPreference === 'plant-based'}
                onChange={() => setDairyPreference('plant-based')}
              />
              <span>Fully plant-based (egg-free and dairy-free)</span>
            </label>
          </fieldset>

          <fieldset className="card-subtle stack-xs" style={{ border: '1px solid var(--border)' }}>
            <legend className="field-label">Optional reflection & spiritual practice</legend>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={includeReflection}
                onChange={(e) => setIncludeReflection(e.target.checked)}
              />
              <span>Include gentle reflection prompts (breathing, grounding, journaling)</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={includeSpiritual}
                onChange={(e) => setIncludeSpiritual(e.target.checked)}
              />
              <span>Include optional prayer / personally meaningful language</span>
            </label>
            <span className="field-hint">
              Your data stays on this device only. Every choice here can be changed in Settings anytime.
            </span>
          </fieldset>
        </div>
      ) : null}
    </Modal>
  );
}
